import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useMatch, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { groupCategories } from '@/lib/category-groups';
import { formatStatusParam, parseStatusParam } from '@/lib/editorial-status';
import { FEATURES } from '@/lib/features';
import { notesListPath, parseNoteIdParam, parseTagsParam } from '@/lib/note-url';
import type { Universe } from './Layout';
import { SidebarNotesPanel } from './SidebarNotesPanel';
import { SidebarTagPanel } from './SidebarTagPanel';

/**
 * Round "+" that floats over the lower right of the sidebar notes list and
 * opens the note creation page. It always sits raised on a tight shadow cast
 * to its lower left, as if lit from the upper right. While held it moves down
 * into that shadow, which almost disappears. A link rather than a button: it
 * only navigates. The caller positions it, because what scrolls differs between
 * the desktop pane and the mobile drawer.
 */
function SidebarAddNoteButton({
  onNavigate,
  className,
}: {
  onNavigate: () => void;
  className: string;
}): JSX.Element {
  return (
    <Link
      to="/notes/new"
      aria-label="New note"
      title="New note"
      data-testid="sidebar-add-note"
      onClick={onNavigate}
      className={`group inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[-4px_6px_7px_-1px_rgba(0,0,0,0.5)] transition-[background-color,box-shadow,translate] duration-150 hover:bg-primary/90 active:-translate-x-0.5 active:translate-y-1 active:shadow-[-1px_1px_2px_0_rgba(0,0,0,0.3)] motion-reduce:transition-none motion-reduce:active:translate-x-0 motion-reduce:active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        // A quarter-turn as a hover cue; none of it under reduced motion.
        className="h-5 w-5 fill-none stroke-current stroke-2 transition-transform duration-200 group-hover:rotate-90 group-focus-visible:rotate-90 motion-reduce:transition-none motion-reduce:group-hover:rotate-0 motion-reduce:group-focus-visible:rotate-0"
      >
        <line x1="8" y1="3" x2="8" y2="13" strokeLinecap="round" />
        <line x1="3" y1="8" x2="13" y2="8" strokeLinecap="round" />
      </svg>
    </Link>
  );
}

type SidebarTab = 'categories' | 'tags' | 'notes';

const TAB_STORAGE_KEY = 'sidebar-tab';

function readStoredTab(allowCategories: boolean): SidebarTab {
  try {
    const raw = sessionStorage.getItem(TAB_STORAGE_KEY);
    if (raw === 'notes') return 'notes';
    if (raw === 'tags') return 'tags';
    if (raw === 'categories' && allowCategories) return 'categories';
  } catch {
    // Storage blocked: fall back to default.
  }
  return allowCategories ? 'categories' : 'tags';
}

export function Sidebar({
  isOpen,
  isDesktop,
  universe,
  onClose,
}: {
  isOpen: boolean;
  isDesktop: boolean;
  universe: Universe;
  onClose: () => void;
}): JSX.Element {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryMatch = useMatch('/categories/:slug');
  const publicRootMatch = useMatch('/');
  const publicListMatch = useMatch('/public/notes');
  const publicNoteMatch = useMatch('/public/notes/:idSlug');
  const privateListMatch = useMatch('/notes');
  const ownerNoteViewMatch = useMatch('/notes/:idSlug');
  const ownerNoteEditMatch = useMatch('/notes/:idSlug/edit');

  const currentCategorySlug = categoryMatch?.params.slug;
  const currentPublicNoteId = parseNoteIdParam(publicNoteMatch?.params.idSlug);
  const currentOwnerNoteId = parseNoteIdParam(
    ownerNoteViewMatch?.params.idSlug ?? ownerNoteEditMatch?.params.idSlug,
  );

  const isPublicListRoute = Boolean(publicListMatch || publicRootMatch);
  const isPublicNoteRoute = currentPublicNoteId !== undefined;
  const isPrivateListRoute = Boolean(privateListMatch);
  const isOwnerNoteRoute = currentOwnerNoteId !== undefined;

  const isPrivate = universe === 'private';
  const selectedTags = useMemo(() => parseTagsParam(searchParams), [searchParams]);
  const selectedStatuses = useMemo(
    () => (isPrivate ? parseStatusParam(searchParams) : undefined),
    [isPrivate, searchParams],
  );
  const statusParam = selectedStatuses ? formatStatusParam(selectedStatuses) : undefined;
  const noteTypeParam = searchParams.get('noteType') ?? undefined;
  const isPublicTagFiltered = !isPrivate && isPublicListRoute && selectedTags.length > 0;
  const currentNoteId = isPrivate ? currentOwnerNoteId : currentPublicNoteId;
  const isNoteRoute = isPrivate ? isOwnerNoteRoute : isPublicNoteRoute;
  const notesListHref = notesListPath(universe, selectedTags, noteTypeParam, statusParam);

  const showCategoriesTab = FEATURES.categories && !isPrivate;
  const [tab, setTab] = useState<SidebarTab>(() =>
    isPublicTagFiltered ? 'tags' : readStoredTab(showCategoriesTab),
  );
  const activeTab: SidebarTab = !showCategoriesTab && tab === 'categories' ? 'tags' : tab;

  const wasOnPublicTagFilteredRef = useRef(isPublicTagFiltered);
  useEffect(() => {
    if (isPublicTagFiltered && !wasOnPublicTagFilteredRef.current) {
      setTab('tags');
    }
    wasOnPublicTagFilteredRef.current = isPublicTagFiltered;
  }, [isPublicTagFiltered]);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.publicCategories(),
    enabled: showCategoriesTab,
  });

  const groupedCategories = useMemo(
    () => groupCategories(categories?.items ?? []),
    [categories?.items],
  );

  const visibleTabs: readonly [SidebarTab, string][] = isDesktop
    ? showCategoriesTab
      ? [
          ['categories', 'Categories'],
          ['tags', 'Tags'],
        ]
      : []
    : showCategoriesTab
      ? [
          ['categories', 'Categories'],
          ['tags', 'Tags'],
          ['notes', 'Notes'],
        ]
      : [
          ['tags', 'Tags'],
          ['notes', 'Notes'],
        ];

  const leftDesktopTab: 'categories' | 'tags' =
    showCategoriesTab && activeTab === 'categories' ? 'categories' : 'tags';

  function selectTab(next: SidebarTab): void {
    setTab(next);
    try {
      sessionStorage.setItem(TAB_STORAGE_KEY, next);
    } catch {
      // Storage blocked: the tab still switches for this render.
    }
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: SidebarTab): void {
    const tabs = visibleTabs.map(([id]) => id);
    const index = tabs.indexOf(current);
    const nextIndex = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (nextIndex === undefined) {
      return;
    }
    event.preventDefault();
    const target = tabs[nextIndex];
    if (!target) {
      return;
    }
    selectTab(target);
    document.getElementById(`sidebar-tab-${target}`)?.focus();
  }

  function handleNavigate(): void {
    if (!isDesktop) {
      onClose();
    }
  }

  function updateNoteRouteTags(nextTags: readonly string[]): void {
    const next = new URLSearchParams(searchParams);
    if (nextTags.length > 0) {
      next.set('tags', nextTags.join(','));
    } else {
      next.delete('tags');
    }
    setSearchParams(next, { replace: true });
  }

  function handleAddTag(tagName: string): void {
    const next = selectedTags.includes(tagName) ? selectedTags : [...selectedTags, tagName];
    const onListRoute = isPrivate ? isPrivateListRoute : isPublicListRoute;
    const noteType = onListRoute ? (searchParams.get('noteType') ?? undefined) : undefined;
    navigate(notesListPath(universe, next, noteType, statusParam));
    if (!onListRoute) {
      handleNavigate();
    }
  }

  function handleRemoveTag(tagName: string): void {
    const remaining = selectedTags.filter((tag) => tag !== tagName);
    const onNoteRoute = isPrivate ? isOwnerNoteRoute : isPublicNoteRoute;
    if (onNoteRoute) {
      updateNoteRouteTags(remaining);
      return;
    }
    const noteType = searchParams.get('noteType') ?? undefined;
    navigate(notesListPath(universe, remaining, noteType, statusParam));
  }

  function handleClearTags(): void {
    const onNoteRoute = isPrivate ? isOwnerNoteRoute : isPublicNoteRoute;
    if (onNoteRoute) {
      updateNoteRouteTags([]);
      return;
    }
    const noteType = searchParams.get('noteType') ?? undefined;
    navigate(notesListPath(universe, [], noteType, statusParam));
  }

  const categoriesNav = (
    <nav
      id="sidebar-panel-categories"
      role="tabpanel"
      aria-labelledby="sidebar-tab-categories"
      data-testid="sidebar-panel-categories"
      className="space-y-4 px-3 py-4"
    >
      <div className="space-y-4" data-testid="sidebar-category-list">
        {groupedCategories.map((section) => (
          <section
            key={section.group}
            data-testid="sidebar-category-group"
            data-group={section.group}
            data-group-label={section.label}
            className="space-y-1"
          >
            <h2
              data-testid="sidebar-category-group-heading"
              className="px-2.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
            >
              {section.label}
            </h2>
            <ul className="space-y-0.5">
              {section.items.map((category) => {
                const current = category.slug === currentCategorySlug;
                return (
                  <li
                    key={category.id}
                    data-testid="sidebar-category-item"
                    data-category-slug={category.slug}
                  >
                    <Link
                      to={`/categories/${encodeURIComponent(category.slug)}`}
                      aria-current={current ? 'page' : undefined}
                      onClick={handleNavigate}
                      className={`flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                        current
                          ? 'bg-accent font-medium text-accent-foreground'
                          : 'text-foreground/85 hover:bg-accent hover:text-accent-foreground'
                      }`}
                    >
                      <span className="truncate" data-testid="sidebar-category-name">
                        {category.name}
                      </span>
                      <span
                        className="text-xs text-muted-foreground tabular-nums"
                        data-testid="sidebar-category-count"
                      >
                        {category.noteCount ?? 0}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );

  return (
    <>
      {!isDesktop && isOpen ? (
        <div
          data-testid="sidebar-backdrop"
          className="fixed inset-x-0 top-14 bottom-0 z-30 bg-black/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}

      <aside
        id="sidebar"
        aria-label={
          showCategoriesTab ? 'Browse categories, tags, and notes' : 'Browse tags and notes'
        }
        aria-hidden={!isOpen}
        data-testid="sidebar"
        data-state={isOpen ? 'open' : 'closed'}
        data-universe={universe}
        data-layout={isDesktop ? 'split' : 'tabbed'}
        className={`fixed top-14 bottom-0 left-0 z-40 flex w-64 flex-col border-r bg-sidebar text-sidebar-foreground shadow-lg transition-transform duration-300 motion-reduce:transition-none lg:w-[32rem] lg:shadow-none ${
          isDesktop ? 'overflow-hidden' : 'overflow-y-auto'
        } ${isOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'}`}
      >
        {isDesktop ? (
          <>
            {selectedTags.length > 0 ? (
              <section
                className="shrink-0 space-y-2 border-b bg-sidebar px-3 py-2.5"
                data-testid="sidebar-tag-selected"
                aria-label="Selected tags"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Selected tags
                  </p>
                  <button
                    type="button"
                    data-testid="sidebar-tag-clear"
                    onClick={handleClearTags}
                    className="px-1 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    Clear all
                  </button>
                </div>
                <ul className="flex flex-wrap gap-1.5">
                  {selectedTags.map((tag) => (
                    <li key={tag}>
                      <button
                        type="button"
                        aria-pressed="true"
                        aria-label={`Remove tag ${tag}`}
                        data-testid="sidebar-tag-chip"
                        data-tag={tag}
                        onClick={() => handleRemoveTag(tag)}
                        className="inline-flex items-center gap-1.5 rounded-full border bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80"
                      >
                        <span>{tag}</span>
                        <span aria-hidden="true">✕</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <div className="grid min-h-0 flex-1 grid-cols-2 divide-x divide-border">
              <div data-testid="sidebar-pane-left" className="flex min-h-0 flex-col">
                {showCategoriesTab ? (
                  <div
                    role="tablist"
                    aria-label="Sidebar sections"
                    className="flex h-10 shrink-0 items-end gap-1 border-b px-3"
                    data-testid="sidebar-tabs"
                  >
                    {visibleTabs.map(([id, label]) => {
                      const selected = leftDesktopTab === id;
                      return (
                        <button
                          key={id}
                          id={`sidebar-tab-${id}`}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          aria-controls={`sidebar-panel-${id}`}
                          tabIndex={selected ? 0 : -1}
                          data-testid={`sidebar-tab-${id}`}
                          onClick={() => selectTab(id)}
                          onKeyDown={(event) => handleTabKeyDown(event, id)}
                          className={`-mb-px flex-1 rounded-t-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                            selected
                              ? 'border-border border-b-sidebar bg-sidebar text-primary'
                              : 'border-transparent text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex h-10 shrink-0 items-center border-b px-3">
                    <h2 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Tags
                    </h2>
                  </div>
                )}

                <div className="min-h-0 flex-1 overflow-y-auto">
                  {leftDesktopTab === 'categories' ? (
                    categoriesNav
                  ) : (
                    <div
                      id="sidebar-panel-tags"
                      role={showCategoriesTab ? 'tabpanel' : undefined}
                      aria-labelledby={showCategoriesTab ? 'sidebar-tab-tags' : undefined}
                    >
                      <SidebarTagPanel
                        universe={universe}
                        selectedTags={selectedTags}
                        showSelectedTags={false}
                        onAddTag={handleAddTag}
                        onRemoveTag={handleRemoveTag}
                        onClearTags={handleClearTags}
                        onNavigate={handleNavigate}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div data-testid="sidebar-pane-right" className="relative flex min-h-0 flex-col">
                <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b px-3">
                  <h2 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Notes
                  </h2>
                  {isNoteRoute ? (
                    <Link
                      to={notesListHref}
                      data-testid="sidebar-notes-list-link"
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        className="h-3 w-3 fill-none stroke-current stroke-[1.6]"
                      >
                        <line x1="2.5" y1="4" x2="13.5" y2="4" strokeLinecap="round" />
                        <line x1="2.5" y1="8" x2="13.5" y2="8" strokeLinecap="round" />
                        <line x1="2.5" y1="12" x2="13.5" y2="12" strokeLinecap="round" />
                      </svg>
                      <span>List</span>
                    </Link>
                  ) : null}
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">
                  <div id="sidebar-panel-notes">
                    <SidebarNotesPanel
                      universe={universe}
                      selectedTags={selectedTags}
                      selectedStatuses={selectedStatuses}
                      statusParam={statusParam}
                      currentNoteId={currentNoteId}
                      showSelectedTags={false}
                      onRemoveTag={handleRemoveTag}
                      onClearTags={handleClearTags}
                      onNavigate={handleNavigate}
                    />
                  </div>
                </div>
                {/* Outside the scrolling area, so it stays put while the list moves. */}
                {universe === 'private' ? (
                  <SidebarAddNoteButton
                    onNavigate={handleNavigate}
                    className="absolute right-4 bottom-4"
                  />
                ) : null}
              </div>
            </div>
          </>
        ) : (
          <>
            <div
              role="tablist"
              aria-label="Sidebar sections"
              className="flex gap-1 border-b px-3 pt-3"
              data-testid="sidebar-tabs"
            >
              {visibleTabs.map(([id, label]) => {
                const selected = activeTab === id;
                return (
                  <button
                    key={id}
                    id={`sidebar-tab-${id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`sidebar-panel-${id}`}
                    tabIndex={selected ? 0 : -1}
                    data-testid={`sidebar-tab-${id}`}
                    onClick={() => selectTab(id)}
                    onKeyDown={(event) => handleTabKeyDown(event, id)}
                    className={`-mb-px flex-1 rounded-t-md border py-2 font-medium transition-colors ${
                      visibleTabs.length > 2 ? 'px-2 text-xs' : 'px-3 text-sm'
                    } ${
                      selected
                        ? 'border-border border-b-sidebar bg-sidebar text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {activeTab === 'categories' ? (
              categoriesNav
            ) : activeTab === 'notes' ? (
              <div id="sidebar-panel-notes" role="tabpanel" aria-labelledby="sidebar-tab-notes">
                <SidebarNotesPanel
                  universe={universe}
                  selectedTags={selectedTags}
                  selectedStatuses={selectedStatuses}
                  statusParam={statusParam}
                  currentNoteId={currentNoteId}
                  listHref={isNoteRoute ? notesListHref : undefined}
                  onRemoveTag={handleRemoveTag}
                  onClearTags={handleClearTags}
                  onNavigate={handleNavigate}
                />
              </div>
            ) : (
              <div id="sidebar-panel-tags" role="tabpanel" aria-labelledby="sidebar-tab-tags">
                <SidebarTagPanel
                  universe={universe}
                  selectedTags={selectedTags}
                  onAddTag={handleAddTag}
                  onRemoveTag={handleRemoveTag}
                  onClearTags={handleClearTags}
                  onNavigate={handleNavigate}
                />
              </div>
            )}
            {/* The drawer itself scrolls: mt-auto rests the button at the bottom of a
                short list, sticky keeps it there over a long one. */}
            {activeTab === 'notes' && universe === 'private' ? (
              <SidebarAddNoteButton
                onNavigate={handleNavigate}
                className="sticky bottom-4 mt-auto mr-4 mb-4 self-end"
              />
            ) : null}
          </>
        )}
      </aside>
    </>
  );
}
