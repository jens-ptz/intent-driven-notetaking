import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { ADMIN, createNote, ensureSignedIn, listOwnNotes, noteId, publicFeed, publishNote } from '../support/actors.js';
import { db } from '../support/database.js';

function tagNames(note) {
  return note.tags.map((tag) => tag.name);
}

// --- creating tagged notes --------------------------------------------------

When('{word} tags a note with {string}', async function (person, tag) {
  await ensureSignedIn(this, person);
  this.taggedNotes = this.taggedNotes ?? [];
  const { body } = await this.post(person, '/notes', {
    title: `Tagged ${this.taggedNotes.length + 1}`,
    text: 'body',
    tags: [tag],
  });
  this.taggedNotes.push(body);
});

When('{word} tags another note with {string}', async function (person, tag) {
  await ensureSignedIn(this, person);
  this.taggedNotes = this.taggedNotes ?? [];
  const { body } = await this.post(person, '/notes', {
    title: `Tagged ${this.taggedNotes.length + 1}`,
    text: 'body',
    tags: [tag],
  });
  this.taggedNotes.push(body);
});

When('{word} tries to tag a note with {string}', async function (person, tag) {
  await ensureSignedIn(this, person);
  await this.post(person, '/notes', { title: 'Invalid tag', text: 'body', tags: [tag] });
});

When(
  '{word} tries to tag a note with a name of {int} characters',
  async function (person, length) {
    await ensureSignedIn(this, person);
    await this.post(person, '/notes', {
      title: 'Over-long tag',
      text: 'body',
      tags: ['a'.repeat(length)],
    });
  },
);

When('{word} creates a note with no tags', async function (person) {
  const note = await createNote(this, person, 'Untagged');
  this.taggedNotes = [note];
});

Then('both notes carry the tag {string}', function (name) {
  assert.equal(this.taggedNotes.length, 2);
  for (const note of this.taggedNotes) {
    assert.deepEqual(tagNames(note), [name], `expected ${name}, got ${tagNames(note)}`);
  }
});

Then('the platform holds a single tag named {string}', async function (name) {
  const { rows } = await db().query('SELECT count(*)::int AS count FROM tags WHERE name = $1', [
    name,
  ]);
  assert.equal(rows[0].count, 1);
  const { rows: all } = await db().query('SELECT count(*)::int AS count FROM tags');
  assert.equal(all[0].count, 1, 'no other tag should have been created');
});

Then('the note is refused because the tag is invalid', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
  assert.equal(this.lastBody.code, 'INVALID_TAG', JSON.stringify(this.lastBody));
});

Then('the note carries no tags', function () {
  assert.deepEqual(tagNames(this.taggedNotes[0]), []);
});

// --- sharing and replacing --------------------------------------------------

Given('{word} owns a note tagged {string}', async function (person, tag) {
  const note = await createNote(this, person, `${person}'s ${tag} note`, { tags: [tag] });
  this.taggedNotes = [...(this.taggedNotes ?? []), note];
});

Given('{word} owns a note tagged {string} and {string}', async function (person, a, b) {
  const note = await createNote(this, person, `${person}'s note`, { tags: [a, b] });
  this.taggedNotes = [note];
});

Given(
  '{word} owns a note tagged {string} and a note tagged {string}',
  async function (person, a, b) {
    await createNote(this, person, `Note about ${a}`, { tags: [a] });
    await createNote(this, person, `Note about ${b}`, { tags: [b] });
  },
);

When('{word} creates a note tagged {string}', async function (person, tag) {
  const note = await createNote(this, person, `${person}'s ${tag} note`, { tags: [tag] });
  this.taggedNotes = [...(this.taggedNotes ?? []), note];
});

Then('both notes reference the same tag', function () {
  const [first, second] = this.taggedNotes;
  assert.equal(first.tags[0].id, second.tags[0].id, 'expected one shared tag row');
});

When('{word} updates the note with the single tag {string}', async function (person, tag) {
  const note = this.taggedNotes[0];
  const { body } = await this.patch(person, `/notes/${note.id}`, { tags: [tag] });
  this.taggedNotes = [body];
});

Then('the note carries only the tag {string}', function (tag) {
  assert.deepEqual(tagNames(this.taggedNotes[0]), [tag]);
});

Given("{string} is the only tag on {word}'s note", async function (tag, person) {
  const note = await createNote(this, person, `${person}'s note`, { tags: [tag] });
  this.taggedNotes = [note];
  this.sharedTagId = note.tags[0].id;
});

When('{word} removes {string} from that note', async function (person, tag) {
  const note = this.taggedNotes[0];
  await this.patch(person, `/notes/${note.id}`, { tags: [] });
});

Then(
  "{word}'s note references the same tag that {word} used",
  async function (person, _other) {
    const notes = await listOwnNotes(this, person);
    const [created] = notes.filter((note) => note.tags.length > 0);
    assert.ok(created, `expected ${person} to own a tagged note`);
    assert.equal(
      created.tags[0].id,
      this.sharedTagId,
      'expected the retained tag row to be reused rather than recreated',
    );
  },
);

// --- filtering --------------------------------------------------------------

When('{word} lists her notes filtered by the tag {string}', async function (person, tag) {
  this.listed = await listOwnNotes(this, person, `?tag=${encodeURIComponent(tag)}`);
});

Then('she sees only the note tagged {string}', function (tag) {
  assert.equal(this.listed.length, 1, `expected one note, got ${this.listed.length}`);
  assert.deepEqual(tagNames(this.listed[0]), [tag]);
});

Then('she sees no notes', function () {
  assert.equal(this.listed.length, 0, `expected nothing, got ${JSON.stringify(this.listed)}`);
});

Given(
  'a published note tagged {string} and a published note tagged {string}',
  async function (a, b) {
    await createNote(this, 'Priya', `Note about ${a}`, { tags: [a] });
    await publishNote(this, 'Priya', `Note about ${a}`);
    await createNote(this, 'Priya', `Note about ${b}`, { tags: [b] });
    await publishNote(this, 'Priya', `Note about ${b}`);
  },
);

When('a visitor browses the public feed filtered by the tag {string}', async function (tag) {
  this.listed = await publicFeed(this, `?tag=${encodeURIComponent(tag)}`);
});

Given(
  '{word} owns a published note titled {string} tagged {string} and {string}',
  async function (person, title, first, second) {
    await createNote(this, person, title, { tags: [first, second] });
    await publishNote(this, person, title);
  },
);

When(
  'a visitor browses the public feed filtered by the tags {string} and {string}',
  async function (first, second) {
    this.listed = await publicFeed(
      this,
      `?tags=${encodeURIComponent(`${first},${second}`)}`,
    );
  },
);

Then('only the note tagged {string} is listed', function (tag) {
  assert.equal(this.listed.length, 1, `expected one note, got ${JSON.stringify(this.listed)}`);
  assert.deepEqual(tagNames(this.listed[0]), [tag]);
});

// --- the tag index ----------------------------------------------------------

When('a visitor with no account reads the tag index', async function () {
  const { response, body } = await this.anonymous('GET', '/public/tags');
  assert.equal(response.status, 200, JSON.stringify(body));
  this.tagIndexItems = body.items;
  this.tagIndex = body.items.map((tag) => tag.name);
});

Then(/^the tag index reports (\d+) published notes? for "([^"]+)"$/, function (countStr, name) {
  const expected = Number(countStr);
  const entry = this.tagIndexItems.find((tag) => tag.name === name);
  assert.ok(entry, `expected tag "${name}" in ${JSON.stringify(this.tagIndexItems)}`);
  assert.equal(entry.noteCount, expected, JSON.stringify(entry));
});

Then('the tag index lists {string} before {string}', function (first, second) {
  const a = this.tagIndex.indexOf(first);
  const b = this.tagIndex.indexOf(second);
  assert.ok(a >= 0 && b >= 0, `expected both tags, saw ${JSON.stringify(this.tagIndex)}`);
  assert.ok(a < b, `expected ${first} before ${second}, saw ${JSON.stringify(this.tagIndex)}`);
});

Then('{string} is absent from the tag index', function (tag) {
  assert.ok(!this.tagIndex.includes(tag), `did not expect ${tag}, saw ${JSON.stringify(this.tagIndex)}`);
});

Given('{word} owns a private note tagged {string}', async function (person, tag) {
  await createNote(this, person, `${person}'s private ${tag} note`, { tags: [tag] });
});

Given('{word} owns a note tagged {string} that is pending publication', async function (person, tag) {
  const title = `${person}'s pending ${tag} note`;
  await createNote(this, person, title, { tags: [tag] });
  const { response, body } = await this.post(person, `/notes/${noteId(this, title)}/publication-request`);
  assert.equal(response.status, 200, JSON.stringify(body));
});

Given('the tag {string} is attached to no note', async function (tag) {
  // Tags left on no note are retained (note-tagging), so this is a real state.
  await db().query('INSERT INTO tags (name) VALUES ($1) ON CONFLICT (name) DO NOTHING', [tag]);
  const { rows } = await db().query(
    'SELECT count(*)::int AS count FROM note_tags nt JOIN tags t ON t.id = nt.tag_id WHERE t.name = $1',
    [tag],
  );
  assert.equal(rows[0].count, 0);
});

Given('{word} is banned and owns a published note tagged {string}', async function (person, tag) {
  const title = `${person}'s ${tag} note`;
  await createNote(this, person, title, { tags: [tag] });
  await publishNote(this, person, title);
  await ensureSignedIn(this, ADMIN);
  const { response } = await this.post(ADMIN, `/admin/users/${this.people.get(person).id}/ban`);
  assert.equal(response.status, 204, JSON.stringify(this.lastBody));
});

Then('the visitor is shown no notes', function () {
  assert.deepEqual(this.listed, [], `expected nothing, got ${JSON.stringify(this.listed)}`);
});

// --- favorites --------------------------------------------------------------

Given('{word} marked {string} as a favorite', async function (person, title) {
  await ensureSignedIn(this, person);
  const { response, body } = await this.put(person, `/notes/${noteId(this, title)}/favorite`);
  assert.equal(response.status, 200, JSON.stringify(body));
});

When('{word} marks {string} as a favorite', async function (person, title) {
  await ensureSignedIn(this, person);
  const { response, body } = await this.put(person, `/notes/${noteId(this, title)}/favorite`);
  assert.equal(response.status, 200, JSON.stringify(body));
});

When('{word} tries to mark {string} as a favorite', async function (person, title) {
  await ensureSignedIn(this, person);
  await this.put(person, `/notes/${noteId(this, title)}/favorite`);
});

When('{word} removes {string} from her favorites', async function (person, title) {
  await ensureSignedIn(this, person);
  const { response, body } = await this.delete(person, `/notes/${noteId(this, title)}/favorite`);
  assert.equal(response.status, 200, JSON.stringify(body));
});

Then('reading {string} shows it is a favorite for {word}', async function (title, person) {
  await ensureSignedIn(this, person);
  const { response, body } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.equal(body.isFavorite, true, JSON.stringify(body));
});

Then('reading {string} shows it is not a favorite for {word}', async function (title, person) {
  await ensureSignedIn(this, person);
  const { response, body } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.equal(body.isFavorite, false, JSON.stringify(body));
});

Then(
  'reading {string} on the public feed shows it is a favorite for {word}',
  async function (title, person) {
    await ensureSignedIn(this, person);
    const { response, body } = await this.get(person, `/public/notes/${noteId(this, title)}`);
    assert.equal(response.status, 200, JSON.stringify(body));
    assert.equal(body.isFavorite, true, JSON.stringify(body));
  },
);

Then('{string} remains published on the public feed', async function (title) {
  const { response, body } = await this.anonymous('GET', `/public/notes/${noteId(this, title)}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.equal(body.title, title);
});

Then('{word} sees {string} as not a favorite', async function (person, title) {
  await ensureSignedIn(this, person);
  const { response, body } = await this.get(person, `/public/notes/${noteId(this, title)}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.equal(body.isFavorite, false, JSON.stringify(body));
});

Then('{word} filtering his public feed by {string} sees no notes', async function (person, tag) {
  await ensureSignedIn(this, person);
  const { response, body } = await this.get(
    person,
    `/public/notes?tags=${encodeURIComponent(tag)}`,
  );
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.deepEqual(body.items, [], JSON.stringify(body));
});

Then('the favorite request is refused as not found', function () {
  assert.equal(this.lastResponse.status, 404, JSON.stringify(this.lastBody));
});

When(
  '{word} lists her notes filtered by the tags {string} and {string}',
  async function (person, first, second) {
    await ensureSignedIn(this, person);
    this.listed = await listOwnNotes(
      this,
      person,
      `?tags=${encodeURIComponent(`${first},${second}`)}`,
    );
  },
);

When(
  '{word} browses the public feed filtered by the tags {string} and {string}',
  async function (person, first, second) {
    await ensureSignedIn(this, person);
    const { response, body } = await this.get(
      person,
      `/public/notes?tags=${encodeURIComponent(`${first},${second}`)}`,
    );
    assert.equal(response.status, 200, JSON.stringify(body));
    this.listed = body.items;
  },
);

Then('she sees only {string}', function (title) {
  assert.deepEqual(
    this.listed.map((note) => note.title),
    [title],
    `expected only "${title}", got ${JSON.stringify(this.listed.map((n) => n.title))}`,
  );
});

When(
  'a visitor with no account browses the public feed filtered by the tag {string}',
  async function (tag) {
    this.listed = await publicFeed(this, `?tag=${encodeURIComponent(tag)}`);
  },
);

// --- recent views -----------------------------------------------------------

function pauseMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

When('{word} reads her note {string}', async function (person, title) {
  await ensureSignedIn(this, person);
  const { response, body } = await this.get(person, `/notes/${noteId(this, title)}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  await pauseMs(10);
});

When('{word} reads {string} on the public feed', async function (person, title) {
  await ensureSignedIn(this, person);
  const { response, body } = await this.get(person, `/public/notes/${noteId(this, title)}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  await pauseMs(10);
});

Then('her listed notes in order are {string} then {string}', function (first, second) {
  assert.deepEqual(
    this.listed.map((note) => note.title),
    [first, second],
    `expected ["${first}", "${second}"], got ${JSON.stringify(this.listed.map((n) => n.title))}`,
  );
});

When('{word} browses the public feed filtered by the tag {string}', async function (person, tag) {
  await ensureSignedIn(this, person);
  const { response, body } = await this.get(person, `/public/notes?tag=${encodeURIComponent(tag)}`);
  assert.equal(response.status, 200, JSON.stringify(body));
  this.listed = body.items;
});

When('{word} reads all {int} of her private notes in order', async function (person, total) {
  await ensureSignedIn(this, person);
  this.readSequenceCount = total;
  for (let i = 1; i <= total; i += 1) {
    const title = `Private note ${String(i).padStart(2, '0')}`;
    const { response, body } = await this.get(person, `/notes/${noteId(this, title)}`);
    assert.equal(response.status, 200, JSON.stringify(body));
    await pauseMs(5);
  }
});

Then(
  'she sees {int} notes with the latest read first and the earliest omitted',
  function (expectedCount) {
    const titles = this.listed.map((note) => note.title);
    const total = this.readSequenceCount ?? expectedCount + 1;
    const latestTitle = `Private note ${String(total).padStart(2, '0')}`;
    const earliestTitle = 'Private note 01';
    assert.equal(titles.length, expectedCount, `expected ${expectedCount} notes, got ${titles.length}`);
    assert.equal(titles[0], latestTitle, `expected "${latestTitle}" first, got ${JSON.stringify(titles)}`);
    assert.ok(!titles.includes(earliestTitle), `did not expect "${earliestTitle}" in ${JSON.stringify(titles)}`);
  },
);
