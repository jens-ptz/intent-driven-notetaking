-- Titles and thumbnails of videos on other sites, fetched once at editing time
-- and served from here (ADR-0014). One row per video; no owner.
CREATE TABLE "video_previews" (
    "provider" TEXT NOT NULL,
    "video_id" TEXT NOT NULL,
    "available" BOOLEAN NOT NULL,
    "title" TEXT,
    "thumbnail" BYTEA,
    "thumbnail_mime_type" TEXT,
    "fetched_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "video_previews_pkey" PRIMARY KEY ("provider","video_id")
);
