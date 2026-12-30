import { WEB_BASE_URL } from '../config.js';

/**
 * Page objects hold every selector and route in the suite. Step definitions
 * read as intent and never touch a locator, so a UI change lands here only.
 *
 * Waiting is always on visible state, never on a timeout.
 */
class BasePage {
  constructor(page) {
    this.page = page;
  }

  async goto(path) {
    await this.page.goto(`${WEB_BASE_URL}${path}`, { waitUntil: 'domcontentloaded' });
  }

  testId(id) {
    return this.page.getByTestId(id);
  }
}

/**
 * Geometry of a note card grid, read from the rendered boxes: each card's
 * width, how many cards share the first row, and where the cards start and end
 * relative to the page.
 */
function measureCardGrid(page, itemTestId) {
  return page.evaluate((id) => {
    const cards = [...document.querySelectorAll(`[data-testid="${id}"]`)];
    const boxes = cards.map((card) => card.getBoundingClientRect());
    const firstTop = boxes.length > 0 ? Math.round(boxes[0].top) : 0;
    const root = document.documentElement;
    return {
      widths: boxes.map((box) => box.width),
      perRow: boxes.filter((box) => Math.round(box.top) === firstTop).length,
      minLeft: Math.min(...boxes.map((box) => box.left + window.scrollX)),
      maxRight: Math.max(0, ...boxes.map((box) => box.right + window.scrollX)),
      viewportWidth: root.clientWidth,
    };
  }, itemTestId);
}

/**
 * Waits for the grid to reach the expected number of cards per row (the
 * sidebar slides, so the layout settles over a few frames), then returns the
 * settled geometry. If it never gets there, returns what is on screen so the
 * assertion can report it.
 */
async function settledCardGrid(page, itemTestId, expectedPerRow) {
  await page.locator(`[data-testid="${itemTestId}"]`).first().waitFor();
  if (expectedPerRow !== undefined) {
    await page
      .waitForFunction(
        ({ id, expected }) => {
          const cards = [...document.querySelectorAll(`[data-testid="${id}"]`)];
          if (cards.length === 0) return false;
          const firstTop = Math.round(cards[0].getBoundingClientRect().top);
          const perRow = cards.filter(
            (card) => Math.round(card.getBoundingClientRect().top) === firstTop,
          ).length;
          return perRow === expected;
        },
        { id: itemTestId, expected: expectedPerRow },
        { timeout: 3000 },
      )
      .catch(() => {});
  }
  return measureCardGrid(page, itemTestId);
}

export class PublicFeedPage extends BasePage {
  async open() {
    await this.goto('/');
    await this.testId('public-feed').waitFor();
  }

  async titles() {
    await this.page.waitForFunction(() => {
      const container = document.querySelector('[data-testid="page-transition"]');
      if (!container) return true;
      const expectedKey = `${window.location.pathname}${window.location.search}`;
      return (
        container.getAttribute('data-transition-key') === expectedKey &&
        container.getAttribute('data-transition-stage') !== 'exiting'
      );
    });
    await this.testId('public-feed').waitFor();
    // Either an entry or the empty message is present before we read.
    await this.page
      .locator('[data-testid="feed-item"], [data-testid="feed-empty"]')
      .first()
      .waitFor();
    return this.testId('feed-item-title').allTextContents();
  }

  cardGrid(expectedPerRow) {
    return settledCardGrid(this.page, 'feed-item', expectedPerRow);
  }

  async openNote(title) {
    await this.testId('feed-item-title').filter({ hasText: title }).click();
  }

  async followOwner(title) {
    await this.testId('public-feed').waitFor();
    // The owner is among a card's details, shown when the card is pointed at.
    await this.entry(title).hover();
    await this.entry(title).getByTestId('feed-item-owner').click();
  }

  entry(title) {
    return this.page.locator(`[data-testid="feed-item"][data-title="${title}"]`);
  }

  async openTagIndexFromNavigation() {
    await this.goto('/tags');
  }

  async openCategoryIndexFromNavigation() {
    await this.testId('nav-categories').click();
  }
}

/**
 * The Owner Page and the Tag Page list notes with the same entry as the
 * feed, so their page objects share it, scoped to their own container.
 */
class PublicNoteListPage extends BasePage {
  container() {
    return this.testId(this.containerId);
  }

  entry(title) {
    return this.container().locator(`[data-testid="feed-item"][data-title="${title}"]`);
  }

  async titles() {
    await this.page.waitForFunction(() => {
      const container = document.querySelector('[data-testid="page-transition"]');
      if (!container) return true;
      const expectedKey = `${window.location.pathname}${window.location.search}`;
      return (
        container.getAttribute('data-transition-key') === expectedKey &&
        container.getAttribute('data-transition-stage') !== 'exiting'
      );
    });
    await this.container().waitFor();
    await this.container()
      .locator(`[data-testid="feed-item"], [data-testid="${this.emptyId}"]`)
      .first()
      .waitFor();
    return this.container().getByTestId('feed-item-title').allTextContents();
  }

  async openNote(title) {
    await this.entry(title).getByTestId('feed-item-title').click();
    await this.testId('public-note').waitFor();
  }

  async followOwner(title) {
    // The owner is among a card's details, shown when the card is pointed at.
    await this.entry(title).hover();
    await this.entry(title).getByTestId('feed-item-owner').click();
  }
}

export class OwnerPage extends PublicNoteListPage {
  containerId = 'owner-page';
  emptyId = 'owner-page-empty';

  async open(userName) {
    await this.goto(`/users/${encodeURIComponent(userName)}`);
    await this.container().waitFor();
  }

  async attemptOpen(userName) {
    await this.goto(`/users/${encodeURIComponent(userName)}`);
  }

  async shownUserName() {
    await this.container().waitFor();
    return this.testId('owner-page-name').textContent();
  }

  notFound() {
    return this.testId('page-not-found');
  }
}

export class TagPage extends PublicNoteListPage {
  containerId = 'public-feed';
  emptyId = 'feed-empty';

  async open(name) {
    await this.goto(`/public/notes?tags=${encodeURIComponent(name)}`);
    await this.container().waitFor();
  }

  async openCombined(first, second) {
    await this.goto(`/public/notes?tags=${encodeURIComponent(`${first},${second}`)}`);
    await this.container().waitFor();
  }

  async shownTagName() {
    await this.page.waitForFunction(() => {
      const container = document.querySelector('[data-testid="page-transition"]');
      if (!container) return true;
      const expectedKey = `${window.location.pathname}${window.location.search}`;
      return (
        container.getAttribute('data-transition-key') === expectedKey &&
        container.getAttribute('data-transition-stage') !== 'exiting'
      );
    });
    await this.container().waitFor();
    return this.container().getAttribute('data-tag');
  }

  empty() {
    return this.testId('feed-empty');
  }
}

export class TagIndexPage extends BasePage {
  async open() {
    await this.goto('/tags');
    await this.testId('tags-page').waitFor();
  }

  async names() {
    await this.testId('tags-page').waitFor();
    await this.page
      .locator('[data-testid="tag-list-item"], [data-testid="tags-empty"]')
      .first()
      .waitFor();
    return this.testId('tag-list-item').allTextContents();
  }

  async follow(name) {
    await this.testId('tag-list-item').filter({ hasText: new RegExp(`^${name}$`) }).click();
  }
}

export class CategoryPage extends PublicNoteListPage {
  containerId = 'category-page';
  emptyId = 'category-page-empty';

  async open(slug) {
    await this.goto(`/categories/${encodeURIComponent(slug)}`);
  }

  async shownCategoryName() {
    await this.container().waitFor();
    return this.testId('category-page-name').textContent();
  }

  empty() {
    return this.testId('category-page-empty');
  }

  notFound() {
    return this.testId('category-not-found');
  }
}

export class CategoryIndexPage extends BasePage {
  async open() {
    await this.goto('/categories');
    await this.testId('categories-page').waitFor();
  }

  async names() {
    await this.testId('categories-page').waitFor();
    await this.page
      .locator('[data-testid="category-list-item"], [data-testid="categories-empty"]')
      .first()
      .waitFor();
    return this.testId('category-list-item').allTextContents();
  }

  async follow(name) {
    await this.testId('category-list-item').filter({ hasText: new RegExp(`^${name}$`) }).click();
  }

  async namesInGroup(groupLabel) {
    const group = this.page.locator(
      `[data-testid="category-index-group"][data-group-label="${groupLabel}"]`,
    );
    await group.waitFor();
    return group.getByTestId('category-list-item').allTextContents();
  }
}

export class PublicNotePage extends BasePage {
  async openById(id) {
    await this.goto(`/public/notes/${id}`);
  }

  async waitForLoaded() {
    await this.testId('public-note').waitFor();
  }

  backToListLink() {
    return this.testId('note-back-to-list');
  }

  async followBackToList() {
    await this.backToListLink().click();
  }

  async title() {
    return this.testId('note-title').textContent();
  }

  headingText(level) {
    return this.page.locator(`[data-testid="markdown"] h${level}`).first().textContent();
  }

  italicText() {
    return this.page.locator('[data-testid="markdown"] em').first().textContent();
  }

  async markdownHtml() {
    return this.testId('markdown').innerHTML();
  }

  async tags() {
    return this.testId('note-tag').allTextContents();
  }

  async followOwner() {
    await this.testId('note-owner').click();
  }

  async followTag(name) {
    await this.testId('note-tag').filter({ hasText: new RegExp(`^${name}$`) }).click();
  }

  async followCategory(name) {
    await this.testId('note-category').filter({ hasText: new RegExp(`^${name}$`) }).click();
  }
}

export class SignInPage extends BasePage {
  async open() {
    await this.goto('/login');
    await this.testId('login-form').waitFor();
  }

  async submit(identifier, password) {
    await this.testId('login-identifier').fill(identifier);
    await this.testId('login-password').fill(password);
    await this.testId('login-submit').click();
  }

  error() {
    return this.testId('login-error');
  }
}

export class RegisterPage extends BasePage {
  async open() {
    await this.goto('/register');
    await this.testId('register-form').waitFor();
  }

  async submit(details) {
    for (const [field, value] of Object.entries(details)) {
      await this.testId(`register-${field}`).fill(value);
    }
    await this.testId('register-submit').click();
  }
}

export class NoteListPage extends BasePage {
  async open() {
    await this.goto('/notes');
    await this.testId('note-list').waitFor();
  }

  row(title) {
    return this.page.locator(`[data-testid="note-row"][data-title="${title}"]`);
  }

  async titles() {
    await this.testId('note-list').waitFor();
    return this.testId('note-row-title').allTextContents();
  }

  async stateOf(title) {
    return this.row(title).getByTestId('note-row-state').textContent();
  }

  async cardSnippet(title) {
    const row = this.row(title);
    await row.waitFor();
    const summary = row.getByTestId('note-row-summary');
    await summary.waitFor();
    return ((await summary.textContent()) ?? '').trim();
  }

  async waitForState(title, expectedText) {
    // The state is among a card's details, shown when the card is pointed at.
    await this.row(title).hover();
    await this.row(title).getByTestId('note-row-state').filter({ hasText: expectedText }).waitFor();
  }

  async chooseAction(title, label) {
    const row = this.row(title);
    await row.waitFor();
    await row.hover();
    await row.getByTestId('note-row-actions').click();
    const menu = row.getByTestId('note-actions-menu');
    await menu.waitFor();
    await menu.getByRole('menuitem', { name: label, exact: true }).click();
  }

  async delete(title) {
    await this.chooseAction(title, 'Delete');
    await this.row(title).waitFor({ state: 'detached' });
  }

  async openEditor(title) {
    await this.chooseAction(title, 'Edit');
    await this.testId('note-editor').waitFor();
  }

  async openCard(title) {
    const row = this.row(title);
    await row.waitFor();
    // Anywhere on the card that is not a link of its own.
    await row.getByTestId('note-row-summary').click();
    await this.testId('owner-note').waitFor();
  }

  async switchViewMode(mode) {
    await this.testId(`view-mode-${mode}`).click();
  }

  async viewMode() {
    const list = this.testId('my-notes-list');
    await list.waitFor();
    return list.getAttribute('data-view-mode');
  }

  cardGrid(expectedPerRow) {
    return settledCardGrid(this.page, 'note-row', expectedPerRow);
  }

  async filterByNoteType(label) {
    const select = this.testId('my-notes-type-filter');
    await select.waitFor();
    await select.selectOption({ label });
  }

  async editorialStatusBadgeText(title) {
    const row = this.row(title);
    await row.waitFor();
    await row.hover();
    const badge = row.getByTestId('note-row-editorial-status');
    await badge.waitFor();
    return (await badge.textContent())?.trim() ?? '';
  }

  async editorialStatusBadgeCount(title) {
    const row = this.row(title);
    await row.waitFor();
    await row.hover();
    return row.getByTestId('note-row-editorial-status').count();
  }

  async openStatusFilter() {
    const menu = this.testId('my-notes-status-menu');
    if (await menu.isVisible()) return;
    await this.testId('my-notes-status-filter').click();
    await menu.waitFor();
  }

  async selectOnlyEditorialStatus(slug) {
    await this.openStatusFilter();
    await this.testId(`status-filter-only-${slug}`).click();
  }

  async chooseEditorialStatusPreset(action) {
    await this.openStatusFilter();
    await this.testId(`status-filter-${action}`).click();
  }

  isOffered() {
    return this.testId('universe-private').isVisible();
  }

  empty() {
    return this.testId('note-list-empty');
  }
}

export class NoteDetailPage extends BasePage {
  async openById(id) {
    await this.goto(`/notes/${id}`);
    await this.testId('owner-note').waitFor();
  }

  async title() {
    return this.testId('note-title').textContent();
  }

  state() {
    return this.testId('note-state');
  }

  async editorialStatusLabel() {
    const control = this.testId('note-detail-editorial-status');
    await control.waitFor();
    const tagName = await control.evaluate((el) => el.tagName.toLowerCase());
    if (tagName === 'select') {
      return control.evaluate((el) => el.options[el.selectedIndex]?.textContent?.trim() ?? '');
    }
    return (await control.textContent())?.trim() ?? '';
  }

  async changeEditorialStatus(label) {
    const select = this.testId('note-detail-editorial-status');
    await select.waitFor();
    await select.selectOption({ label });
  }

  abstract() {
    return this.testId('note-abstract');
  }

  async chooseAction(label) {
    await this.testId('note-detail-actions').click();
    const menu = this.testId('note-actions-menu');
    await menu.waitFor();
    await menu.getByRole('menuitem', { name: label, exact: true }).click();
  }
}

export class NoteEditorPage extends BasePage {
  async openById(id) {
    await this.goto(`/notes/${id}/edit`);
    await this.testId('note-editor').waitFor();
  }

  async openNew() {
    await this.goto('/notes/new');
    await this.testId('note-editor').waitFor();
  }

  async setTitle(title) {
    await this.testId('editor-title').fill(title);
  }

  async selectEditorialStatus(label) {
    const select = this.testId('note-editorial-status');
    await select.waitFor();
    await select.selectOption({ label });
  }

  async openDetailAfterSave() {
    await this.page.waitForURL(/\/notes\/\d+.*\/edit/);
    await this.testId('editor-dirty-indicator').waitFor({ state: 'detached' });
    await this.testId('editor-view').click();
    await this.testId('owner-note').waitFor();
  }

  async switchSurface(surface) {
    const button = this.testId(`editor-surface-${surface}`);
    await button.waitFor();
    if ((await button.getAttribute('aria-pressed')) !== 'true') {
      await button.click();
    }
  }

  async isRichSurfaceActive() {
    const button = this.testId('editor-surface-rich');
    await button.waitFor();
    return (await button.getAttribute('aria-pressed')) === 'true';
  }

  async typeBody(text) {
    await this.switchSurface('source');
    await this.testId('editor-text').fill(text);
  }

  async bodyText() {
    await this.switchSurface('source');
    return this.testId('editor-text').inputValue();
  }

  async typeRichBody(text) {
    await this.switchSurface('rich');
    const area = this.testId('editor-text');
    await area.click();
    await this.page.keyboard.type(text);
  }

  richEditor() {
    return this.testId('editor-text');
  }

  async insertMermaidFromToolbar() {
    await this.testId('plate-toolbar-mermaid').click();
  }

  mermaidBlock() {
    return this.testId('plate-mermaid-block');
  }

  tableBlock() {
    return this.testId('plate-table-block');
  }

  async openSlashMenuAndChoose(label) {
    await this.switchSurface('rich');
    const area = this.testId('editor-text');
    await area.click();
    await this.page.keyboard.type('/');
    const menu = this.testId('plate-slash-menu');
    await menu.waitFor();
    await menu.getByRole('button', { name: new RegExp(label, 'i') }).first().click();
  }

  async openAiPromptBar() {
    await this.testId('plate-toolbar-ai').click();
  }

  aiPromptBar() {
    return this.testId('plate-ai-bar');
  }

  async goBack() {
    await this.testId('editor-back').click();
  }

  discardDialog() {
    return this.testId('editor-discard-dialog');
  }

  async keepEditing() {
    await this.testId('editor-discard-cancel').click();
    await this.discardDialog().waitFor({ state: 'detached' });
  }

  async discardChanges() {
    await this.testId('editor-discard-confirm').click();
  }

  async setTags(tags) {
    const input = this.testId('editor-tag-input');
    for (const tag of tags) {
      await input.fill(tag);
      await input.press('Enter');
    }
  }

  async save() {
    await this.testId('editor-save').click();
  }

  async requestPublication() {
    await this.testId('editor-request-publication').click();
    await this.testId('editor-state').filter({ hasText: 'pending' }).waitFor();
  }

  previewHeading(level) {
    return this.page.locator(`[data-testid="editor-preview"] h${level}`).first();
  }

  state() {
    return this.testId('editor-state');
  }

  rejectionReason() {
    return this.testId('rejection-reason');
  }

  async tags() {
    return this.testId('editor-tag').allTextContents();
  }

  async selectCategory(name) {
    const menu = this.testId('editor-categories-menu');
    if (!(await menu.isVisible())) {
      await this.testId('editor-categories-trigger').click();
      await menu.waitFor();
    }
    const option = this.page.locator(
      `[data-testid="editor-category-option"][data-category-name="${name}"]`,
    );
    await option.waitFor();
    await option.locator('input[type="checkbox"]').check();
  }

  async categories() {
    await this.testId('editor-category-list').waitFor();
    return this.testId('editor-category').allTextContents();
  }
}

export class AdminPage extends BasePage {
  async openModeration() {
    await this.goto('/admin/moderation');
    await this.testId('moderation-queue').waitFor();
  }

  async openUsers() {
    await this.goto('/admin/users');
    await this.testId('admin-users').waitFor();
  }

  async openCategories() {
    await this.goto('/admin/categories');
    await this.testId('admin-categories').waitFor();
  }

  async openFavorites() {
    await this.goto('/admin/favorites');
    await this.testId('admin-favorites').waitFor();
  }

  favoriteRow(title, userName) {
    return this.page.locator(
      `[data-testid="admin-favorite-row"][data-note-title="${title}"][data-user-name="${userName}"]`,
    );
  }

  categoryRow(name) {
    return this.page.locator(`[data-testid="category-row"][data-category-name="${name}"]`);
  }

  async createCategory(name, description, groupLabel) {
    await this.testId('admin-category-name').fill(name);
    if (groupLabel) {
      await this.testId('admin-category-group').selectOption({ label: groupLabel });
    }
    await this.testId('admin-category-description').fill(description);
    await this.testId('admin-category-create').click();
    await this.categoryRow(name).waitFor();
  }

  async categoryGroupOf(name) {
    return (await this.categoryRow(name).getByTestId('category-row-group').textContent())?.trim();
  }

  async renameCategory(oldName, newName, description) {
    const row = this.categoryRow(oldName);
    await row.waitFor();
    await row.getByTestId('category-edit').click();
    await this.testId('category-edit-name').fill(newName);
    await this.testId('category-edit-description').fill(description);
    await this.testId('category-edit-save').click();
    await this.categoryRow(newName).waitFor();
  }

  async deleteCategory(name) {
    const row = this.categoryRow(name);
    await row.waitFor();
    await row.getByTestId('category-delete').click();
    await row.waitFor({ state: 'detached' });
  }

  async categoryNames() {
    await this.testId('admin-categories').waitFor();
    return this.testId('category-row-name').allTextContents();
  }

  async approve(title) {
    const item = this.page.locator(`[data-testid="queue-item"][data-title="${title}"]`);
    await item.getByTestId('queue-approve').click();
    await item.waitFor({ state: 'detached' });
  }

  userRow(userName) {
    return this.page.locator(`[data-testid="user-row"][data-user-name="${userName}"]`);
  }

  async ban(userName) {
    const row = this.userRow(userName);
    await row.getByTestId('user-ban').click();
    await row.getByTestId('user-row-state').filter({ hasText: 'banned' }).waitFor();
  }

  async stateOf(userName) {
    return this.userRow(userName).getByTestId('user-row-state').textContent();
  }

  forbidden() {
    return this.testId('admin-forbidden');
  }

  navigation() {
    return this.testId('nav-admin');
  }
}

export class SidebarPage extends BasePage {
  sidebar() {
    return this.testId('sidebar');
  }

  toggleButton() {
    return this.testId('sidebar-toggle');
  }

  backdrop() {
    return this.testId('sidebar-backdrop');
  }

  async state() {
    return this.sidebar().getAttribute('data-state');
  }

  async toggleState() {
    return this.toggleButton().getAttribute('data-state');
  }

  async toggle() {
    await this.toggleButton().click();
  }

  async openTagsTab() {
    await this.testId('sidebar-tab-tags').click();
    await this.testId('sidebar-panel-tags').waitFor();
  }

  async openCategoriesTab() {
    await this.testId('sidebar-tab-categories').click();
    await this.testId('sidebar-panel-categories').waitFor();
  }

  async openNotesTab() {
    await this.testId('sidebar-tab-notes').click();
    await this.testId('sidebar-panel-notes').waitFor();
  }

  async activeTab() {
    const notesTab = this.testId('sidebar-tab-notes');
    if ((await notesTab.count()) > 0 && (await notesTab.getAttribute('aria-selected')) === 'true') {
      return 'notes';
    }
    const tagsTab = this.testId('sidebar-tab-tags');
    if ((await tagsTab.count()) === 0) {
      return (await this.testId('sidebar-panel-tags').isVisible()) ? 'tags' : 'categories';
    }
    const tagsSelected = await tagsTab.getAttribute('aria-selected');
    return tagsSelected === 'true' ? 'tags' : 'categories';
  }

  async layout() {
    return this.sidebar().getAttribute('data-layout');
  }

  async desktopSplitGeometry() {
    await this.testId('sidebar-panel-tags').waitFor();
    await this.testId('sidebar-panel-notes').waitFor();
    const sidebarBox = await this.sidebar().boundingBox();
    const tagsBox = await this.testId('sidebar-panel-tags').boundingBox();
    const notesBox = await this.testId('sidebar-panel-notes').boundingBox();
    const paddingLeft = await this.testId('layout-content').evaluate((el) =>
      parseFloat(window.getComputedStyle(el).paddingLeft),
    );
    return {
      layout: await this.layout(),
      sidebarWidth: sidebarBox ? Math.round(sidebarBox.width) : 0,
      paddingLeft: Math.round(paddingLeft),
      tagsBox,
      notesBox,
    };
  }

  async categoryNames() {
    await this.testId('sidebar-category-list').waitFor();
    await this.testId('sidebar-category-name').first().waitFor();
    return this.testId('sidebar-category-name').allTextContents();
  }

  async categoryGroupHeadings() {
    await this.testId('sidebar-category-group-heading').first().waitFor();
    const raw = await this.testId('sidebar-category-group-heading').allTextContents();
    return raw.map((text) => text.trim());
  }

  async categoryNamesInGroup(groupLabel) {
    const group = this.page.locator(
      `[data-testid="sidebar-category-group"][data-group-label="${groupLabel}"]`,
    );
    await group.waitFor();
    return group.getByTestId('sidebar-category-name').allTextContents();
  }

  async followCategory(name) {
    await this.testId('sidebar-category-item').filter({ hasText: name }).locator('a').click();
  }

  async filterTags(text) {
    await this.testId('sidebar-tag-filter').fill(text);
  }

  async filterTagsAndSubmit(text) {
    await this.testId('sidebar-tag-filter').fill(text);
    await this.testId('sidebar-tag-filter').press('Enter');
  }

  async tagNames() {
    await this.testId('sidebar-panel-tags').waitFor();
    return this.testId('sidebar-tag-name').allTextContents();
  }

  async firstTagWithCount() {
    const first = this.testId('sidebar-tag-item').first();
    await first.waitFor();
    return {
      name: (await first.getByTestId('sidebar-tag-name').textContent())?.trim(),
      count: Number((await first.getByTestId('sidebar-tag-count').textContent())?.trim()),
    };
  }

  async ensureTagsPanel() {
    const tagsTab = this.testId('sidebar-tab-tags');
    if ((await tagsTab.count()) > 0 && (await tagsTab.isVisible())) {
      if ((await tagsTab.getAttribute('aria-selected')) !== 'true') {
        await tagsTab.click();
      }
    }
    await this.testId('sidebar-panel-tags').waitFor();
  }

  async selectTag(name) {
    await this.ensureTagsPanel();
    await this.page
      .locator(`[data-testid="sidebar-tag-item"][data-tag="${name}"] [data-testid="sidebar-tag-link"]`)
      .click();
  }

  favoriteItem() {
    return this.page.locator('[data-testid="sidebar-tag-item"][data-tag="favorite"]');
  }

  async favoriteCount() {
    const item = this.favoriteItem();
    await item.waitFor();
    return Number((await item.getByTestId('sidebar-tag-count').textContent())?.trim());
  }

  recentItem() {
    return this.page.locator('[data-testid="sidebar-tag-item"][data-tag="recent"]');
  }

  async recentCount() {
    const item = this.recentItem();
    await item.waitFor();
    return Number((await item.getByTestId('sidebar-tag-count').textContent())?.trim());
  }

  async showMoreTags() {
    await this.testId('sidebar-tag-more').click();
  }

  showMoreButton() {
    return this.testId('sidebar-tag-more');
  }

  noTagMatch() {
    return this.testId('sidebar-tag-no-match');
  }

  async selectedChips() {
    await this.testId('sidebar-tag-selected').waitFor();
    const chips = this.testId('sidebar-tag-chip');
    const count = await chips.count();
    const names = [];
    for (let i = 0; i < count; i += 1) {
      names.push(await chips.nth(i).getAttribute('data-tag'));
    }
    return names;
  }

  async removeChip(tag) {
    await this.page.locator(`[data-testid="sidebar-tag-chip"][data-tag="${tag}"]`).click();
  }

  async clearAllTags() {
    await this.testId('sidebar-tag-clear').click();
  }

  async noteTitles() {
    await this.testId('sidebar-panel-notes').waitFor();
    return this.testId('sidebar-note-title').allTextContents();
  }

  async filterNotes(text) {
    await this.testId('sidebar-note-filter').fill(text);
  }

  async followNote(title) {
    await this.page
      .locator(`[data-testid="sidebar-note-item"][data-title="${title}"] [data-testid="sidebar-note-link"]`)
      .click();
    await this.testId('public-note').waitFor();
  }

  async followPrivateNote(title) {
    await this.page
      .locator(`[data-testid="sidebar-note-item"][data-title="${title}"] [data-testid="sidebar-note-link"]`)
      .click();
    await this.testId('owner-note').waitFor();
  }

  notesListLink() {
    return this.testId('sidebar-notes-list-link');
  }

  async followNotesListLink() {
    await this.notesListLink().click();
  }

  async showMoreNotes() {
    await this.testId('sidebar-note-more').click();
  }

  addNoteButton() {
    return this.testId('sidebar-add-note');
  }

  /**
   * Waits for the plus sign's rotation to settle on a quarter-turn and
   * reports whether it got there.
   */
  async addNoteIconTurned() {
    const turned = () => {
      const icon = document.querySelector('[data-testid="sidebar-add-note"] svg');
      return getComputedStyle(icon).rotate === '90deg';
    };
    return this.page
      .waitForFunction(turned, undefined, { timeout: 2000 })
      .then(() => true)
      .catch(() => false);
  }

  /** Opens the drawer if it is closed and selects the Notes tab when the sidebar is tabbed. */
  async showNotesList() {
    if ((await this.state()) !== 'open') {
      await this.toggle();
    }
    if ((await this.layout()) === 'tabbed') {
      await this.openNotesTab();
    }
    await this.testId('sidebar-panel-notes').waitFor();
  }

  /**
   * Shape of the add-note button and where it sits in the visible notes area:
   * the notes pane on desktop, the drawer on mobile. Gaps are the distance
   * from the button to that area's right and bottom edges.
   */
  async addNoteGeometry() {
    await this.addNoteButton().waitFor();
    return this.page.evaluate(() => {
      const button = document.querySelector('[data-testid="sidebar-add-note"]');
      const area =
        document.querySelector('[data-testid="sidebar-pane-right"]') ??
        document.querySelector('[data-testid="sidebar"]');
      const box = button.getBoundingClientRect();
      const areaBox = area.getBoundingClientRect();
      const radius = getComputedStyle(button).borderTopLeftRadius;
      return {
        width: box.width,
        height: box.height,
        fullyRounded: radius.endsWith('%')
          ? parseFloat(radius) >= 50
          : parseFloat(radius) >= box.width / 2,
        gapRight: areaBox.right - box.right,
        gapBottom: Math.min(areaBox.bottom, window.innerHeight) - box.bottom,
      };
    });
  }

  /** Loads every page of the notes list, then scrolls its scroll container to the end. */
  async scrollNotesToEnd() {
    // The list loads after the panel mounts; reading "Show more" before then
    // would skip the paging and scroll an empty list.
    await this.testId('sidebar-note-item').first().waitFor();
    while (await this.showMoreNotesButton().isVisible()) {
      const before = await this.testId('sidebar-note-item').count();
      await this.showMoreNotes();
      await this.page.waitForFunction(
        (count) => document.querySelectorAll('[data-testid="sidebar-note-item"]').length > count,
        before,
      );
    }
    await this.page.evaluate(() => {
      let node = document.querySelector('[data-testid="sidebar-panel-notes"]');
      while (node && node !== document.body) {
        const overflowY = getComputedStyle(node).overflowY;
        if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
          node.scrollTop = node.scrollHeight;
          return;
        }
        node = node.parentElement;
      }
    });
  }

  /** True when the last note in the list and the add-note button do not overlap. */
  async lastNoteClearOfAddButton() {
    await this.testId('sidebar-note-item').first().waitFor();
    await this.addNoteButton().waitFor();
    return this.page.evaluate(() => {
      const items = document.querySelectorAll('[data-testid="sidebar-note-item"]');
      const last = items[items.length - 1].getBoundingClientRect();
      const button = document
        .querySelector('[data-testid="sidebar-add-note"]')
        .getBoundingClientRect();
      const overlaps =
        last.left < button.right &&
        last.right > button.left &&
        last.top < button.bottom &&
        last.bottom > button.top;
      return !overlaps;
    });
  }

  showMoreNotesButton() {
    return this.testId('sidebar-note-more');
  }

  noNoteMatch() {
    return this.testId('sidebar-note-no-match');
  }

  async clearNotesTags() {
    await this.testId('sidebar-notes-clear').click();
  }

  currentNoteLink(title) {
    return this.page.locator(
      `[data-testid="sidebar-note-item"][data-title="${title}"] [data-testid="sidebar-note-link"][aria-current="page"]`,
    );
  }

  noteLink(title) {
    return this.page.locator(
      `[data-testid="sidebar-note-item"][data-title="${title}"] [data-testid="sidebar-note-link"]`,
    );
  }

  noteMeta(title) {
    return this.page.locator(
      `[data-testid="sidebar-note-item"][data-title="${title}"] [data-testid="sidebar-note-meta"]`,
    );
  }

  async hoverNote(title) {
    const link = this.noteLink(title);
    await link.waitFor();
    const beforeBox = await link.boundingBox();
    await link.hover();
    return beforeBox ? Math.round(beforeBox.height) : 0;
  }
}

/** The top navigation bar and its overflow menu, plus the page-width check they exist to satisfy. */
export class NavigationBar extends BasePage {
  bar() {
    return this.page.locator('[data-testid="app-header"] nav');
  }

  overflowTrigger() {
    return this.testId('nav-overflow-trigger');
  }

  overflowMenu() {
    return this.testId('nav-overflow-menu');
  }

  /**
   * How far the document is wider than the viewport, in pixels (0 when it
   * fits). Waits for the layout to settle on "fits" first, so a sidebar or
   * page transition in flight is not mistaken for overflow.
   */
  async horizontalOverflow() {
    const fits = () =>
      document.documentElement.scrollWidth <= document.documentElement.clientWidth;
    await this.page.waitForFunction(fits, undefined, { timeout: 3000 }).catch(() => {});
    return this.page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  }

  async openOverflowMenu() {
    if (await this.overflowMenu().isVisible()) return;
    await this.overflowTrigger().click();
    await this.overflowMenu().waitFor();
  }

  async overflowEntries() {
    await this.overflowMenu().waitFor();
    const labels = await this.overflowMenu().getByRole('menuitem').allTextContents();
    return labels.map((label) => label.trim());
  }

  overflowThemeSwitch() {
    return this.overflowMenu().getByTestId('theme-toggle');
  }

  adminModeToggle() {
    return this.testId('admin-mode-toggle');
  }

  overflowAdminModeToggle() {
    return this.overflowMenu().getByTestId('nav-menu-admin-mode-toggle');
  }

  async adminModeState() {
    const toggle = this.adminModeToggle();
    await toggle.waitFor();
    return (await toggle.getAttribute('aria-pressed')) === 'true';
  }

  async setAdminMode(enabled) {
    const toggle = this.adminModeToggle();
    await toggle.waitFor();
    const current = (await toggle.getAttribute('aria-pressed')) === 'true';
    if (current !== enabled) {
      await toggle.click();
    }
  }

  async toggleOverflowAdminMode() {
    await this.openOverflowMenu();
    const toggle = this.overflowAdminModeToggle();
    await toggle.waitFor();
    await toggle.click();
  }

  async hasAdminLinksInOverflow() {
    await this.overflowMenu().waitFor();
    return (await this.overflowMenu().locator('[data-testid^="nav-menu-admin-"]:not([data-testid="nav-menu-admin-mode-toggle"])').count()) > 0;
  }

  async chooseFromOverflow(label) {
    await this.openOverflowMenu();
    await this.overflowMenu().getByRole('menuitem', { name: label, exact: true }).click();
  }

  /** True when a control with this label is visible in the bar itself, not in the menu. */
  async showsInline(label) {
    const matches = this.bar().getByText(label, { exact: true });
    for (const match of await matches.all()) {
      const insideMenu = await match.evaluate(
        (node) => node.closest('[data-testid="nav-overflow-menu"]') !== null,
      );
      if (!insideMenu && (await match.isVisible())) return true;
    }
    return false;
  }
}

/** A user's Asset Library: uploading, the grid, and Recently deleted. */
export class AssetLibraryPage extends BasePage {
  root() {
    return this.testId('asset-library');
  }

  async openFromHeader() {
    await this.testId('nav-library').click();
    await this.root().waitFor();
  }

  /** `files` is a path, a list of paths, or `{ name, mimeType, buffer }` for a generated file. */
  async addFiles(files, expectedResults) {
    await this.testId('library-upload-input').setInputFiles(files);
    // Every chosen file reports its own outcome once the batch is through.
    await this.page.waitForFunction(
      (count) => document.querySelectorAll('[data-testid="library-upload-result"]').length === count,
      expectedResults,
    );
    await this.testId('library-upload').filter({ hasText: 'Upload files' }).waitFor();
  }

  result(fileName) {
    return this.page.locator(`[data-testid="library-upload-result"][data-file-name="${fileName}"]`);
  }

  async showView(view) {
    const tab = this.testId(`library-tab-${view}`);
    if ((await tab.getAttribute('aria-pressed')) !== 'true') {
      await tab.click();
    }
    await this.page
      .locator(`[data-testid="library-assets"][data-view="${view}"], [data-testid="library-empty"]`)
      .first()
      .waitFor();
  }

  asset(name) {
    return this.page.locator(`[data-testid="library-asset"][data-asset-name="${name}"]`);
  }

  empty() {
    return this.testId('library-empty');
  }

  async rename(name, newName) {
    const card = this.asset(name);
    await card.getByTestId('library-asset-rename').click();
    await card.getByTestId('library-asset-rename-input').fill(newName);
    await card.getByTestId('library-asset-rename-save').click();
    await this.asset(newName).waitFor();
  }

  async delete(name) {
    const card = this.asset(name);
    await card.getByTestId('library-asset-delete').click();
    // Either the file leaves the list, or the library says why it stays.
    await Promise.race([
      card.waitFor({ state: 'detached' }),
      this.testId('library-error').waitFor(),
    ]);
  }

  async restore(name) {
    const card = this.asset(name);
    await card.getByTestId('library-asset-restore').click();
    await card.waitFor({ state: 'detached' });
  }
}

export class NoteCardsPage extends BasePage {
  card(title) {
    return this.page.locator(
      `[data-testid="note-row"][data-title="${title}"], [data-testid="feed-item"][data-title="${title}"]`,
    );
  }

  heartButton(title) {
    return this.card(title).getByTestId('favorite-toggle');
  }

  async waitForHeartState(title, favorited) {
    const expected = favorited ? 'true' : 'false';
    const button = this.heartButton(title);
    await button.waitFor();
    await this.page.waitForFunction(
      ({ noteTitle, want }) => {
        const card = document.querySelector(
          `[data-testid="note-row"][data-title="${noteTitle}"], [data-testid="feed-item"][data-title="${noteTitle}"]`,
        );
        const btn = card?.querySelector('[data-testid="favorite-toggle"]');
        return btn?.getAttribute('data-favorited') === want;
      },
      { noteTitle: title, want: expected },
    );
    return button.getAttribute('data-favorited');
  }

  async clickHeart(title) {
    const button = this.heartButton(title);
    await button.waitFor();
    const before = await button.getAttribute('data-favorited');
    await button.click();
    // Wait until either the state flips or the card disappears (when filtered by favorite).
    await this.page.waitForFunction(
      ({ noteTitle, prev }) => {
        const card = document.querySelector(
          `[data-testid="note-row"][data-title="${noteTitle}"], [data-testid="feed-item"][data-title="${noteTitle}"]`,
        );
        if (!card) return true;
        const btn = card.querySelector('[data-testid="favorite-toggle"]');
        return btn?.getAttribute('data-favorited') !== prev;
      },
      { noteTitle: title, prev: before },
    );
  }
}

export function pagesFor(page) {
  return {
    feed: new PublicFeedPage(page),
    publicNote: new PublicNotePage(page),
    signIn: new SignInPage(page),
    register: new RegisterPage(page),
    noteList: new NoteListPage(page),
    noteDetail: new NoteDetailPage(page),
    editor: new NoteEditorPage(page),
    admin: new AdminPage(page),
    owner: new OwnerPage(page),
    tag: new TagPage(page),
    tagIndex: new TagIndexPage(page),
    category: new CategoryPage(page),
    categoryIndex: new CategoryIndexPage(page),
    sidebar: new SidebarPage(page),
    navigation: new NavigationBar(page),
    library: new AssetLibraryPage(page),
    cards: new NoteCardsPage(page),
  };
}
