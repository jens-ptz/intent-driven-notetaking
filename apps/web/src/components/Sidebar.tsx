import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useMatch, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { groupCategories } from '@/lib/category-groups';
import { FEATURES } from '@/lib/features';
import {
  parsePrivateSelectedTags,
  parseSelectedTags,
  privateNotesPath,
  tagCombinationPath,
} from '@/lib/tag-selection';
import type { Universe } from './Layout';
import { SidebarNotesPanel } from './SidebarNotesPanel';
import { SidebarTagPanel } from './SidebarTagPanel';

type SidebarTab = 'categories' | 'tags' | 'notes';

const TAB_STORAGE_KEY = 'sidebar-tab';
const PUBLIC_TAGS_STORAGE_KEY = 'sidebar-selected-tags';
const PRIVATE_TAGS_STORAGE_KEY = 'sidebar-private-selected-tags';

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

function readStoredTags(storageKey: string): string[] {
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
    }
  } catch {
    // Storage blocked or malformed.
  }
  return [];
}

function writeStoredTags(storageKey: string, tags: readonly string[]): void {
  try {
    if (tags.length === 0) {
      sessionStorage.removeItem(storageKey);
    } else {
      sessionStorage.setItem(storageKey, JSON.stringify(tags));
    }
  } catch {
    // Storage blocked: selection still applies for this render.
  }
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
  const [searchParams] = useSearchParams();

  const categoryMatch = useMatch('/categories/:slug');
  const tagMatch = useMatch('/tags/:name');
  const publicNoteMatch = useMatch('/public/notes/:id');
  const notesListMatch = useMatch('/notes');
  const ownerNoteViewMatch = useMatch('/notes/:id');
  const ownerNoteEditMatch = useMatch('/notes/:id/edit');

  const currentCategorySlug = categoryMatch?.params.slug;
  const currentPublicNoteId = publicNoteMatch?.params.id
    ? Number(publicNoteMatch.params.id)
    : undefined;

  const rawOwnerNoteId = ownerNoteViewMatch?.params.id ?? ownerNoteEditMatch?.params.id;
  const currentOwnerNoteId =
    rawOwnerNoteId && /^\d+$/.test(rawOwnerNoteId) ? Number(rawOwnerNoteId) : undefined;
  const isOwnerNoteRoute = currentOwnerNoteId !== undefined;

  // --- Public tag selection -------------------------------------------------
  const publicUrlTags = useMemo(
    () => parseSelectedTags(tagMatch?.params.name, searchParams),
    [tagMatch?.params.name, searchParams],
  );
  const publicUrlTagsKey = publicUrlTags.join(',');
  const isPublicTagRoute = Boolean(tagMatch && publicUrlTags.length > 0);
  const isPublicNoteRoute = Boolean(publicNoteMatch);

  const [preservedPublicTags, setPreservedPublicTags] = useState<string[]>(() =>
    isPublicTagRoute ? publicUrlTags : isPublicNoteRoute ? readStoredTags(PUBLIC_TAGS_STORAGE_KEY) : [],
  );

  useEffect(() => {
    if (isPublicTagRoute) {
      setPreservedPublicTags((prev) =>
        prev.join(',') === publicUrlTagsKey ? prev : publicUrlTags,
      );
      writeStoredTags(PUBLIC_TAGS_STORAGE_KEY, publicUrlTags);
    } else if (!isPublicNoteRoute) {
      setPreservedPublicTags((prev) => (prev.length === 0 ? prev : []));
      writeStoredTags(PUBLIC_TAGS_STORAGE_KEY, []);
    }
  }, [isPublicTagRoute, isPublicNoteRoute, publicUrlTags, publicUrlTagsKey]);

  const selectedPublicTags = isPublicTagRoute
    ? publicUrlTags
    : isPublicNoteRoute
      ? preservedPublicTags
      : [];

  // --- Private tag selection ------------------------------------------------
  const privateUrlTags = useMemo(
    () => (notesListMatch ? parsePrivateSelectedTags(searchParams) : []),
    [notesListMatch, searchParams],
  );
  const privateUrlTagsKey = privateUrlTags.join(',');
  const isPrivateListRoute = Boolean(notesListMatch);

  const [preservedPrivateTags, setPreservedPrivateTags] = useState<string[]>(() =>
    isPrivateListRoute
      ? privateUrlTags
      : isOwnerNoteRoute
        ? readStoredTags(PRIVATE_TAGS_STORAGE_KEY)
        : [],
  );

  useEffect(() => {
    if (isPrivateListRoute) {
      setPreservedPrivateTags((prev) =>
        prev.join(',') === privateUrlTagsKey ? prev : privateUrlTags,
      );
      writeStoredTags(PRIVATE_TAGS_STORAGE_KEY, privateUrlTags);
    } else if (!isOwnerNoteRoute && universe === 'private') {
      // e.g. /notes/new: preserve existing selection until user clears or returns to /notes.
    }
  }, [isPrivateListRoute, isOwnerNoteRoute, universe, privateUrlTags, privateUrlTagsKey]);

  const selectedPrivateTags = isPrivateListRoute
    ? privateUrlTags
    : isOwnerNoteRoute
      ? preservedPrivateTags
      : preservedPrivateTags;

  const isPrivate = universe === 'private';
  const selectedTags = isPrivate ? selectedPrivateTags : selectedPublicTags;
  const currentNoteId = isPrivate ? currentOwnerNoteId : currentPublicNoteId;

  const showCategoriesTab = FEATURES.categories && !isPrivate;
  const [tab, setTab] = useState<SidebarTab>(() =>
    isPublicTagRoute ? 'tags' : readStoredTab(showCategoriesTab),
  );
  const activeTab: SidebarTab = !showCategoriesTab && tab === 'categories' ? 'tags' : tab;

  const wasOnPublicTagRouteRef = useRef(isPublicTagRoute);
  useEffect(() => {
    if (isPublicTagRoute && !wasOnPublicTagRouteRef.current) {
      setTab('tags');
    }
    wasOnPublicTagRouteRef.current = isPublicTagRoute;
  }, [isPublicTagRoute]);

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

  function handleAddTag(tagName: string): void {
    const next = [...selectedTags, tagName];
    if (isPrivate) {
      const noteType = isPrivateListRoute ? (searchParams.get('noteType') ?? undefined) : undefined;
      navigate(privateNotesPath(next, noteType));
      if (!isPrivateListRoute) {
        handleNavigate();
      }
      return;
    }
    navigate(tagCombinationPath(next));
    if (!isPublicTagRoute) {
      handleNavigate();
    }
  }

  function handleRemoveTag(tagName: string): void {
    const remaining = selectedTags.filter((tag) => tag !== tagName);
    if (isPrivate) {
      if (isPrivateListRoute) {
        navigate(privateNotesPath(remaining, searchParams.get('noteType') ?? undefined));
      } else {
        setPreservedPrivateTags(remaining);
        writeStoredTags(PRIVATE_TAGS_STORAGE_KEY, remaining);
      }
      return;
    }
    if (isPublicTagRoute) {
      navigate(tagCombinationPath(remaining));
    } else {
      setPreservedPublicTags(remaining);
      writeStoredTags(PUBLIC_TAGS_STORAGE_KEY, remaining);
    }
  }

  function handleClearTags(): void {
    if (isPrivate) {
      if (isPrivateListRoute) {
        navigate(privateNotesPath([], searchParams.get('noteType') ?? undefined));
      } else {
        setPreservedPrivateTags([]);
        writeStoredTags(PRIVATE_TAGS_STORAGE_KEY, []);
      }
      return;
    }
    if (isPublicTagRoute) {
      navigate('/tags');
    } else {
      setPreservedPublicTags([]);
      writeStoredTags(PUBLIC_TAGS_STORAGE_KEY, []);
    }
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

              <div data-testid="sidebar-pane-right" className="flex min-h-0 flex-col">
                <div className="flex h-10 shrink-0 items-center border-b px-3">
                  <h2 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Notes
                  </h2>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">
                  <div id="sidebar-panel-notes">
                    <SidebarNotesPanel
                      universe={universe}
                      selectedTags={selectedTags}
                      currentNoteId={currentNoteId}
                      showSelectedTags={false}
                      onRemoveTag={handleRemoveTag}
                      onClearTags={handleClearTags}
                      onNavigate={handleNavigate}
                    />
                  </div>
                </div>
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
                  currentNoteId={currentNoteId}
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
          </>
        )}
      </aside>
    </>
  );
}
