-- Subscriptions that end, a free first month, and a Loyalty plan paid with points.
--
-- Until now a subscription was either active or not, and nothing ever ended it. From here:
--
--   * A subscription is valid while `current_period_end` is in the future. A row with no
--     end date stays valid, so every existing studio keeps working exactly as before until
--     the platform sets a date for it.
--   * A new studio starts on Basic with one month free (`trial_ends_at`).
--   * Paid months are recorded by the platform admin, which moves `current_period_end`.
--     There is no online payment yet.
--   * The Loyalty plan is paid with points. A studio earns 10 points the first time each
--     digital album is published to a client. Each month costs the plan's
--     `points_per_month` (10). When a month starts without enough points, the studio gets
--     one grace month, and at its end needs twice that (20) to cover both months.
--
-- Plans are now changed through choose_plan(), not by writing the row, so a studio cannot
-- give itself paid time.

-- ── Plans: Basic, Studio and Loyalty on sale; the rest kept for studios already on them ──

ALTER TABLE plans
  ADD COLUMN IF NOT EXISTS points_per_month INT CHECK (points_per_month IS NULL OR points_per_month > 0);

COMMENT ON COLUMN plans.points_per_month IS
  'Set on plans paid with loyalty points: the points one month costs. NULL for plans paid in money.';

INSERT INTO plans (key, name, price_lkr, description, sort_order, is_active, points_per_month) VALUES
  ('basic',   'Basic',   2350, 'Run your studio and design albums with Studio Manager. First month free.', 5,  TRUE, NULL),
  ('loyalty', 'Loyalty', 0,    'Basic, paid with points: every digital album you sell earns a month.',   35, TRUE, 10)
ON CONFLICT (key) DO UPDATE
  SET name = EXCLUDED.name, price_lkr = EXCLUDED.price_lkr, description = EXCLUDED.description,
      sort_order = EXCLUDED.sort_order, is_active = EXCLUDED.is_active,
      points_per_month = EXCLUDED.points_per_month;

UPDATE plans SET price_lkr = 5000, sort_order = 20, is_active = TRUE WHERE key = 'studio';

-- No longer sold. Studios on them keep them, with every feature they had.
UPDATE plans SET is_active = FALSE WHERE key IN ('album', 'solo', 'network');

-- Basic and Loyalty: what Solo had, plus Studio Manager.
INSERT INTO plan_features (plan_key, feature_key)
SELECT p, k
  FROM unnest(ARRAY['basic', 'loyalty']) AS p,
       unnest(ARRAY['clients','jobs','album','gallery','proofing','contracts','payments','album_designer']) AS k
ON CONFLICT DO NOTHING;

INSERT INTO plan_features (plan_key, feature_key) VALUES ('studio', 'album_designer')
ON CONFLICT DO NOTHING;

-- ── Subscription dates ──────────────────────────────────────────────────────

ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS loyalty_grace BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN subscriptions.current_period_end IS
  'The subscription is valid until this moment. NULL means no end (studios from before end dates).';
COMMENT ON COLUMN subscriptions.trial_ends_at IS
  'End of the free first month, for showing the trial. Access itself follows current_period_end.';
COMMENT ON COLUMN subscriptions.loyalty_grace IS
  'TRUE during the extra month a Loyalty studio gets when a month started without enough points.';

/** A new studio gets one month free. Rows that come with their own dates keep them. */
CREATE OR REPLACE FUNCTION subscriptions_start_trial()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.current_period_end IS NULL AND NEW.trial_ends_at IS NULL THEN
    NEW.trial_ends_at      := now() + INTERVAL '1 month';
    NEW.current_period_end := NEW.trial_ends_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS subscriptions_start_trial ON subscriptions;
CREATE TRIGGER subscriptions_start_trial
  BEFORE INSERT ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION subscriptions_start_trial();

-- ── Who may change a subscription ───────────────────────────────────────────
-- Staff could write their own row through this policy, which would let a studio extend
-- its own paid time. Staff now only read it; changes go through the functions below.

DROP POLICY IF EXISTS "settings_all_subscription" ON subscriptions;

DROP POLICY IF EXISTS "staff_select_subscription" ON subscriptions;
CREATE POLICY "staff_select_subscription" ON subscriptions
  FOR SELECT USING (studio_id = get_my_studio_id());

DROP POLICY IF EXISTS "platform_admin_all_subscription" ON subscriptions;
CREATE POLICY "platform_admin_all_subscription" ON subscriptions
  FOR ALL USING (is_platform_admin()) WITH CHECK (is_platform_admin());

-- ── Loyalty points ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS loyalty_points (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  studio_id  UUID NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
  points     INT  NOT NULL CHECK (points <> 0),
  -- 'album' earned, 'month' or 'grace' spent, 'adjustment' set by the platform.
  reason     TEXT NOT NULL CHECK (reason IN ('album', 'month', 'grace', 'adjustment')),
  -- Each album earns once, however often it is published again.
  album_id   UUID UNIQUE REFERENCES albums(id) ON DELETE SET NULL,
  note       TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS loyalty_points_studio_idx ON loyalty_points (studio_id, created_at DESC);

ALTER TABLE loyalty_points ENABLE ROW LEVEL SECURITY;

-- Staff see their studio's points. Only the functions here and the platform write them.
DROP POLICY IF EXISTS "staff_select_loyalty_points" ON loyalty_points;
CREATE POLICY "staff_select_loyalty_points" ON loyalty_points
  FOR SELECT USING (studio_id = get_my_studio_id());

DROP POLICY IF EXISTS "platform_admin_all_loyalty_points" ON loyalty_points;
CREATE POLICY "platform_admin_all_loyalty_points" ON loyalty_points
  FOR ALL USING (is_platform_admin()) WITH CHECK (is_platform_admin());

/** 10 points the first time an album reaches a client. Earned on any plan, so a studio can switch to Loyalty with points in hand. */
CREATE OR REPLACE FUNCTION albums_award_loyalty_points()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'published') THEN
    INSERT INTO loyalty_points (studio_id, points, reason, album_id, note)
    VALUES (NEW.studio_id, 10, 'album', NEW.id, NEW.title)
    ON CONFLICT (album_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS albums_award_loyalty_points ON albums;
CREATE TRIGGER albums_award_loyalty_points
  AFTER INSERT OR UPDATE OF status ON albums
  FOR EACH ROW EXECUTE FUNCTION albums_award_loyalty_points();

-- ── Validity, used by every feature check ───────────────────────────────────

/** Whether a subscription row lets the studio work right now. */
CREATE OR REPLACE FUNCTION subscription_is_valid(p_status subscription_status, p_end TIMESTAMPTZ)
RETURNS BOOLEAN
LANGUAGE sql STABLE
AS $$
  SELECT p_status = 'active' AND (p_end IS NULL OR p_end > now());
$$;

CREATE OR REPLACE FUNCTION has_feature(p_key TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM staff st
      JOIN subscriptions sub ON sub.studio_id = st.studio_id
      JOIN plan_features pf  ON pf.plan_key = sub.plan_key
     WHERE st.user_id = auth.uid()
       AND st.is_active = TRUE
       AND subscription_is_valid(sub.status, sub.current_period_end)
       AND pf.feature_key = p_key
  );
$$;

CREATE OR REPLACE FUNCTION my_features()
RETURNS TABLE (feature_key TEXT)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pf.feature_key
    FROM staff st
    JOIN subscriptions sub ON sub.studio_id = st.studio_id
    JOIN plan_features pf  ON pf.plan_key = sub.plan_key
   WHERE st.user_id = auth.uid()
     AND st.is_active = TRUE
     AND subscription_is_valid(sub.status, sub.current_period_end);
$$;

-- ── Loyalty renewal ─────────────────────────────────────────────────────────

/**
 * Moves a Loyalty subscription on past every month that has ended, paying for each with
 * points, or starting the grace month, or letting it end. Plans paid in money are left as
 * they are. Run whenever the subscription is read, so no scheduled job is needed.
 */
CREATE OR REPLACE FUNCTION refresh_subscription(p_studio UUID)
RETURNS VOID
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub     subscriptions%ROWTYPE;
  v_cost    INT;
  v_balance INT;
  v_steps   INT := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('subscription:' || p_studio::TEXT));

  SELECT * INTO v_sub FROM subscriptions WHERE studio_id = p_studio ORDER BY created_at LIMIT 1;
  IF NOT FOUND OR v_sub.status <> 'active' OR v_sub.current_period_end IS NULL THEN
    RETURN;
  END IF;

  SELECT points_per_month INTO v_cost FROM plans WHERE key = v_sub.plan_key;
  IF v_cost IS NULL THEN
    RETURN;  -- Paid in money: the platform moves the date when a payment arrives.
  END IF;

  -- Catch up month by month, in case nobody looked for a while. Capped, so a mistake
  -- can never loop for long.
  WHILE v_sub.current_period_end <= now() AND v_steps < 24 LOOP
    v_steps := v_steps + 1;
    SELECT COALESCE(sum(points), 0) INTO v_balance FROM loyalty_points WHERE studio_id = p_studio;

    IF NOT v_sub.loyalty_grace THEN
      IF v_balance >= v_cost THEN
        INSERT INTO loyalty_points (studio_id, points, reason, note)
        VALUES (p_studio, -v_cost, 'month', to_char(v_sub.current_period_end, 'YYYY-MM-DD'));
      ELSE
        -- Not enough for this month: one extra month to sell an album.
        v_sub.loyalty_grace := TRUE;
      END IF;
      v_sub.current_period_end := v_sub.current_period_end + INTERVAL '1 month';
    ELSE
      -- End of the grace month: it and the next month are paid together.
      IF v_balance >= v_cost * 2 THEN
        INSERT INTO loyalty_points (studio_id, points, reason, note)
        VALUES (p_studio, -v_cost * 2, 'grace', to_char(v_sub.current_period_end, 'YYYY-MM-DD'));
        v_sub.loyalty_grace := FALSE;
        v_sub.current_period_end := v_sub.current_period_end + INTERVAL '1 month';
      ELSE
        EXIT;  -- Not enough: the subscription has ended.
      END IF;
    END IF;
  END LOOP;

  UPDATE subscriptions
     SET current_period_end = v_sub.current_period_end, loyalty_grace = v_sub.loyalty_grace
   WHERE id = v_sub.id;
END;
$$;

REVOKE EXECUTE ON FUNCTION refresh_subscription(UUID) FROM PUBLIC, anon, authenticated;

/**
 * The caller's studio subscription, brought up to date, with everything the apps show:
 * the plan, its state, when it ends, and the points.
 *
 * state: 'trial', 'active', 'grace' (Loyalty's extra month), 'expired', or 'none'.
 */
CREATE OR REPLACE FUNCTION my_subscription()
RETURNS JSONB
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_studio  UUID;
  v_sub     subscriptions%ROWTYPE;
  v_plan    plans%ROWTYPE;
  v_balance INT;
  v_state   TEXT;
BEGIN
  SELECT st.studio_id INTO v_studio
    FROM staff st WHERE st.user_id = auth.uid() AND st.is_active LIMIT 1;
  IF v_studio IS NULL THEN
    RAISE EXCEPTION 'Not a member of a studio' USING ERRCODE = 'insufficient_privilege';
  END IF;

  PERFORM refresh_subscription(v_studio);

  SELECT * INTO v_sub FROM subscriptions WHERE studio_id = v_studio ORDER BY created_at LIMIT 1;
  SELECT COALESCE(sum(points), 0) INTO v_balance FROM loyalty_points WHERE studio_id = v_studio;

  IF v_sub.id IS NULL THEN
    RETURN jsonb_build_object('state', 'none', 'points', v_balance);
  END IF;
  SELECT * INTO v_plan FROM plans WHERE key = v_sub.plan_key;

  v_state := CASE
    WHEN NOT subscription_is_valid(v_sub.status, v_sub.current_period_end) THEN 'expired'
    WHEN v_sub.loyalty_grace THEN 'grace'
    WHEN v_sub.trial_ends_at IS NOT NULL AND v_sub.trial_ends_at > now() THEN 'trial'
    ELSE 'active'
  END;

  RETURN jsonb_build_object(
    'state',            v_state,
    'plan_key',         v_sub.plan_key,
    'plan_name',        v_plan.name,
    'price_lkr',        v_plan.price_lkr,
    'trial_ends_at',    v_sub.trial_ends_at,
    'ends_at',          v_sub.current_period_end,
    'loyalty',          v_plan.points_per_month IS NOT NULL,
    'points',           v_balance,
    'points_per_month', v_plan.points_per_month,
    -- What the next renewal will take: twice the month after a grace month.
    'points_needed',    CASE WHEN v_plan.points_per_month IS NULL THEN NULL
                             WHEN v_sub.loyalty_grace THEN v_plan.points_per_month * 2
                             ELSE v_plan.points_per_month END
  );
END;
$$;

GRANT EXECUTE ON FUNCTION my_subscription() TO authenticated;

-- ── Changing plan ───────────────────────────────────────────────────────────

/**
 * A studio chooses a plan on sale. Only the plan changes: the end date stays, so choosing
 * a dearer plan does not buy time, and the platform records payments separately.
 */
CREATE OR REPLACE FUNCTION choose_plan(p_plan_key TEXT)
RETURNS VOID
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_studio UUID := get_my_studio_id();
BEGIN
  IF v_studio IS NULL OR NOT has_permission('settings.manage') THEN
    RAISE EXCEPTION 'Only someone who can manage studio settings may change the plan.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM plans WHERE key = p_plan_key AND is_active) THEN
    RAISE EXCEPTION 'That plan is not available.' USING ERRCODE = 'invalid_parameter_value';
  END IF;

  IF EXISTS (SELECT 1 FROM subscriptions WHERE studio_id = v_studio) THEN
    UPDATE subscriptions SET plan_key = p_plan_key, loyalty_grace = FALSE WHERE studio_id = v_studio;
  ELSE
    INSERT INTO subscriptions (studio_id, plan, status, plan_key) VALUES (v_studio, 'basic', 'active', p_plan_key);
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION choose_plan(TEXT) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION choose_plan(TEXT) TO authenticated;

/**
 * The platform records a payment or a change: the studio's plan and the moment it is paid
 * until. NULL keeps the current value.
 */
CREATE OR REPLACE FUNCTION platform_set_subscription(
  p_studio     UUID,
  p_plan_key   TEXT        DEFAULT NULL,
  p_paid_until TIMESTAMPTZ DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not authorised' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF p_plan_key IS NOT NULL AND NOT EXISTS (SELECT 1 FROM plans WHERE key = p_plan_key) THEN
    RAISE EXCEPTION 'Unknown plan' USING ERRCODE = 'invalid_parameter_value';
  END IF;

  UPDATE subscriptions
     SET plan_key           = COALESCE(p_plan_key, plan_key),
         current_period_end = COALESCE(p_paid_until, current_period_end),
         status             = 'active',
         loyalty_grace      = CASE WHEN p_paid_until IS NOT NULL THEN FALSE ELSE loyalty_grace END
   WHERE studio_id = p_studio;
  IF NOT FOUND THEN
    INSERT INTO subscriptions (studio_id, plan, status, plan_key, current_period_end)
    VALUES (p_studio, 'basic', 'active', COALESCE(p_plan_key, 'basic'), p_paid_until);
  END IF;
END;
$$;

/** The platform adds or removes points by hand, with a note saying why. */
CREATE OR REPLACE FUNCTION platform_adjust_points(p_studio UUID, p_points INT, p_note TEXT)
RETURNS VOID
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not authorised' USING ERRCODE = 'insufficient_privilege';
  END IF;
  INSERT INTO loyalty_points (studio_id, points, reason, note)
  VALUES (p_studio, p_points, 'adjustment', p_note);
END;
$$;

REVOKE EXECUTE ON FUNCTION platform_set_subscription(UUID, TEXT, TIMESTAMPTZ) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION platform_adjust_points(UUID, INT, TEXT)             FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION platform_set_subscription(UUID, TEXT, TIMESTAMPTZ) TO authenticated;
GRANT  EXECUTE ON FUNCTION platform_adjust_points(UUID, INT, TEXT)             TO authenticated;

-- ── Platform figures: show end dates and points beside each studio ──────────

DROP FUNCTION IF EXISTS platform_tenants();
CREATE FUNCTION platform_tenants()
RETURNS TABLE (
  studio_id UUID, name TEXT, created_at TIMESTAMPTZ,
  plan_key TEXT, plan_name TEXT, price_lkr INT, sub_status TEXT,
  staff_count BIGINT, client_count BIGINT, job_count BIGINT,
  album_count BIGINT, published_album_count BIGINT, photo_count BIGINT,
  last_job_at TIMESTAMPTZ,
  trial_ends_at TIMESTAMPTZ, paid_until TIMESTAMPTZ, loyalty_grace BOOLEAN, points BIGINT
)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not authorised' USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN QUERY
  SELECT
    st.id, st.name, st.created_at,
    sub.plan_key, p.name, p.price_lkr,
    CASE WHEN sub.id IS NULL THEN NULL
         WHEN subscription_is_valid(sub.status, sub.current_period_end) THEN sub.status::TEXT
         ELSE 'expired' END,
    (SELECT count(*) FROM staff x WHERE x.studio_id = st.id AND x.is_active),
    (SELECT count(*) FROM clients c WHERE c.studio_id = st.id),
    (SELECT count(*) FROM jobs j WHERE j.studio_id = st.id),
    (SELECT count(*) FROM albums a WHERE a.studio_id = st.id),
    (SELECT count(*) FROM albums a WHERE a.studio_id = st.id AND a.status = 'published'),
    (SELECT count(*) FROM gallery_photos g WHERE g.studio_id = st.id AND g.is_active),
    (SELECT max(j.created_at) FROM jobs j WHERE j.studio_id = st.id),
    sub.trial_ends_at, sub.current_period_end, sub.loyalty_grace,
    (SELECT COALESCE(sum(lp.points), 0) FROM loyalty_points lp WHERE lp.studio_id = st.id)
  FROM studios st
  LEFT JOIN subscriptions sub ON sub.studio_id = st.id
  LEFT JOIN plans p ON p.key = sub.plan_key
  ORDER BY st.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION platform_tenants() TO authenticated;
