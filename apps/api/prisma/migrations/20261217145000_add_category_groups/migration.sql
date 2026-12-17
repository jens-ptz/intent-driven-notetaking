-- CreateEnum
CREATE TYPE "CategoryGroup" AS ENUM ('SUBJECTS', 'REGIONS', 'PERIODS');

-- AlterTable
ALTER TABLE "categories"
    ADD COLUMN "group" "CategoryGroup" NOT NULL DEFAULT 'SUBJECTS',
    ADD COLUMN "sort_order" INTEGER NOT NULL DEFAULT 0;

-- Backfill the 22 curated philosophy categories into Regions and chronological Periods.
-- Subjects already default to SUBJECTS with sort_order = 0.
UPDATE "categories"
SET "group" = 'REGIONS', "sort_order" = 0
WHERE "deleted_at" IS NULL
  AND "slug" IN (
    'african-philosophy',
    'buddhist-philosophy',
    'chinese-philosophy',
    'indian-philosophy',
    'islamic-philosophy',
    'japanese-philosophy'
  );

UPDATE "categories" SET "group" = 'PERIODS', "sort_order" = 1 WHERE "deleted_at" IS NULL AND "slug" = 'ancient-philosophy';
UPDATE "categories" SET "group" = 'PERIODS', "sort_order" = 2 WHERE "deleted_at" IS NULL AND "slug" = 'medieval-philosophy';
UPDATE "categories" SET "group" = 'PERIODS', "sort_order" = 3 WHERE "deleted_at" IS NULL AND "slug" = 'renaissance-philosophy';
UPDATE "categories" SET "group" = 'PERIODS', "sort_order" = 4 WHERE "deleted_at" IS NULL AND "slug" = 'early-modern-philosophy';
UPDATE "categories" SET "group" = 'PERIODS', "sort_order" = 5 WHERE "deleted_at" IS NULL AND "slug" = '19th-century-philosophy';
UPDATE "categories" SET "group" = 'PERIODS', "sort_order" = 6 WHERE "deleted_at" IS NULL AND "slug" = 'contemporary-philosophy';
