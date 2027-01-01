-- Paying for a plan by bank transfer, from Studio Manager or the admin's Billing page.
--
-- There is no card payment. A studio transfers the money with its reference code in the
-- remarks, then tells Eventor it has paid: which plan, how many months, how much, how and
-- when. That is a payment claim. The platform checks its bank account and approves the
-- claim, which moves the studio's paid-until date on by the months paid for, or rejects it.
--
-- The bank account and WhatsApp number live here too, so they can change without a new
-- release of Studio Manager or the admin.

-- ── Where to pay ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS payment_settings (
  id             BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  bank           TEXT CHECK (length(bank) <= 80),
  branch         TEXT CHECK (length(branch) <= 80),
  account_name   TEXT CHECK (length(account_name) <= 120),
  account_number TEXT CHECK (length(account_number) <= 40),
  -- International form, digits only, e.g. 94771234567.
  whatsapp       TEXT CHECK (whatsapp ~ '^[0-9]{8,15}$'),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE payment_settings IS
  'One row: the bank account studios pay into and the WhatsApp number for slips. Read through my_payment_info().';

INSERT INTO payment_settings (id) VALUES (TRUE) ON CONFLICT DO NOTHING;

-- Read and written only through the functions below.
ALTER TABLE payment_settings ENABLE ROW LEVEL SECURITY;

-- ── Payment claims ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS payment_claims (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  studio_id    UUID NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
  user_id      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  plan_key     TEXT NOT NULL REFERENCES plans(key),
  months       INT  NOT NULL CHECK (months IN (1, 3, 6, 12)),
  -- What the studio says it paid, and what the plan costs for those months.
  amount_lkr   INT  NOT NULL CHECK (amount_lkr BETWEEN 1 AND 10000000),
  expected_lkr INT  NOT NULL,
  method       TEXT NOT NULL CHECK (method IN ('online', 'deposit', 'counter', 'other')),
  paid_on      DATE NOT NULL,
  reference    TEXT NOT NULL,
  note         TEXT CHECK (length(note) <= 500),
  source       TEXT NOT NULL DEFAULT 'admin' CHECK (source IN ('designer', 'admin')),
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  review_note  TEXT CHECK (length(review_note) <= 500),
  reviewed_by  UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at  TIMESTAMPTZ,
  -- On approval: the paid-until date the claim gave the studio.
  paid_until   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS payment_claims_studio_idx ON payment_claims (studio_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payment_claims_pending_idx ON payment_claims (created_at) WHERE status = 'pending';

COMMENT ON TABLE payment_claims IS
  'A studio saying it has paid for a plan by bank transfer. The platform approves it, which extends the plan, or rejects it.';

ALTER TABLE payment_claims ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_select_payment_claims" ON payment_claims;
CREATE POLICY "staff_select_payment_claims" ON payment_claims
  FOR SELECT TO authenticated USING (studio_id = get_my_studio_id());

DROP POLICY IF EXISTS "platform_admin_select_payment_claims" ON payment_claims;
CREATE POLICY "platform_admin_select_payment_claims" ON payment_claims
  FOR SELECT TO authenticated USING (is_platform_admin());

-- ── For the studio ──────────────────────────────────────────────────────────

/**
 * The short code a studio writes in its transfer remarks. Made from the studio's id,
 * so it never changes and the studio can save it in its bank app.
 */
CREATE OR REPLACE FUNCTION payment_reference(p_studio UUID)
RETURNS TEXT
LANGUAGE sql IMMUTABLE
AS $$
  SELECT 'EV-' || upper(substr(replace(p_studio::TEXT, '-', ''), 1, 6));
$$;

/**
 * Everything a studio needs to pay: its reference, the plans sold for money, the bank
 * account, the WhatsApp number, and its latest claim, if any.
 */
CREATE OR REPLACE FUNCTION my_payment_info()
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_studio UUID := get_my_studio_id();
  v_set    payment_settings%ROWTYPE;
  v_claim  payment_claims%ROWTYPE;
BEGIN
  IF v_studio IS NULL THEN
    RAISE EXCEPTION 'Not a member of a studio' USING ERRCODE = 'insufficient_privilege';
  END IF;
  SELECT * INTO v_set FROM payment_settings LIMIT 1;
  SELECT * INTO v_claim FROM payment_claims WHERE studio_id = v_studio ORDER BY created_at DESC LIMIT 1;

  RETURN jsonb_build_object(
    'reference',      payment_reference(v_studio),
    'bank',           v_set.bank,
    'branch',         v_set.branch,
    'account_name',   v_set.account_name,
    'account_number', v_set.account_number,
    'whatsapp',       v_set.whatsapp,
    'plans', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('key', p.key, 'name', p.name, 'price_lkr', p.price_lkr) ORDER BY p.sort_order)
        FROM plans p
       WHERE p.is_active AND p.points_per_month IS NULL AND p.price_lkr > 0
    ), '[]'::jsonb),
    'last_claim', CASE WHEN v_claim.id IS NULL THEN NULL ELSE jsonb_build_object(
      'id',          v_claim.id,
      'status',      v_claim.status,
      'plan_key',    v_claim.plan_key,
      'months',      v_claim.months,
      'amount_lkr',  v_claim.amount_lkr,
      'paid_on',     v_claim.paid_on,
      'created_at',  v_claim.created_at,
      'review_note', v_claim.review_note,
      'paid_until',  v_claim.paid_until
    ) END
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION my_payment_info() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION my_payment_info() TO authenticated;

/**
 * The studio says it has paid. Anyone active in the studio may, as whoever does the
 * banking may not manage settings; nothing changes until the platform approves it.
 */
CREATE OR REPLACE FUNCTION submit_payment_claim(
  p_plan_key TEXT,
  p_months   INT,
  p_amount   INT,
  p_method   TEXT,
  p_paid_on  DATE,
  p_note     TEXT DEFAULT NULL,
  p_source   TEXT DEFAULT 'admin'
)
RETURNS UUID
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_studio UUID := get_my_studio_id();
  v_price  INT;
  v_id     UUID;
BEGIN
  IF v_studio IS NULL THEN
    RAISE EXCEPTION 'Not a member of a studio' USING ERRCODE = 'insufficient_privilege';
  END IF;
  SELECT price_lkr INTO v_price FROM plans
   WHERE key = p_plan_key AND is_active AND points_per_month IS NULL AND price_lkr > 0;
  IF v_price IS NULL THEN
    RAISE EXCEPTION 'That plan cannot be bought.' USING ERRCODE = 'invalid_parameter_value';
  END IF;
  IF p_paid_on IS NULL OR p_paid_on > current_date + 1 OR p_paid_on < current_date - 90 THEN
    RAISE EXCEPTION 'Check the date you paid.' USING ERRCODE = 'invalid_parameter_value';
  END IF;
  -- A handful waiting is plenty; more is a mistake or a loop.
  IF (SELECT count(*) FROM payment_claims WHERE studio_id = v_studio AND status = 'pending') >= 5 THEN
    RAISE EXCEPTION 'Your payments are still being checked. Please wait for Eventor to reply.'
      USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO payment_claims (studio_id, user_id, plan_key, months, amount_lkr, expected_lkr,
                              method, paid_on, reference, note, source)
  VALUES (v_studio, auth.uid(), p_plan_key, p_months, p_amount, v_price * p_months,
          p_method, p_paid_on, payment_reference(v_studio), NULLIF(btrim(p_note), ''), p_source)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION submit_payment_claim(TEXT, INT, INT, TEXT, DATE, TEXT, TEXT) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION submit_payment_claim(TEXT, INT, INT, TEXT, DATE, TEXT, TEXT) TO authenticated;

-- ── For the platform ────────────────────────────────────────────────────────

/** Claims to check, newest first, with the studio and where its plan stands. */
CREATE OR REPLACE FUNCTION platform_payment_claims(p_status TEXT DEFAULT 'pending')
RETURNS TABLE (
  id UUID, studio_id UUID, studio_name TEXT, reference TEXT,
  plan_key TEXT, plan_name TEXT, months INT, amount_lkr INT, expected_lkr INT,
  method TEXT, paid_on DATE, note TEXT, source TEXT, status TEXT,
  review_note TEXT, reviewed_at TIMESTAMPTZ, paid_until TIMESTAMPTZ, created_at TIMESTAMPTZ,
  submitted_by TEXT, current_plan_key TEXT, current_end TIMESTAMPTZ
)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not authorised' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN QUERY
  SELECT c.id, c.studio_id, s.name, c.reference,
         c.plan_key, p.name, c.months, c.amount_lkr, c.expected_lkr,
         c.method, c.paid_on, c.note, c.source, c.status,
         c.review_note, c.reviewed_at, c.paid_until, c.created_at,
         (SELECT st.full_name FROM staff st WHERE st.user_id = c.user_id AND st.studio_id = c.studio_id LIMIT 1),
         sub.plan_key, sub.current_period_end
    FROM payment_claims c
    JOIN studios s ON s.id = c.studio_id
    JOIN plans p ON p.key = c.plan_key
    LEFT JOIN LATERAL (
      SELECT x.plan_key, x.current_period_end FROM subscriptions x
       WHERE x.studio_id = c.studio_id ORDER BY x.created_at LIMIT 1
    ) sub ON TRUE
   WHERE p_status IS NULL OR c.status = p_status
   ORDER BY c.created_at DESC
   LIMIT 200;
END;
$$;

/**
 * Approves or rejects a claim. Approving puts the studio on the claim's plan and moves its
 * paid-until date on by the months paid for, counted from whichever is later: today or the
 * current end. So days left in a free month or a paid one are kept.
 */
CREATE OR REPLACE FUNCTION platform_review_payment_claim(p_id UUID, p_approve BOOLEAN, p_note TEXT DEFAULT NULL)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_claim payment_claims%ROWTYPE;
  v_end   TIMESTAMPTZ;
  v_until TIMESTAMPTZ;
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not authorised' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_claim FROM payment_claims WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No such payment' USING ERRCODE = 'no_data_found';
  END IF;
  IF v_claim.status <> 'pending' THEN
    RAISE EXCEPTION 'This payment was already %.', v_claim.status USING ERRCODE = 'check_violation';
  END IF;

  IF p_approve THEN
    PERFORM pg_advisory_xact_lock(hashtext('subscription:' || v_claim.studio_id::TEXT));
    SELECT current_period_end INTO v_end FROM subscriptions
     WHERE studio_id = v_claim.studio_id ORDER BY created_at LIMIT 1;
    v_until := GREATEST(now(), COALESCE(v_end, now())) + make_interval(months => v_claim.months);
    PERFORM platform_set_subscription(v_claim.studio_id, v_claim.plan_key, v_until);
    -- Paid now, so no longer a free month; its days are already counted in v_until.
    UPDATE subscriptions SET trial_ends_at = now()
     WHERE studio_id = v_claim.studio_id AND trial_ends_at > now();
  END IF;

  UPDATE payment_claims
     SET status      = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
         review_note = NULLIF(btrim(p_note), ''),
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         paid_until  = v_until
   WHERE id = p_id;
  RETURN v_until;
END;
$$;

/** The platform changes the bank account or the WhatsApp number. NULL clears a field. */
CREATE OR REPLACE FUNCTION platform_set_payment_settings(
  p_bank TEXT, p_branch TEXT, p_account_name TEXT, p_account_number TEXT, p_whatsapp TEXT
)
RETURNS VOID
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not authorised' USING ERRCODE = 'insufficient_privilege';
  END IF;
  UPDATE payment_settings
     SET bank           = NULLIF(btrim(p_bank), ''),
         branch         = NULLIF(btrim(p_branch), ''),
         account_name   = NULLIF(btrim(p_account_name), ''),
         account_number = NULLIF(btrim(p_account_number), ''),
         whatsapp       = NULLIF(regexp_replace(COALESCE(p_whatsapp, ''), '[^0-9]', '', 'g'), ''),
         updated_at     = now();
END;
$$;

/** The settings as they are, for the platform's form. */
CREATE OR REPLACE FUNCTION platform_payment_settings()
RETURNS payment_settings
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v payment_settings%ROWTYPE;
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not authorised' USING ERRCODE = 'insufficient_privilege';
  END IF;
  SELECT * INTO v FROM payment_settings LIMIT 1;
  RETURN v;
END;
$$;

REVOKE EXECUTE ON FUNCTION platform_payment_claims(TEXT)                            FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION platform_review_payment_claim(UUID, BOOLEAN, TEXT)       FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION platform_set_payment_settings(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION platform_payment_settings()                              FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION platform_payment_claims(TEXT)                            TO authenticated;
GRANT  EXECUTE ON FUNCTION platform_review_payment_claim(UUID, BOOLEAN, TEXT)       TO authenticated;
GRANT  EXECUTE ON FUNCTION platform_set_payment_settings(TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT  EXECUTE ON FUNCTION platform_payment_settings()                              TO authenticated;
