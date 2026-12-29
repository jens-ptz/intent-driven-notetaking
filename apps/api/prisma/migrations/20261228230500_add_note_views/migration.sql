CREATE TABLE "note_views" (
    "user_id" INTEGER NOT NULL,
    "note_id" INTEGER NOT NULL,
    "viewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "note_views_pkey" PRIMARY KEY ("user_id","note_id")
);

CREATE INDEX "note_views_user_id_viewed_at_idx" ON "note_views"("user_id", "viewed_at" DESC);
CREATE INDEX "note_views_note_id_idx" ON "note_views"("note_id");

ALTER TABLE "note_views" ADD CONSTRAINT "note_views_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "note_views" ADD CONSTRAINT "note_views_note_id_fkey"
    FOREIGN KEY ("note_id") REFERENCES "notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
