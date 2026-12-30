import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { randomUUID } from 'node:crypto';
import {
  embedCode,
  findAsset,
  generatedFile,
  sampleBytes,
  samplePath,
  uploadAsset,
} from '../support/assets.js';
import { WEB_BASE_URL } from '../support/config.js';
import { timesAskedAbout } from '../support/youtube-stub.js';
import { titleOfLength } from '../support/titles.js';
import { db } from '../support/database.js';
import { ADMIN, createNote, ensureSignedIn, noteId, publishNote } from '../support/actors.js';
import {
  browserPages,
  signInBrowser,
  signInBrowserWithRefresh,
  signOutBrowser,
} from '../support/browser-session.js';

const SCRIPT_PAYLOAD =
  'Innocent opening.\n\n<script>window.__pwned = true;</script>\n\n<img src=x onerror="window.__pwned = true">';

/** Gherkin carries "\n" literally; author intent is a line break. */
function unescape(text) {
  return text.replace(/\\n/g, '\n');
}

// --- fixtures ---------------------------------------------------------------

Given('{word} owns a published note whose text is {string}', async function (person, text) {
  await createNote(this, person, 'Rendered note', { text: unescape(text) });
  await publishNote(this, person, 'Rendered note');
});

Given(
  '{word} owns a published note whose text contains an embedded script tag',
  async function (person) {
    await createNote(this, person, 'Hostile note', { text: SCRIPT_PAYLOAD });
    await publishNote(this, person, 'Hostile note');
  },
);

Given(
  '{word} owns a private note titled {string} and a published note titled {string}',
  async function (person, privateTitle, publishedTitle) {
    await createNote(this, person, privateTitle);
    await createNote(this, person, publishedTitle);
    await publishNote(this, person, publishedTitle);
  },
);

Given('{word} is editing a note', async function (person) {
  await createNote(this, person, 'Draft note');
  await signInBrowser(this, person);
  const { editor } = await browserPages(this);
  await editor.openById(noteId(this, 'Draft note'));
});

Given(
  "{word} rejected {word}'s note {string} with the reason {string}",
  async function (admin, owner, title, reason) {
    await createNote(this, owner, title);
    const requested = await this.post(owner, `/notes/${noteId(this, title)}/publication-request`);
    assert.equal(requested.response.status, 200, JSON.stringify(requested.body));
    await ensureSignedIn(this, admin);
    const rejected = await this.post(admin, `/admin/notes/${noteId(this, title)}/reject`, {
      reason,
    });
    assert.equal(rejected.response.status, 200, JSON.stringify(rejected.body));
  },
);

// --- the anonymous feed -----------------------------------------------------

When('a visitor with no account opens the landing page', async function () {
  const { feed } = await browserPages(this);
  await signOutBrowser(this);
  await feed.open();
  this.feedTitles = await feed.titles();
});

Then('{string} is shown in the public feed', async function (title) {
  const { feed } = await browserPages(this);
  // An administrator arriving from the moderation queue is not on the feed yet.
  const { pathname } = new URL(this.page.url());
  if (pathname !== '/' && pathname !== '/public/notes') {
    await feed.open();
  }
  const titles = await feed.titles();
  assert.ok(titles.includes(title), `expected ${title}, the feed showed ${JSON.stringify(titles)}`);
});

When('a visitor opens that note', async function () {
  const { publicNote } = await browserPages(this);
  await signOutBrowser(this);
  const title = this.notes.has('Hostile note')
    ? 'Hostile note'
    : this.notes.has('Rendered note')
      ? 'Rendered note'
      : [...this.notes.keys()].slice(-1)[0];
  await publicNote.openById(noteId(this, title));
});

Then('{string} is shown as a heading', async function (text) {
  const { publicNote } = await browserPages(this);
  assert.equal((await publicNote.headingText(1))?.trim(), text);
});

Then('{string} is shown in italics', async function (text) {
  const { publicNote } = await browserPages(this);
  assert.equal((await publicNote.italicText())?.trim(), text);
});

Then('the script does not run', async function () {
  const pwned = await this.page.evaluate(() => window.__pwned);
  assert.equal(pwned, undefined, 'author-supplied script executed in the visitor browser');
});

Then('its markup is not added to the page', async function () {
  const { publicNote } = await browserPages(this);
  const html = await publicNote.markdownHtml();
  assert.ok(!/<script/i.test(html), `script markup reached the page: ${html}`);
  assert.ok(!/onerror=/i.test(html), `an event handler reached the page: ${html}`);
});

// --- registering and signing in --------------------------------------------

When('{word} completes the registration form with valid details', async function (person) {
  const { register } = await browserPages(this);
  await signOutBrowser(this);
  await register.open();
  this.browserCredentials = {
    firstName: person,
    lastName: 'Tester',
    email: `${person.toLowerCase()}@example.com`,
    userName: person.toLowerCase(),
    password: 'correct-horse-1',
  };
  await register.submit(this.browserCredentials);
});

When('{word} submits the sign-in form with a wrong password', async function (person) {
  const { signIn } = await browserPages(this);
  await signOutBrowser(this);
  await signIn.open();
  await signIn.submit(person.toLowerCase(), 'definitely-not-it');
});

Then('she is shown a sign-in error', async function () {
  const { signIn } = await browserPages(this);
  await signIn.error().waitFor();
  assert.ok(await signIn.error().isVisible());
});

Then('she is not signed in', async function () {
  const { noteList } = await browserPages(this);
  assert.equal(await noteList.isOffered(), false, 'the signed-in navigation is showing');
});

Then('her/his note list is shown', async function () {
  const { noteList } = await browserPages(this);
  await this.page.getByTestId('note-list').waitFor();
  assert.ok(await noteList.isOffered());
});

// --- signing out ------------------------------------------------------------

Then('the public feed is shown', async function () {
  await this.page.getByTestId('public-feed').waitFor();
});

Then('no note list is offered', async function () {
  // Signing out refetches the session; wait for the navigation to settle on
  // visible state rather than reading it mid-transition.
  await this.page.getByTestId('nav-login').waitFor();
  await this.page.getByTestId('universe-private').waitFor({ state: 'detached' });
  const { noteList } = await browserPages(this);
  assert.equal(await noteList.isOffered(), false);
});

// --- the note list ----------------------------------------------------------

When('{word} opens her note list', async function (person) {
  if (!this.browserManualCookies) {
    await signInBrowser(this, person);
  }
  const { noteList } = await browserPages(this);
  await noteList.open();
});

Then('{string} is shown as private', async function (title) {
  const { noteList } = await browserPages(this);
  await noteList.waitForState(title, 'private');
  assert.match(await noteList.stateOf(title), /private/);
});

Then('{string} is shown as published', async function (title) {
  const { noteList } = await browserPages(this);
  await noteList.waitForState(title, 'published');
  assert.match(await noteList.stateOf(title), /published/);
});

Then('{string} is shown as pending publication', async function (title) {
  const { noteList } = await browserPages(this);
  await noteList.waitForState(title, 'pending publication');
  assert.match(await noteList.stateOf(title), /pending publication/);
});

When('{word} deletes it from her note list', async function (person) {
  await signInBrowser(this, person);
  const { noteList } = await browserPages(this);
  await noteList.open();
  const [title] = [...this.notes.keys()].slice(-1);
  await noteList.delete(title);
});

Then('{string} is no longer listed', async function (title) {
  const { noteList } = await browserPages(this);
  const titles = await noteList.titles();
  assert.ok(!titles.includes(title), `still listed: ${JSON.stringify(titles)}`);
});

// --- the editor -------------------------------------------------------------

When('{word} types {string} into the editor', async function (_person, text) {
  const { editor } = await browserPages(this);
  await editor.typeBody(unescape(text));
});

Then('the preview shows {string} as a heading', async function (text) {
  const { editor } = await browserPages(this);
  const heading = editor.previewHeading(1);
  await heading.waitFor();
  assert.equal((await heading.textContent())?.trim(), text);
});

When('{word} enters the tags {string} and {string}', async function (_person, first, second) {
  const { editor } = await browserPages(this);
  await editor.setTags([first, second]);
});

When('{word} saves the note', async function (_person) {
  const { editor } = await browserPages(this);
  await editor.save();
});

Then('the note is shown with the tags {string} and {string}', async function (first, second) {
  const { editor } = await browserPages(this);
  await this.page.waitForFunction(
    () => document.querySelector('[data-testid="note-editor"]')?.getAttribute('data-dirty') === 'false',
  );
  await this.page
    .locator(`[data-testid="editor-tag"]:text-is("${first}")`)
    .waitFor();
  await this.page
    .locator(`[data-testid="editor-tag"]:text-is("${second}")`)
    .waitFor();
  const shown = await editor.tags();
  assert.deepEqual([...shown].sort(), [first, second].sort());
});

When('{word} requests publication from the editor', async function (person) {
  await signInBrowser(this, person);
  const { editor } = await browserPages(this);
  const [title] = [...this.notes.keys()].slice(-1);
  await editor.openById(noteId(this, title));
  await editor.requestPublication();
});

Then('the note is shown as pending publication', async function () {
  const { editor } = await browserPages(this);
  assert.match(await editor.state().textContent(), /pending/);
});

When('{word} opens that note', async function (person) {
  await signInBrowser(this, person);
  const { editor } = await browserPages(this);
  const [title] = [...this.notes.keys()].slice(-1);
  await editor.openById(noteId(this, title));
});

Then('she is shown the rejection reason {string}', async function (reason) {
  const { editor } = await browserPages(this);
  await editor.rejectionReason().waitFor();
  assert.match(await editor.rejectionReason().textContent(), new RegExp(reason));
});

// --- the admin area ---------------------------------------------------------

When('{word} opens the moderation queue and approves {string}', async function (person, title) {
  await signInBrowser(this, person);
  const { admin } = await browserPages(this);
  await admin.openModeration();
  await admin.approve(title);
});

When('{word} bans {word} from the account list', async function (admin, target) {
  await signInBrowser(this, admin);
  const pages = await browserPages(this);
  await pages.admin.openUsers();
  await pages.admin.ban(this.people.get(target).userName);
});

Then('{word} is shown as banned in the account list', async function (target) {
  const { admin } = await browserPages(this);
  assert.match(await admin.stateOf(this.people.get(target).userName), /banned/);
});

When('{word} navigates to the administration area', async function (person) {
  await signInBrowser(this, person);
  const { admin } = await browserPages(this);
  await admin.goto('/admin/moderation');
});

Then('she is refused access', async function () {
  const { admin } = await browserPages(this);
  await admin.forbidden().waitFor();
  assert.ok(await admin.forbidden().isVisible());
});

Then('no administration navigation is offered to her', async function () {
  const { admin } = await browserPages(this);
  assert.equal(await admin.navigation().isVisible(), false);
});

When('{word} opens the administration area', async function (person) {
  await signInBrowser(this, person);
  const { admin } = await browserPages(this);
  await admin.openModeration();
});

Then(
  'he is offered the moderation queue, the account list, all notes and categories',
  async function () {
    for (const id of [
      'nav-admin-moderation',
      'nav-admin-users',
      'nav-admin-notes',
      'nav-admin-categories',
    ]) {
      await this.page.getByTestId(id).waitFor();
      assert.ok(await this.page.getByTestId(id).isVisible(), `${id} is not offered`);
    }
  },
);

// --- owner pages ------------------------------------------------------------

function userNameOf(world, person) {
  return world.people.get(person)?.userName ?? person.toLowerCase();
}

function lastNoteTitle(world) {
  return [...world.notes.keys()].slice(-1)[0];
}

When('a visitor opens {string} and follows the link to its owner', async function (title) {
  const { publicNote } = await browserPages(this);
  await signOutBrowser(this);
  await publicNote.openById(noteId(this, title));
  await publicNote.followOwner();
});

When('a visitor follows the owner link of {string} in the public feed', async function (title) {
  const { feed } = await browserPages(this);
  await signOutBrowser(this);
  await feed.open();
  await feed.followOwner(title);
});

When('a visitor opens the owner page of {word}', async function (person) {
  const { owner } = await browserPages(this);
  await signOutBrowser(this);
  await owner.open(userNameOf(this, person));
});

When('{word} opens the owner page of {word}', async function (_viewer, person) {
  // The viewer's session, set by "is signed in", is kept on purpose.
  const { owner } = await browserPages(this);
  await owner.open(userNameOf(this, person));
});

When('a visitor opens that note from the owner page of {word}', async function (person) {
  const { owner } = await browserPages(this);
  await signOutBrowser(this);
  await owner.open(userNameOf(this, person));
  await owner.openNote(lastNoteTitle(this));
});

When('a visitor tries to open the owner page of {word}', async function (person) {
  const { owner } = await browserPages(this);
  await signOutBrowser(this);
  await owner.attemptOpen(userNameOf(this, person));
});

Then('the owner page of {word} is shown', async function (person) {
  const { owner } = await browserPages(this);
  assert.equal((await owner.shownUserName())?.trim(), userNameOf(this, person));
});

Then('the owner page shows {string}', async function (title) {
  const { owner } = await browserPages(this);
  const titles = await owner.titles();
  assert.ok(titles.includes(title), `expected ${title}, the owner page showed ${JSON.stringify(titles)}`);
});

Then('the owner page shows neither {string} nor {string}', async function (first, second) {
  const { owner } = await browserPages(this);
  const titles = await owner.titles();
  for (const title of [first, second]) {
    assert.ok(!titles.includes(title), `did not expect ${title}, saw ${JSON.stringify(titles)}`);
  }
});

Then('the owner page does not show {string}', async function (title) {
  const { owner } = await browserPages(this);
  const titles = await owner.titles();
  assert.ok(!titles.includes(title), `did not expect ${title}, saw ${JSON.stringify(titles)}`);
});

Then('the visitor is told the page does not exist', async function () {
  const { owner } = await browserPages(this);
  await owner.notFound().waitFor();
  assert.ok(await owner.notFound().isVisible());
});

// --- tag pages --------------------------------------------------------------

Given(
  '{word} owns a published note titled {string} tagged {string}',
  async function (person, title, tag) {
    await createNote(this, person, title, { tags: [tag] });
    await publishNote(this, person, title);
  },
);

Given(
  '{word} owns a private note titled {string} tagged {string}',
  async function (person, title, tag) {
    await createNote(this, person, title, { tags: [tag] });
  },
);

When('a visitor opens {string} and follows its tag {string}', async function (title, tag) {
  const { publicNote } = await browserPages(this);
  await signOutBrowser(this);
  await publicNote.openById(noteId(this, title));
  await publicNote.followTag(tag);
});

When('a visitor opens the tag page of {string}', async function (name) {
  const { tag } = await browserPages(this);
  await signOutBrowser(this);
  await tag.open(name);
});

When(
  'a visitor follows the owner link of {string} on the tag page of {string}',
  async function (title, name) {
    const { tag } = await browserPages(this);
    await signOutBrowser(this);
    await tag.open(name);
    await tag.followOwner(title);
  },
);

Then('the tag page of {string} is shown', async function (name) {
  const { tag } = await browserPages(this);
  assert.equal((await tag.shownTagName())?.trim(), name);
});

Then('the tag page shows {string}', async function (title) {
  const { tag } = await browserPages(this);
  const titles = await tag.titles();
  assert.ok(titles.includes(title), `expected ${title}, the tag page showed ${JSON.stringify(titles)}`);
});

Then('the tag page shows {string} and {string}', async function (first, second) {
  const { tag } = await browserPages(this);
  const titles = await tag.titles();
  for (const title of [first, second]) {
    assert.ok(titles.includes(title), `expected ${title}, the tag page showed ${JSON.stringify(titles)}`);
  }
});

Then('the tag page does not show {string}', async function (title) {
  const { tag } = await browserPages(this);
  const titles = await tag.titles();
  assert.ok(!titles.includes(title), `did not expect ${title}, saw ${JSON.stringify(titles)}`);
});

Then('the tag page reports that no published note carries the tag', async function () {
  const { tag } = await browserPages(this);
  await tag.empty().waitFor();
  assert.deepEqual(await tag.titles(), []);
});

// --- the tag index ----------------------------------------------------------

When('a visitor with no account opens the tag index from the navigation', async function () {
  const { feed, tagIndex } = await browserPages(this);
  await signOutBrowser(this);
  await feed.open();
  await feed.openTagIndexFromNavigation();
  this.tagIndexNames = await tagIndex.names();
});

When('a visitor follows {string} in the tag index', async function (name) {
  const { tagIndex } = await browserPages(this);
  await signOutBrowser(this);
  await tagIndex.open();
  await tagIndex.follow(name);
});

Then('{string} is offered in the tag index', function (name) {
  assert.ok(this.tagIndexNames.includes(name), `expected ${name}, saw ${JSON.stringify(this.tagIndexNames)}`);
});

Then('{string} is not offered in the tag index', function (name) {
  assert.ok(!this.tagIndexNames.includes(name), `did not expect ${name}, saw ${JSON.stringify(this.tagIndexNames)}`);
});

// --- editor categories, admin categories, category index and category page --

When('{word} selects the categories {string} and {string}', async function (_person, first, second) {
  const { editor } = await browserPages(this);
  await editor.selectCategory(first);
  await editor.selectCategory(second);
});

Then('the note is shown with the categories {string} and {string}', async function (first, second) {
  const { editor } = await browserPages(this);
  await this.page.getByTestId('editor-category').filter({ hasText: first }).waitFor();
  await this.page.getByTestId('editor-category').filter({ hasText: second }).waitFor();
  const actual = await editor.categories();
  assert.deepEqual([...actual].sort(), [first, second].sort());
});

When(
  '{word} opens the categories administration screen and creates {string} with description {string}',
  async function (person, name, description) {
    await signInBrowser(this, person);
    const { admin } = await browserPages(this);
    await admin.openCategories();
    await admin.createCategory(name, description);
  },
);

When(
  '{word} opens the categories administration screen and creates {string} in group {string} with description {string}',
  async function (person, name, groupLabel, description) {
    await signInBrowser(this, person);
    const { admin } = await browserPages(this);
    await admin.openCategories();
    await admin.createCategory(name, description, groupLabel);
  },
);

Then(
  '{string} is shown under group {string} in the categories administration list',
  async function (name, groupLabel) {
    const { admin } = await browserPages(this);
    assert.equal(await admin.categoryGroupOf(name), groupLabel);
  },
);

When(
  '{word} opens the categories administration screen and renames {string} to {string} with description {string}',
  async function (person, oldName, newName, description) {
    await signInBrowser(this, person);
    const { admin } = await browserPages(this);
    await admin.openCategories();
    await admin.renameCategory(oldName, newName, description);
  },
);

When(
  '{word} opens the categories administration screen and deletes {string}',
  async function (person, name) {
    await signInBrowser(this, person);
    const { admin } = await browserPages(this);
    await admin.openCategories();
    await admin.deleteCategory(name);
  },
);

Then('{string} is shown in the categories administration list', async function (name) {
  const { admin } = await browserPages(this);
  const names = await admin.categoryNames();
  assert.ok(names.includes(name), `expected "${name}" in ${JSON.stringify(names)}`);
});

Then('{string} is no longer shown in the categories administration list', async function (name) {
  const { admin } = await browserPages(this);
  const names = await admin.categoryNames();
  assert.ok(!names.includes(name), `did not expect "${name}" in ${JSON.stringify(names)}`);
});

When('a visitor with no account opens the category index from the navigation', async function () {
  const { feed, categoryIndex } = await browserPages(this);
  await signOutBrowser(this);
  await feed.open();
  await feed.openCategoryIndexFromNavigation();
  this.categoryIndexNames = await categoryIndex.names();
});

When('a visitor follows {string} in the category index', async function (name) {
  const { categoryIndex } = await browserPages(this);
  await categoryIndex.follow(name);
});

Then('{string} is offered in the category index', function (name) {
  assert.ok(
    this.categoryIndexNames.includes(name),
    `expected "${name}" in ${JSON.stringify(this.categoryIndexNames)}`,
  );
});

Then('the category index shows {string} under {string}', async function (name, groupLabel) {
  const { categoryIndex } = await browserPages(this);
  const names = await categoryIndex.namesInGroup(groupLabel);
  assert.ok(names.includes(name), `expected "${name}" under "${groupLabel}", saw ${JSON.stringify(names)}`);
});

When('a visitor opens {string} and follows its category {string}', async function (title, name) {
  const { publicNote } = await browserPages(this);
  await signOutBrowser(this);
  await publicNote.openById(noteId(this, title));
  await publicNote.followCategory(name);
});

When('a visitor opens the category page of {string}', async function (slug) {
  const { category } = await browserPages(this);
  await signOutBrowser(this);
  await category.open(slug);
});

Given('no category uses the slug {string}', async function (slug) {
  const { response } = await this.anonymous(
    'GET',
    `/public/categories/${encodeURIComponent(slug)}/notes`,
  );
  assert.equal(response.status, 404);
});

Then('the category page of {string} is shown', async function (name) {
  const { category } = await browserPages(this);
  assert.equal((await category.shownCategoryName())?.trim(), name);
});

Then('the category page shows {string}', async function (title) {
  const { category } = await browserPages(this);
  const titles = await category.titles();
  assert.ok(titles.includes(title), `expected "${title}", saw ${JSON.stringify(titles)}`);
});

Then('the category page shows {string} and {string}', async function (first, second) {
  const { category } = await browserPages(this);
  const titles = await category.titles();
  for (const title of [first, second]) {
    assert.ok(titles.includes(title), `expected "${title}", saw ${JSON.stringify(titles)}`);
  }
});

Then('the category page does not show {string}', async function (title) {
  const { category } = await browserPages(this);
  const titles = await category.titles();
  assert.ok(!titles.includes(title), `did not expect "${title}", saw ${JSON.stringify(titles)}`);
});

Then('the category page reports that no published note carries the category', async function () {
  const { category } = await browserPages(this);
  await category.empty().waitFor();
  assert.deepEqual(await category.titles(), []);
});

Then('the category page reports that the category does not exist', async function () {
  const { category } = await browserPages(this);
  await category.notFound().waitFor();
  assert.ok(await category.notFound().isVisible());
});

// --- sidebar menu & multi-tag combinations ----------------------------------

const DESKTOP_VIEWPORT = { width: 1280, height: 800 };
const MOBILE_VIEWPORT = { width: 390, height: 844 };

When('a visitor opens the landing page on a desktop viewport', async function () {
  const { feed } = await browserPages(this);
  await signOutBrowser(this);
  await this.page.setViewportSize(DESKTOP_VIEWPORT);
  await feed.open();
});

When('a visitor opens the landing page on a mobile viewport', async function () {
  const { feed } = await browserPages(this);
  await signOutBrowser(this);
  await this.page.setViewportSize(MOBILE_VIEWPORT);
  await feed.open();
});

Then('the sidebar menu is open and the menu button shows a cross', async function () {
  const { sidebar } = await browserPages(this);
  assert.equal(await sidebar.state(), 'open');
  assert.equal(await sidebar.toggleState(), 'open');
  assert.equal(await sidebar.toggleButton().getAttribute('aria-expanded'), 'true');
});

Then('the sidebar menu is closed and the menu button shows three lines', async function () {
  const { sidebar } = await browserPages(this);
  assert.equal(await sidebar.state(), 'closed');
  assert.equal(await sidebar.toggleState(), 'closed');
  assert.equal(await sidebar.toggleButton().getAttribute('aria-expanded'), 'false');
});

Then('the sidebar menu is closed', async function () {
  const { sidebar } = await browserPages(this);
  assert.equal(await sidebar.state(), 'closed');
});

Then('the sidebar menu is still closed', async function () {
  const { sidebar } = await browserPages(this);
  assert.equal(await sidebar.state(), 'closed');
});

Then('the sidebar menu is open with a backdrop', async function () {
  const { sidebar } = await browserPages(this);
  assert.equal(await sidebar.state(), 'open');
  await sidebar.backdrop().waitFor();
  assert.ok(await sidebar.backdrop().isVisible());
});

When('the visitor toggles the sidebar menu button', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.toggle();
});

When('the visitor reloads the page', async function () {
  await this.page.reload({ waitUntil: 'domcontentloaded' });
  await this.page.getByTestId('sidebar').waitFor();
});

When('the visitor follows the category {string} in the sidebar', async function (name) {
  const { sidebar } = await browserPages(this);
  await sidebar.followCategory(name);
});

Then('the sidebar categories tab shows {string}', async function (name) {
  const { sidebar } = await browserPages(this);
  const names = await sidebar.categoryNames();
  assert.ok(names.includes(name), `expected "${name}" in ${JSON.stringify(names)}`);
});

Then(
  'the sidebar shows category group headings {string}, {string} and {string} in that order',
  async function (first, second, third) {
    const { sidebar } = await browserPages(this);
    const headings = await sidebar.categoryGroupHeadings();
    assert.deepEqual(headings, [first, second, third]);
  },
);

Then('the sidebar group {string} lists {string}', async function (groupLabel, name) {
  const { sidebar } = await browserPages(this);
  const names = await sidebar.categoryNamesInGroup(groupLabel);
  assert.ok(names.includes(name), `expected "${name}" in "${groupLabel}", saw ${JSON.stringify(names)}`);
});

Then(
  'the sidebar group {string} lists {string} before {string}',
  async function (groupLabel, first, second) {
    const { sidebar } = await browserPages(this);
    const names = await sidebar.categoryNamesInGroup(groupLabel);
    const a = names.indexOf(first);
    const b = names.indexOf(second);
    assert.ok(a >= 0 && b >= 0, `expected both in "${groupLabel}", saw ${JSON.stringify(names)}`);
    assert.ok(a < b, `expected "${first}" before "${second}", saw ${JSON.stringify(names)}`);
  },
);

When('the visitor switches to the sidebar tags tab', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.openTagsTab();
});

When('the visitor filters sidebar tags by {string}', async function (query) {
  const { sidebar } = await browserPages(this);
  await sidebar.filterTags(query);
});

When('the visitor filters sidebar tags by {string} and presses Enter', async function (query) {
  const { sidebar } = await browserPages(this);
  await this.page.getByTestId('sidebar-tag-item').first().waitFor();
  await sidebar.filterTagsAndSubmit(query);
});

Then('the sidebar tags list shows {string}', async function (name) {
  const { sidebar } = await browserPages(this);
  await this.page
    .locator(`[data-testid="sidebar-tag-item"][data-tag="${name}"]`)
    .waitFor();
  const names = await sidebar.tagNames();
  assert.ok(names.includes(name), `expected "${name}" in ${JSON.stringify(names)}`);
});

Then('the sidebar tags list does not show {string}', async function (name) {
  const { sidebar } = await browserPages(this);
  await this.page
    .locator(`[data-testid="sidebar-tag-item"][data-tag="${name}"]`)
    .waitFor({ state: 'detached' });
  const names = await sidebar.tagNames();
  assert.ok(!names.includes(name), `did not expect "${name}" in ${JSON.stringify(names)}`);
});

Then('the sidebar tags list reports no matching tags', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.noTagMatch().waitFor();
  assert.ok(await sidebar.noTagMatch().isVisible());
});

Given(
  '{int} distinct published tags exist where {string} appears on {int} published notes',
  async function (totalTags, popularTag, popularCount) {
    for (let i = 1; i <= popularCount; i += 1) {
      const title = `Popular note ${i}`;
      await createNote(this, 'Priya', title, { tags: [popularTag] });
      await publishNote(this, 'Priya', title);
    }
    for (let i = 1; i < totalTags; i += 1) {
      const tag = `tag-${String(i).padStart(2, '0')}`;
      const title = `Single tag note ${i}`;
      await createNote(this, 'Priya', title, { tags: [tag] });
      await publishNote(this, 'Priya', title);
    }
  },
);

Then(
  '{string} is the first tag in the sidebar with count {int}',
  async function (expectedName, expectedCount) {
    const { sidebar } = await browserPages(this);
    const first = await sidebar.firstTagWithCount();
    assert.equal(first.name, expectedName);
    assert.equal(first.count, expectedCount);
  },
);

Then('the sidebar tags list shows {int} tags with a show more control', async function (count) {
  const { sidebar } = await browserPages(this);
  await sidebar.showMoreButton().waitFor();
  const names = await sidebar.tagNames();
  assert.equal(names.length, count, `expected ${count} tags, saw ${names.length}`);
});

When('the visitor clicks show more in the sidebar tags tab', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.showMoreTags();
});

Then('the sidebar tags list shows {int} tags', async function (count) {
  const { sidebar } = await browserPages(this);
  await this.page.waitForFunction(
    (expected) => document.querySelectorAll('[data-testid="sidebar-tag-item"]').length === expected,
    count,
  );
  const names = await sidebar.tagNames();
  assert.equal(names.length, count);
});

When('a visitor opens the tag page of {string} on a desktop viewport', async function (name) {
  const { tag } = await browserPages(this);
  await signOutBrowser(this);
  await this.page.setViewportSize(DESKTOP_VIEWPORT);
  await tag.open(name);
});

When(
  'a visitor opens the combined tag page for {string} with {string} on a desktop viewport',
  async function (first, second) {
    const { tag } = await browserPages(this);
    await signOutBrowser(this);
    await this.page.setViewportSize(DESKTOP_VIEWPORT);
    await tag.openCombined(first, second);
  },
);

Then('the sidebar tags tab is active with selected chip {string}', async function (tag) {
  const { sidebar } = await browserPages(this);
  assert.equal(await sidebar.activeTab(), 'tags');
  const chips = await sidebar.selectedChips();
  assert.deepEqual(chips, [tag]);
});

When('the visitor selects the tag {string} in the sidebar', async function (tag) {
  const { sidebar } = await browserPages(this);
  await sidebar.selectTag(tag);
  await this.page
    .locator(`[data-testid="sidebar-tag-chip"][data-tag="${tag}"]`)
    .waitFor();
});

Then(
  'the sidebar tags tab shows selected chips {string} and {string}',
  async function (first, second) {
    const { sidebar } = await browserPages(this);
    const chips = await sidebar.selectedChips();
    assert.deepEqual(chips, [first, second]);
  },
);

When('the visitor removes the tag chip {string} in the sidebar', async function (tag) {
  const { sidebar } = await browserPages(this);
  await sidebar.removeChip(tag);
  await this.page
    .locator(`[data-testid="sidebar-tag-chip"][data-tag="${tag}"]`)
    .waitFor({ state: 'detached' });
});

When('the visitor clears all selected tags in the sidebar', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.clearAllTags();
});

Then('the tag index page is shown', async function () {
  await this.page.getByTestId('tags-page').waitFor();
  assert.ok(await this.page.getByTestId('tags-page').isVisible());
});

// --- note types (browser) ---------------------------------------------------

Then(
  'he is offered the moderation queue, the account list, all notes, categories and note types',
  async function () {
    for (const id of [
      'nav-admin-moderation',
      'nav-admin-users',
      'nav-admin-notes',
      'nav-admin-categories',
      'nav-admin-note-types',
    ]) {
      await this.page.getByTestId(id).waitFor();
      assert.ok(await this.page.getByTestId(id).isVisible(), `${id} is not offered`);
    }
  },
);

When('{word} opens the note types administration screen', async function (person) {
  await signInBrowser(this, person);
  const { admin } = await browserPages(this);
  await admin.goto('/admin/note-types');
  await this.page.getByTestId('admin-note-types').waitFor();
});

Then('{string} is shown in the note types administration list', async function (name) {
  const row = this.page.locator(
    `[data-testid="admin-note-type-row"][data-note-type-name="${name}"]`,
  );
  await row.waitFor();
  assert.ok(await row.isVisible());
});

Then('{string} is no longer shown in the note types administration list', async function (name) {
  const row = this.page.locator(
    `[data-testid="admin-note-type-row"][data-note-type-name="${name}"]`,
  );
  assert.equal(await row.count(), 0);
});

Then('{string} is shown as locked in the note types administration list', async function (name) {
  const row = this.page.locator(
    `[data-testid="admin-note-type-row"][data-note-type-name="${name}"]`,
  );
  await row.waitFor();
  assert.equal(await row.getAttribute('data-locked'), 'true');
  assert.ok(await row.getByTestId('admin-note-type-locked').isVisible());
  assert.equal(await row.getByTestId('admin-note-type-edit').count(), 0);
  assert.equal(await row.getByTestId('admin-note-type-delete').count(), 0);
});

When(
  '{word} starts a new note titled {string} with note type {string} and saves it',
  async function (person, title, typeName) {
    await signInBrowser(this, person);
    const { editor } = await browserPages(this);
    await editor.goto('/notes/new');
    await this.page.getByTestId('note-editor').waitFor();
    const select = this.page.getByTestId('editor-note-type-select');
    await select.waitFor();
    await select.selectOption({ label: typeName });
    await this.page.getByTestId('editor-title').fill(title);
    await this.page.getByTestId('editor-save').click();
    await this.page.getByTestId('editor-note-type-fixed').waitFor();
  },
);

Then('the editor shows the note type {string} as fixed', async function (typeName) {
  const fixed = this.page.getByTestId('editor-note-type-fixed');
  await fixed.waitFor();
  assert.equal((await fixed.textContent())?.trim(), typeName);
  assert.equal(await this.page.getByTestId('editor-note-type-select').count(), 0);
});

Then('{string} shows the note type badge {string}', async function (title, typeName) {
  const card = this.page.locator(`[data-testid="feed-item"][data-title="${title}"]`);
  await card.waitFor();
  await card.hover();
  const badge = card.getByTestId('feed-item-note-type');
  assert.equal((await badge.textContent())?.trim(), typeName);
});

When('the visitor filters the public feed by note type {string}', async function (typeName) {
  const filter = this.page.getByTestId('feed-note-type-filter');
  await filter.waitFor();
  await filter.selectOption({ label: typeName });
});

When('a visitor opens the public feed', async function () {
  const { feed } = await browserPages(this);
  await signOutBrowser(this);
  await feed.open();
});

Then('the public feed shows {string}', async function (title) {
  const card = this.page.locator(`[data-testid="feed-item"][data-title="${title}"]`);
  await card.waitFor();
  assert.ok(await card.isVisible());
});

Then('the public feed does not show {string}', async function (title) {
  const card = this.page.locator(`[data-testid="feed-item"][data-title="${title}"]`);
  await card.waitFor({ state: 'detached' });
  assert.equal(await card.count(), 0);
});

// --- edit note view (browser) -----------------------------------------------

When('{word} switches to the preview tab', async function (_person) {
  await this.page.getByTestId('editor-tab-preview').click();
  await this.page.getByTestId('editor-preview').waitFor();
});

Then('the abstract counter shows {string}', async function (expected) {
  const counter = this.page.getByTestId('editor-abstract-counter');
  await counter.waitFor();
  assert.equal((await counter.textContent())?.trim(), expected);
});

When('{word} enters an abstract of {int} characters', async function (_person, length) {
  const value = 'a'.repeat(length);
  this.lastAbstract = value;
  await this.page.getByTestId('editor-abstract').fill(value);
});

Then('the editor shows the saved abstract', async function () {
  await this.page.waitForFunction(
    () => document.querySelector('[data-testid="note-editor"]')?.getAttribute('data-dirty') === 'false',
  );
  assert.equal(await this.page.getByTestId('editor-abstract').inputValue(), this.lastAbstract);
});

When('{word} opens the new note editor', async function (person) {
  await signInBrowser(this, person);
  const { editor } = await browserPages(this);
  await editor.goto('/notes/new');
  await this.page.getByTestId('note-editor').waitFor();
});

Then('the note type selector defaults to {string}', async function (expected) {
  const select = this.page.getByTestId('editor-note-type-select');
  await select.waitFor();
  const selectedLabel = await select.evaluate(
    (el) => el.options[el.selectedIndex]?.text ?? '',
  );
  assert.equal(selectedLabel, expected);
});

When(
  '{word} selects the note type {string} and enters the title {string}',
  async function (_person, typeName, title) {
    await this.page.getByTestId('editor-note-type-select').selectOption({ label: typeName });
    await this.page.getByTestId('editor-title').fill(title);
  },
);

When('{word} types {string} into the tag input', async function (_person, text) {
  const input = this.page.getByTestId('editor-tag-input');
  await input.click();
  await input.fill(text);
});

Then('the tag suggestions offer {string}', async function (tagName) {
  const option = this.page.locator(
    `[data-testid="editor-tag-suggestion"][data-tag-name="${tagName}"]`,
  );
  await option.waitFor();
  assert.ok(await option.isVisible());
});

When('{word} selects the tag suggestion {string}', async function (_person, tagName) {
  const option = this.page.locator(
    `[data-testid="editor-tag-suggestion"][data-tag-name="${tagName}"]`,
  );
  await option.click();
});

When('{word} adds the tag {string}', async function (_person, tagName) {
  const input = this.page.getByTestId('editor-tag-input');
  await input.fill(tagName);
  await input.press('Enter');
});

When('{word} opens the categories dropdown', async function (_person) {
  await this.page.getByTestId('editor-categories-trigger').click();
  await this.page.getByTestId('editor-categories-menu').waitFor();
});

When('{word} checks the categories {string} and {string}', async function (_person, first, second) {
  const { editor } = await browserPages(this);
  await editor.selectCategory(first);
  await editor.selectCategory(second);
});

When('{word} opens that note in the editor', async function (person) {
  await signInBrowser(this, person);
  const { editor } = await browserPages(this);
  await editor.openById(noteId(this, lastNoteTitle(this)));
});

Then('the note is not marked as modified', async function () {
  await this.page.waitForFunction(
    () => document.querySelector('[data-testid="note-editor"]')?.getAttribute('data-dirty') === 'false',
  );
  assert.equal(await this.page.getByTestId('editor-dirty-indicator').count(), 0);
});

Then('the note is marked as modified', async function () {
  await this.page.getByTestId('editor-dirty-indicator').waitFor();
  assert.ok(await this.page.getByTestId('editor-dirty-indicator').isVisible());
});

Then('the save button is disabled', async function () {
  assert.equal(await this.page.getByTestId('editor-save').isDisabled(), true);
});

Then('the save button is enabled', async function () {
  assert.equal(await this.page.getByTestId('editor-save').isDisabled(), false);
});

// --- public notes card view switcher (browser) ------------------------------

Then('{string} shows the summary {string}', async function (title, expected) {
  const card = this.page.locator(`[data-testid="feed-item"][data-title="${title}"]`);
  await card.waitFor();
  const summary = card.getByTestId('feed-item-summary');
  await summary.waitFor();
  assert.equal((await summary.textContent())?.trim(), expected);
});

Then('{string} shows its updated date', async function (title) {
  const card = this.page.locator(`[data-testid="feed-item"][data-title="${title}"]`);
  await card.waitFor();
  await card.hover();
  const updated = card.getByTestId('feed-item-updated');
  await updated.waitFor();
  const dateTime = await updated.getAttribute('datetime');
  assert.ok(dateTime && !Number.isNaN(Date.parse(dateTime)), `expected valid datetime, got ${dateTime}`);
  assert.ok(((await updated.textContent()) ?? '').trim().length > 0);
});

Then('{string} shows a snippet of at most {int} characters', async function (title, maxLen) {
  const card = this.page.locator(`[data-testid="feed-item"][data-title="${title}"]`);
  await card.waitFor();
  const summary = card.getByTestId('feed-item-summary');
  await summary.waitFor();
  assert.equal(await summary.getAttribute('data-summary-source'), 'snippet');
  const text = ((await summary.textContent()) ?? '').trim();
  assert.ok(text.length > 0 && text.length <= maxLen, `expected 1..${maxLen} chars, got ${text.length}: "${text}"`);
  assert.ok(text.endsWith('…'), `expected truncated snippet to end with ellipsis: "${text}"`);
});

Then('the public notes view is in {string} mode', async function (expectedMode) {
  const list = this.page.getByTestId('public-notes-list');
  await list.waitFor();
  assert.equal(await list.getAttribute('data-view-mode'), expectedMode);
});

When('the visitor switches the public notes view to {string}', async function (mode) {
  await this.page.getByTestId(`view-mode-${mode}`).click();
});

Then('the public note page shows the abstract {string}', async function (expected) {
  const abstract = this.page.getByTestId('note-abstract');
  await abstract.waitFor();
  assert.equal((await abstract.textContent())?.trim(), expected);
});

// --- clickable cards, my notes actions, and owner detail view ---------------

Given(
  '{word} owns a private note titled {string} of type {string}',
  async function (person, title, slugOrName) {
    this.lastActor = person;
    const { response, body } = await this.anonymous('GET', '/public/note-types');
    assert.equal(response.status, 200, JSON.stringify(body));
    const needle = slugOrName.toLowerCase();
    const match = body.items.find(
      (nt) => nt.slug.toLowerCase() === needle || nt.name.toLowerCase() === needle,
    );
    assert.ok(match, `note type "${slugOrName}" not found`);
    await createNote(this, person, title, { noteTypeId: match.id });
  },
);

When('the visitor clicks the card body of {string}', async function (title) {
  const card = this.page.locator(`[data-testid="feed-item"][data-title="${title}"]`);
  await card.waitFor();
  await card.getByTestId('feed-item-summary').click();
  await this.page.getByTestId('public-note').waitFor();
});

Then('the public note page for {string} is shown', async function (title) {
  const { publicNote } = await browserPages(this);
  await this.page.getByTestId('public-note').waitFor();
  assert.equal((await publicNote.title())?.trim(), title);
});

When('{word} switches her note list view to {string}', async function (_person, mode) {
  const { noteList } = await browserPages(this);
  await noteList.switchViewMode(mode);
});

Then('her note list view is in {string} mode', async function (expectedMode) {
  const { noteList } = await browserPages(this);
  assert.equal(await noteList.viewMode(), expectedMode);
});

When('{word} filters her note list by note type {string}', async function (_person, label) {
  const { noteList } = await browserPages(this);
  await noteList.filterByNoteType(label);
});

Then('her note list shows only {string}', async function (expectedTitle) {
  await this.page.waitForFunction((title) => {
    const els = [...document.querySelectorAll('[data-testid="note-row-title"]')];
    return els.length === 1 && els[0].textContent?.trim() === title;
  }, expectedTitle);
  const { noteList } = await browserPages(this);
  assert.deepEqual(
    (await noteList.titles()).map((t) => t.trim()),
    [expectedTitle],
  );
});

When('{word} clicks the card of {string}', async function (_person, title) {
  const { noteList } = await browserPages(this);
  await noteList.openCard(title);
});

Then('the owner note detail page for {string} is shown', async function (title) {
  const { noteDetail } = await browserPages(this);
  await this.page.getByTestId('owner-note').waitFor();
  assert.equal((await noteDetail.title())?.trim(), title);
});

When('{word} chooses {string} from the action menu of {string}', async function (_person, action, title) {
  const { noteList } = await browserPages(this);
  await noteList.chooseAction(title, action);
});

Then('the note editor for {string} is shown', async function (expectedTitle) {
  await this.page.getByTestId('note-editor').waitFor();
  await this.page.waitForFunction(
    (title) => {
      const input = document.querySelector('[data-testid="editor-title"]');
      return input instanceof HTMLInputElement && input.value === title;
    },
    expectedTitle,
  );
  assert.equal(await this.page.getByTestId('editor-title').inputValue(), expectedTitle);
});

When('{word} opens the owner note detail page for {string}', async function (person, title) {
  await signInBrowser(this, person);
  const { noteDetail } = await browserPages(this);
  await noteDetail.openById(noteId(this, title));
});

Then('the owner note detail page shows {string} as private', async function (title) {
  const { noteDetail } = await browserPages(this);
  await this.page.getByTestId('owner-note').waitFor();
  assert.equal((await noteDetail.title())?.trim(), title);
  await noteDetail.state().filter({ hasText: 'private' }).waitFor();
});

Then('the owner note detail page shows the abstract {string}', async function (expected) {
  const { noteDetail } = await browserPages(this);
  await noteDetail.abstract().waitFor();
  assert.equal((await noteDetail.abstract().textContent())?.trim(), expected);
});

When('{word} chooses {string} from the detail action menu', async function (_person, action) {
  const { noteDetail } = await browserPages(this);
  await noteDetail.chooseAction(action);
});

Then('the editor shows the abstract {string}', async function (expected) {
  const input = this.page.getByTestId('editor-abstract');
  await input.waitFor();
  assert.equal(await input.inputValue(), expected);
});

Then('the editor shows the note as private', async function () {
  const state = this.page.getByTestId('editor-state');
  await state.filter({ hasText: 'private' }).waitFor();
});

// --- sidebar notes tab ------------------------------------------------------

Given('{int} published notes exist', async function (total) {
  for (let i = 1; i <= total; i += 1) {
    const title = `Published note ${String(i).padStart(2, '0')}`;
    await createNote(this, 'Priya', title);
    await publishNote(this, 'Priya', title);
  }
});

When('the visitor switches to the sidebar notes tab', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.openNotesTab();
});

When('the visitor filters sidebar notes by {string}', async function (query) {
  const { sidebar } = await browserPages(this);
  await sidebar.filterNotes(query);
});

Then('the sidebar notes list shows {string} and {string}', async function (first, second) {
  const { sidebar } = await browserPages(this);
  await this.page.locator(`[data-testid="sidebar-note-item"][data-title="${first}"]`).waitFor();
  await this.page.locator(`[data-testid="sidebar-note-item"][data-title="${second}"]`).waitFor();
  const titles = (await sidebar.noteTitles()).map((t) => t.trim());
  assert.ok(titles.includes(first), `expected "${first}" in ${JSON.stringify(titles)}`);
  assert.ok(titles.includes(second), `expected "${second}" in ${JSON.stringify(titles)}`);
});

Then('the sidebar notes list still shows {string} and {string}', async function (first, second) {
  const { sidebar } = await browserPages(this);
  await this.page.locator(`[data-testid="sidebar-note-item"][data-title="${first}"]`).waitFor();
  await this.page.locator(`[data-testid="sidebar-note-item"][data-title="${second}"]`).waitFor();
  const titles = (await sidebar.noteTitles()).map((t) => t.trim());
  assert.ok(titles.includes(first), `expected "${first}" in ${JSON.stringify(titles)}`);
  assert.ok(titles.includes(second), `expected "${second}" in ${JSON.stringify(titles)}`);
});

Then('the sidebar notes list shows {string}', async function (title) {
  const { sidebar } = await browserPages(this);
  await this.page.locator(`[data-testid="sidebar-note-item"][data-title="${title}"]`).waitFor();
  const titles = (await sidebar.noteTitles()).map((t) => t.trim());
  assert.ok(titles.includes(title), `expected "${title}" in ${JSON.stringify(titles)}`);
});

Then('the sidebar notes list does not show {string}', async function (title) {
  const { sidebar } = await browserPages(this);
  await this.page
    .locator(`[data-testid="sidebar-note-item"][data-title="${title}"]`)
    .waitFor({ state: 'detached' });
  const titles = (await sidebar.noteTitles()).map((t) => t.trim());
  assert.ok(!titles.includes(title), `did not expect "${title}" in ${JSON.stringify(titles)}`);
});

Then('the sidebar notes list reports no matching notes', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.noNoteMatch().waitFor();
  assert.ok(await sidebar.noNoteMatch().isVisible());
});

When('the visitor opens {string} from the sidebar notes tab', async function (title) {
  const { sidebar } = await browserPages(this);
  await sidebar.followNote(title);
});

When('the visitor opens {string} from the sidebar notes list', async function (title) {
  const { sidebar } = await browserPages(this);
  await sidebar.followNote(title);
});

Then(
  'the desktop sidebar shows the notes list to the right of the tags list in a double-width menu',
  async function () {
    const { sidebar } = await browserPages(this);
    const geom = await sidebar.desktopSplitGeometry();
    assert.equal(geom.layout, 'split', `expected split layout, got ${geom.layout}`);
    assert.ok(
      geom.sidebarWidth >= 500 && geom.sidebarWidth <= 524,
      `expected ~512px double-width sidebar, got ${geom.sidebarWidth}px`,
    );
    assert.ok(
      geom.paddingLeft >= 500 && geom.paddingLeft <= 524,
      `expected ~512px push padding, got ${geom.paddingLeft}px`,
    );
    assert.ok(geom.tagsBox && geom.notesBox, 'expected both tags and notes panels to be visible');
    assert.ok(
      geom.notesBox.x >= geom.tagsBox.x + geom.tagsBox.width - 2,
      `expected notes panel (${geom.notesBox.x}) to the right of tags panel (${geom.tagsBox.x} + ${geom.tagsBox.width})`,
    );
    assert.ok(
      Math.abs(geom.notesBox.y - geom.tagsBox.y) < 60,
      `expected notes panel (${geom.notesBox.y}) alongside tags panel (${geom.tagsBox.y})`,
    );
  },
);

Then('{string} is marked as the current note in the sidebar', async function (title) {
  const { sidebar } = await browserPages(this);
  const link = sidebar.currentNoteLink(title);
  await link.waitFor();
  assert.ok(await link.isVisible());
});

When('the visitor clears selected tags in the sidebar notes tab', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.clearNotesTags();
});

Then('the sidebar notes list shows {int} notes with a show more control', async function (count) {
  const { sidebar } = await browserPages(this);
  await sidebar.showMoreNotesButton().waitFor();
  const titles = await sidebar.noteTitles();
  assert.equal(titles.length, count, `expected ${count} notes, saw ${titles.length}`);
});

When('the visitor clicks show more in the sidebar notes tab', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.showMoreNotes();
});

When('the visitor clicks show more in the sidebar notes list', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.showMoreNotes();
});

Then('the sidebar notes list shows {int} notes', async function (count) {
  const { sidebar } = await browserPages(this);
  await this.page.waitForFunction(
    (expected) => document.querySelectorAll('[data-testid="sidebar-note-item"]').length === expected,
    count,
  );
  const titles = await sidebar.noteTitles();
  assert.equal(titles.length, count);
});

// --- silent refresh token session maintenance (browser) ---------------------

Given('{word} is signed in with a refresh token in the browser', async function (person) {
  await createNote(this, person, 'Session note');
  await signInBrowserWithRefresh(this, person);
});

Given("{word}'s access token cookie is removed from the browser", async function (_person) {
  const cookies = await this.context.cookies();
  const remaining = cookies.filter((cookie) => cookie.name !== 'access_token');
  await this.context.clearCookies();
  if (remaining.length > 0) {
    await this.context.addCookies(remaining);
  }
});

When('both session cookies are removed from the browser', async function () {
  await this.context.clearCookies();
});

When('{word} opens a note from her list', async function (_person) {
  const link = this.page.getByTestId('note-row-title').first();
  await link.waitFor();
  await link.click();
});

Then('she is redirected to the sign-in page', async function () {
  await this.page.getByTestId('login-form').waitFor();
  assert.match(this.page.url(), /\/login$/);
});

// --- public / private universes ---------------------------------------------

Then('the header does not show a public feed link or a tags link', async function () {
  const header = this.page.getByTestId('app-header');
  await header.waitFor();
  assert.equal(await header.getByRole('link', { name: 'Public feed' }).count(), 0);
  assert.equal(await header.getByRole('link', { name: 'Tags' }).count(), 0);
  assert.equal(await this.page.getByTestId('nav-tags').count(), 0);
});

Then('the header does not show the universe switch', async function () {
  assert.equal(await this.page.getByTestId('universe-switch').count(), 0);
});

Then('the header is in the {string} universe', async function (expected) {
  const header = this.page.getByTestId('app-header');
  await header.waitFor();
  await this.page.waitForFunction(
    (universe) => document.querySelector('[data-testid="app-header"]')?.getAttribute('data-universe') === universe,
    expected,
  );
  assert.equal(await header.getAttribute('data-universe'), expected);
});

When('{word} switches to the {string} universe', async function (_person, target) {
  await this.page.getByTestId(`universe-${target}`).click();
});

When('{word} opens her note list on a desktop viewport', async function (person) {
  await signInBrowser(this, person);
  await this.page.setViewportSize(DESKTOP_VIEWPORT);
  const { noteList } = await browserPages(this);
  await noteList.open();
});

When('{word} selects the tag {string} in the sidebar', async function (_person, tag) {
  const { sidebar } = await browserPages(this);
  await sidebar.selectTag(tag);
});

When('{word} switches to the sidebar notes tab', async function (_person) {
  const { sidebar } = await browserPages(this);
  await sidebar.openNotesTab();
});

When('{word} opens {string} from the private sidebar notes tab', async function (_person, title) {
  const { sidebar } = await browserPages(this);
  await sidebar.followPrivateNote(title);
});

When('{word} opens {string} from the private sidebar notes list', async function (_person, title) {
  const { sidebar } = await browserPages(this);
  await sidebar.followPrivateNote(title);
});

// --- page transitions -------------------------------------------------------

Given('the browser prefers reduced motion', async function () {
  await browserPages(this);
  await this.page.emulateMedia({ reducedMotion: 'reduce' });
});

Then(
  'the page transition completes for the combined tag view {string} and {string}',
  async function (first, second) {
    const expectedTagKey = `${first},${second}`;
    await this.page.waitForFunction(
      (tagKey) => {
        const container = document.querySelector('[data-testid="page-transition"]');
        const feed = document.querySelector('[data-testid="public-feed"]');
        return (
          container?.getAttribute('data-transition-stage') === 'idle' &&
          feed?.getAttribute('data-tag') === tagKey &&
          parseFloat(window.getComputedStyle(container).opacity) === 1
        );
      },
      expectedTagKey,
    );
    const url = new URL(this.page.url());
    assert.equal(url.pathname, '/public/notes');
    assert.deepEqual((url.searchParams.get('tags') ?? '').split(',').filter(Boolean), [first, second]);
  },
);

Then('the page transition completes for the tag view {string}', async function (tag) {
  await this.page.waitForFunction(
    (expectedTag) => {
      const container = document.querySelector('[data-testid="page-transition"]');
      const feed = document.querySelector('[data-testid="public-feed"]');
      return (
        container?.getAttribute('data-transition-stage') === 'idle' &&
        feed?.getAttribute('data-tag') === expectedTag &&
        parseFloat(window.getComputedStyle(container).opacity) === 1
      );
    },
    tag,
  );
  const url = new URL(this.page.url());
  assert.equal(url.pathname, '/public/notes');
  assert.deepEqual((url.searchParams.get('tags') ?? '').split(',').filter(Boolean), [tag]);
});

Then('the page transition completes on the public note page for {string}', async function (title) {
  await this.page.waitForFunction(
    (expectedTitle) => {
      const container = document.querySelector('[data-testid="page-transition"]');
      const heading = document.querySelector('[data-testid="note-title"]');
      return (
        container?.getAttribute('data-transition-stage') === 'idle' &&
        heading?.textContent?.trim() === expectedTitle &&
        parseFloat(window.getComputedStyle(container).opacity) === 1
      );
    },
    title,
  );
  const url = new URL(this.page.url());
  assert.match(url.pathname, /^\/public\/notes\/\d+(?:-[a-z0-9-]+)?$/);
});

Then(
  'the public note page for {string} is shown with reduced-motion instant swap',
  async function (title) {
    await this.page.waitForFunction(
      (expectedTitle) => {
        const container = document.querySelector('[data-testid="page-transition"]');
        const heading = document.querySelector('[data-testid="note-title"]');
        return (
          container?.getAttribute('data-reduced-motion') === 'true' &&
          container?.getAttribute('data-transition-stage') === 'idle' &&
          heading?.textContent?.trim() === expectedTitle
        );
      },
      title,
    );
  },
);

// --- sidebar note hover/selected metadata -----------------------------------

Then('the sidebar note {string} hides its metadata until hovered', async function (title) {
  const { sidebar } = await browserPages(this);
  const meta = sidebar.noteMeta(title);
  await meta.waitFor();
  assert.equal(await meta.getAttribute('data-visibility'), 'hover-overlay');
  await this.page.waitForFunction((noteTitle) => {
    const el = document.querySelector(
      `[data-testid="sidebar-note-item"][data-title="${noteTitle}"] [data-testid="sidebar-note-meta"]`,
    );
    return el !== null && parseFloat(window.getComputedStyle(el).opacity) === 0;
  }, title);
});

When('the visitor hovers over the sidebar note {string}', async function (title) {
  const { sidebar } = await browserPages(this);
  this.lastHoveredNoteHeight = await sidebar.hoverNote(title);
});

Then(
  'the sidebar note {string} overlays its type {string} and date on the second line',
  async function (title, noteType) {
    const { sidebar } = await browserPages(this);
    const meta = sidebar.noteMeta(title);
    await meta.waitFor();
    await this.page.waitForFunction((noteTitle) => {
      const el = document.querySelector(
        `[data-testid="sidebar-note-item"][data-title="${noteTitle}"] [data-testid="sidebar-note-meta"]`,
      );
      return el !== null && parseFloat(window.getComputedStyle(el).opacity) === 1;
    }, title);
    const position = await meta.evaluate((el) => window.getComputedStyle(el).position);
    assert.equal(position, 'absolute', `expected overlay position absolute, got ${position}`);
    const text = ((await meta.textContent()) ?? '').trim();
    assert.ok(text.includes(`${noteType} · `), `expected "${noteType} · " in "${text}"`);
    const afterBox = await sidebar.noteLink(title).boundingBox();
    assert.ok(
      afterBox && Math.abs(Math.round(afterBox.height) - this.lastHoveredNoteHeight) <= 1,
      `expected zero height shift on hover: before=${this.lastHoveredNoteHeight}, after=${afterBox?.height}`,
    );
  },
);

Then(
  'the sidebar note {string} shows its type {string} and date while selected',
  async function (title, noteType) {
    const { sidebar } = await browserPages(this);
    await sidebar.currentNoteLink(title).waitFor();
    const meta = sidebar.noteMeta(title);
    await meta.waitFor();
    assert.equal(await meta.getAttribute('data-visibility'), 'selected');
    const opacity = await meta.evaluate((el) => parseFloat(window.getComputedStyle(el).opacity));
    assert.equal(opacity, 1);
    const text = ((await meta.textContent()) ?? '').trim();
    assert.ok(text.includes(`${noteType} · `), `expected "${noteType} · " in "${text}"`);
  },
);

// --- unified note URLs ------------------------------------------------------

function expectedSlug(title) {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

Given(
  '{word} owns a published note titled {string} whose text is {string}',
  async function (person, title, text) {
    await createNote(this, person, title, { text: unescape(text) });
    await publishNote(this, person, title);
  },
);

When('a visitor navigates directly to the legacy tag URL {string}', async function (path) {
  const { feed } = await browserPages(this);
  await signOutBrowser(this);
  await feed.goto(path);
  await this.page.waitForFunction(() => !window.location.pathname.startsWith('/tags/'));
});

When(
  'the visitor navigates directly to the bare numeric public note URL for {string}',
  async function (title) {
    const { publicNote } = await browserPages(this);
    await publicNote.openById(noteId(this, title));
  },
);

When('a visitor opens {string} and clicks the markdown link {string}', async function (title, linkText) {
  const { publicNote } = await browserPages(this);
  await signOutBrowser(this);
  await publicNote.openById(noteId(this, title));
  await this.page
    .locator('[data-testid="markdown"] a')
    .filter({ hasText: linkText })
    .first()
    .click();
});

When(
  '{word} opens her note {string} in view mode and clicks the markdown link {string}',
  async function (person, title, linkText) {
    await signInBrowser(this, person);
    const { noteDetail } = await browserPages(this);
    await noteDetail.openById(noteId(this, title));
    await this.page
      .locator('[data-testid="markdown"] a')
      .filter({ hasText: linkText })
      .first()
      .click();
  },
);

Then('the browser URL has path {string} and tag {string}', async function (expectedPath, tag) {
  await this.page.waitForFunction(
    ([path, expectedTag]) => {
      const url = new URL(window.location.href);
      const tags = (url.searchParams.get('tags') ?? '').split(',').filter(Boolean);
      return url.pathname === path && tags.length === 1 && tags[0] === expectedTag;
    },
    [expectedPath, tag],
  );
});

Then(
  'the browser URL has path {string} and tags {string} and {string}',
  async function (expectedPath, first, second) {
    await this.page.waitForFunction(
      ([path, a, b]) => {
        const url = new URL(window.location.href);
        const tags = (url.searchParams.get('tags') ?? '').split(',').filter(Boolean);
        return url.pathname === path && tags.length === 2 && tags[0] === a && tags[1] === b;
      },
      [expectedPath, first, second],
    );
  },
);

Then('the browser URL has path {string} with no tag filter', async function (expectedPath) {
  await this.page.waitForFunction((path) => {
    const url = new URL(window.location.href);
    return url.pathname === path && !url.searchParams.has('tags');
  }, expectedPath);
});

Then(
  'the browser URL has slugged public note path for {string} and tags {string} and {string}',
  async function (title, first, second) {
    const id = noteId(this, title);
    const slug = expectedSlug(title);
    const expectedPath = `/public/notes/${id}-${slug}`;
    await this.page.waitForFunction(
      ([path, a, b]) => {
        const url = new URL(window.location.href);
        const tags = (url.searchParams.get('tags') ?? '').split(',').filter(Boolean);
        return url.pathname === path && tags.length === 2 && tags[0] === a && tags[1] === b;
      },
      [expectedPath, first, second],
    );
  },
);

// --- note card minimum width ------------------------------------------------

function assertCardsAtLeast(grid, minWidth) {
  assert.ok(grid.widths.length > 0, 'no note cards are shown');
  const narrowest = Math.min(...grid.widths);
  assert.ok(
    narrowest >= minWidth,
    `narrowest note card is ${narrowest}px wide, expected at least ${minWidth}px`,
  );
}

When('a visitor opens the landing page on a {int} pixel wide viewport', async function (width) {
  const { feed } = await browserPages(this);
  await signOutBrowser(this);
  await this.page.setViewportSize({ width, height: 800 });
  await feed.open();
});

Then('the public notes view shows {int} cards per row', async function (expected) {
  const { feed } = await browserPages(this);
  const grid = await feed.cardGrid(expected);
  assert.equal(grid.perRow, expected);
});

Then('every public note card is at least {int} pixels wide', async function (minWidth) {
  const { feed } = await browserPages(this);
  assertCardsAtLeast(await feed.cardGrid(), minWidth);
});

Then('no public note card extends past the page', async function () {
  const { feed } = await browserPages(this);
  const grid = await feed.cardGrid();
  assert.ok(grid.widths.length > 0, 'no note cards are shown');
  assert.ok(grid.minLeft >= 0, `a note card starts at ${grid.minLeft}px, left of the page`);
  assert.ok(
    grid.maxRight <= grid.viewportWidth,
    `a note card ends at ${grid.maxRight}px, past the ${grid.viewportWidth}px viewport`,
  );
});

Then('her note list shows {int} cards per row', async function (expected) {
  const { noteList } = await browserPages(this);
  const grid = await noteList.cardGrid(expected);
  assert.equal(grid.perRow, expected);
});

Then('every note card in her note list is at least {int} pixels wide', async function (minWidth) {
  const { noteList } = await browserPages(this);
  assertCardsAtLeast(await noteList.cardGrid(), minWidth);
});

// --- narrow viewports: navigation overflow menu and page width ---------------

When(
  '{word} opens her/his note list on a {int} pixel wide viewport',
  async function (person, width) {
    await signInBrowser(this, person);
    await this.page.setViewportSize({ width, height: 800 });
    const { noteList } = await browserPages(this);
    await noteList.open();
  },
);

Then('the page does not scroll horizontally', async function () {
  const { navigation } = await browserPages(this);
  const overflow = await navigation.horizontalOverflow();
  assert.ok(overflow <= 0, `the page is ${overflow}px wider than the viewport`);
});

// Capitalised name or "the visitor": whoever is driving the browser.
When(/^(?:the visitor|[A-Z]\w+) opens the navigation overflow menu$/, async function () {
  const { navigation } = await browserPages(this);
  await navigation.openOverflowMenu();
});

Then('the navigation overflow menu offers {string} and {string}', async function (a, b) {
  const { navigation } = await browserPages(this);
  const entries = await navigation.overflowEntries();
  for (const expected of [a, b]) {
    assert.ok(entries.includes(expected), `expected "${expected}" in ${JSON.stringify(entries)}`);
  }
});

Then(
  'the navigation overflow menu offers {string}, {string}, {string} and {string}',
  async function (a, b, c, d) {
    const { navigation } = await browserPages(this);
    const entries = await navigation.overflowEntries();
    for (const expected of [a, b, c, d]) {
      assert.ok(entries.includes(expected), `expected "${expected}" in ${JSON.stringify(entries)}`);
    }
  },
);

Then('the navigation overflow menu offers the theme switch', async function () {
  const { navigation } = await browserPages(this);
  await navigation.overflowThemeSwitch().waitFor();
});

When(
  /^(?:the visitor|[A-Z]\w+) chooses "([^"]*)" from the navigation overflow menu$/,
  async function (label) {
    const { navigation } = await browserPages(this);
    await navigation.chooseFromOverflow(label);
  },
);

Then('the sign-in page is shown', async function () {
  await this.page.getByTestId('login-form').waitFor();
});

Then('the moderation queue screen is shown', async function () {
  await this.page.getByTestId('moderation-queue').waitFor();
});

Then('the navigation bar shows {string} inline', async function (label) {
  const { navigation } = await browserPages(this);
  assert.ok(await navigation.showsInline(label), `"${label}" is not visible in the navigation bar`);
});

Then('no navigation overflow menu is offered', async function () {
  const { navigation } = await browserPages(this);
  assert.equal(await navigation.overflowTrigger().isVisible(), false);
});

// --- sidebar add-note button -------------------------------------------------

Given('{word} owns {int} private notes', async function (person, total) {
  for (let i = 1; i <= total; i += 1) {
    await createNote(this, person, `Private note ${String(i).padStart(2, '0')}`);
  }
});

When('{word} opens the sidebar notes tab', async function (_person) {
  const { sidebar } = await browserPages(this);
  await sidebar.showNotesList();
});

Then('the sidebar notes list offers a round add note button at its lower right', async function () {
  const { sidebar } = await browserPages(this);
  const button = await sidebar.addNoteGeometry();
  assert.ok(
    Math.abs(button.width - button.height) < 1 && button.fullyRounded,
    `the add note button is not round: ${JSON.stringify(button)}`,
  );
  for (const [edge, gap] of [
    ['right', button.gapRight],
    ['bottom', button.gapBottom],
  ]) {
    assert.ok(
      gap >= 0 && gap <= 40,
      `the add note button is ${gap}px from the ${edge} edge of the notes list`,
    );
  }
});

When('{word} clicks the add note button in the sidebar', async function (_person) {
  const { sidebar } = await browserPages(this);
  await sidebar.addNoteButton().click();
});

Then('the new note editor is shown', async function () {
  await this.page.waitForURL((url) => url.pathname === '/notes/new');
  await this.page.getByTestId('note-editor').waitFor();
});

When('{word} scrolls the sidebar notes list to its end', async function (_person) {
  const { sidebar } = await browserPages(this);
  await sidebar.scrollNotesToEnd();
});

Then('the add note button does not cover the last sidebar note', async function () {
  const { sidebar } = await browserPages(this);
  assert.ok(
    await sidebar.lastNoteClearOfAddButton(),
    'the add note button overlaps the last note in the sidebar list',
  );
});

Then('the sidebar notes list offers no add note button', async function () {
  const { sidebar } = await browserPages(this);
  await this.page.getByTestId('sidebar-panel-notes').waitFor();
  await sidebar.addNoteButton().waitFor({ state: 'detached', timeout: 5000 });
});

// --- leaving the editor ------------------------------------------------------

When('{word} goes back from the editor', async function (_person) {
  const { editor } = await browserPages(this);
  await editor.goBack();
});

Then('she is asked whether to discard her unsaved changes', async function () {
  const { editor } = await browserPages(this);
  await editor.discardDialog().waitFor();
});

When('{word} chooses to keep editing', async function (_person) {
  const { editor } = await browserPages(this);
  await editor.keepEditing();
});

Then('the editor still holds the text {string}', async function (expected) {
  const { editor } = await browserPages(this);
  await this.page.getByTestId('note-editor').waitFor();
  assert.equal(await editor.bodyText(), unescape(expected));
});

When('{word} chooses to discard her changes', async function (_person) {
  const { editor } = await browserPages(this);
  await editor.discardChanges();
});

Then('the owner note does not show the text {string}', async function (unexpected) {
  const note = this.page.getByTestId('owner-note');
  await note.waitFor();
  const shown = (await note.textContent()) ?? '';
  assert.ok(!shown.includes(unexpected), `the note shows "${unexpected}"`);
});

// --- guarding every exit from a dirty editor, and the add-note hover turn ----

When('{word} presses the browser back button', async function (_person) {
  // history.back() rather than page.goBack(): a held navigation never
  // completes, and goBack would wait for one.
  await this.page.evaluate(() => window.history.back());
});

When('{word} hovers over the add note button in the sidebar', async function (_person) {
  const { sidebar } = await browserPages(this);
  await sidebar.addNoteButton().hover();
});

Then('the plus sign of the add note button is turned', async function () {
  const { sidebar } = await browserPages(this);
  assert.ok(await sidebar.addNoteIconTurned(), 'the plus sign did not turn on hover');
});

Then('the plus sign of the add note button is not turned', async function () {
  const { sidebar } = await browserPages(this);
  assert.equal(await sidebar.addNoteIconTurned(), false, 'the plus sign turned despite reduced motion');
});

// --- note templates: administration panel ------------------------------------

function noteTypeRow(page, typeName) {
  return page.locator(`[data-testid="admin-note-type-row"][data-note-type-name="${typeName}"]`);
}

function templatesPanel(page, typeName) {
  const scope = typeName ? `[data-note-type-name="${typeName}"]` : '';
  return page.locator(`[data-testid="admin-note-templates-panel"]${scope}`);
}

function templateItem(page, name) {
  return page.locator(`[data-testid="admin-note-template-item"][data-template-name="${name}"]`);
}

When('{word} opens the templates of the note type {string}', async function (_person, typeName) {
  await noteTypeRow(this.page, typeName).getByTestId('admin-note-type-templates-toggle').click();
  await templatesPanel(this.page, typeName).waitFor();
});

When(
  '{word} adds the template {string} with the body {string}',
  async function (_person, name, body) {
    const panel = templatesPanel(this.page);
    await panel.getByTestId('admin-note-template-name').fill(name);
    await panel.getByTestId('admin-note-template-body').fill(unescape(body));
    await panel.getByTestId('admin-note-template-create').click();
    await templateItem(this.page, name).waitFor();
  },
);

When(
  '{word} edits the template {string} to {string} with the body {string}',
  async function (_person, currentName, newName, body) {
    const item = templateItem(this.page, currentName);
    await item.getByTestId('admin-note-template-edit').click();
    await item.getByTestId('admin-note-template-edit-name').fill(newName);
    await item.getByTestId('admin-note-template-edit-body').fill(unescape(body));
    await item.getByTestId('admin-note-template-edit-save').click();
    await templateItem(this.page, newName).waitFor();
  },
);

When(
  '{word} adds the template {string} with the body {string} at position {int}',
  async function (_person, name, body, position) {
    const panel = templatesPanel(this.page);
    await panel.getByTestId('admin-note-template-name').fill(name);
    await panel.getByTestId('admin-note-template-position').fill(String(position));
    await panel.getByTestId('admin-note-template-body').fill(unescape(body));
    await panel.getByTestId('admin-note-template-create').click();
    await templateItem(this.page, name).waitFor();
  },
);

When('{word} moves the template {string} to position {int}', async function (_person, name, position) {
  const item = templateItem(this.page, name);
  await item.getByTestId('admin-note-template-edit').click();
  await item.getByTestId('admin-note-template-edit-position').fill(String(position));
  await item.getByTestId('admin-note-template-edit-save').click();
  await item.getByTestId('admin-note-template-edit-save').waitFor({ state: 'detached' });
});

Then(
  'the note type {string} lists the templates {string} and {string} in that order',
  async function (typeName, first, second) {
    const selector = `[data-testid="admin-note-templates-panel"][data-note-type-name="${typeName}"] [data-testid="admin-note-template-item"]`;
    // The list re-sorts once the save has been read back.
    await this.page
      .waitForFunction(
        ({ query, expected }) =>
          JSON.stringify(
            [...document.querySelectorAll(query)].map((item) => item.getAttribute('data-template-name')),
          ) === JSON.stringify(expected),
        { query: selector, expected: [first, second] },
        { timeout: 5000 },
      )
      .catch(() => {});
    const names = await this.page
      .locator(selector)
      .evaluateAll((items) => items.map((item) => item.getAttribute('data-template-name')));
    assert.deepEqual(names, [first, second]);
  },
);

When('{word} deletes the template {string}', async function (_person, name) {
  const item = templateItem(this.page, name);
  await item.getByTestId('admin-note-template-delete').click();
  await item.waitFor({ state: 'detached' });
});

Then('the note type {string} lists the template {string}', async function (typeName, name) {
  await templatesPanel(this.page, typeName)
    .locator(`[data-testid="admin-note-template-item"][data-template-name="${name}"]`)
    .waitFor();
});

Then('the note type {string} lists no templates', async function (typeName) {
  await templatesPanel(this.page, typeName).getByTestId('admin-note-templates-empty').waitFor();
});

Then(
  'the note type {string} shows {int} template in the administration list',
  async function (typeName, count) {
    await noteTypeRow(this.page, typeName)
      .locator(`[data-testid="admin-note-type-templates-toggle"][data-template-count="${count}"]`)
      .waitFor();
  },
);

// --- note templates: applying one in the new-note editor ---------------------

When('{word} chooses the note type {string} in the editor', async function (_person, typeName) {
  await this.page.getByTestId('editor-note-type-select').selectOption({ label: typeName });
});

When('{word} picks the template {string}', async function (_person, name) {
  const picker = this.page.getByTestId('editor-template-select');
  await picker.waitFor();
  await picker.selectOption({ label: name });
});

When('{word} titles the note {string}', async function (_person, title) {
  await this.page.getByTestId('editor-title').fill(title);
});

Then('the template picker offers {string} and {string}', async function (first, second) {
  const picker = this.page.getByTestId('editor-template-select');
  await picker.waitFor();
  // The options follow the chosen note type once its templates have loaded.
  await this.page
    .waitForFunction(
      (expected) => {
        const select = document.querySelector('[data-testid="editor-template-select"]');
        const labels = select ? [...select.options].map((option) => option.textContent.trim()) : [];
        return JSON.stringify(labels) === JSON.stringify(expected);
      },
      [first, second],
      { timeout: 5000 },
    )
    .catch(() => {});
  const labels = (await picker.locator('option').allTextContents()).map((label) => label.trim());
  assert.deepEqual(labels, [first, second]);
});

Then('no template picker is shown', async function () {
  await this.page.getByTestId('editor-note-type-select').waitFor();
  // Let the chosen type's templates request finish before concluding there are none.
  await this.page.waitForLoadState('networkidle');
  assert.equal(await this.page.getByTestId('editor-template-select').count(), 0);
});

async function assertEditorBody(world, expected) {
  const { editor } = await browserPages(world);
  await editor.switchSurface('source');
  await world.page
    .waitForFunction(
      (value) => document.querySelector('[data-testid="editor-text"]')?.value === value,
      expected,
      { timeout: 5000 },
    )
    .catch(() => {});
  assert.equal(await world.page.getByTestId('editor-text').inputValue(), expected);
}

Then('the editor body is {string}', async function (expected) {
  await assertEditorBody(this, unescape(expected));
});

Then('the editor body is empty', async function () {
  await assertEditorBody(this, '');
});

Then('the editor title is {string}', async function (expected) {
  assert.equal(await this.page.getByTestId('editor-title').inputValue(), expected);
});

// --- asset library -----------------------------------------------------------

const LIBRARY_REFUSAL_CODES = {
  type: 'ASSET_TYPE_NOT_ALLOWED',
  size: 'ASSET_TOO_LARGE',
  svg: 'ASSET_SVG_REJECTED',
};

async function refusal(world, fileName, code) {
  const { library } = await browserPages(world);
  const result = library.result(fileName);
  await result.waitFor();
  assert.equal(await result.getAttribute('data-outcome'), 'refused');
  assert.equal(await result.getAttribute('data-code'), code);
  return (await result.textContent()) ?? '';
}

When('{word} opens her asset library from the header', async function (person) {
  await signInBrowser(this, person);
  const { noteList, library } = await browserPages(this);
  await noteList.open();
  await library.openFromHeader();
});

Then('the asset library is shown', async function () {
  const { library } = await browserPages(this);
  await library.root().waitFor();
});

When('a visitor with no account navigates to the asset library', async function () {
  const { library } = await browserPages(this);
  await signOutBrowser(this);
  await library.goto('/library');
});

When('{word} adds the sample file {string} to her library', async function (_person, file) {
  const { library } = await browserPages(this);
  await library.addFiles(samplePath(file), 1);
});

When(
  '{word} adds the sample files {string} and {string} to her library together',
  async function (_person, first, second) {
    const { library } = await browserPages(this);
    await library.addFiles([samplePath(first), samplePath(second)], 2);
  },
);

When(
  '{word} adds a generated {string} file of {int} bytes named {string} to her library',
  async function (_person, kind, size, name) {
    const { library } = await browserPages(this);
    await library.addFiles(
      { name, mimeType: 'application/octet-stream', buffer: generatedFile(kind, size) },
      1,
    );
  },
);

Then(
  'the library shows {string} as a/an {string} with its size',
  async function (name, kind) {
    const { library } = await browserPages(this);
    await library.showView('live');
    const card = library.asset(name);
    await card.waitFor();
    assert.equal(await card.getAttribute('data-asset-kind'), kind);
    assert.match((await card.getByTestId('library-asset-size').textContent()) ?? '', /\d.*(B|KB|MB)/);
  },
);

Then('the library shows {string} as a picture', async function (name) {
  const { library } = await browserPages(this);
  const image = library.asset(name).getByTestId('library-asset-image');
  await image.waitFor();
  // Decoded by the browser, not merely present in the page.
  await this.page.waitForFunction(
    (element) => element.complete && element.naturalWidth > 0,
    await image.elementHandle(),
  );
});

Then('the library offers a player for {string}', async function (name) {
  const { library } = await browserPages(this);
  const player = library.asset(name).getByTestId('library-asset-player');
  await player.waitFor();
  assert.equal(await player.getAttribute('controls'), '');
});

Then('the library shows no assets', async function () {
  const { library } = await browserPages(this);
  await library.showView('live');
  await library.empty().waitFor();
});

Then(
  'the library reports that {string} was refused because its file type is not allowed',
  async function (file) {
    await refusal(this, file, LIBRARY_REFUSAL_CODES.type);
  },
);

Then(
  'the library reports that {string} was refused as larger than the 1 MB limit for images',
  async function (file) {
    const text = await refusal(this, file, LIBRARY_REFUSAL_CODES.size);
    assert.match(text, /larger than the 1 MB limit for images/);
    assert.match(text, /1,048,577 bytes/);
  },
);

Then('the library reports that {string} was refused as an unsafe SVG', async function (file) {
  const text = await refusal(this, file, LIBRARY_REFUSAL_CODES.svg);
  assert.match(text, /not a plain SVG drawing/);
});

When('{word} renames {string} to {string} in the library', async function (_person, name, newName) {
  const { library } = await browserPages(this);
  await library.rename(name, newName);
});

When('{word} deletes {string} in the library', async function (_person, name) {
  const { library } = await browserPages(this);
  await library.delete(name);
});

When('{word} opens Recently deleted in the library', async function (_person) {
  const { library } = await browserPages(this);
  await library.showView('deleted');
});

Then('Recently deleted shows {string}', async function (name) {
  const { library } = await browserPages(this);
  await library.asset(name).waitFor();
});

When('{word} restores {string} in the library', async function (_person, name) {
  const { library } = await browserPages(this);
  await library.restore(name);
});

// The upload check would refuse this file, which is the point: the response
// headers have to make it harmless on their own.
Given(
  "a script-carrying SVG was placed in {word}'s asset library bypassing the upload check",
  async function (person) {
    const account = await ensureSignedIn(this, person);
    const bytes = sampleBytes('hostile.svg');
    this.hostileAssetId = randomUUID();
    await db().query(
      `INSERT INTO assets (id, owner_id, kind, name, mime_type, size_bytes, sha256, created_at, updated_at)
       SELECT $1, u.id, 'IMAGE', 'hostile.svg', 'image/svg+xml', $2, 'hostile', now(), now()
       FROM users u WHERE u.user_name = $3`,
      [this.hostileAssetId, bytes.length, account.userName],
    );
    await db().query('INSERT INTO asset_blobs (asset_id, bytes) VALUES ($1, $2)', [
      this.hostileAssetId,
      bytes,
    ]);
  },
);

When('{word} opens that asset directly in the browser', async function (person) {
  await signInBrowser(this, person);
  await browserPages(this);
  this.assetRequests = [];
  // Requests that got an answer. One the browser's policy blocks is started
  // and then fails without ever leaving, so it is rightly not counted.
  this.page.on('response', (answered) => this.assetRequests.push(answered.url()));
  const response = await this.page.goto(
    `${WEB_BASE_URL}/api/v1/assets/${this.hostileAssetId}/content`,
    { waitUntil: 'networkidle' },
  );
  assert.equal(response.status(), 200, 'the asset itself must load for this check to mean anything');
});

Then('no script from the asset runs and it makes no request', async function () {
  const ran = await this.page.evaluate(() =>
    document.documentElement.getAttribute('data-script-ran'),
  );
  assert.equal(ran, null, 'a script inside the asset ran');
  const outbound = this.assetRequests.filter((url) => url.includes('via='));
  assert.deepEqual(outbound, [], 'the asset made requests of its own');
});

// --- media in notes ---------------------------------------------------------

/** The image form an author writes to embed one of her assets. */
async function assetEmbed(world, person, assetName, label) {
  const asset = await findAsset(world, person, assetName);
  return `![${label}](/api/v1/assets/${asset.id}/content)`;
}

/** One embedded medium inside `scope`, found by the label its author gave it. */
function noteMedia(scope, kind, label) {
  return scope.locator(
    `[data-testid="note-media"][data-media-kind="${kind}"][data-media-label="${label}"]`,
  );
}

function players(scope) {
  return scope.locator(
    '[data-testid="note-media"][data-media-kind="audio"], [data-testid="note-media"][data-media-kind="video"], audio, video',
  );
}

/** Waits until no embedded medium is still deciding what it is. */
async function mediaSettled(scope) {
  await scope
    .locator('[data-testid="note-media"][data-media-kind="pending"]')
    .first()
    .waitFor({ state: 'detached' });
}

/** Records every address the browser asks for from here on. */
function recordRequests(world) {
  world.requestedUrls = [];
  if (!world.recordingRequests) {
    world.recordingRequests = true;
    world.page.on('request', (request) => world.requestedUrls.push(request.url()));
    // The suite never contacts YouTube: whatever the page asks of it is
    // recorded above and answered here with an empty page.
    world.context.route(isYouTubeAddress, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title></title>' }),
    );
  }
}

const YOUTUBE_HOSTS = /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com|ytimg\.com)$/;

function isYouTubeAddress(address) {
  try {
    return YOUTUBE_HOSTS.test(new URL(String(address)).hostname);
  } catch {
    return false;
  }
}

Given("{word}'s asset library holds the sample file {string}", async function (person, name) {
  const { response, body } = await uploadAsset(this, person, sampleBytes(name), name);
  assert.equal(response.status, 201, JSON.stringify(body));
});

Given(
  '{word} owns a note titled {string} embedding her asset {string} with the label {string}',
  async function (person, title, assetName, label) {
    await createNote(this, person, title, {
      text: await assetEmbed(this, person, assetName, label),
    });
  },
);

Given(
  '{word} owns a published note titled {string} embedding her asset {string} with the label {string}',
  async function (person, title, assetName, label) {
    await createNote(this, person, title, {
      text: await assetEmbed(this, person, assetName, label),
    });
    await publishNote(this, person, title);
  },
);

Given('{word} owns a note titled {string} whose text is {string}', async function (person, title, text) {
  await createNote(this, person, title, { text: unescape(text) });
});

Given('{word} owns a note titled {string} whose body is:', async function (person, title, body) {
  await createNote(this, person, title, { text: body });
});

Given(
  '{word} owns a note titled {string} embedding her asset {string} with a Plate {string} tag',
  async function (person, title, assetName, tagName) {
    const asset = await findAsset(this, person, assetName);
    await createNote(this, person, title, {
      text: `<${tagName} src="/api/v1/assets/${asset.id}/content" />`,
    });
  },
);

Given(
  '{word} owns a note titled {string} whose abstract is {string}',
  async function (person, title, abstract) {
    await createNote(this, person, title, { abstract });
  },
);

When('{word} opens her note {string}', async function (person, title) {
  await signInBrowser(this, person);
  const { noteDetail } = await browserPages(this);
  recordRequests(this);
  await noteDetail.openById(noteId(this, title));
  this.mediaScope = this.page.getByTestId('owner-note');
  await mediaSettled(this.mediaScope);
});

When('a visitor opens the published note {string}', async function (title) {
  const { publicNote } = await browserPages(this);
  await signOutBrowser(this);
  recordRequests(this);
  await publicNote.openById(noteId(this, title));
  await this.page.getByTestId('note-title').waitFor();
  this.mediaScope = this.page.locator('main');
  await mediaSettled(this.mediaScope);
});

Then('the note shows an audio player labelled {string}', async function (label) {
  const media = noteMedia(this.mediaScope, 'audio', label);
  await media.waitFor();
  assert.equal(await media.locator('audio[controls]').count(), 1);
  this.lastPlayer = media.locator('audio');
});

Then('the note shows a video player labelled {string}', async function (label) {
  const media = noteMedia(this.mediaScope, 'video', label);
  await media.waitFor();
  assert.equal(await media.locator('video[controls]').count(), 1);
  this.lastPlayer = media.locator('video');
});

Then("that player plays {word}'s asset {string}", async function (person, assetName) {
  const asset = await findAsset(this, person, assetName);
  const src = await this.lastPlayer.getAttribute('src');
  assert.equal(src, `/api/v1/assets/${asset.id}/content`);
  // The browser really gets the audio: it knows the clip's length.
  await this.lastPlayer.evaluate(
    (element) =>
      new Promise((resolve, reject) => {
        if (element.readyState >= 1) return resolve();
        element.addEventListener('loadedmetadata', () => resolve(), { once: true });
        element.addEventListener('error', () => reject(new Error('the audio failed to load')), {
          once: true,
        });
        element.load();
      }),
  );
});

Then('the note shows a picture labelled {string}', async function (label) {
  const media = noteMedia(this.mediaScope, 'image', label);
  await media.waitFor();
  assert.equal(await media.evaluate((element) => element.tagName), 'IMG');
});

Then('the note shows no player', async function () {
  await mediaSettled(this.mediaScope);
  assert.equal(await players(this.mediaScope).count(), 0);
});

Then('the browser has requested nothing from {string}', async function (host) {
  // Give a preloading player the time it would need to start a request.
  await this.page.waitForTimeout(500);
  const asked = this.requestedUrls.filter((url) => new URL(url).hostname === host);
  assert.deepEqual(asked, []);
});

Then('the note says the media labelled {string} is not available', async function (label) {
  const media = noteMedia(this.mediaScope, 'unavailable', label);
  await media.waitFor();
  const text = (await media.textContent()) ?? '';
  assert.match(text, /Media not available/);
  assert.ok(text.includes(label), `expected the label "${label}" in "${text}"`);
});

When(
  '{word} starts a new note and types text embedding her asset {string} with the label {string}',
  async function (person, assetName, label) {
    await signInBrowser(this, person);
    const { editor } = await browserPages(this);
    await editor.goto('/notes/new');
    await this.page.getByTestId('note-editor').waitFor();
    await editor.typeBody(await assetEmbed(this, person, assetName, label));
  },
);

Then('the preview shows an audio player labelled {string}', async function (label) {
  // The preview is the editor's second tab.
  await this.page.getByTestId('editor-tab-preview').click();
  const media = noteMedia(this.page.getByTestId('editor-preview'), 'audio', label);
  await media.waitFor();
  assert.equal(await media.locator('audio[controls]').count(), 1);
});

When('{word} opens her note list in the cards view', async function (person) {
  await signInBrowser(this, person);
  const { noteList } = await browserPages(this);
  recordRequests(this);
  await noteList.open();
  if ((await noteList.viewMode()) !== 'cards') {
    await noteList.switchViewMode('cards');
  }
});

Then('the card for {string} shows the text {string}', async function (title, expected) {
  const { noteList } = await browserPages(this);
  const summary = noteList.row(title).getByTestId('note-row-summary');
  await summary.waitFor();
  assert.equal(((await summary.textContent()) ?? '').trim(), expected);
});

Then('the card for {string} shows no player', async function (title) {
  const { noteList } = await browserPages(this);
  assert.equal(await players(noteList.row(title)).count(), 0);
});

// --- assets shared through notes --------------------------------------------

Given(
  "{word} owns a published note titled {string} embedding {word}'s asset {string} with the label {string}",
  async function (person, title, owner, assetName, label) {
    await createNote(this, person, title, {
      text: await embedCode(this, owner, assetName, label),
    });
    await publishNote(this, person, title);
  },
);

When('{word} copies the embed code of {string} in the library', async function (_person, name) {
  const { library } = await browserPages(this);
  await this.context.grantPermissions(['clipboard-read', 'clipboard-write'], {
    origin: WEB_BASE_URL,
  });
  const button = library.asset(name).getByTestId('library-asset-copy-embed');
  await button.click();
  await library
    .asset(name)
    .locator('[data-testid="library-asset-copy-embed"][data-copied="true"]')
    .waitFor();
});

When(
  '{word} starts a new note and pastes the copied embed code as its text',
  async function (_person) {
    const { editor } = await browserPages(this);
    await editor.goto('/notes/new');
    await this.page.getByTestId('note-editor').waitFor();
    await editor.switchSurface('source');
    // A real paste from the clipboard, as the author would do it.
    await this.page.getByTestId('editor-text').focus();
    await this.page.keyboard.press('Control+V');
    await this.page.waitForFunction(
      () => document.querySelector('[data-testid="editor-text"]')?.value.startsWith('!['),
    );
  },
);

Then('the library shows {string} as used in {int} note(s)', async function (name, count) {
  const { library } = await browserPages(this);
  const usage = library.asset(name).getByTestId('library-asset-usage');
  await usage.waitFor();
  assert.match((await usage.textContent()) ?? '', new RegExp(`Used in ${count} notes?$`));
});

Then('the library explains that {string} is used in {string}', async function (name, title) {
  const explanation = this.page.getByTestId('library-error');
  await explanation.waitFor();
  const text = (await explanation.textContent()) ?? '';
  assert.ok(text.includes(name) && text.includes(title), `unexpected explanation: "${text}"`);
});

Then('the library marks {string} as carrying a location', async function (name) {
  const { library } = await browserPages(this);
  await library.asset(name).getByTestId('library-asset-location').waitFor();
});

Then('the library does not mark {string} as carrying a location', async function (name) {
  const { library } = await browserPages(this);
  await library.asset(name).waitFor();
  assert.equal(await library.asset(name).getByTestId('library-asset-location').count(), 0);
});

When('{word} requests publication of {string} from the editor', async function (person, title) {
  await signInBrowser(this, person);
  const { editor } = await browserPages(this);
  await editor.openById(noteId(this, title));
  await this.page.getByTestId('editor-request-publication').click();
});

Then('the editor explains that {string} carries a location', async function (name) {
  const explanation = this.page.getByTestId('editor-error');
  await explanation.waitFor();
  const text = (await explanation.textContent()) ?? '';
  assert.ok(text.includes(name) && /location/.test(text), `unexpected explanation: "${text}"`);
});

Then('the note is shown as private', async function () {
  const { editor } = await browserPages(this);
  assert.match((await editor.state().textContent()) ?? '', /private/);
});

When('{word} opens {string} from the moderation queue', async function (person, title) {
  await signInBrowser(this, person);
  const { admin } = await browserPages(this);
  await admin.openModeration();
  await this.page
    .locator(`[data-testid="queue-item"][data-title="${title}"]`)
    .getByTestId('queue-item-title')
    .click();
  this.mediaScope = this.page.locator(`[data-testid="queue-preview"][data-title="${title}"]`);
  await this.mediaScope.waitFor();
  await mediaSettled(this.mediaScope);
});

// --- the actions button in the header ---------------------------------------

/**
 * Where the actions button sits relative to the badges it follows: which
 * region of the card holds it, and whether it starts at or beyond the right
 * edge of every badge while sharing their row.
 */
async function actionsPlacement(scope, buttonTestId, badgeTestIds) {
  const button = scope.getByTestId(buttonTestId);
  await button.waitFor();
  return button.evaluate((element, ids) => {
    const box = element.getBoundingClientRect();
    const region = element.closest('[data-card-region]')?.getAttribute('data-card-region') ?? null;
    const root = element.closest('[data-card-region]');
    const found = ids.flatMap((id) => [...(root?.querySelectorAll(`[data-testid="${id}"]`) ?? [])]);
    return {
      region,
      badgeCount: found.length,
      rightOfBadges: found.every((badge) => badge.getBoundingClientRect().right <= box.left + 0.5),
      sameRow: found.every((badge) => {
        const other = badge.getBoundingClientRect();
        return other.top < box.bottom && box.top < other.bottom;
      }),
    };
  }, badgeTestIds);
}

function assertInHeaderRightOfBadges(placement, expectedBadges) {
  assert.equal(placement.region, 'header', JSON.stringify(placement));
  assert.equal(placement.badgeCount, expectedBadges, JSON.stringify(placement));
  assert.ok(placement.rightOfBadges, `the button is not right of the badges: ${JSON.stringify(placement)}`);
  assert.ok(placement.sameRow, `the button is not on the badges' row: ${JSON.stringify(placement)}`);
}

Then(
  'the action menu button of {string} is in the card header to the right of its badges',
  async function (title) {
    const { noteList } = await browserPages(this);
    await noteList.row(title).hover();
    const placement = await actionsPlacement(noteList.row(title), 'note-row-actions', [
      'note-row-state',
      'note-row-note-type',
    ]);
    assertInHeaderRightOfBadges(placement, 2);
  },
);

Then('the footer of {string} holds no action menu button', async function (title) {
  const { noteList } = await browserPages(this);
  const inFooter = noteList
    .row(title)
    .locator('[data-card-region="footer"] [data-testid="note-row-actions"]');
  assert.equal(await inFooter.count(), 0);
});

When('{word} switches her note list to the cards view', async function (_person) {
  const { noteList } = await browserPages(this);
  await noteList.switchViewMode('cards');
  await this.page.waitForFunction(
    () =>
      document.querySelector('[data-testid="my-notes-list"]')?.getAttribute('data-view-mode') ===
      'cards',
  );
});

Then(
  'the detail action menu button is in the header to the right of the badges',
  async function () {
    const placement = await actionsPlacement(
      this.page.getByTestId('owner-note'),
      'note-detail-actions',
      ['note-state', 'note-type'],
    );
    assertInHeaderRightOfBadges(placement, 2);
  },
);

Then('the note page shows no footer', async function () {
  await this.page.getByTestId('owner-note').waitFor();
  assert.equal(await this.page.locator('[data-testid="owner-note"] [data-card-region="footer"]').count(), 0);
});

When(
  '{word} opens her note {string} on a {int} pixel wide viewport',
  async function (person, title, width) {
    await signInBrowser(this, person);
    const { noteDetail } = await browserPages(this);
    await this.page.setViewportSize({ width, height: 800 });
    await noteDetail.openById(noteId(this, title));
  },
);

// --- YouTube videos in notes ------------------------------------------------

function youTubeMedia(scope, label, started) {
  return scope.locator(
    `[data-testid="note-media"][data-media-kind="youtube"][data-media-label="${label}"][data-started="${started}"]`,
  );
}

Then('the note shows a YouTube placeholder labelled {string}', async function (label) {
  const placeholder = youTubeMedia(this.mediaScope, label, 'false');
  await placeholder.waitFor();
  assert.equal(await placeholder.locator('iframe').count(), 0);
  await placeholder.getByTestId('youtube-play').waitFor();
  this.lastPlaceholder = placeholder;
});

Then('the note shows no YouTube placeholder', async function () {
  await mediaSettled(this.mediaScope);
  assert.equal(
    await this.mediaScope.locator('[data-testid="note-media"][data-media-kind="youtube"]').count(),
    0,
  );
});

Then('the placeholder links to {string}', async function (address) {
  const link = this.lastPlaceholder.getByTestId('youtube-link');
  assert.equal(await link.getAttribute('href'), address);
});

Then('the note shows no picture labelled {string}', async function (label) {
  assert.equal(await noteMedia(this.mediaScope, 'image', label).count(), 0);
});

Then('the browser has requested nothing from YouTube', async function () {
  // Time enough for anything that loads on its own to have started.
  await this.page.waitForTimeout(500);
  assert.deepEqual(this.requestedUrls.filter(isYouTubeAddress), []);
});

When('{word} plays the YouTube video labelled {string}', async function (_person, label) {
  await youTubeMedia(this.mediaScope, label, 'false').getByTestId('youtube-play').click();
});

async function playerAddress(world, label) {
  const frame = youTubeMedia(world.mediaScope, label, 'true').locator('iframe');
  await frame.waitFor();
  return new URL(await frame.getAttribute('src'));
}

Then(
  'the note shows a YouTube player for the video {string} labelled {string}',
  async function (videoId, label) {
    this.lastPlayerAddress = await playerAddress(this, label);
    assert.equal(this.lastPlayerAddress.pathname, `/embed/${videoId}`);
    assert.equal(await youTubeMedia(this.mediaScope, label, 'false').count(), 0);
  },
);

Then('that player is loaded from {string}', function (host) {
  assert.equal(this.lastPlayerAddress.protocol, 'https:');
  assert.equal(this.lastPlayerAddress.hostname, host);
});

async function placeholderShape(world, label) {
  const placeholder = youTubeMedia(world.mediaScope, label, 'false');
  await placeholder.waitFor();
  return placeholder.getByTestId('youtube-frame').boundingBox();
}

Then('the YouTube placeholder labelled {string} is taller than wide', async function (label) {
  const box = await placeholderShape(this, label);
  assert.ok(box.height > box.width, JSON.stringify(box));
});

Then('the YouTube placeholder labelled {string} is wider than tall', async function (label) {
  const box = await placeholderShape(this, label);
  assert.ok(box.width > box.height, JSON.stringify(box));
});

Then('the YouTube player labelled {string} starts at second {int}', async function (label, second) {
  const address = await playerAddress(this, label);
  assert.equal(address.searchParams.get('start'), String(second));
});

Then('the preview shows a YouTube placeholder labelled {string}', async function (label) {
  await this.page.getByTestId('editor-tab-preview').click();
  await youTubeMedia(this.page.getByTestId('editor-preview'), label, 'false').waitFor();
});

Then('the card for {string} shows no YouTube placeholder', async function (title) {
  const { noteList } = await browserPages(this);
  assert.equal(
    await noteList.row(title).locator('[data-media-kind="youtube"], iframe').count(),
    0,
  );
});

// --- YouTube previews: title and thumbnail ----------------------------------

async function waitForEditorText(world, expected) {
  const { editor } = await browserPages(world);
  await editor.switchSurface('source');
  await world.page.waitForFunction(
    (text) => document.querySelector('[data-testid="editor-text"]')?.value === text,
    expected,
  );
}

Then('the editor text becomes {string}', async function (expected) {
  await waitForEditorText(this, expected);
});

Then('the editor text is still {string}', async function (expected) {
  // Long enough for a title to have been filled in, had the editor meant to.
  await this.page.waitForTimeout(1500);
  const { editor } = await browserPages(this);
  assert.equal(await editor.bodyText(), expected);
});

// Under Given the preview is made to exist; under Then it must already.
Given('the platform holds a preview of the YouTube video {string}', async function (videoId) {
  if (this.stepType === 'Context') {
    const person = this.lastActor ?? 'Priya';
    await ensureSignedIn(this, person);
    const { response, body } = await this.post(person, `/video-previews/youtube/${videoId}`);
    assert.equal(response.status, 200, JSON.stringify(body));
    return;
  }
  const deadline = Date.now() + 5000;
  let status = 0;
  while (Date.now() < deadline) {
    ({ status } = (await this.anonymous('GET', `/video-previews/youtube/${videoId}`)).response);
    if (status === 200) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(status, 200, `no preview stored for ${videoId}`);
});

Then('the editor has asked for a preview of the YouTube video {string}', async function (videoId) {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline && timesAskedAbout(videoId) === 0) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.ok(timesAskedAbout(videoId) >= 1, `the platform never asked about ${videoId}`);
});

function placeholderFor(world, label) {
  return youTubeMedia(world.mediaScope, label, 'false');
}

Then(
  'the YouTube placeholder labelled {string} shows a thumbnail served by the platform',
  async function (label) {
    const image = placeholderFor(this, label).getByTestId('youtube-thumbnail');
    await image.waitFor();
    // Decoded by the browser, not merely present in the page.
    await this.page.waitForFunction(
      (element) => element.complete && element.naturalWidth > 0,
      await image.elementHandle(),
    );
    const address = new URL(await image.getAttribute('src'), WEB_BASE_URL);
    assert.equal(address.origin, WEB_BASE_URL);
    assert.match(address.pathname, /^\/api\/v1\/video-previews\/youtube\/[\w-]{11}\/thumbnail$/);
  },
);

Then('the YouTube placeholder labelled {string} shows no thumbnail', async function (label) {
  const placeholder = placeholderFor(this, label);
  await placeholder.waitFor();
  await this.page.waitForTimeout(500);
  assert.equal(await placeholder.getByTestId('youtube-thumbnail').count(), 0);
});

Then(
  'the YouTube placeholder labelled {string} shows no text about loading from YouTube',
  async function (label) {
    assert.equal(await placeholderFor(this, label).getByTestId('youtube-notice').count(), 0);
  },
);

Then(
  'the YouTube placeholder labelled {string} says that playing loads the video from YouTube',
  async function (label) {
    const notice = placeholderFor(this, label).getByTestId('youtube-notice');
    await notice.waitFor();
    assert.match((await notice.textContent()) ?? '', /loads this video from YouTube/);
  },
);

// --- the editor's command bar -----------------------------------------------

const EDITOR_COMMANDS = { Cancel: 'editor-cancel', Delete: 'editor-delete', View: 'editor-view' };

function editorCommand(world, label) {
  const testId = EDITOR_COMMANDS[label];
  assert.ok(testId, `unknown editor command "${label}"`);
  return world.page.getByTestId(testId);
}

Given('{word} owns a note titled {string} tagged {string}', async function (person, title, tag) {
  await createNote(this, person, title, { tags: [tag] });
});

When('{word} opens the editor for {string}', async function (person, title) {
  await signInBrowser(this, person);
  const { editor } = await browserPages(this);
  await editor.openById(noteId(this, title));
});

When('{word} opens the editor for {string} from the note list', async function (_person, title) {
  const { noteList } = await browserPages(this);
  // The address changes a moment before the list re-renders with the tag
  // selection; the list's own heading tells when it has caught up.
  await this.page.waitForFunction(() => {
    const tags = (new URLSearchParams(window.location.search).get('tags') ?? '')
      .split(',')
      .filter(Boolean);
    return tags.every((tag) => document.title.includes(`#${tag}`));
  });
  // Filtering re-lays the list out; the card must have stopped moving before
  // anything on it is clicked.
  const row = noteList.row(title);
  await row.waitFor();
  let previous = null;
  for (let settled = 0; settled < 3; ) {
    const box = await row.boundingBox();
    const now = box ? `${Math.round(box.x)},${Math.round(box.y)},${Math.round(box.height)}` : null;
    settled = now !== null && now === previous ? settled + 1 : 0;
    previous = now;
    await this.page.waitForTimeout(100);
  }
  await noteList.openEditor(title);
});

When('{word} chooses {string} in the editor command bar', async function (_person, label) {
  await editorCommand(this, label).click();
});

Then('the editor command bar offers {string}', async function (label) {
  await editorCommand(this, label).waitFor();
});

Then('the editor command bar offers no {string}', async function (label) {
  await this.page.getByTestId('editor-save').waitFor();
  assert.equal(await editorCommand(this, label).count(), 0);
});

Then('the editor command bar does not allow {string}', async function (label) {
  const button = editorCommand(this, label);
  await button.waitFor();
  assert.equal(await button.isDisabled(), true);
});

Then('the editor asks whether to discard the changes', async function () {
  await this.page.getByTestId('editor-discard-dialog').waitFor();
});

When('{word} discards the changes', async function (_person) {
  await this.page.getByTestId('editor-discard-confirm').click();
});

When('{word} keeps editing', async function (_person) {
  await this.page.getByTestId('editor-discard-cancel').click();
  await this.page.getByTestId('editor-discard-dialog').waitFor({ state: 'detached' });
});

Then('the editor asks whether to delete {string}', async function (title) {
  const dialog = this.page.getByTestId('editor-delete-dialog');
  await dialog.waitFor();
  assert.ok(((await dialog.textContent()) ?? '').includes(title));
});

Then('the question says that unsaved changes will be lost', async function () {
  const text = (await this.page.getByTestId('editor-delete-dialog').textContent()) ?? '';
  assert.match(text, /unsaved changes/i);
});

When('{word} confirms the deletion', async function (_person) {
  await this.page.getByTestId('editor-delete-confirm').click();
});

When('{word} declines the deletion', async function (_person) {
  await this.page.getByTestId('editor-delete-cancel').click();
  await this.page.getByTestId('editor-delete-dialog').waitFor({ state: 'detached' });
});

Then('the editor asks whether to save the changes', async function () {
  await this.page.getByTestId('editor-view-dialog').waitFor();
});

When('{word} saves and views', async function (_person) {
  await this.page.getByTestId('editor-view-confirm').click();
});

When('{word} keeps editing instead of viewing', async function (_person) {
  await this.page.getByTestId('editor-view-cancel').click();
  await this.page.getByTestId('editor-view-dialog').waitFor({ state: 'detached' });
});

Then('the note page for {string} is shown', async function (title) {
  const page = this.page.getByTestId('owner-note');
  await page.waitFor();
  assert.equal(((await page.getByTestId('note-title').textContent()) ?? '').trim(), title);
});

Then('the note page shows the text {string}', async function (text) {
  const body = this.page.locator('[data-testid="owner-note"] [data-testid="markdown"]').last();
  await body.waitFor();
  assert.equal(((await body.textContent()) ?? '').trim(), text);
});

Then('her note list for the tag {string} is shown', async function (tag) {
  await this.page.getByTestId('note-list').waitFor();
  await this.page.waitForFunction(() => window.location.pathname === '/notes');
  const address = new URL(this.page.url());
  assert.ok(
    decodeURIComponent(address.search + address.pathname).includes(tag),
    `the list is not filtered by "${tag}": ${address.href}`,
  );
});

Then('{word} still owns a note titled {string}', async function (person, title) {
  await ensureSignedIn(this, person);
  const { body } = await this.get(person, '/notes?limit=100');
  const titles = (body.items ?? []).map((note) => note.title);
  assert.ok(titles.includes(title), `"${title}" is gone: ${JSON.stringify(titles)}`);
});

Then('her note list shows {string}', async function (title) {
  const { noteList } = await browserPages(this);
  await noteList.row(title).waitFor();
});

// --- double-click to edit ---------------------------------------------------

When('{word} double-clicks the text of the note', async function (_person) {
  await this.page.locator('[data-testid="owner-note"] [data-testid="markdown"]').last().dblclick();
  // Time for a navigation to start, so "still on the note" means something.
  await this.page.waitForTimeout(400);
});

When('{word} double-clicks the action menu button of the note', async function (_person) {
  await this.page.getByTestId('note-detail-actions').dblclick();
  await this.page.waitForTimeout(400);
});

// --- note cards: at rest and with details -----------------------------------

const OWN_CARD = { item: 'note-row', state: 'note-row-state', actions: 'note-row-actions' };
const PUBLIC_CARD = { item: 'feed-item' };

function cardLocator(world, kind, title) {
  return world.page.locator(`[data-testid="${kind.item}"][data-title="${title}"]`);
}

function cardPart(card, kind, part) {
  return card.getByTestId(`${kind.item}-${part}`);
}

async function assertHidden(locator, what) {
  const count = await locator.count();
  for (let index = 0; index < count; index += 1) {
    assert.equal(await locator.nth(index).isVisible(), false, `${what} is visible`);
  }
}

async function showsTitleAndText(world, kind, title) {
  const card = cardLocator(world, kind, title);
  await card.waitFor();
  assert.ok(await cardPart(card, kind, 'title').isVisible(), 'the title is not visible');
  assert.ok(await cardPart(card, kind, 'summary').isVisible(), 'the text is not visible');
}

async function hidesDetails(world, kind, title) {
  const card = cardLocator(world, kind, title);
  // A fade-out takes a moment to finish.
  await world.page.waitForTimeout(350);
  for (const part of ['note-type', 'owner', 'updated', 'tag']) {
    await assertHidden(cardPart(card, kind, part), `${part} of "${title}"`);
  }
  if (kind.state) {
    await assertHidden(card.getByTestId(kind.state), `publication state of "${title}"`);
    await assertHidden(card.getByTestId(kind.actions), `action menu button of "${title}"`);
  }
}

/** Where every card is, so that a later step can tell whether anything moved. */
async function recordCardBoxes(world, kind) {
  world.cardBoxesAtRest = await world.page
    .locator(`[data-testid="${kind.item}"]`)
    .evaluateAll((cards) =>
      Object.fromEntries(
        cards.map((card) => {
          const box = card.getBoundingClientRect();
          return [card.getAttribute('data-title'), [box.x, box.y, box.width, box.height].map(Math.round)];
        }),
      ),
    );
}

async function pointAt(world, kind, title) {
  const card = cardLocator(world, kind, title);
  await card.waitFor();
  await recordCardBoxes(world, kind);
  await card.hover();
  await cardPart(card, kind, 'note-type').waitFor();
  await world.page.waitForTimeout(250);
}

async function currentBox(world, kind, title) {
  const box = await cardLocator(world, kind, title).boundingBox();
  return [box.x, box.y, box.width, box.height].map(Math.round);
}

Then('the card for {string} shows its title and its text', async function (title) {
  await showsTitleAndText(this, OWN_CARD, title);
});

Then('the card for {string} still shows its text', async function (title) {
  assert.ok(await cardPart(cardLocator(this, OWN_CARD, title), OWN_CARD, 'summary').isVisible());
});

Then(
  'the card for {string} hides its publication state, note type, menu, owner, date and tags',
  async function (title) {
    await cardLocator(this, OWN_CARD, title).waitFor();
    await hidesDetails(this, OWN_CARD, title);
  },
);

Then('the title of the card for {string} is as wide as the card\'s text', async function (title) {
  const card = cardLocator(this, OWN_CARD, title);
  await card.waitFor();
  const widths = await card.evaluate((element) => {
    const heading = element.querySelector('[data-testid="note-row-title"]').parentElement;
    const text = element.querySelector('[data-testid="note-row-summary"]');
    return [heading.getBoundingClientRect().width, text.getBoundingClientRect().width];
  });
  assert.ok(Math.abs(widths[0] - widths[1]) <= 1, `title ${widths[0]}px, text ${widths[1]}px`);
});

When('{word} points at the card for {string}', async function (_person, title) {
  await pointAt(this, OWN_CARD, title);
});

When('{word} moves the pointer off the cards', async function (_person) {
  await this.page.mouse.move(4, 4);
});

Then(
  'the top band of the card for {string} shows {string}, its note type and the action menu button',
  async function (title, state) {
    const band = cardLocator(this, OWN_CARD, title).locator('[data-card-region="header"]');
    const badge = band.getByTestId('note-row-state');
    await badge.waitFor();
    assert.match((await badge.textContent()) ?? '', new RegExp(state));
    await band.getByTestId('note-row-note-type').waitFor();
    await band.getByTestId('note-row-actions').waitFor();
  },
);

Then(
  'the bottom band of the card for {string} shows its owner and its updated date',
  async function (title) {
    const band = cardLocator(this, OWN_CARD, title).locator('[data-card-region="footer"]');
    await band.getByTestId('note-row-owner').waitFor();
    await band.getByTestId('note-row-updated').waitFor();
  },
);

Then('the bottom band of the card for {string} shows the tag {string}', async function (title, tag) {
  const band = cardLocator(this, OWN_CARD, title).locator('[data-card-region="footer"]');
  await band.getByTestId('note-row-tag').filter({ hasText: tag }).waitFor();
});

Then('the card for {string} has the size it had at rest', async function (title) {
  assert.deepEqual((await currentBox(this, OWN_CARD, title)).slice(2), this.cardBoxesAtRest[title].slice(2));
});

Then('the card for {string} has not moved', async function (title) {
  assert.deepEqual(await currentBox(this, OWN_CARD, title), this.cardBoxesAtRest[title]);
});

When(
  '{word} moves keyboard focus to the title of the card for {string}',
  async function (_person, title) {
    await this.page.mouse.move(4, 4);
    await cardLocator(this, OWN_CARD, title).getByTestId('note-row-title').focus();
  },
);

When('{word} opens the action menu of the card for {string}', async function (_person, title) {
  const card = cardLocator(this, OWN_CARD, title);
  await card.hover();
  await card.getByTestId('note-row-actions').click();
  await card.getByTestId('note-actions-menu').waitFor();
});

Then('the action menu of the card for {string} is still open', async function (title) {
  await this.page.waitForTimeout(350);
  const menu = cardLocator(this, OWN_CARD, title).getByTestId('note-actions-menu');
  assert.ok(await menu.isVisible(), 'the menu is no longer shown');
});

When('{word} opens her note list on a touch screen', async function (person) {
  this.touchScreen = true;
  await signInBrowser(this, person);
  const { noteList } = await browserPages(this);
  await noteList.open();
});

// A finger held on the card: touch pointer events, and the click browsers send
// when the finger lifts. Whether that click opens the note is the point.
When('{word} long-presses the card for {string}', async function (_person, title) {
  const target = cardLocator(this, OWN_CARD, title).getByTestId('note-row-summary');
  await target.waitFor();
  const box = await target.boundingBox();
  const at = { clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
  const touch = { pointerType: 'touch', pointerId: 7, isPrimary: true, bubbles: true, ...at };
  await target.dispatchEvent('pointerdown', touch);
  await this.page.waitForTimeout(750);
  await target.dispatchEvent('pointerup', touch);
  await target.dispatchEvent('click', { bubbles: true, cancelable: true, ...at });
  await this.page.waitForTimeout(300);
});

When('{word} taps the card for {string}', async function (_person, title) {
  await cardLocator(this, OWN_CARD, title).getByTestId('note-row-summary').tap();
});

Then('her note list is still shown', async function () {
  await this.page.getByTestId('note-list').waitFor();
  assert.equal(new URL(this.page.url()).pathname, '/notes');
});

Then('the public card for {string} shows its title and its text', async function (title) {
  await showsTitleAndText(this, PUBLIC_CARD, title);
});

Then('the public card for {string} hides its note type, owner, date and tags', async function (title) {
  await hidesDetails(this, PUBLIC_CARD, title);
});

When('the visitor points at the public card for {string}', async function (title) {
  await pointAt(this, PUBLIC_CARD, title);
});

Then(
  'the public card for {string} shows its note type, its owner, its updated date and the tag {string}',
  async function (title, tag) {
    const card = cardLocator(this, PUBLIC_CARD, title);
    for (const part of ['note-type', 'owner', 'updated']) {
      await cardPart(card, PUBLIC_CARD, part).waitFor();
    }
    await cardPart(card, PUBLIC_CARD, 'tag').filter({ hasText: tag }).waitFor();
  },
);

Then(
  'the public card for {string} has no publication state and no action menu button',
  async function (title) {
    const card = cardLocator(this, PUBLIC_CARD, title);
    assert.equal(await card.locator('[data-testid$="-state"], [data-testid$="-actions"]').count(), 0);
  },
);

// --- title length and clamping ----------------------------------------------

When('{word} types a title of {int} characters', async function (_person, length) {
  const field = this.page.getByTestId('editor-title');
  await field.click();
  // Typed key by key: a field's length limit applies to typing, not to a script setting its value.
  await field.pressSequentially(titleOfLength(length));
});

Then('the editor title holds {int} characters', async function (length) {
  assert.equal((await this.page.getByTestId('editor-title').inputValue()).length, length);
});

/** How many lines of its title an element shows, and whether more was cut off. */
async function titleLines(locator) {
  await locator.waitFor();
  return locator.evaluate((element) => {
    const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
    return {
      lines: Math.round(element.clientHeight / lineHeight),
      cutOff: element.scrollHeight > element.clientHeight + 1,
    };
  });
}

function clampedCardTitle(world) {
  return cardLocator(world, OWN_CARD, lastNoteTitle(world)).locator('[data-slot="card-title"]');
}

Then('the card for that note shows at most two lines of its title', async function () {
  const { lines } = await titleLines(clampedCardTitle(this));
  assert.ok(lines <= 2, `the title takes ${lines} lines`);
});

Then('the card for that note cuts the rest of its title off', async function () {
  const { cutOff } = await titleLines(clampedCardTitle(this));
  assert.ok(cutOff, 'the whole title fits; nothing was cut off');
});

Then('the sidebar entry for that note shows at most two lines of its title', async function () {
  // In the Private universe the notes list is a column of its own, always there.
  const entry = this.page
    .getByTestId('sidebar-note-title')
    .filter({ hasText: lastNoteTitle(this).slice(0, 30) })
    .first();
  const { lines } = await titleLines(entry);
  assert.ok(lines <= 2, `the title takes ${lines} lines`);
});

When("{word} opens that note's page", async function (person) {
  await signInBrowser(this, person);
  const { noteDetail } = await browserPages(this);
  await noteDetail.openById(noteId(this, lastNoteTitle(this)));
});

Then('the note page shows all {int} characters of the title', async function (length) {
  const title = this.page.locator('[data-testid="owner-note"] [data-testid="note-title"]');
  await title.waitFor();
  const text = ((await title.textContent()) ?? '').trim();
  assert.equal(text.length, length);
  // Not limited to a number of lines, unlike on a card.
  const clamp = await title.evaluate((element) => getComputedStyle(element).webkitLineClamp);
  assert.equal(clamp, 'none', 'the title is limited to a number of lines on its own page');
});

// --- the picture on a card --------------------------------------------------

Then('the card for {string} shows a picture no taller than {int} pixels', async function (title, max) {
  const picture = cardLocator(this, OWN_CARD, title).locator(
    '[data-testid="note-row-picture"][data-visual="picture"]',
  );
  await picture.waitFor();
  // Decoded by the browser, not merely present in the page.
  await this.page.waitForFunction(
    (element) => element.complete && element.naturalWidth > 0,
    await picture.elementHandle(),
  );
  const { height, limit } = await picture.evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    limit: getComputedStyle(element).maxHeight,
  }));
  assert.ok(height <= max, `the picture is ${height}px tall`);
  assert.equal(limit, `${max}px`);
});

Then('the card for {string} shows no picture', async function (title) {
  const card = cardLocator(this, OWN_CARD, title);
  await card.waitFor();
  await this.page.waitForTimeout(500);
  assert.equal(await card.locator('img, video').count(), 0);
});

async function cardVisual(world, title, kind, max) {
  const visual = cardLocator(world, OWN_CARD, title).locator(
    `[data-testid="note-row-picture"][data-visual="${kind}"]`,
  );
  await visual.waitFor();
  const { height, limit } = await visual.evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    limit: getComputedStyle(element).maxHeight,
  }));
  assert.ok(height <= max, `the ${kind} still is ${height}px tall`);
  assert.equal(limit, `${max}px`);
  return visual;
}

Then('the card for {string} shows a video still no taller than {int} pixels', async function (title, max) {
  const still = await cardVisual(this, title, 'video', max);
  assert.equal(await still.evaluate((element) => element.tagName), 'VIDEO');
  // A still, not a player: no controls, and it does not play by itself.
  assert.equal(await still.getAttribute('controls'), null);
});

Then(
  'the card for {string} shows a YouTube thumbnail no taller than {int} pixels',
  async function (title, max) {
    const thumbnail = await cardVisual(this, title, 'youtube', max);
    await this.page.waitForFunction(
      (element) => element.complete && element.naturalWidth > 0,
      await thumbnail.elementHandle(),
    );
    const address = new URL(await thumbnail.getAttribute('src'), WEB_BASE_URL);
    assert.equal(address.origin, WEB_BASE_URL);
  },
);

Given(
  '{word} owns a note titled {string} embedding her assets {string} and {string}',
  async function (person, title, first, second) {
    const text = `${await embedCode(this, person, first)}\n\n${await embedCode(this, person, second)}`;
    await createNote(this, person, title, { text });
  },
);

// --- the media square on a wide card ----------------------------------------

async function mediaSquare(world, title) {
  const square = cardLocator(world, OWN_CARD, title).getByTestId('note-row-media');
  await square.waitFor();
  return square;
}

Then('the card for {string} shows its medium in a square at the left', async function (title) {
  const card = cardLocator(this, OWN_CARD, title);
  const square = await mediaSquare(this, title);
  await square.getByTestId('note-row-picture').waitFor();
  const box = await square.boundingBox();
  const cardBox = await card.boundingBox();
  assert.ok(Math.abs(box.width - box.height) <= 1, `not a square: ${box.width} x ${box.height}`);
  assert.ok(box.x - cardBox.x < 40, 'the square is not at the left of the card');
  assert.ok(box.height >= 100, `the square is only ${box.height}px tall`);
});

Then('the title of the card for {string} spans the card above the square', async function (title) {
  const card = cardLocator(this, OWN_CARD, title);
  const square = await (await mediaSquare(this, title)).boundingBox();
  const heading = await card.locator('[data-slot="card-title"]').boundingBox();
  const cardBox = await card.boundingBox();
  assert.ok(heading.y + heading.height <= square.y + 1, 'the title is not above the square');
  assert.ok(Math.abs(heading.x - square.x) <= 1, 'the title does not start at the card\'s left');
  assert.ok(heading.width >= cardBox.width - 60, 'the title does not span the card');
});

Then('the text of the card for {string} is to the right of the square', async function (title) {
  const card = cardLocator(this, OWN_CARD, title);
  const square = await (await mediaSquare(this, title)).boundingBox();
  const text = await cardPart(card, OWN_CARD, 'summary').boundingBox();
  assert.ok(text.x >= square.x + square.width + 8, 'the text is not right of the square');
  assert.ok(text.y >= square.y - 1 && text.y < square.y + square.height, 'the text is not beside the square');
});

Then('the square of the card for {string} shows an audio symbol', async function (title) {
  const square = await mediaSquare(this, title);
  await square.locator('[data-visual="audio"]').waitFor();
});

Then('the card for {string} shows the snippet {string}', async function (title, expected) {
  const { noteList } = await browserPages(this);
  assert.equal(await noteList.cardSnippet(title), expected);
});

// --- favorites (browser) ----------------------------------------------------

Then(
  'he is offered the moderation queue, the account list, all notes, categories, note types and favorites',
  async function () {
    for (const id of [
      'nav-admin-moderation',
      'nav-admin-users',
      'nav-admin-notes',
      'nav-admin-categories',
      'nav-admin-note-types',
      'nav-admin-favorites',
    ]) {
      await this.page.getByTestId(id).waitFor();
      assert.ok(await this.page.getByTestId(id).isVisible(), `${id} is not offered`);
    }
  },
);

Then('the heart button on {string} is not filled red', async function (title) {
  const { cards } = await browserPages(this);
  assert.equal(await cards.waitForHeartState(title, false), 'false');
});

Then('the heart button on {string} is filled red', async function (title) {
  const { cards } = await browserPages(this);
  assert.equal(await cards.waitForHeartState(title, true), 'true');
});

When('{word} clicks the heart button on {string}', async function (_person, title) {
  const { cards } = await browserPages(this);
  await cards.clickHeart(title);
});

Then('the sidebar shows the favorite pseudo-tag with count {int}', async function (expectedCount) {
  const { sidebar } = await browserPages(this);
  await this.page.waitForFunction((want) => {
    const countEl = document.querySelector(
      '[data-testid="sidebar-tag-item"][data-tag="favorite"] [data-testid="sidebar-tag-count"]',
    );
    return countEl && Number(countEl.textContent?.trim()) === want;
  }, expectedCount);
  assert.equal(await sidebar.favoriteCount(), expectedCount);
});

When('{word} selects the favorite pseudo-tag in the sidebar', async function (_person) {
  const { sidebar } = await browserPages(this);
  await sidebar.selectTag('favorite');
});

Then('her note list reports no matching notes', async function () {
  const { noteList } = await browserPages(this);
  await noteList.empty().waitFor();
  assert.ok(await noteList.empty().isVisible());
});

When('{word} signs in and opens the public feed on a desktop viewport', async function (person) {
  await signInBrowser(this, person);
  const { feed } = await browserPages(this);
  await this.page.setViewportSize(DESKTOP_VIEWPORT);
  await feed.open();
});

When('a visitor with no account opens the landing page on a desktop viewport', async function () {
  const { feed } = await browserPages(this);
  await signOutBrowser(this);
  await this.page.setViewportSize(DESKTOP_VIEWPORT);
  await feed.open();
});

Then('no heart button is shown on {string}', async function (title) {
  const { cards } = await browserPages(this);
  await cards.card(title).waitFor();
  assert.equal(await cards.heartButton(title).count(), 0);
});

Then('the sidebar does not show the favorite pseudo-tag', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.sidebar().waitFor();
  await sidebar.ensureTagsPanel();
  assert.equal(await sidebar.favoriteItem().count(), 0);
});

When('{word} opens the admin favorites screen', async function (person) {
  await signInBrowser(this, person);
  const { admin } = await browserPages(this);
  await admin.openFavorites();
});

Then('the admin favorites screen lists {string} favorited by {word}', async function (title, person) {
  const { admin } = await browserPages(this);
  const row = admin.favoriteRow(title, userNameOf(this, person));
  await row.waitFor();
  assert.ok(await row.isVisible());
});

// --- return to filtered note list -------------------------------------------

When('the visitor opens {string} from the public feed', async function (title) {
  const { feed, publicNote } = await browserPages(this);
  await feed.openNote(title);
  await publicNote.waitForLoaded();
});

When(
  /^(?:the visitor|[A-Z]\w+) follows the back-to-notes link on the note page$/,
  async function () {
    const { publicNote } = await browserPages(this);
    await publicNote.followBackToList();
  },
);

Then(
  'the sidebar tags tab has selected chips {string} and {string}',
  async function (first, second) {
    const { sidebar } = await browserPages(this);
    const chips = await sidebar.selectedChips();
    assert.deepEqual(chips, [first, second]);
  },
);

When('{word} opens {string} from the sidebar notes list', async function (_person, title) {
  const { sidebar } = await browserPages(this);
  await sidebar.followPrivateNote(title);
});

When('{word} follows the list link in the sidebar notes header', async function (_person) {
  const { sidebar } = await browserPages(this);
  await sidebar.followNotesListLink();
});

When('a visitor opens the tag page of {string} on a mobile viewport', async function (name) {
  const { tag } = await browserPages(this);
  await signOutBrowser(this);
  await this.page.setViewportSize(MOBILE_VIEWPORT);
  await tag.open(name);
});

When('the visitor opens the sidebar notes tab and follows the sidebar list link', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.showNotesList();
  await sidebar.followNotesListLink();
});

// --- recent pseudo-tag (browser) --------------------------------------------

Then(
  'the sidebar shows the recent pseudo-tag below favorite with count {int}',
  async function (expectedCount) {
    const { sidebar } = await browserPages(this);
    await sidebar.ensureTagsPanel();
    await this.page.waitForFunction((want) => {
      const countEl = document.querySelector(
        '[data-testid="sidebar-tag-item"][data-tag="recent"] [data-testid="sidebar-tag-count"]',
      );
      return countEl && Number(countEl.textContent?.trim()) === want;
    }, expectedCount);
    assert.equal(await sidebar.recentCount(), expectedCount);
    const names = (await sidebar.tagNames()).map((name) => name.trim());
    const favIdx = names.indexOf('favorite');
    const recentIdx = names.indexOf('recent');
    assert.ok(favIdx >= 0 && recentIdx > favIdx, `expected recent below favorite in ${JSON.stringify(names)}`);
  },
);

When('{word} selects the recent pseudo-tag in the sidebar', async function (_person) {
  const { sidebar } = await browserPages(this);
  await sidebar.selectTag('recent');
});

Then('her note list shows {string} before {string}', async function (first, second) {
  const { noteList } = await browserPages(this);
  await this.page.waitForFunction(
    ([a, b]) => {
      const titles = [...document.querySelectorAll('[data-testid="note-row-title"]')].map((el) =>
        el.textContent?.trim(),
      );
      const ai = titles.indexOf(a);
      const bi = titles.indexOf(b);
      return ai >= 0 && bi >= 0 && ai < bi;
    },
    [first, second],
  );
  const titles = (await noteList.titles()).map((t) => t.trim());
  assert.ok(titles.indexOf(first) < titles.indexOf(second), `saw ${JSON.stringify(titles)}`);
});

When(
  '{word} signs in and views {string} and {string} on the public feed',
  async function (person, first, second) {
    await signInBrowser(this, person);
    const { publicNote } = await browserPages(this);
    await publicNote.openById(noteId(this, first));
    await publicNote.waitForLoaded();
    await this.page.waitForTimeout(25);
    await publicNote.openById(noteId(this, second));
    await publicNote.waitForLoaded();
  },
);

When('{word} opens the public feed on a desktop viewport', async function (_person) {
  const { feed } = await browserPages(this);
  await this.page.setViewportSize(DESKTOP_VIEWPORT);
  await feed.open();
});

Then('the sidebar does not show the recent pseudo-tag', async function () {
  const { sidebar } = await browserPages(this);
  await sidebar.sidebar().waitFor();
  await sidebar.ensureTagsPanel();
  assert.equal(await sidebar.recentItem().count(), 0);
});

// --- admin mode header switch -----------------------------------------------

When(
  '{word} opens the public feed on a {int} pixel wide viewport',
  async function (person, width) {
    await signInBrowser(this, person);
    await this.page.setViewportSize({ width, height: 800 });
    const { feed } = await browserPages(this);
    await feed.open();
  },
);

When('{word} turns on admin mode', async function (_person) {
  const { navigation } = await browserPages(this);
  await navigation.setAdminMode(true);
});

When('{word} turns off admin mode', async function (_person) {
  const { navigation } = await browserPages(this);
  await navigation.setAdminMode(false);
});

When('{word} turns on admin mode from the navigation overflow menu', async function (_person) {
  const { navigation } = await browserPages(this);
  await navigation.toggleOverflowAdminMode();
});

When('{word} reloads the page', async function (_person) {
  await this.page.reload({ waitUntil: 'domcontentloaded' });
  const { navigation } = await browserPages(this);
  await navigation.bar().waitFor();
});

Then('the admin mode switch is offered as {word}', async function (state) {
  const { navigation } = await browserPages(this);
  const expected = state === 'on';
  assert.equal(await navigation.adminModeState(), expected);
});

Then('no admin mode switch is offered', async function () {
  const { navigation } = await browserPages(this);
  assert.equal(await navigation.adminModeToggle().count(), 0);
});

Then('no administration navigation is offered', async function () {
  const { admin } = await browserPages(this);
  assert.equal(await admin.navigation().isVisible(), false);
});

Then('the navigation overflow menu offers the admin mode switch', async function () {
  const { navigation } = await browserPages(this);
  await navigation.overflowAdminModeToggle().waitFor();
});

Then('the navigation overflow menu does not offer administration links', async function () {
  const { navigation } = await browserPages(this);
  assert.equal(await navigation.hasAdminLinksInOverflow(), false);
});

// --- editorial status (browser) ---------------------------------------------

const EDITORIAL_STATUS_LABEL_TO_SLUG = {
  Draft: 'draft',
  'In progress': 'in-progress',
  'In review': 'in-review',
  'Needs review': 'needs-review',
  Done: 'done',
};

const EDITORIAL_STATUS_PRESET_TO_ACTION = {
  All: 'all',
  None: 'none',
  'Not done': 'not-done',
};

Then(
  'the note card for {string} shows the editorial status {string}',
  async function (title, expectedLabel) {
    const { noteList } = await browserPages(this);
    const actual = await noteList.editorialStatusBadgeText(title);
    assert.equal(actual, expectedLabel);
  },
);

Then('the note card for {string} shows no editorial status badge', async function (title) {
  const { noteList } = await browserPages(this);
  assert.equal(await noteList.editorialStatusBadgeCount(title), 0);
});

Then('the note detail shows the editorial status {string}', async function (expectedLabel) {
  const { noteDetail } = await browserPages(this);
  await this.page.waitForFunction(
    (label) => {
      const el = document.querySelector('[data-testid="note-detail-editorial-status"]');
      if (!el) return false;
      if (el.tagName.toLowerCase() === 'select') {
        const select = el;
        return select.options[select.selectedIndex]?.textContent?.trim() === label;
      }
      return el.textContent?.trim() === label;
    },
    expectedLabel,
  );
  assert.equal(await noteDetail.editorialStatusLabel(), expectedLabel);
});

When(
  "{word} changes the note's editorial status on the detail page to {string}",
  async function (_person, label) {
    const { noteDetail } = await browserPages(this);
    await noteDetail.changeEditorialStatus(label);
  },
);

When(
  '{word} creates a note titled {string} with text {string} and editorial status {string} in the browser',
  async function (person, title, text, statusLabel) {
    await signInBrowser(this, person);
    const { editor } = await browserPages(this);
    await editor.openNew();
    await editor.setTitle(title);
    await editor.typeBody(text);
    await editor.selectEditorialStatus(statusLabel);
    await editor.save();
    await editor.openDetailAfterSave();
  },
);

When(
  '{word} selects only the editorial status {string} in the status filter',
  async function (_person, label) {
    const slug = EDITORIAL_STATUS_LABEL_TO_SLUG[label];
    assert.ok(slug, `unknown editorial status label "${label}"`);
    const { noteList } = await browserPages(this);
    await noteList.selectOnlyEditorialStatus(slug);
  },
);

When('{word} chooses {string} in the status filter', async function (_person, preset) {
  const action = EDITORIAL_STATUS_PRESET_TO_ACTION[preset];
  assert.ok(action, `unknown status filter preset "${preset}"`);
  const { noteList } = await browserPages(this);
  await noteList.chooseEditorialStatusPreset(action);
});

Then('her note list does not show {string}', async function (title) {
  const { noteList } = await browserPages(this);
  await this.page.waitForFunction(
    (absentTitle) =>
      ![...document.querySelectorAll('[data-testid="note-row-title"]')].some(
        (el) => el.textContent?.trim() === absentTitle,
      ),
    title,
  );
  const titles = (await noteList.titles()).map((t) => t.trim());
  assert.ok(!titles.includes(title), `did not expect "${title}" in ${JSON.stringify(titles)}`);
});

// --- Plate.js Markdown++ editor (browser) -----------------------------------

Then('the rich editor surface is active', async function () {
  const { editor } = await browserPages(this);
  assert.equal(await editor.isRichSurfaceActive(), true);
});

When('{word} switches the editor surface to {string}', async function (_person, label) {
  const { editor } = await browserPages(this);
  const surface = label.toLowerCase().includes('markdown') ? 'source' : 'rich';
  await editor.switchSurface(surface);
});

When('{word} writes {string} in the markdown source editor', async function (_person, markdown) {
  const { editor } = await browserPages(this);
  await editor.typeBody(markdown);
});

Then('the rich editor displays the heading {string}', async function (headingText) {
  const { editor } = await browserPages(this);
  const heading = editor.richEditor().locator('h1, h2, h3').filter({ hasText: headingText });
  await heading.first().waitFor();
  assert.ok(await heading.first().isVisible());
});

When('{word} inserts a Mermaid diagram from the editor toolbar', async function (_person) {
  const { editor } = await browserPages(this);
  await editor.insertMermaidFromToolbar();
});

Then('the rich editor shows a Mermaid diagram block', async function () {
  const { editor } = await browserPages(this);
  await editor.mermaidBlock().waitFor();
  assert.ok(await editor.mermaidBlock().isVisible());
});

Then('the markdown source contains {string}', async function (snippet) {
  const { editor } = await browserPages(this);
  const value = await editor.bodyText();
  assert.ok(value.includes(snippet), `expected "${snippet}" in ${JSON.stringify(value)}`);
});

When(
  '{word} opens the slash command menu and chooses {string}',
  async function (_person, itemLabel) {
    const { editor } = await browserPages(this);
    await editor.openSlashMenuAndChoose(itemLabel);
  },
);

Then('the rich editor shows a table block', async function () {
  const { editor } = await browserPages(this);
  await editor.tableBlock().waitFor();
  assert.ok(await editor.tableBlock().isVisible());
});

When(
  '{word} creates a note titled {string} with rich body {string} in the browser',
  async function (person, title, body) {
    await signInBrowser(this, person);
    const { editor } = await browserPages(this);
    await editor.openNew();
    await editor.setTitle(title);
    await editor.typeRichBody(body);
    await editor.save();
    await editor.openDetailAfterSave();
  },
);

Then('the note detail shows the title {string}', async function (expected) {
  const { noteDetail } = await browserPages(this);
  assert.equal((await noteDetail.title())?.trim(), expected);
});

Then('the note detail body contains {string}', async function (expected) {
  const markdown = this.page.getByTestId('markdown');
  await markdown.waitFor();
  const content = (await markdown.textContent()) ?? '';
  assert.ok(content.includes(expected), `expected "${expected}" in ${JSON.stringify(content)}`);
});

When('{word} opens the editor AI prompt bar', async function (_person) {
  const { editor } = await browserPages(this);
  await editor.openAiPromptBar();
});

Then('the editor AI prompt bar is shown', async function () {
  const { editor } = await browserPages(this);
  await editor.aiPromptBar().waitFor();
  assert.ok(await editor.aiPromptBar().isVisible());
});
