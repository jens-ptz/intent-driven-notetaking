import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useMatch, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { groupCategories } from '@/lib/category-groups';
import { FEATURES } from '@/lib/features';
import { parseSelectedTags, tagCombinationPath } from '@/lib/tag-selection';
import { SidebarNotesPanel } from './SidebarNotesPanel';
import { SidebarTagPanel } from './SidebarTagPanel';

type SidebarTab = 'categories' | 'tags' | 'notes';

const TAB_STORAGE_KEY = 'sidebar-tab';
const SELECTED_TAGS_STORAGE_KEY = 'sidebar-selected-tags';

function readStoredTab(): SidebarTab {
  try {
    const raw = sessionStorage.getItem(TAB_STORAGE_KEY);
    if (raw === 'notes') return 'notes';
    if (raw === 'tags') return 'tags';
    if (raw === 'categories' && FEATURES.categories) return 'categories';
  } catch {
    // Storage blocked: fall back to default.
  }
  return FEATURES.categories ? 'categories' : 'tags';
}

function readStoredSelectedTags(): string[] {
  try {
    const raw = sessionStorage.getItem(SELECTED_TAGS_STORAGE_KEY);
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

function writeStoredSelectedTags(tags: readonly string[]): void {
  try {
    if (tags.length === 0) {
      sessionStorage.removeItem(SELECTED_TAGS_STORAGE_KEY);
    } else {
      sessionStorage.setItem(SELECTED_TAGS_STORAGE_KEY, JSON.stringify(tags));
    }
  } catch {
    // Storage blocked: selection still applies for this render.
  }
}

export function Sidebar({
  isOpen,
  isDesktop,
  onClose,
}: {
  isOpen: boolean;
  isDesktop: boolean;
  onClose: () => void;
}): JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const categoryMatch = useMatch('/categories/:slug');
  const tagMatch = useMatch('/tags/:name');
  const publicNoteMatch = useMatch('/public/notes/:id');

  const currentCategorySlug = categoryMatch?.params.slug;
  const currentPublicNoteId = publicNoteMatch?.params.id
    ? Number(publicNoteMatch.params.id)
    : undefined;

  const urlTags = useMemo(
    () => parseSelectedTags(tagMatch?.params.name, searchParams),
    [tagMatch?.params.name, searchParams],
  );
  const urlTagsKey = urlTags.join(',');
  const isTagRoute = Boolean(tagMatch && urlTags.length > 0);
  const isPublicNoteRoute = Boolean(publicNoteMatch);

  const [preservedTags, setPreservedTags] = useState<string[]>(() =>
    isTagRoute ? urlTags : isPublicNoteRoute ? readStoredSelectedTags() : [],
  );

  useEffect(() => {
    if (isTagRoute) {
      setPreservedTags((prev) => (prev.join(',') === urlTagsKey ? prev : urlTags));
      writeStoredSelectedTags(urlTags);
    } else if (!isPublicNoteRoute) {
      setPreservedTags((prev) => (prev.length === 0 ? prev : []));
      writeStoredSelectedTags([]);
    }
  }, [isTagRoute, isPublicNoteRoute, urlTags, urlTagsKey]);

  const selectedTags = isTagRoute ? urlTags : isPublicNoteRoute ? preservedTags : [];

  const [tab, setTab] = useState<SidebarTab>(() => (isTagRoute ? 'tags' : readStoredTab()));
  const activeTab: SidebarTab = !FEATURES.categories && tab === 'categories' ? 'tags' : tab;

  const wasOnTagRouteRef = useRef(isTagRoute);
  useEffect(() => {
    if (isTagRoute && !wasOnTagRouteRef.current) {
      setTab('tags');
    }
    wasOnTagRouteRef.current = isTagRoute;
  }, [isTagRoute]);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.publicCategories(),
    enabled: FEATURES.categories,
  });

  const groupedCategories = useMemo(
    () => groupCategories(categories?.items ?? []),
    [categories?.items],
  );

  const visibleTabs: readonly [SidebarTab, string][] = FEATURES.categories
    ? [
        ['categories', 'Categories'],
        ['tags', 'Tags'],
        ['notes', 'Notes'],
      ]
    : [
        ['tags', 'Tags'],
        ['notes', 'Notes'],
      ];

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
    navigate(tagCombinationPath(next));
    if (!isTagRoute) {
      handleNavigate();
    }
  }

  function handleRemoveTag(tagName: string): void {
    const remaining = selectedTags.filter((tag) => tag !== tagName);
    if (isTagRoute) {
      navigate(tagCombinationPath(remaining));
    } else {
      setPreservedTags(remaining);
      writeStoredSelectedTags(remaining);
    }
  }

  function handleClearTags(): void {
    if (isTagRoute) {
      navigate('/tags');
    } else {
      setPreservedTags([]);
      writeStoredSelectedTags([]);
    }
  }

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
        aria-label={FEATURES.categories ? 'Browse categories, tags, and notes' : 'Browse tags and notes'}
        aria-hidden={!isOpen}
        data-testid="sidebar"
        data-state={isOpen ? 'open' : 'closed'}
        className={`fixed top-14 bottom-0 left-0 z-40 flex w-64 flex-col overflow-y-auto border-r bg-sidebar text-sidebar-foreground shadow-lg transition-transform duration-300 motion-reduce:transition-none lg:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
        }`}
      >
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
        ) : activeTab === 'notes' ? (
          <div
            id="sidebar-panel-notes"
            role="tabpanel"
            aria-labelledby="sidebar-tab-notes"
          >
            <SidebarNotesPanel
              selectedTags={selectedTags}
              currentNoteId={currentPublicNoteId}
              onRemoveTag={handleRemoveTag}
              onClearTags={handleClearTags}
              onNavigate={handleNavigate}
            />
          </div>
        ) : (
          <div
            id="sidebar-panel-tags"
            role="tabpanel"
            aria-labelledby="sidebar-tab-tags"
          >
            <SidebarTagPanel
              selectedTags={selectedTags}
              onAddTag={handleAddTag}
              onRemoveTag={handleRemoveTag}
              onClearTags={handleClearTags}
              onNavigate={handleNavigate}
            />
          </div>
        )}
      </aside>
    </>
  );
}
