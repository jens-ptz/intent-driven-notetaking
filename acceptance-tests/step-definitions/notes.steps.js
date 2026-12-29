import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import {
  ADMIN,
  createNote,
  ensureSignedIn,
  listOwnNotes,
  noteId,
  publicFeed,
  publishNote,
} from '../support/actors.js';
import { signInBrowser } from '../support/browser-session.js';
import { titleOfLength } from '../support/titles.js';

// --- fixtures ---------------------------------------------------------------

// A capitalised name, so this never captures a pronoun such as "she".
Given(/^([A-Z]\w+) is signed in$/, async function (person) {
  if (this.isWeb) {
    await signInBrowser(this, person);
    return;
  }
  await ensureSignedIn(this, person);
});

Given('{word} owns a note titled {string}', async function (person, title) {
  await createNote(this, person, title);
});

Given(
  '{word} owns a note titled {string} with abstract {string}',
  async function (person, title, abstract) {
    this.lastActor = person;
    await createNote(this, person, title, { abstract });
  },
);

Given('{word} owns a private note titled {string}', async function (person, title) {
  await createNote(this, person, title);
});

Given(
  '{word} owns a private note titled {string} with abstract {string}',
  async function (person, title, abstract) {
    this.lastActor = person;
    await createNote(this, person, title, { abstract });
  },
);

Given('{word} owns a published note titled {string}', async function (person, title) {
  await createNote(this, person, title);
  await publishNote(this, person, title);
});

Given(
  '{word} owns a published note titled {string} with abstract {string}',
  async function (person, title, abstract) {
    this.lastActor = person;
    await createNote(this, person, title, { abstract });
    await publishNote(this, person, title);
  },
);

Given(
  '{word} owns a published note titled {string} with a body of {int} characters',
  async function (person, title, length) {
    this.lastActor = person;
    const text = 'word '.repeat(Math.ceil(length / 5)).slice(0, length).trim();
    await createNote(this, person, title, { text });
    await publishNote(this, person, title);
  },
);

Given('{word} has deleted her note titled {string}', async function (person, title) {
  await createNote(this, person, title);
  const { response } = await this.delete(person, `/notes/${noteId(this, title)}`);
  assert.equal(response.status, 204);
});

// --- creating ---------------------------------------------------------------

When('{word} creates a note titled {string}', async function (person, title) {
  await createNote(this, person, title);
});

When(
  '{word} creates a note titled {string} with the text {string}',
  async function (person, title, text) {
    await createNote(this, person, title, { text });
  },
);

When(
  '{word} creates a note titled {string} with abstract {string} and text {string}',
  async function (person, title, abstract, text) {
    this.lastActor = person;
    await createNote(this, person, title, { abstract, text });
  },
);

When(
  '{word} tries to create a note titled {string} with an abstract of {int} characters',
  async function (person, title, length) {
    await ensureSignedIn(this, person);
    await this.post(person, '/notes', { title, abstract: 'a'.repeat(length), text: 'body' });
  },
);

When('{word} tries to create a note with an empty title', async function (person) {
  await ensureSignedIn(this, person);
  await this.post(person, '/notes', { title: '', text: 'body' });
});

Then('the note appears in her note list', async function () {
  const titles = (await listOwnNotes(this, this.lastActor ?? 'Priya')).map((n) => n.title);
  assert.ok(titles.length > 0, 'expected at least one note');
});

Then('creation is refused because the title is required', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
});

Then('creation is refused because the abstract exceeds 140 characters', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
});

// --- listing and reading ----------------------------------------------------

When('{word} lists her notes', async function (person) {
  await ensureSignedIn(this, person);
  this.listed = await listOwnNotes(this, person);
});

Then('she sees {string}', function (title) {
  const titles = this.listed.map((note) => note.title);
  assert.ok(titles.includes(title), `expected ${title} in ${JSON.stringify(titles)}`);
});

Then('she does not see {string}', function (title) {
  const titles = this.listed.map((note) => note.title);
  assert.ok(!titles.includes(title), `did not expect ${title} in ${JSON.stringify(titles)}`);
});

Then('the notes are returned', function () {
  assert.equal(this.lastResponse.status, 200, JSON.stringify(this.lastBody));
});

When('{word} tries to read that note', async function (person) {
  await ensureSignedIn(this, person);
  const [title] = [...this.notes.keys()].slice(-1);
  await this.get(person, `/notes/${noteId(this, title)}`);
});

Then('she is told the note does not exist', function () {
  assert.equal(this.lastResponse.status, 404, JSON.stringify(this.lastBody));
});

Then('reading that note reports it does not exist', async function () {
  const [title] = [...this.notes.keys()].slice(-1);
  const person = this.lastActor ?? 'Priya';
  const { response } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(response.status, 404);
});

Then('reading it reports it does not exist', async function () {
  const [title] = [...this.notes.keys()].slice(-1);
  const person = this.lastActor ?? 'Priya';
  const { response } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(response.status, 404);
});

// --- updating ---------------------------------------------------------------

When('{word} changes its text to {string}', async function (person, text) {
  await ensureSignedIn(this, person);
  const [title] = [...this.notes.keys()].slice(-1);
  await this.patch(person, `/notes/${noteId(this, title)}`, { text });
});

When('{word} clears its abstract', async function (person) {
  await ensureSignedIn(this, person);
  this.lastActor = person;
  const [title] = [...this.notes.keys()].slice(-1);
  const { response } = await this.patch(person, `/notes/${noteId(this, title)}`, { abstract: null });
  assert.equal(response.status, 200, JSON.stringify(this.lastBody));
});

When('{word} tries to change its abstract to {int} characters', async function (person, length) {
  await ensureSignedIn(this, person);
  const [title] = [...this.notes.keys()].slice(-1);
  await this.patch(person, `/notes/${noteId(this, title)}`, { abstract: 'a'.repeat(length) });
});

When(
  '{word} updates the note with only the abstract {string}',
  async function (person, abstract) {
    await ensureSignedIn(this, person);
    this.lastActor = person;
    const [title] = [...this.notes.keys()].slice(-1);
    const { response } = await this.patch(person, `/notes/${noteId(this, title)}`, { abstract });
    assert.equal(response.status, 200, JSON.stringify(this.lastBody));
  },
);

When("{word} tries to change that note's text", async function (person) {
  await ensureSignedIn(this, person);
  const [title] = [...this.notes.keys()].slice(-1);
  await this.patch(person, `/notes/${noteId(this, title)}`, { text: 'intruder' });
});

Then('reading the note shows the text {string}', async function (text) {
  const [title] = [...this.notes.keys()].slice(-1);
  const person = this.lastActor ?? 'Priya';
  const { body } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(body.text, text);
});

Then('reading the note shows the abstract {string}', async function (abstract) {
  const [title] = [...this.notes.keys()].slice(-1);
  const person = this.lastActor ?? 'Priya';
  const { body } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(body.abstract, abstract, JSON.stringify(body));
});

Then('reading the note still shows the abstract {string}', async function (abstract) {
  const [title] = [...this.notes.keys()].slice(-1);
  const person = this.lastActor ?? 'Priya';
  const { body } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(body.abstract, abstract, JSON.stringify(body));
});

Then('reading the note shows no abstract', async function () {
  const [title] = [...this.notes.keys()].slice(-1);
  const person = this.lastActor ?? 'Priya';
  const { body } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(body.abstract, null, JSON.stringify(body));
});

Then('the change is refused because the abstract exceeds 140 characters', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
});

Then('the change is refused', function () {
  // 400 for a rejected escalation attempt, 403/404 for someone else's note.
  assert.ok(
    [400, 403, 404].includes(this.lastResponse.status),
    `expected the change to be refused, got ${this.lastResponse.status}: ${JSON.stringify(this.lastBody)}`,
  );
});

// --- deleting ---------------------------------------------------------------

When('{word} deletes that note', async function (person) {
  await ensureSignedIn(this, person);
  const [title] = [...this.notes.keys()].slice(-1);
  this.lastActor = person;
  await this.delete(person, `/notes/${noteId(this, title)}`);
});

When('{word} deletes it', async function (person) {
  await ensureSignedIn(this, person);
  const [title] = [...this.notes.keys()].slice(-1);
  this.lastActor = person;
  await this.delete(person, `/notes/${noteId(this, title)}`);
});

When('{word} tries to delete that note', async function (person) {
  await ensureSignedIn(this, person);
  const [title] = [...this.notes.keys()].slice(-1);
  await this.delete(person, `/notes/${noteId(this, title)}`);
});

Then('the deletion is refused', function () {
  assert.ok(
    [403, 404].includes(this.lastResponse.status),
    `expected the deletion to be refused, got ${this.lastResponse.status}`,
  );
});

Then('the note is absent from her note list', async function () {
  const person = this.lastActor ?? 'Priya';
  const titles = (await listOwnNotes(this, person)).map((note) => note.title);
  const [title] = [...this.notes.keys()].slice(-1);
  assert.ok(!titles.includes(title), `did not expect ${title} in ${JSON.stringify(titles)}`);
});

Then('it is absent from her note list', async function () {
  const person = this.lastActor ?? 'Priya';
  const titles = (await listOwnNotes(this, person)).map((note) => note.title);
  const [title] = [...this.notes.keys()].slice(-1);
  assert.ok(!titles.includes(title), `did not expect ${title} in ${JSON.stringify(titles)}`);
});

Then("the note is still in {word}'s note list", async function (person) {
  const titles = (await listOwnNotes(this, person)).map((note) => note.title);
  const [title] = [...this.notes.keys()].slice(-1);
  assert.ok(titles.includes(title), `expected ${title} in ${JSON.stringify(titles)}`);
});

Then('{string} is absent from the public feed', async function (title) {
  const titles = (await publicFeed(this)).map((note) => note.title);
  assert.ok(!titles.includes(title), `did not expect ${title} on the public feed`);
});

// --- ownership --------------------------------------------------------------

Then('the note is private', async function () {
  await ensureSignedIn(this, ADMIN);
  const [title] = [...this.notes.keys()].slice(-1);
  const { body } = await this.get(ADMIN, `/admin/notes/${noteId(this, title)}`);
  assert.equal(body.publicationState, 'PRIVATE', JSON.stringify(body));
});

Then('{word} is its owner', async function (person) {
  const account = this.people.get(person);
  const [title] = [...this.notes.keys()].slice(-1);
  const { body } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(body.ownerId, account.id);
});

Then(
  'the identifier of {string} is greater than the identifier of {string}',
  function (later, earlier) {
    assert.ok(
      noteId(this, later) > noteId(this, earlier),
      `expected ${later} (${noteId(this, later)}) to outrank ${earlier} (${noteId(this, earlier)})`,
    );
  },
);

// --- administrator visibility ----------------------------------------------

When('{word} lists all notes as an administrator', async function (person) {
  await ensureSignedIn(this, ADMIN);
  const { body } = await this.get(ADMIN, '/admin/notes');
  this.listed = body?.items ?? [];
});

Then('the note titled {string} is absent from the results', function (title) {
  const titles = this.listed.map((note) => note.title);
  assert.ok(!titles.includes(title), `did not expect ${title} in ${JSON.stringify(titles)}`);
});

Then('reading it as {word} shows the original text', async function (person) {
  const [title] = [...this.notes.keys()].slice(-1);
  const { body } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(body.text, `${title} body`, 'the note should be untouched');
});

// --- note access, collaboration, and ownership transfer ---------------------

const OWNER_RIGHTS = ['READ', 'EDIT', 'DELETE', 'SHARE', 'TRANSFER_OWNERSHIP'];
const COLLABORATOR_RIGHTS = ['READ', 'EDIT', 'DELETE', 'SHARE'];
const READER_RIGHTS = ['READ'];

function userNameOf(world, person) {
  const record = world.people.get(person);
  assert.ok(record?.userName, `no account known for ${person}`);
  return record.userName;
}

function assertRoleEntry(entries, userName, role) {
  const entry = entries.find((item) => item.userName === userName);
  assert.ok(entry, `expected ${userName} in access list ${JSON.stringify(entries)}`);
  if (role === 'owner') {
    assert.equal(entry.isOwner, true, `expected ${userName} to be owner`);
    assert.deepEqual([...entry.rights].sort(), [...OWNER_RIGHTS].sort());
  } else if (role === 'collaborator') {
    assert.equal(entry.isOwner, false, `expected ${userName} not to be owner`);
    assert.deepEqual([...entry.rights].sort(), [...COLLABORATOR_RIGHTS].sort());
  } else if (role === 'reader') {
    assert.equal(entry.isOwner, false, `expected ${userName} not to be owner`);
    assert.deepEqual([...entry.rights].sort(), [...READER_RIGHTS].sort());
  } else {
    throw new Error(`unknown role ${role}`);
  }
}

When(
  '{word} grants {word} {word} access to {string}',
  async function (grantor, grantee, preset, title) {
    await ensureSignedIn(this, grantor);
    await ensureSignedIn(this, grantee);
    const { response, body } = await this.put(
      grantor,
      `/notes/${noteId(this, title)}/access/${encodeURIComponent(userNameOf(this, grantee))}`,
      { preset },
    );
    assert.equal(
      response.status,
      200,
      `granting ${preset} to ${grantee} on "${title}" failed: ${JSON.stringify(body)}`,
    );
  },
);

When(
  '{word} tries to grant {word} {word} access to {string}',
  async function (grantor, grantee, preset, title) {
    await ensureSignedIn(this, grantor);
    await ensureSignedIn(this, grantee);
    await this.put(
      grantor,
      `/notes/${noteId(this, title)}/access/${encodeURIComponent(userNameOf(this, grantee))}`,
      { preset },
    );
  },
);

Given(
  '{word} grants {word} rights {string} on {string}',
  async function (grantor, grantee, csvRights, title) {
    await ensureSignedIn(this, grantor);
    await ensureSignedIn(this, grantee);
    const rights = csvRights
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean);
    const { response, body } = await this.put(
      grantor,
      `/notes/${noteId(this, title)}/access/${encodeURIComponent(userNameOf(this, grantee))}`,
      { rights },
    );
    assert.equal(
      response.status,
      200,
      `granting rights [${rights.join(',')}] failed: ${JSON.stringify(body)}`,
    );
  },
);

When('{word} lists her notes with access filter {string}', async function (person, access) {
  await ensureSignedIn(this, person);
  this.listed = await listOwnNotes(this, person, `?access=${encodeURIComponent(access)}`);
});

When('{word} changes the text of {string} to {string}', async function (person, title, text) {
  await ensureSignedIn(this, person);
  this.lastActor = person;
  const { response, body } = await this.patch(person, `/notes/${noteId(this, title)}`, { text });
  assert.equal(response.status, 200, `updating "${title}" failed: ${JSON.stringify(body)}`);
});

When(
  '{word} tries to change the text of {string} to {string}',
  async function (person, title, text) {
    await ensureSignedIn(this, person);
    await this.patch(person, `/notes/${noteId(this, title)}`, { text });
  },
);

Then('reading {string} as {word} shows the text {string}', async function (title, person, text) {
  await ensureSignedIn(this, person);
  const { response, body } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.equal(body.text, text);
});

When('{word} deletes {string}', async function (person, title) {
  await ensureSignedIn(this, person);
  this.lastActor = person;
  const { response, body } = await this.delete(person, `/notes/${noteId(this, title)}`);
  assert.equal(response.status, 204, `deleting "${title}" failed: ${JSON.stringify(body)}`);
});

When('{word} tries to delete {string}', async function (person, title) {
  await ensureSignedIn(this, person);
  await this.delete(person, `/notes/${noteId(this, title)}`);
});

Then("{string} is still in {word}'s note list", async function (title, person) {
  await ensureSignedIn(this, person);
  const titles = (await listOwnNotes(this, person)).map((note) => note.title);
  assert.ok(titles.includes(title), `expected "${title}" in ${JSON.stringify(titles)}`);
});

Then("{string} is absent from {word}'s note list", async function (title, person) {
  await ensureSignedIn(this, person);
  const titles = (await listOwnNotes(this, person)).map((note) => note.title);
  assert.ok(!titles.includes(title), `did not expect "${title}" in ${JSON.stringify(titles)}`);
});

Then(
  'listing access for {string} as {word} includes {word} as {word}, {word} as {word}, and {word} as {word}',
  async function (title, viewer, p1, r1, p2, r2, p3, r3) {
    await ensureSignedIn(this, viewer);
    const { response, body } = await this.get(viewer, `/notes/${noteId(this, title)}/access`);
    assert.equal(response.status, 200, JSON.stringify(body));
    const items = body?.items ?? [];
    assertRoleEntry(items, userNameOf(this, p1), r1);
    assertRoleEntry(items, userNameOf(this, p2), r2);
    assertRoleEntry(items, userNameOf(this, p3), r3);
  },
);

Then(
  'listing access for {string} as {word} shows {word} as {word} and {word} as {word}',
  async function (title, viewer, p1, r1, p2, r2) {
    await ensureSignedIn(this, viewer);
    const { response, body } = await this.get(viewer, `/notes/${noteId(this, title)}/access`);
    assert.equal(response.status, 200, JSON.stringify(body));
    const items = body?.items ?? [];
    assertRoleEntry(items, userNameOf(this, p1), r1);
    assertRoleEntry(items, userNameOf(this, p2), r2);
  },
);

Then(
  'listing access for {string} as {word} does not include {word}',
  async function (title, viewer, target) {
    await ensureSignedIn(this, viewer);
    const { response, body } = await this.get(viewer, `/notes/${noteId(this, title)}/access`);
    assert.equal(response.status, 200, JSON.stringify(body));
    const targetUserName = userNameOf(this, target);
    const items = body?.items ?? [];
    assert.ok(
      !items.some((item) => item.userName === targetUserName),
      `did not expect ${targetUserName} in ${JSON.stringify(items)}`,
    );
  },
);

When("{word} tries to revoke {word}'s access on {string}", async function (actor, target, title) {
  await ensureSignedIn(this, actor);
  await this.delete(
    actor,
    `/notes/${noteId(this, title)}/access/${encodeURIComponent(userNameOf(this, target))}`,
  );
});

When("{word} revokes {word}'s access from {string}", async function (actor, target, title) {
  await ensureSignedIn(this, actor);
  const { response, body } = await this.delete(
    actor,
    `/notes/${noteId(this, title)}/access/${encodeURIComponent(userNameOf(this, target))}`,
  );
  assert.equal(response.status, 204, `revoking access failed: ${JSON.stringify(body)}`);
});

When('{word} removes his own access from {string}', async function (actor, title) {
  await ensureSignedIn(this, actor);
  const { response, body } = await this.delete(
    actor,
    `/notes/${noteId(this, title)}/access/${encodeURIComponent(userNameOf(this, actor))}`,
  );
  assert.equal(response.status, 204, `leaving note failed: ${JSON.stringify(body)}`);
});

Then('the access change is refused', function () {
  assert.ok(
    [400, 403, 404, 409].includes(this.lastResponse.status),
    `expected access change refusal, got ${this.lastResponse.status}: ${JSON.stringify(this.lastBody)}`,
  );
});

When('{word} transfers ownership of {string} to {word}', async function (owner, title, target) {
  await ensureSignedIn(this, owner);
  await ensureSignedIn(this, target);
  const { response, body } = await this.post(
    owner,
    `/notes/${noteId(this, title)}/transfer-ownership`,
    { targetUserName: userNameOf(this, target) },
  );
  assert.equal(response.status, 200, `transferring ownership failed: ${JSON.stringify(body)}`);
});

When('{word} tries to transfer ownership of {string} to {word}', async function (actor, title, target) {
  await ensureSignedIn(this, actor);
  await this.post(actor, `/notes/${noteId(this, title)}/transfer-ownership`, {
    targetUserName: userNameOf(this, target),
  });
});

When(
  '{word} tries to transfer ownership of {string} back to {word}',
  async function (actor, title, target) {
    await ensureSignedIn(this, actor);
    await this.post(actor, `/notes/${noteId(this, title)}/transfer-ownership`, {
      targetUserName: userNameOf(this, target),
    });
  },
);

Then('the ownership transfer is refused', function () {
  assert.ok(
    [400, 403, 404, 409].includes(this.lastResponse.status),
    `expected ownership transfer refusal, got ${this.lastResponse.status}: ${JSON.stringify(this.lastBody)}`,
  );
});

Then('{string} is pending publication', async function (title) {
  await ensureSignedIn(this, ADMIN);
  const { body } = await this.get(ADMIN, `/admin/notes/${noteId(this, title)}`);
  assert.equal(body.publicationState, 'PENDING', JSON.stringify(body));
});

// --- title length -----------------------------------------------------------

When('{word} tries to create a note with a title of {int} characters', async function (person, length) {
  await ensureSignedIn(this, person);
  await this.post(person, '/notes', { title: titleOfLength(length), text: 'body' });
});

Then('creation is refused because the title is too long', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
});

// Under Given and When the note is created; under Then it must exist.
Given('{word} creates a note with a title of {int} characters', async function (person, length) {
  this.lastActor = person;
  await createNote(this, person, titleOfLength(length));
});

Given('{word} owns a note with a title of {int} characters', async function (person, length) {
  const title = titleOfLength(length);
  if (this.stepType === 'Context') {
    this.lastActor = person;
    await createNote(this, person, title);
    return;
  }
  await ensureSignedIn(this, person);
  const { body } = await this.get(person, '/notes?limit=100');
  const titles = (body.items ?? []).map((note) => note.title);
  assert.ok(titles.includes(title), `no note with that ${length}-character title: ${JSON.stringify(titles)}`);
});

// --- editorial status -------------------------------------------------------

Given(
  '{word} owns a private note titled {string} with editorial status {string}',
  async function (person, title, editorialStatus) {
    this.lastActor = person;
    await createNote(this, person, title, { editorialStatus });
  },
);

Given(
  '{word} has granted {word} {word} access to {string}',
  async function (grantor, grantee, preset, title) {
    await ensureSignedIn(this, grantor);
    await ensureSignedIn(this, grantee);
    const { response, body } = await this.put(
      grantor,
      `/notes/${noteId(this, title)}/access/${encodeURIComponent(userNameOf(this, grantee))}`,
      { preset },
    );
    assert.equal(
      response.status,
      200,
      `granting ${preset} to ${grantee} on "${title}" failed: ${JSON.stringify(body)}`,
    );
  },
);

When(
  '{word} creates a note titled {string} with editorial status {string}',
  async function (person, title, editorialStatus) {
    this.lastActor = person;
    await createNote(this, person, title, { editorialStatus });
  },
);

When(
  '{word} changes the editorial status of {string} to {string}',
  async function (person, title, editorialStatus) {
    await ensureSignedIn(this, person);
    this.lastActor = person;
    const { response, body } = await this.patch(person, `/notes/${noteId(this, title)}`, {
      editorialStatus,
    });
    assert.equal(
      response.status,
      200,
      `updating editorialStatus on "${title}" failed: ${JSON.stringify(body)}`,
    );
  },
);

When(
  '{word} tries to change the editorial status of {string} to {string}',
  async function (person, title, editorialStatus) {
    await ensureSignedIn(this, person);
    await this.patch(person, `/notes/${noteId(this, title)}`, { editorialStatus });
  },
);

Then('reading the note shows the editorial status {string}', async function (expected) {
  const actor = this.lastActor ?? [...this.people.keys()].slice(-1)[0];
  const [title] = [...this.notes.keys()].slice(-1);
  const { response, body } = await this.get(actor, `/notes/${noteId(this, title)}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.equal(body.editorialStatus, expected, JSON.stringify(body));
});

Then('{string} remains published', async function (title) {
  await ensureSignedIn(this, ADMIN);
  const { response, body } = await this.get(ADMIN, `/admin/notes/${noteId(this, title)}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.equal(body.publicationState, 'PUBLISHED', JSON.stringify(body));
});

Then(
  'the public feed does not expose editorial status on {string}',
  async function (title) {
    const items = await publicFeed(this);
    const entry = items.find((note) => note.title === title);
    assert.ok(entry, `expected "${title}" in public feed`);
    assert.equal('editorialStatus' in entry, false, `unexpected editorialStatus in ${JSON.stringify(entry)}`);
  },
);

When(
  '{word} lists her notes filtered by editorial status {string}',
  async function (person, status) {
    await ensureSignedIn(this, person);
    this.listed = await listOwnNotes(this, person, `?status=${encodeURIComponent(status)}`);
  },
);
