import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import {
  ADMIN,
  categoryRecord,
  createCategory,
  createNote,
  ensureSignedIn,
  listOwnNotes,
  noteId,
  publicFeed,
  publishNote,
} from '../support/actors.js';
import { db, runRealSeed, truncateAll } from '../support/database.js';

function categoryNames(note) {
  return (note.categories ?? []).map((cat) => cat.name);
}

function activeNoteId(world) {
  if (world.categorizedNotes && world.categorizedNotes.length > 0) {
    return world.categorizedNotes[0].id;
  }
  const lastTitle = [...world.notes.keys()].slice(-1)[0];
  return noteId(world, lastTitle);
}

async function resolveCategoryIdByName(world, name) {
  if (world.categories.has(name)) {
    return world.categories.get(name).id;
  }
  await ensureSignedIn(world, ADMIN);
  const { response, body } = await world.get(ADMIN, '/admin/categories');
  assert.equal(response.status, 200, JSON.stringify(body));
  const found = body.items.find((cat) => cat.name === name);
  assert.ok(found, `expected live category named "${name}", saw ${JSON.stringify(body.items)}`);
  world.categories.set(name, found);
  return found.id;
}

// --- admin category CRUD ----------------------------------------------------

Given('the category {string} exists', async function (name) {
  await createCategory(this, name);
});

Given('the category {string} exists with description {string}', async function (name, description) {
  await createCategory(this, name, description);
});

Given('the category {string} exists with no notes', async function (name) {
  await createCategory(this, name);
});

Given('the category {string} existed and was deleted by {word}', async function (name, admin) {
  const created = await createCategory(this, name);
  await ensureSignedIn(this, admin);
  const { response } = await this.delete(admin, `/admin/categories/${created.id}`);
  assert.equal(response.status, 204, JSON.stringify(this.lastBody));
  this.deletedCategoryId = created.id;
});

When(
  '{word} creates the category {string} with description {string}',
  async function (person, name, description) {
    await ensureSignedIn(this, person);
    const { response, body } = await this.post(person, '/admin/categories', { name, description });
    assert.equal(response.status, 201, JSON.stringify(body));
    this.categories.set(name, body);
    this.lastCategory = body;
  },
);

When(
  '{word} creates the category {string} in group {string} with description {string}',
  async function (person, name, group, description) {
    await ensureSignedIn(this, person);
    const { response, body } = await this.post(person, '/admin/categories', {
      name,
      group,
      description,
    });
    assert.equal(response.status, 201, JSON.stringify(body));
    this.categories.set(name, body);
    this.lastCategory = body;
  },
);

When(
  '{word} creates the category {string} in group {string} with sort order {int}',
  async function (person, name, group, sortOrder) {
    await ensureSignedIn(this, person);
    const { response, body } = await this.post(person, '/admin/categories', {
      name,
      group,
      sortOrder,
    });
    assert.equal(response.status, 201, JSON.stringify(body));
    this.categories.set(name, body);
    this.lastCategory = body;
  },
);

When(
  '{word} tries to create the category {string} in group {string}',
  async function (person, name, group) {
    await ensureSignedIn(this, person);
    await this.post(person, '/admin/categories', { name, group });
  },
);

When(
  '{word} moves the category {string} to group {string} with sort order {int}',
  async function (person, name, group, sortOrder) {
    await ensureSignedIn(this, person);
    const id = await resolveCategoryIdByName(this, name);
    const { response, body } = await this.patch(person, `/admin/categories/${id}`, {
      group,
      sortOrder,
    });
    assert.equal(response.status, 200, JSON.stringify(body));
    this.categories.set(name, body);
    this.lastCategory = body;
  },
);

Then('its category group is {string}', function (group) {
  assert.equal(this.lastCategory.group, group, JSON.stringify(this.lastCategory));
});

Then(
  'the category {string} belongs to group {string} with sort order {int}',
  async function (name, group, sortOrder) {
    const { response, body } = await this.anonymous('GET', '/public/categories');
    assert.equal(response.status, 200, JSON.stringify(body));
    const match = body.items.find((cat) => cat.name === name);
    assert.ok(match, `expected category "${name}" in ${JSON.stringify(body.items)}`);
    assert.equal(match.group, group);
    assert.equal(match.sortOrder, sortOrder);
  },
);

When('{word} tries to create the category {string}', async function (person, name) {
  await ensureSignedIn(this, person);
  const { response } = await this.post(person, '/admin/categories', { name });
  this.refusals = [response.status];
});

When(
  '{word} tries to create a category with a name of {int} characters',
  async function (person, length) {
    await ensureSignedIn(this, person);
    await this.post(person, '/admin/categories', { name: 'a'.repeat(length) });
  },
);

When(
  '{word} renames the category {string} to {string} with description {string}',
  async function (person, oldName, newName, description) {
    await ensureSignedIn(this, person);
    const id = await resolveCategoryIdByName(this, oldName);
    const { response, body } = await this.patch(person, `/admin/categories/${id}`, {
      name: newName,
      description,
    });
    assert.equal(response.status, 200, JSON.stringify(body));
    this.categories.set(newName, body);
    this.lastCategory = body;
  },
);

When('{word} deletes the category {string}', async function (person, name) {
  await ensureSignedIn(this, person);
  const id = await resolveCategoryIdByName(this, name);
  const { response } = await this.delete(person, `/admin/categories/${id}`);
  assert.equal(response.status, 204, JSON.stringify(this.lastBody));
  this.deletedCategoryId = id;
});

Then('the category {string} exists with slug {string}', async function (name, slug) {
  const { response, body } = await this.anonymous('GET', '/public/categories');
  assert.equal(response.status, 200, JSON.stringify(body));
  const match = body.items.find((cat) => cat.name === name);
  assert.ok(match, `expected category "${name}" in ${JSON.stringify(body.items)}`);
  assert.equal(match.slug, slug);
  this.lastCategory = match;
});

Then('its description is {string}', function (description) {
  assert.equal(this.lastCategory.description, description);
});

Then('category creation is refused because the category already exists', function () {
  assert.equal(this.lastResponse.status, 409, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'CATEGORY_TAKEN', JSON.stringify(this.lastBody));
});

Then('category creation is refused because the category is invalid', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'INVALID_CATEGORY', JSON.stringify(this.lastBody));
});

Then('{string} is absent from the administrator category list', async function (name) {
  await ensureSignedIn(this, ADMIN);
  const { response, body } = await this.get(ADMIN, '/admin/categories');
  assert.equal(response.status, 200, JSON.stringify(body));
  const names = body.items.map((cat) => cat.name);
  assert.ok(!names.includes(name), `did not expect "${name}" in ${JSON.stringify(names)}`);
});

// --- attaching and replacing categories on notes ----------------------------

When('{word} creates a note with no categories', async function (person) {
  const note = await createNote(this, person, 'Uncategorized');
  this.categorizedNotes = [note];
});

When(
  '{word} creates a note titled {string} categorized as {string} and {string}',
  async function (person, title, first, second) {
    const ids = [categoryRecord(this, first).id, categoryRecord(this, second).id];
    const note = await createNote(this, person, title, { categoryIds: ids });
    this.categorizedNotes = [note];
  },
);

When('{word} tries to create a note with an unknown category', async function (person) {
  await ensureSignedIn(this, person);
  await this.post(person, '/notes', {
    title: 'Unknown category',
    text: 'body',
    categoryIds: [999999],
  });
});

When('{word} tries to create a note using that deleted category', async function (person) {
  await ensureSignedIn(this, person);
  await this.post(person, '/notes', {
    title: 'Deleted category',
    text: 'body',
    categoryIds: [this.deletedCategoryId],
  });
});

Then('note writing is refused because the category is invalid', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'INVALID_CATEGORY', JSON.stringify(this.lastBody));
});

Then('the note carries no categories', function () {
  assert.deepEqual(categoryNames(this.categorizedNotes[0]), []);
});

Then('the note carries the categories {string} and {string}', function (first, second) {
  const actual = categoryNames(this.categorizedNotes[0]);
  assert.deepEqual([...actual].sort(), [first, second].sort());
});

Then('the note carries only the category {string}', function (name) {
  assert.deepEqual(categoryNames(this.categorizedNotes[0]), [name]);
});

Given(
  '{word} owns a note categorized as {string} and {string}',
  async function (person, first, second) {
    const ids = [categoryRecord(this, first).id, categoryRecord(this, second).id];
    const note = await createNote(this, person, `${person}'s note`, { categoryIds: ids });
    this.categorizedNotes = [note];
  },
);

Given('{word} owns a note categorized as {string}', async function (person, name) {
  const id = categoryRecord(this, name).id;
  const note = await createNote(this, person, `${person}'s ${name} note`, { categoryIds: [id] });
  this.categorizedNotes = [note];
});

Given(
  '{word} owns a note titled {string} categorized as {string}',
  async function (person, title, name) {
    const id = categoryRecord(this, name).id;
    const note = await createNote(this, person, title, { categoryIds: [id] });
    this.categorizedNotes = [note];
  },
);

Given(
  '{word} owns a published note titled {string} categorized as {string}',
  async function (person, title, name) {
    const id = categoryRecord(this, name).id;
    const note = await createNote(this, person, title, { categoryIds: [id] });
    await publishNote(this, person, title);
    this.categorizedNotes = [note];
  },
);

Given(
  '{word} owns a private note titled {string} categorized as {string}',
  async function (person, title, name) {
    const id = categoryRecord(this, name).id;
    const note = await createNote(this, person, title, { categoryIds: [id] });
    this.categorizedNotes = [note];
  },
);

Given(
  '{word} owns a pending note titled {string} categorized as {string}',
  async function (person, title, name) {
    const id = categoryRecord(this, name).id;
    const note = await createNote(this, person, title, { categoryIds: [id] });
    const { response, body } = await this.post(person, `/notes/${note.id}/publication-request`);
    assert.equal(response.status, 200, JSON.stringify(body));
    this.categorizedNotes = [note];
  },
);

Given(
  '{word} is banned and owns a published note titled {string} categorized as {string}',
  async function (person, title, name) {
    const id = categoryRecord(this, name).id;
    await createNote(this, person, title, { categoryIds: [id] });
    await publishNote(this, person, title);
    await ensureSignedIn(this, ADMIN);
    const { response } = await this.post(ADMIN, `/admin/users/${this.people.get(person).id}/ban`);
    assert.equal(response.status, 204, JSON.stringify(this.lastBody));
  },
);

When('{word} updates the note with only the category {string}', async function (person, name) {
  await ensureSignedIn(this, person);
  this.lastActor = person;
  const id = activeNoteId(this);
  const catId = categoryRecord(this, name).id;
  const { response, body } = await this.patch(person, `/notes/${id}`, { categoryIds: [catId] });
  assert.equal(response.status, 200, JSON.stringify(body));
  this.categorizedNotes = [body];
});

When('{word} updates the note with no categories', async function (person) {
  await ensureSignedIn(this, person);
  this.lastActor = person;
  const id = activeNoteId(this);
  const { response, body } = await this.patch(person, `/notes/${id}`, { categoryIds: [] });
  assert.equal(response.status, 200, JSON.stringify(body));
  this.categorizedNotes = [body];
});

Then("{word}'s note carries the category {string}", async function (person, name) {
  const id = activeNoteId(this);
  const { response, body } = await this.get(person, `/notes/${id}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.ok(
    categoryNames(body).includes(name),
    `expected category "${name}", got ${JSON.stringify(categoryNames(body))}`,
  );
});

Then("{word}'s note {string} carries no categories", async function (person, title) {
  const { response, body } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.deepEqual(categoryNames(body), []);
});

Then('{string} is still listed on the public feed', async function (title) {
  const titles = (await publicFeed(this)).map((note) => note.title);
  assert.ok(titles.includes(title), `expected "${title}" on the feed, saw ${JSON.stringify(titles)}`);
});

Then('the visitor sees its category {string}', function (name) {
  assert.equal(this.lastResponse.status, 200, JSON.stringify(this.lastBody));
  assert.ok(
    categoryNames(this.lastBody).includes(name),
    `expected category "${name}", saw ${JSON.stringify(this.lastBody.categories)}`,
  );
});

// --- admin note updates and guards -----------------------------------------

When(
  '{word} replaces its categories with {string} as an administrator',
  async function (person, name) {
    await ensureSignedIn(this, person);
    const id = activeNoteId(this);
    const catId = categoryRecord(this, name).id;
    const { response, body } = await this.patch(person, `/admin/notes/${id}`, {
      categoryIds: [catId],
    });
    assert.equal(response.status, 200, JSON.stringify(body));
    this.categorizedNotes = [body];
  },
);

When(
  '{word} tries to rename the category {string} to {string}',
  async function (person, oldName, newName) {
    const id = categoryRecord(this, oldName).id;
    const { response } = await this.patch(person, `/admin/categories/${id}`, { name: newName });
    this.refusals = [...(this.refusals ?? []), response.status];
  },
);

When('{word} tries to delete the category {string}', async function (person, name) {
  const id = categoryRecord(this, name).id;
  const { response } = await this.delete(person, `/admin/categories/${id}`);
  this.refusals = [...(this.refusals ?? []), response.status];
});

When('a visitor tries to create the category {string}', async function (name) {
  await this.anonymous('POST', '/admin/categories', { name });
});

// --- filtering, category index and category page ----------------------------

When('{word} lists her notes filtered by the category {string}', async function (person, slug) {
  this.listed = await listOwnNotes(this, person, `?category=${encodeURIComponent(slug)}`);
});

Then('she sees only the note titled {string}', function (title) {
  assert.equal(this.listed.length, 1, `expected one note, got ${JSON.stringify(this.listed)}`);
  assert.equal(this.listed[0].title, title);
});

When('a visitor browses the public feed filtered by the category {string}', async function (slug) {
  this.listed = await publicFeed(this, `?category=${encodeURIComponent(slug)}`);
});

Then('only the note titled {string} is listed', function (title) {
  assert.equal(this.listed.length, 1, `expected one note, got ${JSON.stringify(this.listed)}`);
  assert.equal(this.listed[0].title, title);
});

When('a visitor with no account reads the category index', async function () {
  const { response, body } = await this.anonymous('GET', '/public/categories');
  assert.equal(response.status, 200, JSON.stringify(body));
  this.categoryIndexItems = body.items;
  this.categoryIndex = body.items.map((cat) => cat.name);
});

Then(
  /^the category index reports (\d+) published notes? for "([^"]+)"$/,
  function (countStr, name) {
    const expected = Number(countStr);
    const entry = this.categoryIndexItems.find((cat) => cat.name === name);
    assert.ok(entry, `expected category "${name}" in ${JSON.stringify(this.categoryIndexItems)}`);
    assert.equal(entry.noteCount, expected, JSON.stringify(entry));
  },
);

Then('the category index lists {string} before {string}', function (first, second) {
  const a = this.categoryIndex.indexOf(first);
  const b = this.categoryIndex.indexOf(second);
  assert.ok(a >= 0 && b >= 0, `expected both categories, saw ${JSON.stringify(this.categoryIndex)}`);
  assert.ok(a < b, `expected "${first}" before "${second}", saw ${JSON.stringify(this.categoryIndex)}`);
});

Then('{string} is listed in the category index', async function (name) {
  if (!this.categoryIndex) {
    const { response, body } = await this.anonymous('GET', '/public/categories');
    assert.equal(response.status, 200, JSON.stringify(body));
    this.categoryIndex = body.items.map((cat) => cat.name);
  }
  assert.ok(
    this.categoryIndex.includes(name),
    `expected "${name}" in ${JSON.stringify(this.categoryIndex)}`,
  );
});

Then('{string} is absent from the category index', async function (name) {
  const { response, body } = await this.anonymous('GET', '/public/categories');
  assert.equal(response.status, 200, JSON.stringify(body));
  const names = body.items.map((cat) => cat.name);
  assert.ok(!names.includes(name), `did not expect "${name}" in ${JSON.stringify(names)}`);
});

When('a visitor with no account reads the category page for {string}', async function (slug) {
  const { response, body } = await this.anonymous(
    'GET',
    `/public/categories/${encodeURIComponent(slug)}/notes`,
  );
  assert.equal(response.status, 200, JSON.stringify(body));
  this.categoryPage = body;
  this.listed = body.items;
});

When('a visitor with no account tries to read the category page for {string}', async function (slug) {
  await this.anonymous('GET', `/public/categories/${encodeURIComponent(slug)}/notes`);
});

Then('the category page is for {string}', function (name) {
  assert.equal(this.categoryPage.category.name, name);
});

Then('the category page lists no notes', function () {
  assert.deepEqual(this.categoryPage.items, []);
});

Then('the visitor is told no such category exists', function () {
  assert.equal(this.lastResponse.status, 404, JSON.stringify(this.lastBody));
});

// --- seeded philosophy categories -------------------------------------------

Given('an initialized platform holding the seeded categories', async function () {
  await truncateAll();
  await runRealSeed();
});

Then('{int} philosophy categories exist', async function (expected) {
  const { rows } = await db().query(
    'SELECT count(*)::int AS count FROM categories WHERE deleted_at IS NULL',
  );
  assert.equal(rows[0].count, expected);
});

Then('{int} live categories exist', async function (expected) {
  const { rows } = await db().query(
    'SELECT count(*)::int AS count FROM categories WHERE deleted_at IS NULL',
  );
  assert.equal(rows[0].count, expected);
});

Then(
  'the category index includes {string}, {string} and {string}',
  async function (first, second, third) {
    const { response, body } = await this.anonymous('GET', '/public/categories');
    assert.equal(response.status, 200, JSON.stringify(body));
    this.categoryIndexItems = body.items;
    const names = body.items.map((cat) => cat.name);
    for (const expected of [first, second, third]) {
      assert.ok(names.includes(expected), `expected "${expected}" in ${JSON.stringify(names)}`);
    }
  },
);

Then(
  '{string} belongs to group {string}, {string} to {string} and {string} to {string}',
  function (first, firstGroup, second, secondGroup, third, thirdGroup) {
    for (const [name, expectedGroup] of [
      [first, firstGroup],
      [second, secondGroup],
      [third, thirdGroup],
    ]) {
      const match = this.categoryIndexItems.find((cat) => cat.name === name);
      assert.ok(match, `expected category "${name}"`);
      assert.equal(match.group, expectedGroup, `expected "${name}" in ${expectedGroup}, got ${match.group}`);
    }
  },
);

Then(
  'the seeded periods are ordered chronologically from {string} to {string}',
  function (first, last) {
    const periods = this.categoryIndexItems
      .filter((cat) => cat.group === 'PERIODS')
      .map((cat) => cat.name);
    assert.deepEqual(periods, [
      'Ancient Philosophy',
      'Medieval Philosophy',
      'Renaissance Philosophy',
      'Early Modern Philosophy',
      '19th-Century Philosophy',
      'Contemporary Philosophy',
    ]);
    assert.equal(periods[0], first);
    assert.equal(periods[periods.length - 1], last);
  },
);
