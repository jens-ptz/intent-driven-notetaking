import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useSession } from '../session';
import { Button } from '@/components/ui/button';
import { FEATURES } from '@/lib/features';
import { notesListPath, parseTagsParam } from '@/lib/note-url';
import { NavOverflowMenu, type NavOverflowSection } from './NavOverflowMenu';
import { Sidebar } from './Sidebar';
import { ThemeToggle } from './ThemeToggle';

export type Universe = 'public' | 'private';

const DESKTOP_MEDIA = '(min-width: 1024px)';
const SIDEBAR_STORAGE_KEY = 'sidebar-open';
const UNIVERSE_STORAGE_KEY = 'active-universe';
const ADMIN_MODE_STORAGE_KEY = 'admin-mode';

function readStoredAdminMode(): boolean {
  try {
    return localStorage.getItem(ADMIN_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeStoredAdminMode(next: boolean): void {
  try {
    localStorage.setItem(ADMIN_MODE_STORAGE_KEY, String(next));
  } catch {
    // Storage blocked: preference still applies for this render.
  }
}

function readDesktopOpen(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

function readIsDesktop(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia(DESKTOP_MEDIA).matches;
}

function readStoredUniverse(): Universe {
  try {
    return sessionStorage.getItem(UNIVERSE_STORAGE_KEY) === 'private' ? 'private' : 'public';
  } catch {
    return 'public';
  }
}

function writeStoredUniverse(next: Universe): void {
  try {
    sessionStorage.setItem(UNIVERSE_STORAGE_KEY, next);
  } catch {
    // Storage blocked: active universe still applies for this render.
  }
}

function NavLink({
  to,
  children,
  className,
  ...props
}: {
  to: string;
  children: ReactNode;
  className?: string;
} & Omit<React.ComponentProps<typeof Link>, 'to'>): JSX.Element {
  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className={`text-header-foreground/90 hover:bg-white/15 hover:text-header-foreground ${className ?? ''}`}
    >
      <Link to={to} {...props}>
        {children}
      </Link>
    </Button>
  );
}

function AdminNavLink({
  to,
  children,
  ...props
}: { to: string; children: ReactNode } & Omit<React.ComponentProps<typeof Link>, 'to'>): JSX.Element {
  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className="border border-white/20 bg-white/10 text-header-foreground hover:bg-white/20 hover:text-header-foreground"
    >
      <Link to={to} {...props}>
        {children}
      </Link>
    </Button>
  );
}

export function Layout({ children }: { children: ReactNode }): JSX.Element {
  const { user, isAdmin, refresh } = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();

  const [isDesktop, setIsDesktop] = useState<boolean>(readIsDesktop);
  const [desktopOpen, setDesktopOpen] = useState<boolean>(readDesktopOpen);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [lastUniverse, setLastUniverse] = useState<Universe>(readStoredUniverse);
  const [adminMode, setAdminMode] = useState<boolean>(readStoredAdminMode);

  // The Asset Library is personal, like the note list: part of the Private universe.
  const isPrivateRoute =
    pathname === '/notes' || pathname.startsWith('/notes/') || pathname === '/library';
  const isAdminRoute = pathname.startsWith('/admin/');
  const universe: Universe = !user
    ? 'public'
    : isPrivateRoute
      ? 'private'
      : isAdminRoute
        ? lastUniverse
        : 'public';

  useEffect(() => {
    if (!user) {
      return;
    }
    if (!isAdminRoute) {
      setLastUniverse(universe);
      writeStoredUniverse(universe);
    }
  }, [user, isAdminRoute, universe]);

  // Navigating directly to an /admin/* URL automatically enables admin mode so
  // bookmarks and direct administration visits work without an extra toggle.
  // Intentionally omits `adminMode` from deps so turning admin mode off on an
  // /admin/* route never fights the redirect away from /admin/*.
  useEffect(() => {
    if (isAdmin && isAdminRoute) {
      setAdminMode(true);
      writeStoredAdminMode(true);
    }
  }, [isAdmin, isAdminRoute]);

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_MEDIA);
    const onChange = (event: MediaQueryListEvent): void => {
      setIsDesktop(event.matches);
      if (event.matches) {
        setMobileOpen(false);
      }
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const isSidebarOpen = isDesktop ? desktopOpen : mobileOpen;

  useEffect(() => {
    if (isDesktop || !mobileOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isDesktop, mobileOpen]);

  function toggleSidebar(): void {
    if (isDesktop) {
      setDesktopOpen((prev) => {
        const next = !prev;
        try {
          localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
        } catch {
          // Storage blocked: preference still applies for this session.
        }
        return next;
      });
    } else {
      setMobileOpen((prev) => !prev);
    }
  }

  function switchUniverse(next: Universe): void {
    setLastUniverse(next);
    writeStoredUniverse(next);
    const currentTags = parseTagsParam(searchParams);
    navigate(notesListPath(next, currentTags));
  }

  function toggleAdminMode(): void {
    const next = !adminMode;
    setAdminMode(next);
    writeStoredAdminMode(next);
    if (!next && isAdminRoute) {
      navigate(lastUniverse === 'private' ? '/notes' : '/');
    }
  }

  async function signOut(): Promise<void> {
    await api.logout();
    setLastUniverse('public');
    setAdminMode(false);
    try {
      sessionStorage.removeItem(UNIVERSE_STORAGE_KEY);
      localStorage.removeItem(ADMIN_MODE_STORAGE_KEY);
    } catch {
      // Storage blocked.
    }
    // Leave the protected page before the session clears; otherwise the route
    // guard redirects to /login in the same tick and wins over the feed.
    navigate('/');
    await refresh();
  }

  // What the bar hides at the current width stays reachable from the overflow
  // menu. Breakpoints mirror the inline items: administration links are inline
  // from xl (only when admin mode is on), Library from md, everything else from sm.
  const showAdminUi = isAdmin && adminMode;
  const showCategoriesLink = FEATURES.categories && universe === 'public';
  const overflowSections: NavOverflowSection[] = [
    {
      key: 'admin',
      heading: 'Admin',
      entries: showAdminUi
        ? [
            { label: 'Moderation', testId: 'nav-menu-admin-moderation', to: '/admin/moderation' },
            { label: 'Accounts', testId: 'nav-menu-admin-users', to: '/admin/users' },
            { label: 'All notes', testId: 'nav-menu-admin-notes', to: '/admin/notes' },
            ...(FEATURES.categories
              ? [
                  {
                    label: 'Manage categories',
                    testId: 'nav-menu-admin-categories',
                    to: '/admin/categories',
                  },
                ]
              : []),
            { label: 'Note types', testId: 'nav-menu-admin-note-types', to: '/admin/note-types' },
            { label: 'Favorites', testId: 'nav-menu-admin-favorites', to: '/admin/favorites' },
          ]
        : [],
    },
    {
      key: 'browse',
      className: 'sm:hidden',
      entries: showCategoriesLink
        ? [{ label: 'Categories', testId: 'nav-menu-categories', to: '/categories' }]
        : [],
    },
    {
      key: 'library',
      className: 'md:hidden',
      entries: user ? [{ label: 'Library', testId: 'nav-menu-library', to: '/library' }] : [],
    },
    {
      key: 'account',
      className: 'sm:hidden',
      withThemeSwitch: true,
      adminModeSwitch: isAdmin
        ? {
            enabled: adminMode,
            onToggle: toggleAdminMode,
          }
        : undefined,
      entries: user
        ? [{ label: 'Sign out', testId: 'nav-menu-sign-out', onSelect: () => void signOut() }]
        : [
            { label: 'Sign in', testId: 'nav-menu-login', to: '/login' },
            { label: 'Register', testId: 'nav-menu-register', to: '/register' },
          ],
    },
  ];
  const overflowMenu = (
    // Hidden once everything it holds is inline: administration links from xl
    // when admin mode is on, the Library link from md, the rest from sm.
    <NavOverflowMenu
      sections={overflowSections}
      className={showAdminUi ? 'xl:hidden' : user ? 'md:hidden' : 'sm:hidden'}
    />
  );

  const headerColorClass =
    universe === 'private'
      ? 'border-header-private/80 bg-header-private'
      : 'border-header/80 bg-header';

  const activePillTextClass = universe === 'private' ? 'text-header-private' : 'text-header';

  return (
    <div className="min-h-screen bg-background">
      <header
        data-testid="app-header"
        data-universe={universe}
        className={`sticky top-0 z-50 border-b text-header-foreground shadow-sm transition-colors duration-200 motion-reduce:transition-none ${headerColorClass}`}
      >
        <nav className="flex h-14 items-center gap-1 px-4">
          <button
            type="button"
            aria-controls="sidebar"
            aria-expanded={isSidebarOpen}
            aria-label={isSidebarOpen ? 'Close menu' : 'Open menu'}
            data-testid="sidebar-toggle"
            data-state={isSidebarOpen ? 'open' : 'closed'}
            onClick={toggleSidebar}
            className="mr-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-header-foreground hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <span className="relative flex h-4 w-5 flex-col justify-between" aria-hidden="true">
              <span
                data-testid="hamburger-line-top"
                className={`block h-0.5 w-5 origin-center rounded-full bg-current transition-all duration-200 motion-reduce:transition-none ${
                  isSidebarOpen ? 'translate-y-[7px] rotate-45' : ''
                }`}
              />
              <span
                data-testid="hamburger-line-middle"
                className={`block h-0.5 w-5 rounded-full bg-current transition-all duration-200 motion-reduce:transition-none ${
                  isSidebarOpen ? 'scale-x-0 opacity-0' : ''
                }`}
              />
              <span
                data-testid="hamburger-line-bottom"
                className={`block h-0.5 w-5 origin-center rounded-full bg-current transition-all duration-200 motion-reduce:transition-none ${
                  isSidebarOpen ? '-translate-y-[7px] -rotate-45' : ''
                }`}
              />
            </span>
          </button>
          <Link
            to={universe === 'private' ? '/notes' : '/'}
            data-testid="nav-brand"
            className="mr-3 text-base font-semibold tracking-tight text-header-foreground"
          >
            Notes
          </Link>
          {showCategoriesLink ? (
            <NavLink to="/categories" data-testid="nav-categories" className="hidden sm:inline-flex">
              Categories
            </NavLink>
          ) : null}
          {user ? (
            <>
              <div
                role="group"
                aria-label="Universe"
                data-testid="universe-switch"
                className="inline-flex items-center rounded-md border border-white/25 bg-black/15 p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={universe === 'public'}
                  data-testid="universe-public"
                  onClick={() => switchUniverse('public')}
                  className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    universe === 'public'
                      ? `bg-white shadow-xs ${activePillTextClass}`
                      : 'text-header-foreground/85 hover:bg-white/15 hover:text-header-foreground'
                  }`}
                >
                  Public
                </button>
                <button
                  type="button"
                  aria-pressed={universe === 'private'}
                  data-testid="universe-private"
                  onClick={() => switchUniverse('private')}
                  className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    universe === 'private'
                      ? `bg-white shadow-xs ${activePillTextClass}`
                      : 'text-header-foreground/85 hover:bg-white/15 hover:text-header-foreground'
                  }`}
                >
                  Private
                </button>
              </div>
              <NavLink to="/library" data-testid="nav-library" className="hidden md:inline-flex">
                Library
              </NavLink>
              {showAdminUi ? (
                <span
                  data-testid="nav-admin"
                  className="ml-1.5 hidden items-center gap-1 border-l border-white/25 pl-2.5 xl:flex"
                >
                  <AdminNavLink to="/admin/moderation" data-testid="nav-admin-moderation">
                    Moderation
                  </AdminNavLink>
                  <AdminNavLink to="/admin/users" data-testid="nav-admin-users">
                    Accounts
                  </AdminNavLink>
                  <AdminNavLink to="/admin/notes" data-testid="nav-admin-notes">
                    All notes
                  </AdminNavLink>
                  {FEATURES.categories ? (
                    <AdminNavLink to="/admin/categories" data-testid="nav-admin-categories">
                      Manage categories
                    </AdminNavLink>
                  ) : null}
                  <AdminNavLink to="/admin/note-types" data-testid="nav-admin-note-types">
                    Note types
                  </AdminNavLink>
                  <AdminNavLink to="/admin/favorites" data-testid="nav-admin-favorites">
                    Favorites
                  </AdminNavLink>
                </span>
              ) : null}
              <span className="ml-auto flex items-center gap-2">
                {isAdmin ? (
                  <button
                    type="button"
                    aria-pressed={adminMode}
                    aria-label="Admin mode"
                    data-testid="admin-mode-toggle"
                    onClick={toggleAdminMode}
                    className={`hidden h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:inline-flex ${
                      adminMode
                        ? `border-white bg-white shadow-xs ${activePillTextClass}`
                        : 'border-white/25 bg-black/15 text-header-foreground/85 hover:bg-white/15 hover:text-header-foreground'
                    }`}
                  >
                    <span>Admin</span>
                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-3.5 w-6 items-center rounded-full transition-colors ${
                        adminMode ? 'bg-current/25' : 'bg-white/25'
                      }`}
                    >
                      <span
                        className={`block h-2.5 w-2.5 rounded-full bg-current transition-transform ${
                          adminMode ? 'translate-x-3' : 'translate-x-0.5'
                        }`}
                      />
                    </span>
                  </button>
                ) : null}
                <span className="hidden sm:inline-flex">
                  <ThemeToggle />
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="hidden border-white/30 bg-transparent text-header-foreground hover:bg-white/15 hover:text-header-foreground sm:inline-flex"
                  onClick={signOut}
                  data-testid="sign-out"
                >
                  Sign out
                </Button>
                {overflowMenu}
              </span>
            </>
          ) : (
            <span className="ml-auto flex items-center gap-2">
              <span className="hidden sm:inline-flex">
                <ThemeToggle />
              </span>
              <NavLink to="/login" data-testid="nav-login" className="hidden sm:inline-flex">
                Sign in
              </NavLink>
              <Button
                asChild
                size="sm"
                className="hidden bg-white text-header hover:bg-white/90 sm:inline-flex"
              >
                <Link to="/register" data-testid="nav-register">
                  Register
                </Link>
              </Button>
              {overflowMenu}
            </span>
          )}
        </nav>
      </header>
      <Sidebar
        isOpen={isSidebarOpen}
        isDesktop={isDesktop}
        universe={universe}
        onClose={() => setMobileOpen(false)}
      />
      <div
        data-testid="layout-content"
        className={`transition-[padding] duration-300 motion-reduce:transition-none ${
          isDesktop && isSidebarOpen ? 'pl-[32rem]' : 'pl-0'
        }`}
      >
        <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8">{children}</main>
      </div>
    </div>
  );
}
