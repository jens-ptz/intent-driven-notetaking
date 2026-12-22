import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import {
  ADMIN,
  addTemplate,
  createNote,
  ensureSignedIn,
  findNoteTypeByName,
  findTemplateByName,
  listTemplates,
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

// --- note templates ---------------------------------------------------------

/** Gherkin carries "\n" literally; author intent is a line break. */
function lineBreaks(text) {
  return text.replace(/\\n/g, '\n');
}

// Under Given this creates the template; under Then it asserts it is there.
Given(
  'the note type {string} has the template {string} with body {string}',
  async function (typeName, name, body) {
    if (this.stepType === 'Outcome') {
      const { template } = await findTemplateByName(this, typeName, name);
      assert.equal(template.body, lineBreaks(body));
      return;
    }
    const { response, body: created } = await addTemplate(this, ADMIN, typeName, name, lineBreaks(body));
    assert.equal(response.status, 201, JSON.stringify(created));
  },
);

Given(
  'the note type {string} has the template {string} with body {string} at position {int}',
  async function (typeName, name, body, position) {
    const { response, body: created } = await addTemplate(
      this,
      ADMIN,
      typeName,
      name,
      lineBreaks(body),
      position,
    );
    assert.equal(response.status, 201, JSON.stringify(created));
  },
);

When(
  '{word} adds the template {string} with body {string} to the note type {string}',
  async function (person, name, body, typeName) {
    const { response, body: created } = await addTemplate(this, person, typeName, name, lineBreaks(body));
    assert.equal(response.status, 201, JSON.stringify(created));
  },
);

When(
  '{word} tries to add the template {string} with body {string} to the note type {string}',
  async function (person, name, body, typeName) {
    await addTemplate(this, person, typeName, name, lineBreaks(body));
  },
);

When(
  '{word} edits the template {string} of the note type {string} to {string} with body {string}',
  async function (person, currentName, typeName, newName, body) {
    await ensureSignedIn(this, person);
    const { noteType, template } = await findTemplateByName(this, typeName, currentName);
    const { response, body: updated } = await this.patch(
      person,
      `/admin/note-types/${noteType.id}/templates/${template.id}`,
      { name: newName, body: lineBreaks(body) },
    );
    assert.equal(response.status, 200, JSON.stringify(updated));
  },
);

When(
  '{word} deletes the template {string} of the note type {string}',
  async function (person, name, typeName) {
    await ensureSignedIn(this, person);
    const { noteType, template } = await findTemplateByName(this, typeName, name);
    const { response } = await this.delete(
      person,
      `/admin/note-types/${noteType.id}/templates/${template.id}`,
    );
    assert.equal(response.status, 204, JSON.stringify(this.lastBody));
  },
);

Then('the note type {string} has no templates', async function (typeName) {
  const { templates } = await listTemplates(this, typeName);
  assert.deepEqual(templates.map((template) => template.name), []);
});

Then('the template is refused because its name is already taken in that note type', function () {
  assert.equal(this.lastResponse.status, 409, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'NOTE_TEMPLATE_TAKEN', JSON.stringify(this.lastBody));
});

Then('the template is refused as invalid', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
});

Given(
  '{word} owns a note titled {string} with note type {string} and text {string}',
  async function (person, title, typeName, text) {
    this.lastActor = person;
    const nt = await findNoteTypeByName(this, typeName);
    await createNote(this, person, title, { noteTypeId: nt.id, text: lineBreaks(text) });
  },
);

Then('no live template named {string} remains', async function (name) {
  const { rows } = await db().query(
    'SELECT count(*)::int AS count FROM note_type_templates WHERE name = $1 AND deleted_at IS NULL',
    [name],
  );
  assert.equal(rows[0].count, 0);
});

When('{word} lists the templates of the note type {string}', async function (person, typeName) {
  await ensureSignedIn(this, person);
  const noteType = await findNoteTypeByName(this, typeName);
  await this.get(person, `/note-types/${noteType.id}/templates`);
});

When(
  'a visitor with no account lists the templates of the note type {string}',
  async function (typeName) {
    const noteType = await findNoteTypeByName(this, typeName);
    await this.anonymous('GET', `/note-types/${noteType.id}/templates`);
  },
);

Then(
  'she sees the templates {string} and {string} in that order',
  function (first, second) {
    assert.equal(this.lastResponse.status, 200, JSON.stringify(this.lastBody));
    assert.deepEqual(
      (this.lastBody.items ?? []).map((template) => template.name),
      [first, second],
    );
  },
);

Then('she sees no templates', function () {
  assert.equal(this.lastResponse.status, 200, JSON.stringify(this.lastBody));
  assert.deepEqual(this.lastBody.items, []);
});

Then('the visitor is told to sign in', function () {
  assert.equal(this.lastResponse.status, 401, JSON.stringify(this.lastBody));
});

Then('reading the note {string} shows the text {string}', async function (title, text) {
  const person = this.lastActor ?? this.browserSignedInAs ?? 'Priya';
  await ensureSignedIn(this, person);
  // Looked up by title: the note may have been created in the browser, where
  // the scenario never learned its id.
  // Polled: after a Save click in the browser the note takes a moment to exist.
  let match;
  let titles = [];
  for (let attempt = 0; attempt < 25 && !match; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    const { response, body: list } = await this.get(person, '/notes');
    assert.equal(response.status, 200, JSON.stringify(list));
    titles = (list.items ?? []).map((note) => note.title);
    match = (list.items ?? []).find((note) => note.title === title);
  }
  assert.ok(match, `no note titled "${title}" among ${JSON.stringify(titles)}`);
  const { body: note } = await this.get(person, `/notes/${match.id}`);
  assert.equal(note.text, lineBreaks(text));
});
