import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useSession } from '../session';
import { Button } from '@/components/ui/button';
import { FEATURES } from '@/lib/features';
import { Sidebar } from './Sidebar';
import { ThemeToggle } from './ThemeToggle';

const DESKTOP_MEDIA = '(min-width: 1024px)';
const SIDEBAR_STORAGE_KEY = 'sidebar-open';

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

  const [isDesktop, setIsDesktop] = useState<boolean>(readIsDesktop);
  const [desktopOpen, setDesktopOpen] = useState<boolean>(readDesktopOpen);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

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

  async function signOut(): Promise<void> {
    await api.logout();
    // Leave the protected page before the session clears; otherwise the route
    // guard redirects to /login in the same tick and wins over the feed.
    navigate('/');
    await refresh();
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-header/80 bg-header text-header-foreground shadow-sm">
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
          <Link to="/" className="mr-3 text-base font-semibold tracking-tight text-header-foreground">
            Notes
          </Link>
          <NavLink to="/">Public feed</NavLink>
          {FEATURES.categories ? (
            <NavLink to="/categories" data-testid="nav-categories">
              Categories
            </NavLink>
          ) : null}
          <NavLink to="/tags" data-testid="nav-tags">
            Tags
          </NavLink>
          {user ? (
            <>
              <NavLink to="/notes" data-testid="nav-my-notes">
                My notes
              </NavLink>
              {isAdmin ? (
                // Every administrator screen is one click away; visually separated
                // from visitor links so admin Categories never looks like public Categories.
                <span
                  data-testid="nav-admin"
                  className="ml-2 flex items-center gap-1.5 border-l border-white/25 pl-3"
                >
                  <span className="text-[11px] font-semibold tracking-wider text-header-foreground/70 uppercase">
                    Admin
                  </span>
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
                </span>
              ) : null}
              <span className="ml-auto flex items-center gap-2">
                <ThemeToggle />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-white/30 bg-transparent text-header-foreground hover:bg-white/15 hover:text-header-foreground"
                  onClick={signOut}
                  data-testid="sign-out"
                >
                  Sign out
                </Button>
              </span>
            </>
          ) : (
            <span className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              <NavLink to="/login" data-testid="nav-login">
                Sign in
              </NavLink>
              <Button
                asChild
                size="sm"
                className="bg-white text-header hover:bg-white/90"
              >
                <Link to="/register" data-testid="nav-register">
                  Register
                </Link>
              </Button>
            </span>
          )}
        </nav>
      </header>
      <Sidebar
        isOpen={isSidebarOpen}
        isDesktop={isDesktop}
        onClose={() => setMobileOpen(false)}
      />
      <div
        data-testid="layout-content"
        className={`transition-[padding] duration-300 motion-reduce:transition-none ${
          isDesktop && isSidebarOpen ? 'pl-64' : 'pl-0'
        }`}
      >
        <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8">{children}</main>
      </div>
    </div>
  );
}
