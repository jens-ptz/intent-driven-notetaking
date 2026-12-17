-- CreateTable
CREATE TABLE "note_types" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "note_types_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "note_types_deleted_at_idx" ON "note_types"("deleted_at");

-- Partial unique index scoped to live rows (ADR-0004)
CREATE UNIQUE INDEX "note_types_slug_live_key" ON "note_types"("slug") WHERE "deleted_at" IS NULL;

-- Seed the 13 built-in note types so existing notes can be backfilled to 'standard'
INSERT INTO "note_types" ("name", "slug", "description", "sort_order")
VALUES
    ('Standard', 'standard', 'General markdown note', 1),
    ('Person', 'person', 'Thinker, author, or historical figure', 2),
    ('Concept', 'concept', 'Philosophical or technical concept', 3),
    ('Quote', 'quote', 'Short attributed quotation', 4),
    ('Extract', 'extract', 'Longer passage or excerpt from a source', 5),
    ('Image', 'image', 'Visual illustration or photograph note', 6),
    ('Video', 'video', 'Video reference or embedded media note', 7),
    ('Audio', 'audio', 'Audio recording, lecture, or podcast note', 8),
    ('Code', 'code', 'Code snippet or technical implementation note', 9),
    ('Web Bookmark', 'web-bookmark', 'Annotated link to a web resource', 10),
    ('Chart', 'chart', 'Data chart or quantitative visual note', 11),
    ('Equation', 'equation', 'Mathematical or logical formula note', 12),
    ('Diagram', 'diagram', 'Structured schematic or conceptual diagram', 13)
ON CONFLICT DO NOTHING;

-- Add nullable FK column on notes, backfill existing rows to 'standard', then lock NOT NULL
ALTER TABLE "notes" ADD COLUMN "note_type_id" INTEGER;

UPDATE "notes"
SET "note_type_id" = (
    SELECT "id" FROM "note_types" WHERE "slug" = 'standard' AND "deleted_at" IS NULL LIMIT 1
)
WHERE "note_type_id" IS NULL;

ALTER TABLE "notes" ALTER COLUMN "note_type_id" SET NOT NULL;

-- CreateIndex
CREATE INDEX "notes_note_type_id_deleted_at_idx" ON "notes"("note_type_id", "deleted_at");

-- AddForeignKey
ALTER TABLE "notes"
ADD CONSTRAINT "notes_note_type_id_fkey"
FOREIGN KEY ("note_type_id") REFERENCES "note_types"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
