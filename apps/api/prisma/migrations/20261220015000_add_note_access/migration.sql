-- CreateEnum
CREATE TYPE "NoteRight" AS ENUM ('READ', 'EDIT', 'DELETE', 'SHARE', 'TRANSFER_OWNERSHIP');

-- CreateTable
CREATE TABLE "note_access" (
    "note_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "is_owner" BOOLEAN NOT NULL DEFAULT false,
    "rights" "NoteRight"[] NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "note_access_pkey" PRIMARY KEY ("note_id","user_id")
);

-- CreateIndex
CREATE INDEX "note_access_user_id_is_owner_idx" ON "note_access"("user_id", "is_owner");

-- Partial unique index: at most one owner per note (ADR-0010).
CREATE UNIQUE INDEX "note_access_one_owner_per_note"
    ON "note_access"("note_id")
    WHERE "is_owner" = true;

-- AddForeignKey
ALTER TABLE "note_access" ADD CONSTRAINT "note_access_note_id_fkey"
    FOREIGN KEY ("note_id") REFERENCES "notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "note_access" ADD CONSTRAINT "note_access_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill existing note owners into note_access before dropping notes.owner_id.
INSERT INTO "note_access" ("note_id", "user_id", "is_owner", "rights", "created_at", "updated_at")
SELECT
    "id",
    "owner_id",
    true,
    ARRAY['READ', 'EDIT', 'DELETE', 'SHARE', 'TRANSFER_OWNERSHIP']::"NoteRight"[],
    "created_at",
    "updated_at"
FROM "notes";

-- DropForeignKey
ALTER TABLE "notes" DROP CONSTRAINT "notes_owner_id_fkey";

-- DropIndex
DROP INDEX "notes_owner_id_deleted_at_idx";

-- AlterTable
ALTER TABLE "notes" DROP COLUMN "owner_id";
