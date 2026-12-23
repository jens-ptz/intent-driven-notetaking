import { ERROR_CODES, extractEmbeddedAssetIds } from '@notes/shared';
import { HttpException, HttpStatus } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

type Db = Prisma.TransactionClient;

/** The ids of the Assets whose address appears in a Note's text or abstract. */
export function embeddedAssetIds(note: { text: string; abstract: string | null }): string[] {
  return extractEmbeddedAssetIds(`${note.text}\n${note.abstract ?? ''}`);
}

/**
 * Rewrites which Assets a Note uses (ADR-0013).
 *
 * A Note uses the Assets of its own owner whose address appears in its text or
 * abstract; someone else's Asset is never recorded, so a Note cannot share it.
 * Must run in the same transaction as every change to a Note's text, abstract
 * or owner. A deleted Asset is recorded too: it is not readable while deleted,
 * and is used again the moment it is restored.
 */
export async function syncNoteAssets(db: Db, noteId: number): Promise<void> {
  const note = await db.note.findUnique({
    where: { id: noteId },
    select: {
      text: true,
      abstract: true,
      access: { where: { isOwner: true }, select: { userId: true } },
    },
  });
  await db.noteAsset.deleteMany({ where: { noteId } });
  const ownerId = note?.access[0]?.userId;
  if (!note || ownerId === undefined) {
    return;
  }
  const ids = embeddedAssetIds(note);
  if (ids.length === 0) {
    return;
  }
  const owned = await db.asset.findMany({
    where: { id: { in: ids }, ownerId },
    select: { id: true },
  });
  if (owned.length > 0) {
    await db.noteAsset.createMany({
      data: owned.map((asset) => ({ noteId, assetId: asset.id })),
    });
  }
}

/**
 * Refuses when a Note that is, or is about to be, open to the public would
 * use a picture of its owner whose metadata carries a location. A picture not
 * checked yet counts as carrying one.
 */
export async function assertNoLocation(
  db: Db,
  ownerId: number,
  note: { text: string; abstract: string | null },
): Promise<void> {
  const ids = embeddedAssetIds(note);
  if (ids.length === 0) {
    return;
  }
  const located = await db.asset.findMany({
    where: { id: { in: ids }, ownerId, NOT: { hasLocation: false } },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
  if (located.length === 0) {
    return;
  }
  const names = located.map((asset) => `"${asset.name}"`).join(', ');
  throw new HttpException(
    {
      statusCode: 422,
      code: ERROR_CODES.NOTE_ASSET_HAS_LOCATION,
      message:
        located.length === 1
          ? `The picture ${names} carries a location and cannot be used in a note that is published. Replace it with a copy without location data.`
          : `The pictures ${names} carry a location and cannot be used in a note that is published. Replace them with copies without location data.`,
      assets: located,
    },
    HttpStatus.UNPROCESSABLE_ENTITY,
  );
}
