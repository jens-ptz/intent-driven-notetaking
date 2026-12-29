import assert from 'node:assert/strict';
import { seedAdminPassword } from './database.js';

export const ADMIN = 'Hans';
const DEFAULT_PASSWORD = 'correct-horse-1';

/**
 * Scenarios name people rather than roles, so the world resolves a name to a
 * real account, registering and signing it in on first mention.
 */
export async function ensureSignedIn(world, person) {
  if (world.people.has(person)) {
    return world.people.get(person);
  }

  if (person === ADMIN) {
    const { response } = await world.post(person, '/auth/login', {
      identifier: 'hans.admin',
      password: seedAdminPassword,
    });
    assert.equal(response.status, 200, 'the seed administrator should be able to sign in');
    const account = { userName: 'hans.admin', email: 'hans.admin@example.com', password: seedAdminPassword };
    world.people.set(person, account);
    return account;
  }

  return registerAndSignIn(world, person);
}

export async function registerAndSignIn(world, person, overrides = {}) {
  const handle = person.toLowerCase();
  const account = {
    firstName: person,
    lastName: 'Tester',
    email: overrides.email ?? `${handle}@example.com`,
    userName: overrides.userName ?? handle,
    password: overrides.password ?? DEFAULT_PASSWORD,
  };

  const { response, body } = await world.post(person, '/users/register', account);
  assert.equal(response.status, 201, `registering ${person} failed: ${JSON.stringify(body)}`);
  account.id = body.id;

  const signIn = await world.post(person, '/auth/login', {
    identifier: account.userName,
    password: account.password,
  });
  assert.equal(signIn.response.status, 200, `signing ${person} in failed`);

  world.people.set(person, account);
  return account;
}

/** Creates a note owned by `person`, remembering its id by title. */
export async function createNote(world, person, title, options = {}) {
  await ensureSignedIn(world, person);
  const { response, body } = await world.post(person, '/notes', {
    title,
    text: options.text ?? `${title} body`,
    ...(options.abstract !== undefined ? { abstract: options.abstract } : {}),
    ...(options.noteTypeId !== undefined ? { noteTypeId: options.noteTypeId } : {}),
    ...(options.editorialStatus !== undefined ? { editorialStatus: options.editorialStatus } : {}),
    ...(options.tags ? { tags: options.tags } : {}),
    ...(options.categoryIds ? { categoryIds: options.categoryIds } : {}),
  });
  assert.equal(response.status, 201, `creating "${title}" failed: ${JSON.stringify(body)}`);
  world.notes.set(title, body.id);
  return body;
}

/** Creates a category as the seed administrator, remembering it by name. */
export async function createCategory(world, name, description) {
  await ensureSignedIn(world, ADMIN);
  const { response, body } = await world.post(ADMIN, '/admin/categories', {
    name,
    ...(description === undefined ? {} : { description }),
  });
  assert.equal(response.status, 201, `creating category "${name}" failed: ${JSON.stringify(body)}`);
  world.categories.set(name, body);
  return body;
}

export function categoryRecord(world, name) {
  const category = world.categories.get(name);
  assert.ok(category !== undefined, `no category named "${name}" was set up in this scenario`);
  return category;
}

export async function findNoteTypeByName(world, name) {
  const { response, body } = await world.anonymous('GET', '/public/note-types');
  assert.equal(response.status, 200, JSON.stringify(body));
  const match = (body.items ?? []).find((nt) => nt.name === name);
  assert.ok(match, `expected note type "${name}" in ${JSON.stringify(body.items)}`);
  return match;
}

/** The live templates of a note type, read as the administrator. */
export async function listTemplates(world, typeName) {
  await ensureSignedIn(world, ADMIN);
  const noteType = await findNoteTypeByName(world, typeName);
  const { response, body } = await world.get(ADMIN, `/admin/note-types/${noteType.id}/templates`);
  assert.equal(response.status, 200, JSON.stringify(body));
  return { noteType, templates: body.items ?? [] };
}

export async function findTemplateByName(world, typeName, templateName) {
  const { noteType, templates } = await listTemplates(world, typeName);
  const match = templates.find((template) => template.name === templateName);
  assert.ok(
    match,
    `expected template "${templateName}" on "${typeName}" in ${JSON.stringify(templates.map((t) => t.name))}`,
  );
  return { noteType, template: match };
}

/** Creates a template as `person`; the caller decides what the response should be. */
export async function addTemplate(world, person, typeName, name, body, sortOrder) {
  await ensureSignedIn(world, person);
  const noteType = await findNoteTypeByName(world, typeName);
  return world.post(person, `/admin/note-types/${noteType.id}/templates`, {
    name,
    body,
    ...(sortOrder === undefined ? {} : { sortOrder }),
  });
}

export function noteId(world, title) {
  const id = world.notes.get(title);
  assert.ok(id !== undefined, `no note titled "${title}" was set up in this scenario`);
  return id;
}

/** Publishes a note the whole way: owner requests, administrator approves. */
export async function publishNote(world, person, title) {
  const id = noteId(world, title);
  const requested = await world.post(person, `/notes/${id}/publication-request`);
  assert.equal(requested.response.status, 200, JSON.stringify(requested.body));
  await ensureSignedIn(world, ADMIN);
  const approved = await world.post(ADMIN, `/admin/notes/${id}/approve`);
  assert.equal(approved.response.status, 200, JSON.stringify(approved.body));
}

export async function listOwnNotes(world, person, query = '') {
  const { body } = await world.get(person, `/notes${query}`);
  return body?.items ?? [];
}

export async function publicFeed(world, query = '') {
  const { body } = await world.anonymous('GET', `/public/notes${query}`);
  return body?.items ?? [];
}
