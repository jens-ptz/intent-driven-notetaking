import { useEffect, useMemo, useRef, useState } from 'react';
import type { CategoryView } from '@notes/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface GroupedCategorySection {
  group: string;
  label: string;
  items: CategoryView[];
}

export function CategoryDropdownPicker({
  groupedCategories,
  selectedIds,
  onToggle,
}: {
  groupedCategories: GroupedCategorySection[];
  selectedIds: number[];
  onToggle: (id: number) => void;
}): JSX.Element {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedCategories = useMemo(
    () =>
      groupedCategories
        .flatMap((section) => section.items)
        .filter((category) => selectedSet.has(category.id)),
    [groupedCategories, selectedSet],
  );

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (groupedCategories.length === 0) {
    return <></>;
  }

  return (
    <div ref={containerRef} className="space-y-2" data-testid="editor-categories">
      <p className="text-sm font-medium">Categories</p>
      <div className="relative inline-block">
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={open}
          aria-haspopup="true"
          data-testid="editor-categories-trigger"
          onClick={() => setOpen((prev) => !prev)}
          className="h-9 min-w-48 justify-between gap-2 bg-background font-normal"
        >
          <span>
            {selectedCategories.length > 0
              ? `Categories (${selectedCategories.length})`
              : 'Select categories'}
          </span>
          <span aria-hidden="true" className="text-xs text-muted-foreground">
            {open ? '▲' : '▼'}
          </span>
        </Button>

        {open ? (
          <div
            data-testid="editor-categories-menu"
            className="absolute left-0 z-30 mt-1.5 max-h-72 w-80 overflow-y-auto rounded-md border bg-card p-3 shadow-lg"
          >
            <div className="space-y-3">
              {groupedCategories
                .filter((section) => section.items.length > 0)
                .map((section) => (
                  <div
                    key={section.group}
                    data-testid="editor-category-group"
                    data-group-label={section.label}
                    className="space-y-1"
                  >
                    <p className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      {section.label}
                    </p>
                    <div className="space-y-0.5">
                      {section.items.map((category) => {
                        const checked = selectedSet.has(category.id);
                        return (
                          <label
                            key={category.id}
                            data-testid="editor-category-option"
                            data-category-name={category.name}
                            className="flex cursor-pointer items-center gap-2 rounded-sm px-1.5 py-1 text-sm hover:bg-accent"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggle(category.id)}
                              className="h-4 w-4 rounded border-input accent-primary"
                            />
                            <span className="truncate">{category.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ) : null}
      </div>

      {selectedCategories.length > 0 ? (
        <div className="flex flex-wrap gap-1.5" data-testid="editor-category-list">
          {selectedCategories.map((category) => (
            <Badge key={category.id} variant="secondary" size="sm" className="gap-1 pr-1">
              <span data-testid="editor-category">{category.name}</span>
              <button
                type="button"
                aria-label={`Remove category ${category.name}`}
                onClick={() => onToggle(category.id)}
                className="ml-0.5 rounded-full px-1 text-xs leading-none text-muted-foreground hover:bg-black/10 hover:text-foreground dark:hover:bg-white/15"
              >
                ×
              </button>
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  );
}
