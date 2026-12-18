-- What studios make with Studio Manager: one row each time an album or a set of
-- thank you cards is exported for print or published as a digital album.
--
-- Album files live on the studio's own computer, so without this Eventor only
-- ever saw the albums that were published. Each album file carries its own id
-- (album_uid), so an album exported three times still counts as one album.
--
-- Only counts are kept: the album's name, size and number of spreads, never a
-- photo. The tool writes through record_designer_usage, which takes the studio
-- from the signed-in staff member, so no one can record usage for another studio.

CREATE TABLE IF NOT EXISTS designer_usage (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  studio_id   UUID NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
  user_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event       TEXT NOT NULL CHECK (event IN ('export', 'publish')),
  album_uid   TEXT NOT NULL CHECK (length(album_uid) BETWEEN 8 AND 64),
  album_kind  TEXT NOT NULL DEFAULT 'album' CHECK (album_kind IN ('album', 'cards')),
  album_name  TEXT CHECK (length(album_name) <= 200),
  size_label  TEXT CHECK (length(size_label) <= 60),
  spreads     INT CHECK (spreads BETWEEN 0 AND 2000),
  -- For an export: which files were made, e.g. {jpeg,pdf}.
  formats     TEXT[],
  device_id   TEXT CHECK (length(device_id) <= 128),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS designer_usage_studio_idx ON designer_usage (studio_id, created_at DESC);
CREATE INDEX IF NOT EXISTS designer_usage_album_idx ON designer_usage (album_uid);

ALTER TABLE designer_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff_select_designer_usage" ON designer_usage
  FOR SELECT USING (studio_id = get_my_studio_id());

CREATE POLICY "platform_admin_select_designer_usage" ON designer_usage
  FOR SELECT USING (is_platform_admin());

/** Records one export or publish for the caller's studio. */
CREATE OR REPLACE FUNCTION record_designer_usage(
  p_event      TEXT,
  p_album_uid  TEXT,
  p_album_kind TEXT DEFAULT 'album',
  p_album_name TEXT DEFAULT NULL,
  p_size_label TEXT DEFAULT NULL,
  p_spreads    INT DEFAULT NULL,
  p_formats    TEXT[] DEFAULT NULL,
  p_device_id  TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_studio UUID;
BEGIN
  SELECT st.studio_id INTO v_studio
    FROM staff st
   WHERE st.user_id = auth.uid() AND st.is_active
   LIMIT 1;
  IF v_studio IS NULL THEN
    RAISE EXCEPTION 'Not a member of a studio' USING ERRCODE = 'insufficient_privilege';
  END IF;

  INSERT INTO designer_usage (
    studio_id, user_id, event, album_uid, album_kind, album_name, size_label, spreads, formats, device_id
  ) VALUES (
    v_studio, auth.uid(), p_event, p_album_uid, coalesce(p_album_kind, 'album'),
    left(p_album_name, 200), left(p_size_label, 60), p_spreads, p_formats, left(p_device_id, 128)
  );
END;
$$;

REVOKE ALL ON FUNCTION record_designer_usage(TEXT, TEXT, TEXT, TEXT, TEXT, INT, TEXT[], TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION record_designer_usage(TEXT, TEXT, TEXT, TEXT, TEXT, INT, TEXT[], TEXT) TO authenticated;
