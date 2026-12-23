import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ensureSignedIn } from './actors.js';

const FIXTURES = fileURLToPath(new URL('../fixtures/assets/', import.meta.url));

export function samplePath(name) {
  return `${FIXTURES}${name}`;
}

export function sampleBytes(name) {
  return readFileSync(samplePath(name));
}

// The leading bytes that make a file recognisable as each kind.
const SIGNATURES = {
  image: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), // PNG
  audio: Buffer.from('ID3\x04\x00\x00\x00\x00\x00\x00', 'latin1'), // MP3 with an ID3 tag
  video: Buffer.concat([
    Buffer.from([0, 0, 0, 0x18]),
    Buffer.from('ftypisom', 'latin1'),
    Buffer.from([0, 0, 2, 0]),
    Buffer.from('isomiso2', 'latin1'),
  ]), // MP4
};

/** A file of exactly `size` bytes that is recognised as `kind`. Its content is not playable. */
export function generatedFile(kind, size) {
  const signature = SIGNATURES[kind];
  assert.ok(signature, `cannot generate a "${kind}" file`);
  const bytes = Buffer.alloc(size);
  signature.copy(bytes);
  return bytes;
}

export async function uploadAsset(world, person, bytes, filename, name) {
  await ensureSignedIn(world, person);
  world.lastActor = person;
  return world.upload(person, '/assets', {
    bytes,
    filename,
    fields: name === undefined ? {} : { name },
  });
}

export async function listAssets(world, person, { deleted = false } = {}) {
  await ensureSignedIn(world, person);
  const { response, body } = await world.get(person, `/assets${deleted ? '?deleted=true' : ''}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  return body.items ?? [];
}

/** An asset in `person`'s library or recently deleted list, by name. */
export async function findAsset(world, person, name) {
  const live = await listAssets(world, person);
  const deleted = await listAssets(world, person, { deleted: true });
  const match = [...live, ...deleted].find((asset) => asset.name === name);
  assert.ok(
    match,
    `no asset named "${name}" for ${person} among ${JSON.stringify([...live, ...deleted].map((a) => a.name))}`,
  );
  return match;
}

/** The image form an author writes into a note to embed an asset of `owner`. */
export async function embedCode(world, owner, assetName, label = assetName) {
  const asset = await findAsset(world, owner, assetName);
  return `![${label}](/api/v1/assets/${asset.id}/content)`;
}
