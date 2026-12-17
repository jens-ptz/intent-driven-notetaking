import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import {
  ADMIN,
  createNote,
  ensureSignedIn,
  findNoteTypeByName,
  noteId,
  publicFeed,
  publishNote,
} from '../support/actors.js';
import { db } from '../support/database.js';

function lastTitle(world) {
  return [...world.notes.keys()].slice(-1)[0];
}

// --- seeding & fixtures -----------------------------------------------------

Given('an initialized platform holding the seeded note types', async function () {
  const { rows } = await db().query('SELECT count(*)::int AS count FROM note_types WHERE deleted_at IS NULL');
  assert.equal(rows[0].count, 13, `expected 13 seeded note types, got ${rows[0].count}`);
});

Given('the note type {string} exists with no notes', async function (name) {
  await ensureSignedIn(this, ADMIN);
  const { response, body } = await this.post(ADMIN, '/admin/note-types', {
    name,
    description: `${name} description`,
  });
  assert.equal(response.status, 201, JSON.stringify(body));
});

Given(
  '{word} owns a note titled {string} with note type {string}',
  async function (person, title, typeName) {
    this.lastActor = person;
    const nt = await findNoteTypeByName(this, typeName);
    await createNote(this, person, title, { noteTypeId: nt.id });
  },
);

Given(
  '{word} owns a private note titled {string} with note type {string}',
  async function (person, title, typeName) {
    this.lastActor = person;
    const nt = await findNoteTypeByName(this, typeName);
    await createNote(this, person, title, { noteTypeId: nt.id });
  },
);

Given(
  '{word} owns a published note titled {string} with note type {string}',
  async function (person, title, typeName) {
    this.lastActor = person;
    const nt = await findNoteTypeByName(this, typeName);
    await createNote(this, person, title, { noteTypeId: nt.id });
    await publishNote(this, person, title);
  },
);

Given(
  '{word} owned a note titled {string} with note type {string} that she deleted',
  async function (person, title, typeName) {
    this.lastActor = person;
    const nt = await findNoteTypeByName(this, typeName);
    await createNote(this, person, title, { noteTypeId: nt.id });
    const { response } = await this.delete(person, `/notes/${noteId(this, title)}`);
    assert.equal(response.status, 204);
  },
);

// --- admin management (API) -------------------------------------------------

When(
  '{word} creates the note type {string} with description {string}',
  async function (person, name, description) {
    if (this.isWeb) {
      await this.page.getByTestId('admin-note-type-name').fill(name);
      await this.page.getByTestId('admin-note-type-description').fill(description);
      await this.page.getByTestId('admin-note-type-create').click();
      await this.page
        .locator(`[data-testid="admin-note-type-row"][data-note-type-name="${name}"]`)
        .waitFor();
      return;
    }
    await ensureSignedIn(this, person);
    await this.post(person, '/admin/note-types', { name, description });
  },
);

When('{word} tries to create the note type {string}', async function (person, name) {
  await ensureSignedIn(this, person);
  await this.post(person, '/admin/note-types', { name });
});

When(
  '{word} edits the note type {string} to {string} with description {string}',
  async function (person, currentName, newName, description) {
    if (this.isWeb) {
      const row = this.page.locator(
        `[data-testid="admin-note-type-row"][data-note-type-name="${currentName}"]`,
      );
      await row.click();
      await row.getByTestId('admin-note-type-edit').click();
      await row.getByTestId('admin-note-type-edit-name').fill(newName);
      await row.getByTestId('admin-note-type-edit-description').fill(description);
      await row.getByTestId('admin-note-type-edit-save').click();
      await this.page
        .locator(`[data-testid="admin-note-type-row"][data-note-type-name="${newName}"]`)
        .waitFor();
      return;
    }
    await ensureSignedIn(this, person);
    const nt = await findNoteTypeByName(this, currentName);
    await this.patch(person, `/admin/note-types/${nt.id}`, { name: newName, description });
  },
);

When(
  '{word} tries to edit the note type {string} to {string}',
  async function (person, currentName, newName) {
    await ensureSignedIn(this, person);
    const nt = await findNoteTypeByName(this, currentName);
    await this.patch(person, `/admin/note-types/${nt.id}`, { name: newName });
  },
);

When('{word} deletes the note type {string}', async function (person, name) {
  if (this.isWeb) {
    const row = this.page.locator(
      `[data-testid="admin-note-type-row"][data-note-type-name="${name}"]`,
    );
    await row.click();
    await row.getByTestId('admin-note-type-delete').click();
    await row.waitFor({ state: 'detached' });
    return;
  }
  await ensureSignedIn(this, person);
  const nt = await findNoteTypeByName(this, name);
  const { response } = await this.delete(person, `/admin/note-types/${nt.id}`);
  assert.equal(response.status, 204, JSON.stringify(this.lastBody));
});

When('{word} tries to delete the note type {string}', async function (person, name) {
  await ensureSignedIn(this, person);
  const nt = await findNoteTypeByName(this, name);
  await this.delete(person, `/admin/note-types/${nt.id}`);
});

Then('the note type {string} exists with slug {string}', async function (name, slug) {
  const { response, body } = await this.anonymous('GET', '/public/note-types');
  assert.equal(response.status, 200);
  const found = (body.items ?? []).find((nt) => nt.name === name);
  assert.ok(found, `expected note type "${name}" in ${JSON.stringify(body.items)}`);
  assert.equal(found.slug, slug);
});

Then('{string} is absent from the note types list', async function (name) {
  const { body } = await this.anonymous('GET', '/public/note-types');
  const names = (body.items ?? []).map((nt) => nt.name);
  assert.ok(!names.includes(name), `did not expect "${name}" in ${JSON.stringify(names)}`);
});

Then('{string} is absent from the administrator note type list', async function (name) {
  await ensureSignedIn(this, ADMIN);
  const { body } = await this.get(ADMIN, '/admin/note-types');
  const names = (body.items ?? []).map((nt) => nt.name);
  assert.ok(!names.includes(name), `did not expect "${name}" in ${JSON.stringify(names)}`);
});

Then('note type modification is refused because the note type is in use', function () {
  assert.equal(this.lastResponse.status, 409, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'NOTE_TYPE_IN_USE', JSON.stringify(this.lastBody));
});

Then('note type deletion is refused because the note type is in use', function () {
  assert.equal(this.lastResponse.status, 409, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'NOTE_TYPE_IN_USE', JSON.stringify(this.lastBody));
});

// --- seeding assertions -----------------------------------------------------

Then('{int} built-in note types exist', async function (expectedCount) {
  const { rows } = await db().query(
    'SELECT count(*)::int AS count FROM note_types WHERE deleted_at IS NULL',
  );
  assert.equal(rows[0].count, expectedCount);
});

Then('{int} live note types exist', async function (expectedCount) {
  const { rows } = await db().query(
    'SELECT count(*)::int AS count FROM note_types WHERE deleted_at IS NULL',
  );
  assert.equal(rows[0].count, expectedCount);
});

Then(
  'the note types list includes {string}, {string}, {string} and {string}',
  async function (a, b, c, d) {
    const { body } = await this.anonymous('GET', '/public/note-types');
    const names = (body.items ?? []).map((nt) => nt.name);
    for (const expected of [a, b, c, d]) {
      assert.ok(names.includes(expected), `expected "${expected}" in ${JSON.stringify(names)}`);
    }
  },
);

// --- public note types & filtering ------------------------------------------

When('a visitor with no account reads the note types list', async function () {
  const { response, body } = await this.anonymous('GET', '/public/note-types');
  assert.equal(response.status, 200, JSON.stringify(body));
  this.noteTypesList = body.items ?? [];
});

Then('the note types list includes {string} and {string}', function (first, second) {
  const names = this.noteTypesList.map((nt) => nt.name);
  assert.ok(names.includes(first), `expected "${first}" in ${JSON.stringify(names)}`);
  assert.ok(names.includes(second), `expected "${second}" in ${JSON.stringify(names)}`);
});

Then(
  'the note types list reports {int} published note for {string}',
  function (expectedCount, name) {
    const item = this.noteTypesList.find((nt) => nt.name === name);
    assert.ok(item, `expected "${name}" in note types list`);
    assert.equal(item.noteCount, expectedCount, JSON.stringify(item));
  },
);

When(
  'a visitor with no account filters the public feed by note type {string}',
  async function (slug) {
    this.listed = await publicFeed(this, `?noteType=${encodeURIComponent(slug)}`);
  },
);

// --- note creation & immutability -------------------------------------------

When(
  '{word} creates a note titled {string} with note type {string} and text {string}',
  async function (person, title, typeName, text) {
    this.lastActor = person;
    const nt = await findNoteTypeByName(this, typeName);
    await createNote(this, person, title, { noteTypeId: nt.id, text });
  },
);

When(
  '{word} tries to create a note titled {string} with an unknown note type',
  async function (person, title) {
    await ensureSignedIn(this, person);
    await this.post(person, '/notes', { title, text: 'body', noteTypeId: 999999 });
  },
);

When('{word} tries to change its note type to {string}', async function (person, typeName) {
  await ensureSignedIn(this, person);
  this.lastActor = person;
  const nt = await findNoteTypeByName(this, typeName);
  await this.patch(person, `/notes/${noteId(this, lastTitle(this))}`, { noteTypeId: nt.id });
});

Then('the note has note type {string}', async function (typeName) {
  const person = this.lastActor ?? 'Priya';
  const { body } = await this.get(person, `/notes/${noteId(this, lastTitle(this))}`);
  assert.equal(body.noteType?.name, typeName, JSON.stringify(body));
});

Then('reading the note shows the note type {string}', async function (typeName) {
  const person = this.lastActor ?? 'Priya';
  const { body } = await this.get(person, `/notes/${noteId(this, lastTitle(this))}`);
  assert.equal(body.noteType?.name, typeName, JSON.stringify(body));
});

Then('reading the note still shows the note type {string}', async function (typeName) {
  const person = this.lastActor ?? 'Priya';
  const { body } = await this.get(person, `/notes/${noteId(this, lastTitle(this))}`);
  assert.equal(body.noteType?.name, typeName, JSON.stringify(body));
});

Then('creation is refused because the note type is invalid', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'INVALID_NOTE_TYPE', JSON.stringify(this.lastBody));
});

Then('the change is refused because a note\'s type cannot be changed after creation', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
});

Then('the visitor sees its note type {string}', function (typeName) {
  assert.equal(this.lastResponse.status, 200, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.noteType?.name, typeName, JSON.stringify(this.lastBody));
});
