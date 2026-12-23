-- CreateEnum
CREATE TYPE "AssetKind" AS ENUM ('IMAGE', 'AUDIO', 'VIDEO');

-- CreateTable
CREATE TABLE "assets" (
    "id" TEXT NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "kind" "AssetKind" NOT NULL,
    "name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "purged_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asset_blobs" (
    "asset_id" TEXT NOT NULL,
    "bytes" BYTEA NOT NULL,

    CONSTRAINT "asset_blobs_pkey" PRIMARY KEY ("asset_id")
);

-- CreateIndex
CREATE INDEX "assets_owner_id_deleted_at_idx" ON "assets"("owner_id", "deleted_at");

-- One Asset per owner and content while its bytes exist; a purged file can be uploaded again (ADR-0011)
CREATE UNIQUE INDEX "assets_owner_id_sha256_unpurged_key" ON "assets"("owner_id", "sha256") WHERE "purged_at" IS NULL;

-- AddForeignKey
ALTER TABLE "assets" ADD CONSTRAINT "assets_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_blobs" ADD CONSTRAINT "asset_blobs_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
