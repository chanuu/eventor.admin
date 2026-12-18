-- Title art: ready-made titles for albums, such as "Crafting Love" in a script.
--
-- The wording is fixed artwork. A studio only changes its colour or foil (gold,
-- silver, rose gold), its size and where it sits. So the artwork is stored as
-- shapes, never as live text: an SVG whose text was turned into outlines, or a
-- transparent PNG. No studio needs the fonts it was made with.
--
-- A row with no studio is shared with every studio and only the platform adds
-- those. A row with a studio is that studio's own and no other studio sees it.

CREATE TABLE IF NOT EXISTS title_art (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  studio_id   UUID REFERENCES studios(id) ON DELETE CASCADE,
  name        TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  kind        TEXT NOT NULL CHECK (kind IN ('svg', 'png')),
  -- SVG markup, or a PNG as base64.
  data        TEXT NOT NULL CHECK (length(data) BETWEEN 1 AND 4000000),
  -- The artwork's own proportions, so lists can lay it out before drawing it.
  width       INT NOT NULL CHECK (width BETWEEN 1 AND 20000),
  height      INT NOT NULL CHECK (height BETWEEN 1 AND 20000),
  sort        INT NOT NULL DEFAULT 0,
  created_by  UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS title_art_studio_idx ON title_art (studio_id);

COMMENT ON TABLE title_art IS
  'Album titles as fixed artwork. studio_id NULL is shared with every studio; otherwise the studio''s own.';

ALTER TABLE title_art ENABLE ROW LEVEL SECURITY;

-- Staff see the shared titles and their own studio's.
DROP POLICY IF EXISTS "staff_select_title_art" ON title_art;
CREATE POLICY "staff_select_title_art" ON title_art
  FOR SELECT TO authenticated
  USING (studio_id IS NULL OR studio_id = get_my_studio_id());

-- Anyone in the studio may add a title for the studio, from the admin or the tool.
DROP POLICY IF EXISTS "staff_insert_title_art" ON title_art;
CREATE POLICY "staff_insert_title_art" ON title_art
  FOR INSERT TO authenticated
  WITH CHECK (studio_id IS NOT NULL AND studio_id = get_my_studio_id() AND created_by = auth.uid());

-- Whoever added it, or someone who manages the studio's settings, may change or remove it.
DROP POLICY IF EXISTS "staff_update_title_art" ON title_art;
CREATE POLICY "staff_update_title_art" ON title_art
  FOR UPDATE TO authenticated
  USING (studio_id IS NOT NULL AND studio_id = get_my_studio_id()
         AND (created_by = auth.uid() OR has_permission('settings.manage')))
  WITH CHECK (studio_id IS NOT NULL AND studio_id = get_my_studio_id());

DROP POLICY IF EXISTS "staff_delete_title_art" ON title_art;
CREATE POLICY "staff_delete_title_art" ON title_art
  FOR DELETE TO authenticated
  USING (studio_id IS NOT NULL AND studio_id = get_my_studio_id()
         AND (created_by = auth.uid() OR has_permission('settings.manage')));

-- The platform manages the shared titles, and can see and tidy every studio's.
DROP POLICY IF EXISTS "platform_admin_all_title_art" ON title_art;
CREATE POLICY "platform_admin_all_title_art" ON title_art
  FOR ALL USING (is_platform_admin()) WITH CHECK (is_platform_admin());

CREATE OR REPLACE FUNCTION title_art_touch()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS title_art_touch ON title_art;
CREATE TRIGGER title_art_touch BEFORE UPDATE ON title_art
  FOR EACH ROW EXECUTE FUNCTION title_art_touch();
