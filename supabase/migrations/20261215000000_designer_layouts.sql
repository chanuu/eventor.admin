-- Spread layouts a studio has saved in the album designer, to use again.
--
-- A layout is a spread's design with its photos taken out: where the photo frames
-- sit, their borders and corners, the text boxes, colour panels and paper colour.
-- Every position is a share of the spread, so one layout suits any album of a
-- similar shape. It is kept with the studio, so every computer the studio signs in
-- on has it, and it outlives a reinstall.
--
-- The design is opaque to the database: the app checks it when it reads it back.
-- Here only its size is limited, so a layout cannot be used to store anything big.

CREATE TABLE IF NOT EXISTS designer_layouts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  studio_id    UUID NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
  name         TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  -- An album spread or a thank you card.
  kind         TEXT NOT NULL DEFAULT 'album' CHECK (kind IN ('album', 'cards')),
  photo_count  INT  NOT NULL CHECK (photo_count BETWEEN 1 AND 12),
  -- Width over height of the spread it was made on, to offer it on albums that
  -- are about the same shape.
  aspect       REAL NOT NULL CHECK (aspect > 0.1 AND aspect < 10),
  design       JSONB NOT NULL CHECK (pg_column_size(design) <= 524288),
  created_by   UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS designer_layouts_studio_idx
  ON designer_layouts (studio_id, kind, photo_count);

ALTER TABLE designer_layouts ENABLE ROW LEVEL SECURITY;

-- Any of the studio's staff may use, save and delete the studio's layouts; they are
-- shared design work, like the albums themselves.
CREATE POLICY "staff_select_designer_layouts" ON designer_layouts
  FOR SELECT USING (studio_id = get_my_studio_id());

CREATE POLICY "staff_insert_designer_layouts" ON designer_layouts
  FOR INSERT WITH CHECK (studio_id = get_my_studio_id());

CREATE POLICY "staff_update_designer_layouts" ON designer_layouts
  FOR UPDATE USING (studio_id = get_my_studio_id())
  WITH CHECK (studio_id = get_my_studio_id());

CREATE POLICY "staff_delete_designer_layouts" ON designer_layouts
  FOR DELETE USING (studio_id = get_my_studio_id());

-- A studio keeps a sensible number, so one runaway client cannot fill the table.
CREATE OR REPLACE FUNCTION designer_layouts_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (SELECT count(*) FROM designer_layouts WHERE studio_id = NEW.studio_id) >= 500 THEN
    RAISE EXCEPTION 'A studio can keep up to 500 saved layouts. Delete some to save more.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS designer_layouts_limit ON designer_layouts;
CREATE TRIGGER designer_layouts_limit
  BEFORE INSERT ON designer_layouts
  FOR EACH ROW EXECUTE FUNCTION designer_layouts_limit();

GRANT SELECT, INSERT, UPDATE, DELETE ON designer_layouts TO authenticated;
