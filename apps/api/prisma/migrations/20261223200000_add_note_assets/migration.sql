-- Which Assets a Note uses (ADR-0013). Filled for existing Notes by the API's
-- start-up step, so this migration stays plain DDL.
CREATE TABLE "note_assets" (
    "note_id" INTEGER NOT NULL,
    "asset_id" TEXT NOT NULL,

    CONSTRAINT "note_assets_pkey" PRIMARY KEY ("note_id","asset_id")
);

CREATE INDEX "note_assets_asset_id_idx" ON "note_assets"("asset_id");

ALTER TABLE "note_assets" ADD CONSTRAINT "note_assets_note_id_fkey" FOREIGN KEY ("note_id") REFERENCES "notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "note_assets" ADD CONSTRAINT "note_assets_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Whether a picture carries a location. Null means "not checked yet" and is
-- treated as carrying one. Only JPEG, PNG and WebP can; everything else is
-- settled here, the pictures by the API's start-up step, which reads the bytes.
ALTER TABLE "assets" ADD COLUMN "has_location" BOOLEAN;

UPDATE "assets" SET "has_location" = false
WHERE "mime_type" NOT IN ('image/jpeg', 'image/png', 'image/webp');
