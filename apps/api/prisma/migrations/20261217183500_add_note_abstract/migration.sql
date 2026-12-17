-- Additive schema migration: optional markdown abstract (max 140 chars enforced at API boundary).
ALTER TABLE "notes" ADD COLUMN "abstract" TEXT;
