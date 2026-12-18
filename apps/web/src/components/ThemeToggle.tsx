import { useEffect, useState } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';

const THEME_STORAGE_KEY = 'theme';
const DARK_MEDIA = '(prefers-color-scheme: dark)';

function readStoredTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system';
  }
}

function applyTheme(mode: ThemeMode): void {
  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(DARK_MEDIA).matches;
  const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.dataset.theme = mode;
}

const OPTIONS: ReadonlyArray<{ mode: ThemeMode; label: string }> = [
  { mode: 'light', label: 'Light mode' },
  { mode: 'system', label: 'System theme' },
  { mode: 'dark', label: 'Dark mode' },
];

export function ThemeToggle(): JSX.Element {
  const [mode, setMode] = useState<ThemeMode>(readStoredTheme);

  useEffect(() => {
    applyTheme(mode);
    if (mode !== 'system' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia(DARK_MEDIA);
    const onChange = (): void => applyTheme('system');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [mode]);

  function select(next: ThemeMode): void {
    setMode(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage blocked: preference still applies for this session.
    }
  }

  return (
    <div
      role="group"
      aria-label="Color theme"
      data-testid="theme-toggle"
      data-theme-mode={mode}
      className="inline-flex shrink-0 items-center rounded-md border border-white/20 bg-white/10 p-0.5"
    >
      {OPTIONS.map(({ mode: optionMode, label }) => {
        const active = mode === optionMode;
        return (
          <button
            key={optionMode}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            data-testid={`theme-option-${optionMode}`}
            onClick={() => select(optionMode)}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
              active
                ? 'bg-white text-header shadow-xs'
                : 'text-header-foreground/80 hover:bg-white/15 hover:text-header-foreground'
            }`}
          >
            {optionMode === 'light' ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="h-3.5 w-3.5 fill-none stroke-current stroke-[1.6]"
              >
                <circle cx="8" cy="8" r="3" />
                <line x1="8" y1="1.5" x2="8" y2="3" strokeLinecap="round" />
                <line x1="8" y1="13" x2="8" y2="14.5" strokeLinecap="round" />
                <line x1="1.5" y1="8" x2="3" y2="8" strokeLinecap="round" />
                <line x1="13" y1="8" x2="14.5" y2="8" strokeLinecap="round" />
                <line x1="3.4" y1="3.4" x2="4.5" y2="4.5" strokeLinecap="round" />
                <line x1="11.5" y1="11.5" x2="12.6" y2="12.6" strokeLinecap="round" />
                <line x1="12.6" y1="3.4" x2="11.5" y2="4.5" strokeLinecap="round" />
                <line x1="4.5" y1="11.5" x2="3.4" y2="12.6" strokeLinecap="round" />
              </svg>
            ) : optionMode === 'dark' ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="h-3.5 w-3.5 fill-none stroke-current stroke-[1.6]"
              >
                <path
                  d="M13.2 10.1A5.5 5.5 0 0 1 5.9 2.8a5.5 5.5 0 1 0 7.3 7.3Z"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="h-3.5 w-3.5 fill-none stroke-current stroke-[1.6]"
              >
                <rect x="2" y="2.5" width="12" height="8.5" rx="1.2" />
                <line x1="5.5" y1="13.5" x2="10.5" y2="13.5" strokeLinecap="round" />
                <line x1="8" y1="11" x2="8" y2="13.5" strokeLinecap="round" />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}
