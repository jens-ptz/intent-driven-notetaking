import { useQuery } from '@tanstack/react-query';
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { api } from '@/api/client';
import { Badge } from '@/components/ui/badge';

function normalizeTagKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '-');
}

export function TagTypeaheadInput({
  tags,
  onChange,
  onPendingChange,
}: {
  tags: string[];
  onChange: (next: string[]) => void;
  onPendingChange?: (pending: string) => void;
}): JSX.Element {
  const { data: publicTags } = useQuery({
    queryKey: ['public-tags'],
    queryFn: () => api.publicTags(),
  });

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const existingKeys = useMemo(() => new Set(tags.map(normalizeTagKey)), [tags]);

  const suggestions = useMemo(() => {
    const q = normalizeTagKey(query);
    if (!q || !publicTags?.items) {
      return [];
    }
    return publicTags.items
      .filter((item) => item.name.includes(q) && !existingKeys.has(item.name))
      .slice(0, 8);
  }, [query, publicTags?.items, existingKeys]);

  function updateQuery(next: string): void {
    setQuery(next);
    setActiveIndex(-1);
    setOpen(next.trim().length > 0);
    onPendingChange?.(next);
  }

  function addTag(raw: string): void {
    const trimmed = raw.trim().replace(/,+$/, '').trim();
    if (!trimmed) {
      return;
    }
    const key = normalizeTagKey(trimmed);
    if (key && !existingKeys.has(key)) {
      onChange([...tags, trimmed]);
    }
    updateQuery('');
    setOpen(false);
  }

  function removeTag(index: number): void {
    onChange(tags.filter((_, i) => i !== index));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === 'ArrowDown') {
      if (suggestions.length > 0) {
        event.preventDefault();
        setOpen(true);
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      if (suggestions.length > 0) {
        event.preventDefault();
        setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
      }
      return;
    }
    if (event.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      if (open && activeIndex >= 0 && suggestions[activeIndex]) {
        addTag(suggestions[activeIndex].name);
      } else if (query.trim().length > 0) {
        addTag(query);
      }
      return;
    }
    if (event.key === 'Backspace' && query === '' && tags.length > 0) {
      removeTag(tags.length - 1);
    }
  }

  function handleBlur(): void {
    if (query.trim().length > 0) {
      addTag(query);
    } else {
      setOpen(false);
    }
  }

  return (
    <div className="space-y-1.5" data-testid="editor-tags-field">
      <label htmlFor="editor-tag-input" className="text-sm font-medium">
        Tags
      </label>
      <div className="relative">
        <div
          onClick={() => inputRef.current?.focus()}
          data-testid="editor-tag-list"
          className="flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-md border border-input bg-[#fcfcfc] px-2.5 py-1.5 text-sm shadow-xs focus-within:ring-1 focus-within:ring-ring dark:bg-background"
        >
          {tags.map((tag, index) => (
            <Badge key={`${normalizeTagKey(tag)}-${index}`} variant="secondary" size="sm" className="gap-1 pr-1">
              <span data-testid="editor-tag">{tag}</span>
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                onClick={(event) => {
                  event.stopPropagation();
                  removeTag(index);
                }}
                className="ml-0.5 rounded-full px-1 text-xs leading-none text-muted-foreground hover:bg-black/10 hover:text-foreground dark:hover:bg-white/15"
              >
                ×
              </button>
            </Badge>
          ))}
          <input
            ref={inputRef}
            id="editor-tag-input"
            type="text"
            role="combobox"
            aria-expanded={open && suggestions.length > 0}
            aria-controls="editor-tag-suggestions"
            aria-autocomplete="list"
            data-testid="editor-tag-input"
            value={query}
            placeholder={tags.length === 0 ? 'Add tags (type to search existing)...' : 'Add tag...'}
            onChange={(event) => updateQuery(event.target.value)}
            onFocus={() => {
              if (query.trim().length > 0) {
                setOpen(true);
              }
            }}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="min-w-32 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        {open && suggestions.length > 0 ? (
          <ul
            id="editor-tag-suggestions"
            role="listbox"
            data-testid="editor-tag-suggestions"
            className="absolute left-0 right-0 z-30 mt-1 max-h-52 overflow-y-auto rounded-md border bg-card p-1 shadow-lg"
          >
            {suggestions.map((suggestion, index) => {
              const active = index === activeIndex;
              return (
                <li
                  key={suggestion.id}
                  role="option"
                  aria-selected={active}
                  data-testid="editor-tag-suggestion"
                  data-tag-name={suggestion.name}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    addTag(suggestion.name);
                  }}
                  className={`flex cursor-pointer items-center justify-between rounded-sm px-2.5 py-1.5 text-sm ${
                    active ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
                  }`}
                >
                  <span>{suggestion.name}</span>
                  {suggestion.noteCount !== undefined ? (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {suggestion.noteCount}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
