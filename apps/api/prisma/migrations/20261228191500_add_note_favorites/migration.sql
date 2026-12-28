CREATE TABLE "note_favorites" (
    "user_id" INTEGER NOT NULL,
    "note_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "note_favorites_pkey" PRIMARY KEY ("user_id","note_id")
);

CREATE INDEX "note_favorites_note_id_idx" ON "note_favorites"("note_id");
CREATE INDEX "note_favorites_created_at_idx" ON "note_favorites"("created_at" DESC);

ALTER TABLE "note_favorites" ADD CONSTRAINT "note_favorites_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "note_favorites" ADD CONSTRAINT "note_favorites_note_id_fkey"
    FOREIGN KEY ("note_id") REFERENCES "notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
