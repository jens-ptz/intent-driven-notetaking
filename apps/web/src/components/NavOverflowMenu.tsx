import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ThemeToggle } from './ThemeToggle';

export interface NavOverflowEntry {
  label: string;
  testId: string;
  /** Navigates when set; otherwise `onSelect` runs. */
  to?: string;
  onSelect?: () => void;
}

export interface NavOverflowSection {
  key: string;
  heading?: string;
  /** Responsive visibility, mirroring where the same items sit inline in the bar. */
  className?: string;
  entries: NavOverflowEntry[];
  /** Appends the colour theme switch to this section. */
  withThemeSwitch?: boolean;
  /** Appends the administrator mode switch to this section (does not close the menu). */
  adminModeSwitch?: {
    enabled: boolean;
    onToggle: () => void;
  };
}

const MENU_ITEM_CLASS =
  'flex w-full cursor-pointer items-center rounded-sm px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus-visible:outline-none';

/**
 * The "⋮" menu at the right end of the navigation bar. It holds the items the
 * bar hides at the current width, so nothing becomes unreachable when the bar
 * runs out of room. `className` carries the breakpoint above which the bar
 * shows everything inline and the menu disappears.
 *
 * The panel is mounted only while open and its entries use their own test
 * ids, so the inline controls it mirrors stay unique in the document.
 */
export function NavOverflowMenu({
  sections,
  className,
}: {
  sections: NavOverflowSection[];
  className?: string;
}): JSX.Element | null {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent): void {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        containerRef.current?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.focus();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const visibleSections = sections.filter(
    (section) =>
      section.entries.length > 0 || section.withThemeSwitch || Boolean(section.adminModeSwitch),
  );
  if (visibleSections.length === 0) {
    return null;
  }

  return (
    <div ref={containerRef} className={`relative shrink-0 ${className ?? ''}`}>
      <button
        type="button"
        aria-label="More navigation"
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid="nav-overflow-trigger"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-header-foreground hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 fill-current">
          <circle cx="8" cy="3" r="1.4" />
          <circle cx="8" cy="8" r="1.4" />
          <circle cx="8" cy="13" r="1.4" />
        </svg>
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="More navigation"
          data-testid="nav-overflow-menu"
          className="absolute top-full right-0 z-50 mt-1 min-w-52 divide-y rounded-md border bg-popover text-popover-foreground shadow-md"
        >
          {visibleSections.map((section) => (
            <div key={section.key} className={`p-1 ${section.className ?? ''}`}>
              {section.heading ? (
                <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  {section.heading}
                </p>
              ) : null}
              {section.entries.map((entry) =>
                entry.to ? (
                  <Link
                    key={entry.testId}
                    to={entry.to}
                    role="menuitem"
                    data-testid={entry.testId}
                    onClick={() => setOpen(false)}
                    className={MENU_ITEM_CLASS}
                  >
                    {entry.label}
                  </Link>
                ) : (
                  <button
                    key={entry.testId}
                    type="button"
                    role="menuitem"
                    data-testid={entry.testId}
                    onClick={() => {
                      setOpen(false);
                      entry.onSelect?.();
                    }}
                    className={MENU_ITEM_CLASS}
                  >
                    {entry.label}
                  </button>
                ),
              )}
              {section.adminModeSwitch ? (
                <div className="flex items-center justify-between gap-3 px-2.5 py-1.5 text-sm">
                  <span>Admin mode</span>
                  <button
                    type="button"
                    aria-pressed={section.adminModeSwitch.enabled}
                    aria-label="Admin mode"
                    data-testid="nav-menu-admin-mode-toggle"
                    onClick={() => section.adminModeSwitch?.onToggle()}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      section.adminModeSwitch.enabled
                        ? 'border-primary bg-primary'
                        : 'border-input bg-muted'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none block h-4 w-4 rounded-full bg-background shadow-xs transition-transform ${
                        section.adminModeSwitch.enabled ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              ) : null}
              {section.withThemeSwitch ? (
                <div className="flex items-center justify-between gap-3 px-2.5 py-1.5 text-sm">
                  <span>Theme</span>
                  <ThemeToggle tone="surface" />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
