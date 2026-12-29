-- CreateEnum
CREATE TYPE "EditorialStatus" AS ENUM ('DRAFT', 'IN_PROGRESS', 'IN_REVIEW', 'NEEDS_REVIEW', 'DONE');

-- Add editorial_status backfilling existing rows to DONE, then switch default to DRAFT for new rows.
ALTER TABLE "notes" ADD COLUMN "editorial_status" "EditorialStatus" NOT NULL DEFAULT 'DONE';
ALTER TABLE "notes" ALTER COLUMN "editorial_status" SET DEFAULT 'DRAFT';

-- CreateIndex
CREATE INDEX "notes_editorial_status_deleted_at_idx" ON "notes"("editorial_status", "deleted_at");
