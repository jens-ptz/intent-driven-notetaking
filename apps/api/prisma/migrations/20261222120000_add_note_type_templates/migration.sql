-- CreateTable
CREATE TABLE "note_type_templates" (
    "id" SERIAL NOT NULL,
    "note_type_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "note_type_templates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "note_type_templates_note_type_id_deleted_at_idx" ON "note_type_templates"("note_type_id", "deleted_at");

-- Template names are unique within their note type among live rows (ADR-0004)
CREATE UNIQUE INDEX "note_type_templates_note_type_id_name_live_key" ON "note_type_templates"("note_type_id", "name") WHERE "deleted_at" IS NULL;

-- AddForeignKey
ALTER TABLE "note_type_templates" ADD CONSTRAINT "note_type_templates_note_type_id_fkey" FOREIGN KEY ("note_type_id") REFERENCES "note_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
