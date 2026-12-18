import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useMatch } from 'react-router-dom';
import { api } from '../api/client';
import { groupCategories } from '@/lib/category-groups';
import { FEATURES } from '@/lib/features';
import { SidebarTagPanel } from './SidebarTagPanel';

type SidebarTab = 'categories' | 'tags';

const TAB_STORAGE_KEY = 'sidebar-tab';

function readStoredTab(): SidebarTab {
  try {
    return sessionStorage.getItem(TAB_STORAGE_KEY) === 'tags' ? 'tags' : 'categories';
  } catch {
    return 'categories';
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
  const categoryMatch = useMatch('/categories/:slug');
  const tagMatch = useMatch('/tags/:name');
  const currentCategorySlug = categoryMatch?.params.slug;

  const [tab, setTab] = useState<SidebarTab>(() =>
    !FEATURES.categories || tagMatch ? 'tags' : readStoredTab(),
  );
  const activeTab: SidebarTab = FEATURES.categories ? tab : 'tags';

  useEffect(() => {
    if (tagMatch) {
      setTab('tags');
    }
  }, [tagMatch]);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.publicCategories(),
    enabled: FEATURES.categories,
  });

  const groupedCategories = useMemo(
    () => groupCategories(categories?.items ?? []),
    [categories?.items],
  );

  function selectTab(next: SidebarTab): void {
    setTab(next);
    try {
      sessionStorage.setItem(TAB_STORAGE_KEY, next);
    } catch {
      // Storage blocked: the tab still switches for this render.
    }
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: SidebarTab): void {
    const tabs: SidebarTab[] = ['categories', 'tags'];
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
        aria-label={FEATURES.categories ? 'Browse categories and tags' : 'Browse tags'}
        aria-hidden={!isOpen}
        data-testid="sidebar"
        data-state={isOpen ? 'open' : 'closed'}
        className={`fixed top-14 bottom-0 left-0 z-40 flex w-64 flex-col overflow-y-auto border-r bg-sidebar text-sidebar-foreground shadow-lg transition-transform duration-300 motion-reduce:transition-none lg:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
        }`}
      >
        {FEATURES.categories ? (
          <div
            role="tablist"
            aria-label="Sidebar sections"
            className="flex gap-1 border-b px-3 pt-3"
            data-testid="sidebar-tabs"
          >
            {(
              [
                ['categories', 'Categories'],
                ['tags', 'Tags'],
              ] as const
            ).map(([id, label]) => {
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
                  className={`-mb-px flex-1 rounded-t-md border px-3 py-2 text-sm font-medium transition-colors ${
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
          <div className="border-b px-4 py-3 text-sm font-semibold text-sidebar-foreground">
            Tags
          </div>
        )}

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
        ) : (
          <div
            id="sidebar-panel-tags"
            role="tabpanel"
            aria-labelledby="sidebar-tab-tags"
          >
            <SidebarTagPanel onNavigate={handleNavigate} />
          </div>
        )}
      </aside>
    </>
  );
}
