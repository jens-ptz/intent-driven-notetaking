import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Given, Then, When } from '@cucumber/cucumber';
import { ADMIN, createNote, ensureSignedIn, noteId, publishNote } from '../support/actors.js';
import {
  embedCode,
  findAsset,
  generatedFile,
  listAssets,
  sampleBytes,
  uploadAsset,
} from '../support/assets.js';
import { db } from '../support/database.js';

const GENERATED_NAMES = { image: 'generated.png', audio: 'generated.mp3', video: 'generated.mp4' };

function actor(world) {
  return world.lastActor ?? 'Priya';
}

function assertAccepted(world) {
  assert.ok(
    [200, 201].includes(world.lastResponse.status),
    `expected the upload to be accepted, got ${world.lastResponse.status}: ${JSON.stringify(world.lastBody)}`,
  );
}

/** The id of an asset by owner and name, straight from the database: also finds purged ones. */
async function assetRow(world, person, name) {
  const account = await ensureSignedIn(world, person);
  const { rows } = await db().query(
    `SELECT a.id, a.deleted_at, a.purged_at,
            EXISTS (SELECT 1 FROM asset_blobs b WHERE b.asset_id = a.id) AS has_bytes
     FROM assets a JOIN users u ON u.id = a.owner_id
     WHERE u.user_name = $1 AND a.name = $2
     ORDER BY a.created_at`,
    [account.userName, name],
  );
  assert.ok(rows.length > 0, `no asset row named "${name}" for ${person}`);
  return rows[0];
}

// --- uploading --------------------------------------------------------------

When('{word} uploads the sample file {string}', async function (person, file) {
  await uploadAsset(this, person, sampleBytes(file), file);
  assertAccepted(this);
});

When(
  '{word} uploads the sample file {string} under the name {string}',
  async function (person, file, name) {
    await uploadAsset(this, person, sampleBytes(file), file, name);
    assertAccepted(this);
  },
);

When('{word} tries to upload the sample file {string}', async function (person, file) {
  await uploadAsset(this, person, sampleBytes(file), file);
});

When(
  'a visitor with no account tries to upload the sample file {string}',
  async function (file) {
    await this.upload('__visitor__', '/assets', { bytes: sampleBytes(file), filename: file });
  },
);

When(
  '{word} uploads a generated {string} file of {int} bytes',
  async function (person, kind, size) {
    await uploadAsset(this, person, generatedFile(kind, size), GENERATED_NAMES[kind]);
    assertAccepted(this);
  },
);

When(
  '{word} tries to upload a generated {string} file of {int} bytes',
  async function (person, kind, size) {
    await uploadAsset(this, person, generatedFile(kind, size), GENERATED_NAMES[kind]);
  },
);

// A library that is nearly full, without uploading half a gigabyte: one
// metadata row of the given size and no bytes behind it.
Given("{word}'s asset library already holds {int} bytes", async function (person, size) {
  const account = await ensureSignedIn(this, person);
  this.lastActor = person;
  await db().query(
    `INSERT INTO assets (id, owner_id, kind, name, mime_type, size_bytes, sha256, created_at, updated_at)
     SELECT $1, u.id, 'IMAGE', 'filler', 'image/png', $2, 'filler', now(), now()
     FROM users u WHERE u.user_name = $3`,
    [randomUUID(), size, account.userName],
  );
});

Then('the upload is refused because the file type is not allowed', function () {
  assert.equal(this.lastResponse.status, 415, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'ASSET_TYPE_NOT_ALLOWED');
});

Then('the upload is refused as too large for the limit of {int} bytes', function (limit) {
  assert.equal(this.lastResponse.status, 413, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'ASSET_TOO_LARGE');
  assert.equal(this.lastBody.limitBytes, limit);
  assert.ok(this.lastBody.sizeBytes > limit, JSON.stringify(this.lastBody));
});

Then('the upload is refused because her asset library is full', function () {
  assert.equal(this.lastResponse.status, 409, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'ASSET_LIBRARY_FULL');
});

Then('the upload is refused as an unsafe SVG because of {string}', function (reason) {
  assert.equal(this.lastResponse.status, 422, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'ASSET_SVG_REJECTED');
  assert.equal(this.lastBody.reason, reason);
});

// --- reading ----------------------------------------------------------------

Then('her asset library lists {string} as a/an {string}', async function (name, kind) {
  const assets = await listAssets(this, actor(this));
  const match = assets.find((asset) => asset.name === name);
  assert.ok(match, `expected "${name}" in ${JSON.stringify(assets.map((a) => a.name))}`);
  assert.equal(match.kind, kind);
});

Then('her asset library holds {int} asset(s)', async function (count) {
  assert.equal((await listAssets(this, actor(this))).length, count);
});

Then("{word}'s asset library holds {int} asset(s)", async function (person, count) {
  // Naming someone makes them who a following "her" refers to.
  this.lastActor = person;
  assert.equal((await listAssets(this, person)).length, count);
});

Then('her asset library is empty', async function () {
  assert.deepEqual((await listAssets(this, actor(this))).map((asset) => asset.name), []);
});

Then(
  'fetching {string} returns exactly the bytes of the sample file {string} as {string}',
  async function (name, file, mimeType) {
    const person = actor(this);
    const asset = await findAsset(this, person, name);
    const { response, bytes } = await this.download(person, `/assets/${asset.id}/content`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), mimeType);
    assert.ok(bytes.equals(sampleBytes(file)), 'the fetched bytes differ from the sample file');
  },
);

When("{word} tries to fetch {word}'s asset {string}", async function (person, owner, name) {
  const asset = await findAsset(this, owner, name);
  await ensureSignedIn(this, person);
  await this.download(person, `/assets/${asset.id}/content`);
});

When(
  "a visitor with no account tries to fetch {word}'s asset {string}",
  async function (owner, name) {
    const asset = await findAsset(this, owner, name);
    await this.download('__visitor__', `/assets/${asset.id}/content`);
  },
);

Then('{word} is told the asset does not exist', function (_person) {
  assert.equal(this.lastResponse.status, 404);
});

When('{word} fetches bytes {int} to {int} of {string}', async function (person, start, end, name) {
  const asset = await findAsset(this, person, name);
  this.lastRange = { start, end };
  await this.download(person, `/assets/${asset.id}/content`, { Range: `bytes=${start}-${end}` });
});

Then(
  'she receives {int} bytes as partial content matching the sample file {string}',
  function (count, file) {
    const { start, end } = this.lastRange;
    const sample = sampleBytes(file);
    assert.equal(this.lastResponse.status, 206);
    assert.equal(this.lastResponse.headers.get('content-range'), `bytes ${start}-${end}/${sample.length}`);
    assert.equal(this.lastBody.length, count);
    assert.ok(this.lastBody.equals(sample.subarray(start, end + 1)), 'the slice differs from the sample file');
  },
);

Then(
  'fetching {string} answers with headers that forbid scripts and type sniffing',
  async function (name) {
    const person = actor(this);
    const asset = await findAsset(this, person, name);
    const { response } = await this.download(person, `/assets/${asset.id}/content`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    const policy = response.headers.get('content-security-policy') ?? '';
    assert.match(policy, /default-src 'none'/, policy);
    assert.match(policy, /(^|;)\s*sandbox\s*(;|$)/, policy);
    assert.doesNotMatch(policy, /script-src|allow-scripts/, policy);
  },
);

// --- renaming ---------------------------------------------------------------

async function rename(world, person, owner, currentName, newName) {
  const asset = await findAsset(world, owner, currentName);
  await ensureSignedIn(world, person);
  return world.patch(person, `/assets/${asset.id}`, { name: newName });
}

When('{word} renames her asset {string} to {string}', async function (person, current, next) {
  const { response, body } = await rename(this, person, person, current, next);
  assert.equal(response.status, 200, JSON.stringify(body));
});

When('{word} tries to rename her asset {string} to {string}', async function (person, current, next) {
  await rename(this, person, person, current, next);
});

When(
  "{word} tries to rename {word}'s asset {string} to {string}",
  async function (person, owner, current, next) {
    await rename(this, person, owner, current, next);
  },
);

Then('the rename is refused as invalid', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
});

// --- deleting, restoring and the clean-up -----------------------------------

When('{word} deletes her asset {string}', async function (person, name) {
  const asset = await findAsset(this, person, name);
  const { response } = await this.delete(person, `/assets/${asset.id}`);
  assert.equal(response.status, 204, JSON.stringify(this.lastBody));
});

When("{word} tries to delete {word}'s asset {string}", async function (person, owner, name) {
  const asset = await findAsset(this, owner, name);
  await ensureSignedIn(this, person);
  await this.delete(person, `/assets/${asset.id}`);
});

When('{word} restores her asset {string}', async function (person, name) {
  const asset = await findAsset(this, person, name);
  const { response, body } = await this.post(person, `/assets/${asset.id}/restore`);
  assert.equal(response.status, 200, JSON.stringify(body));
});

When('{word} tries to restore her asset {string}', async function (person, name) {
  // No longer listed anywhere, so the id comes from the database.
  const row = await assetRow(this, person, name);
  await this.post(person, `/assets/${row.id}/restore`);
});

Then('the restore is refused because the asset is gone for good', function () {
  assert.equal(this.lastResponse.status, 409, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'ASSET_PURGED');
});

Then('her recently deleted assets list {string}', async function (name) {
  const deleted = await listAssets(this, actor(this), { deleted: true });
  assert.ok(
    deleted.some((asset) => asset.name === name),
    `expected "${name}" in ${JSON.stringify(deleted.map((a) => a.name))}`,
  );
});

Then('her recently deleted assets are empty', async function () {
  const deleted = await listAssets(this, actor(this), { deleted: true });
  assert.deepEqual(deleted.map((asset) => asset.name), []);
});

// Time cannot be fast-forwarded, so the deletion is moved into the past.
Given(
  '{word} uploaded the sample file {string} and deleted it {int} days ago',
  async function (person, file, days) {
    const { body } = await uploadAsset(this, person, sampleBytes(file), file);
    assertAccepted(this);
    const { response } = await this.delete(person, `/assets/${body.id}`);
    assert.equal(response.status, 204);
    await db().query(
      `UPDATE assets SET deleted_at = now() - make_interval(days => $1) WHERE id = $2`,
      [days, body.id],
    );
  },
);

When('the asset clean-up runs', async function () {
  await ensureSignedIn(this, ADMIN);
  const { response, body } = await this.post(ADMIN, '/admin/assets/cleanup');
  assert.equal(response.status, 200, JSON.stringify(body));
});

Then(
  "the bytes of {word}'s asset {string} are removed and its record remains",
  async function (person, name) {
    const row = await assetRow(this, person, name);
    assert.equal(row.has_bytes, false, 'the bytes are still stored');
    assert.ok(row.purged_at, 'the record does not say when its bytes were removed');
  },
);

Then("the bytes of {word}'s asset {string} are still stored", async function (person, name) {
  const row = await assetRow(this, person, name);
  assert.equal(row.has_bytes, true);
  assert.equal(row.purged_at, null);
});

Then('no live asset of {word} remains', async function (person) {
  const account = this.people.get(person);
  const { rows } = await db().query(
    `SELECT count(*)::int AS count FROM assets a JOIN users u ON u.id = a.owner_id
     WHERE u.user_name = $1 AND a.deleted_at IS NULL`,
    [account.userName],
  );
  assert.equal(rows[0].count, 0);
});

// --- assets in notes --------------------------------------------------------

Given(
  '{word} owns a private note titled {string} embedding her/his asset {string}',
  async function (person, title, assetName) {
    await createNote(this, person, title, { text: await embedCode(this, person, assetName) });
  },
);

Given(
  '{word} owns a published note titled {string} embedding her/his asset {string}',
  async function (person, title, assetName) {
    await createNote(this, person, title, { text: await embedCode(this, person, assetName) });
    await publishNote(this, person, title);
  },
);

Given(
  "{word} owns a published note titled {string} embedding {word}'s asset {string}",
  async function (person, title, owner, assetName) {
    await createNote(this, person, title, { text: await embedCode(this, owner, assetName) });
    await publishNote(this, person, title);
  },
);

When("a visitor with no account fetches {word}'s asset {string}", async function (owner, name) {
  const asset = await findAsset(this, owner, name);
  await this.download('__visitor__', `/assets/${asset.id}/content`);
});

When("{word} fetches {word}'s asset {string}", async function (person, owner, name) {
  const asset = await findAsset(this, owner, name);
  await ensureSignedIn(this, person);
  await this.download(person, `/assets/${asset.id}/content`);
});

function assertReceived(world, file, mimeType) {
  assert.equal(world.lastResponse.status, 200);
  assert.equal(world.lastResponse.headers.get('content-type'), mimeType);
  assert.ok(world.lastBody.equals(sampleBytes(file)), 'the fetched bytes differ from the sample file');
}

Then(
  'the visitor receives exactly the bytes of the sample file {string} as {string}',
  function (file, mimeType) {
    assertReceived(this, file, mimeType);
  },
);

Then(
  '{word} receives exactly the bytes of the sample file {string} as {string}',
  function (_person, file, mimeType) {
    assertReceived(this, file, mimeType);
  },
);

Then('the response forbids scripts and type sniffing', function () {
  const { headers } = this.lastResponse;
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  const policy = headers.get('content-security-policy') ?? '';
  assert.match(policy, /default-src 'none'/, policy);
  assert.match(policy, /(^|;)\s*sandbox\s*(;|$)/, policy);
});

Then('the visitor is told the asset does not exist', function () {
  assert.equal(this.lastResponse.status, 404);
});

When('{word} deletes her note {string}', async function (person, title) {
  await ensureSignedIn(this, person);
  const { response } = await this.delete(person, `/notes/${noteId(this, title)}`);
  assert.equal(response.status, 204, JSON.stringify(this.lastBody));
});

When(
  "a visitor with no account asks for the description of {word}'s asset {string}",
  async function (owner, name) {
    const asset = await findAsset(this, owner, name);
    this.description = await this.anonymous('GET', `/assets/${asset.id}`);
  },
);

Then('the description gives the kind {string} and the type {string}', function (kind, mimeType) {
  const { response, body } = this.description;
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.equal(body.kind, kind);
  assert.equal(body.mimeType, mimeType);
});

Then('the description does not contain {string}', function (text) {
  assert.ok(
    !JSON.stringify(this.description.body).includes(text),
    `the description discloses "${text}": ${JSON.stringify(this.description.body)}`,
  );
});

When('{word} tries to delete her asset {string}', async function (person, name) {
  const asset = await findAsset(this, person, name);
  this.lastActor = person;
  await this.delete(person, `/assets/${asset.id}`);
});

Then('the deletion is refused because the asset is used in {string}', function (title) {
  assert.equal(this.lastResponse.status, 409, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'ASSET_IN_USE', JSON.stringify(this.lastBody));
  assert.deepEqual(
    this.lastBody.notes.map((note) => note.title),
    [title],
  );
  assert.ok(this.lastBody.message.includes(title), this.lastBody.message);
});

Then('her asset library reports {string} as used in {int} note(s)', async function (name, count) {
  const asset = await findAsset(this, actor(this), name);
  assert.equal(asset.usedInNotes, count);
});

Then('her asset library marks {string} as carrying a location', async function (name) {
  const asset = await findAsset(this, actor(this), name);
  assert.equal(asset.hasLocation, true);
});

Then('her asset library does not mark {string} as carrying a location', async function (name) {
  const asset = await findAsset(this, actor(this), name);
  assert.equal(asset.hasLocation, false);
});
