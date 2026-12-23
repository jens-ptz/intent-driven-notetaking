import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { ADMIN, createNote, ensureSignedIn, noteId, publicFeed, publishNote } from '../support/actors.js';
import { embedCode } from '../support/assets.js';
import { db } from '../support/database.js';

async function requestPublication(world, person, title) {
  await ensureSignedIn(world, person);
  return world.post(person, `/notes/${noteId(world, title)}/publication-request`);
}

function lastTitle(world) {
  return [...world.notes.keys()].slice(-1)[0];
}

// --- requesting -------------------------------------------------------------

Given("{word}'s note {string} is pending publication", async function (person, title) {
  await createNote(this, person, title);
  const { response } = await requestPublication(this, person, title);
  assert.equal(response.status, 200, JSON.stringify(this.lastBody));
});

When('{word} requests publication of that note', async function (person) {
  this.lastActor = person;
  await requestPublication(this, person, lastTitle(this));
});

When('{word} tries to request publication of that note', async function (person) {
  await requestPublication(this, person, lastTitle(this));
});

When('{word} requests publication of that note again', async function (person) {
  await requestPublication(this, person, lastTitle(this));
});

Then('the note is pending publication', async function () {
  const person = this.lastActor ?? 'Priya';
  const { body } = await this.get(person, `/notes/${noteId(this, lastTitle(this))}`);
  assert.equal(body.publicationState, 'PENDING', JSON.stringify(body));
});

Then('the note is still pending publication', async function () {
  await ensureSignedIn(this, ADMIN);
  const { body } = await this.get(ADMIN, `/admin/notes/${noteId(this, lastTitle(this))}`);
  assert.equal(body.publicationState, 'PENDING');
});

Then('the request is refused', function () {
  assert.ok(
    [400, 403, 404].includes(this.lastResponse.status),
    `expected a refusal, got ${this.lastResponse.status}`,
  );
});

Then('the request is refused as redundant', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'ALREADY_REQUESTED', JSON.stringify(this.lastBody));
});

Then('the note is still private', async function () {
  await ensureSignedIn(this, ADMIN);
  const { body } = await this.get(ADMIN, `/admin/notes/${noteId(this, lastTitle(this))}`);
  assert.equal(body.publicationState, 'PRIVATE');
});

// --- deciding ---------------------------------------------------------------

When('{word} approves that note', async function (person) {
  await ensureSignedIn(this, person);
  await this.post(person, `/admin/notes/${noteId(this, lastTitle(this))}/approve`);
});

When('{word} tries to approve that note', async function (person) {
  await ensureSignedIn(this, person);
  await this.post(person, `/admin/notes/${noteId(this, lastTitle(this))}/approve`);
});

When('{word} rejects that note with the reason {string}', async function (person, reason) {
  await ensureSignedIn(this, person);
  await this.post(person, `/admin/notes/${noteId(this, lastTitle(this))}/reject`, { reason });
});

Then('the note is published', async function () {
  await ensureSignedIn(this, ADMIN);
  const { body } = await this.get(ADMIN, `/admin/notes/${noteId(this, lastTitle(this))}`);
  assert.equal(body.publicationState, 'PUBLISHED');
});

Then('{string} is listed on the public feed', async function (title) {
  const titles = (await publicFeed(this)).map((note) => note.title);
  assert.ok(titles.includes(title), `expected ${title} on the feed, saw ${JSON.stringify(titles)}`);
});

Then('{string} is listed on the public feed again', async function (title) {
  const titles = (await publicFeed(this)).map((note) => note.title);
  assert.ok(titles.includes(title), `expected ${title} back on the feed`);
});

Then('the note is private again', async function () {
  await ensureSignedIn(this, ADMIN);
  const { body } = await this.get(ADMIN, `/admin/notes/${noteId(this, lastTitle(this))}`);
  assert.equal(body.publicationState, 'PRIVATE');
});

Then('{word} can read the rejection reason {string}', async function (person, reason) {
  const { body } = await this.get(person, `/notes/${noteId(this, lastTitle(this))}`);
  assert.equal(body.rejectionReason, reason, JSON.stringify(body));
});

Then('the attempt is refused', function () {
  assert.ok(
    [400, 403, 404].includes(this.lastResponse.status),
    `expected a refusal, got ${this.lastResponse.status}`,
  );
});

// --- editing a published note ----------------------------------------------

Given(
  "{word}'s published note {string} went back to pending after she edited it",
  async function (person, title) {
    await createNote(this, person, title);
    await publishNote(this, person, title);
    const { response } = await this.patch(person, `/notes/${noteId(this, title)}`, {
      text: 'a different article entirely',
    });
    assert.equal(response.status, 200, JSON.stringify(this.lastBody));
  },
);

// --- withdrawing ------------------------------------------------------------

When('{word} withdraws it from publication', async function (person) {
  this.lastActor = person;
  await this.delete(person, `/notes/${noteId(this, lastTitle(this))}/publication`);
});

When('{word} withdraws that note from publication', async function (person) {
  await ensureSignedIn(this, person);
  await this.delete(person, `/notes/${noteId(this, lastTitle(this))}/publication`);
});

Then("it is still in {word}'s note list", async function (person) {
  const { body } = await this.get(person, '/notes');
  const titles = body.items.map((note) => note.title);
  assert.ok(titles.includes(lastTitle(this)), `expected the note still listed for ${person}`);
});

// --- the anonymous feed -----------------------------------------------------

When('a visitor browses the public feed', async function () {
  this.listed = await publicFeed(this);
});

When('a visitor with no account browses the public feed', async function () {
  this.listed = await publicFeed(this);
});

Then('{string} is not listed', function (title) {
  const titles = this.listed.map((note) => note.title);
  assert.ok(!titles.includes(title), `did not expect ${title}, saw ${JSON.stringify(titles)}`);
});

Then('{string} is listed', function (title) {
  const titles = this.listed.map((note) => note.title);
  assert.ok(titles.includes(title), `expected ${title}, saw ${JSON.stringify(titles)}`);
});

When('a visitor with no account opens {string}', async function (title) {
  await this.anonymous('GET', `/public/notes/${noteId(this, title)}`);
});

When('a visitor with no account tries to open {string}', async function (title) {
  await this.anonymous('GET', `/public/notes/${noteId(this, title)}`);
});

Then('the visitor sees its title, text and tags', function () {
  assert.equal(this.lastResponse.status, 200, JSON.stringify(this.lastBody));
  assert.ok(typeof this.lastBody.title === 'string');
  assert.ok(typeof this.lastBody.text === 'string');
  assert.ok(Array.isArray(this.lastBody.tags));
});

Then('the feed entry for {string} carries the abstract {string}', function (title, abstract) {
  const entry = this.listed.find((note) => note.title === title);
  assert.ok(entry, `expected ${title} in ${JSON.stringify(this.listed)}`);
  assert.equal(entry.abstract, abstract, JSON.stringify(entry));
});

Then('the feed entry for {string} carries an updated timestamp', function (title) {
  const entry = this.listed.find((note) => note.title === title);
  assert.ok(entry, `expected ${title} in ${JSON.stringify(this.listed)}`);
  assert.ok(
    typeof entry.updatedAt === 'string' && !Number.isNaN(Date.parse(entry.updatedAt)),
    `expected ISO updatedAt timestamp, got ${JSON.stringify(entry.updatedAt)}`,
  );
});

Then('the visitor sees the abstract {string}', function (abstract) {
  assert.equal(this.lastResponse.status, 200, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.abstract, abstract, JSON.stringify(this.lastBody));
});

Then('the visitor is told the note does not exist', function () {
  assert.equal(this.lastResponse.status, 404, JSON.stringify(this.lastBody));
});

// --- bans hiding published notes -------------------------------------------

When("{word} bans {word}'s account", async function (admin, target) {
  await ensureSignedIn(this, admin);
  const account = this.people.get(target);
  await this.post(admin, `/admin/users/${account.id}/ban`);
});

When("{word} unbans {word}'s account", async function (admin, target) {
  await ensureSignedIn(this, admin);
  const account = this.people.get(target);
  await this.delete(admin, `/admin/users/${account.id}/ban`);
});

Given(
  '{word} is banned and owns a published note titled {string}',
  async function (person, title) {
    await createNote(this, person, title);
    await publishNote(this, person, title);
    await ensureSignedIn(this, ADMIN);
    const account = this.people.get(person);
    const { response } = await this.post(ADMIN, `/admin/users/${account.id}/ban`);
    assert.equal(response.status, 204, JSON.stringify(this.lastBody));
  },
);

// --- one owner's published notes -------------------------------------------

/** The user name a scenario's person registered with, or the literal name given. */
function userNameOf(world, person) {
  return world.people.get(person)?.userName ?? person.toLowerCase();
}

async function listOwnerNotes(world, userName) {
  const { body } = await world.anonymous('GET', `/public/owners/${encodeURIComponent(userName)}/notes`);
  world.ownerListing = body;
  world.listedOwner = userName;
  world.listed = body?.items ?? [];
}

When('a visitor with no account lists the published notes of {word}', async function (person) {
  await listOwnerNotes(this, userNameOf(this, person));
  assert.equal(this.lastResponse.status, 200, JSON.stringify(this.lastBody));
});

When(
  'a visitor with no account tries to list the published notes of {word}',
  async function (person) {
    await listOwnerNotes(this, userNameOf(this, person));
  },
);

When(
  'a visitor with no account tries to list the published notes of the user name {string}',
  async function (userName) {
    await listOwnerNotes(this, userName);
  },
);

Given('no account uses the user name {string}', async function (userName) {
  const { rows } = await db().query('SELECT count(*)::int AS count FROM users WHERE user_name = $1', [
    userName,
  ]);
  assert.equal(rows[0].count, 0, `an account already uses ${userName}`);
});

Then('the listing names its owner by user name', function () {
  assert.ok(this.listed.length > 0, 'expected at least one listed note');
  for (const note of this.listed) {
    assert.equal(note.ownerUserName, this.listedOwner, JSON.stringify(note));
  }
});

Then("the listing reveals no other detail of the owner's account", function () {
  const forbiddenKeys = ['ownerId', 'firstName', 'lastName', 'email', 'roles', 'owner'];
  const seen = [];
  (function walk(value) {
    if (Array.isArray(value)) {
      value.forEach(walk);
    } else if (value && typeof value === 'object') {
      for (const [key, inner] of Object.entries(value)) {
        seen.push(key);
        walk(inner);
      }
    }
  })(this.ownerListing);
  const leaked = seen.filter((key) => forbiddenKeys.includes(key));
  assert.deepEqual(leaked, [], `the listing exposes ${leaked.join(', ')}`);

  const account = [...this.people.values()].find((person) => person.userName === this.listedOwner);
  const serialized = JSON.stringify(this.ownerListing);
  for (const detail of [account.email, account.lastName]) {
    assert.ok(!serialized.includes(detail), `the listing reveals ${detail}`);
  }
});

Then('the visitor is told no such owner exists', async function () {
  assert.equal(this.lastResponse.status, 404, JSON.stringify(this.lastBody));
  // Indistinguishable from a user name nobody has ever held.
  const answer = this.lastBody;
  const { response, body } = await this.anonymous(
    'GET',
    '/public/owners/no-such-owner-anywhere/notes',
  );
  assert.equal(response.status, 404);
  assert.deepEqual(answer, body, 'a hidden owner must look exactly like an unknown user name');
});

// --- pictures carrying a location -------------------------------------------

function assertLocationRefusal(world, assetName) {
  assert.equal(world.lastResponse.status, 422, JSON.stringify(world.lastBody));
  assert.equal(world.lastBody.code, 'NOTE_ASSET_HAS_LOCATION', JSON.stringify(world.lastBody));
  assert.deepEqual(
    world.lastBody.assets.map((asset) => asset.name),
    [assetName],
  );
  assert.ok(world.lastBody.message.includes(assetName), world.lastBody.message);
}

Then('the request is refused because {string} carries a location', function (assetName) {
  assertLocationRefusal(this, assetName);
});

Then('the change is refused because {string} carries a location', function (assetName) {
  assertLocationRefusal(this, assetName);
});

When(
  '{word} changes the text of {string} to embed her asset {string}',
  async function (person, title, assetName) {
    await ensureSignedIn(this, person);
    this.lastActor = person;
    const text = await embedCode(this, person, assetName);
    const { response, body } = await this.patch(person, `/notes/${noteId(this, title)}`, { text });
    assert.equal(response.status, 200, `updating "${title}" failed: ${JSON.stringify(body)}`);
  },
);

When(
  '{word} tries to change the text of {string} to embed her asset {string}',
  async function (person, title, assetName) {
    await ensureSignedIn(this, person);
    const text = await embedCode(this, person, assetName);
    await this.patch(person, `/notes/${noteId(this, title)}`, { text });
  },
);

Then('{string} is still on the public feed', async function (title) {
  const titles = (await publicFeed(this)).map((note) => note.title);
  assert.ok(titles.includes(title), `"${title}" is not on the public feed: ${JSON.stringify(titles)}`);
});

When(
  '{word} creates a note titled {string} embedding her asset {string}',
  async function (person, title, assetName) {
    this.lastActor = person;
    await createNote(this, person, title, { text: await embedCode(this, person, assetName) });
  },
);
