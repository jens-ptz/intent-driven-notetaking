import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useSession } from '../session';
import { Button } from '@/components/ui/button';
import { Sidebar } from './Sidebar';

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
  ...props
}: { to: string; children: ReactNode } & Omit<React.ComponentProps<typeof Link>, 'to'>): JSX.Element {
  return (
    <Button asChild variant="ghost" size="sm">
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
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <nav className="flex h-14 items-center gap-1 px-4">
          <button
            type="button"
            aria-controls="sidebar"
            aria-expanded={isSidebarOpen}
            aria-label={isSidebarOpen ? 'Close menu' : 'Open menu'}
            data-testid="sidebar-toggle"
            data-state={isSidebarOpen ? 'open' : 'closed'}
            onClick={toggleSidebar}
            className="mr-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
          <Link to="/" className="mr-3 text-base font-semibold tracking-tight">
            Notes
          </Link>
          <NavLink to="/">Public feed</NavLink>
          <NavLink to="/categories" data-testid="nav-categories">
            Categories
          </NavLink>
          <NavLink to="/tags" data-testid="nav-tags">
            Tags
          </NavLink>
          {user ? (
            <>
              <NavLink to="/notes" data-testid="nav-my-notes">
                My notes
              </NavLink>
              {isAdmin ? (
                // Every administrator screen is one click away; the area is not
                // reachable by typed URL alone (web-client).
                <span data-testid="nav-admin" className="flex items-center gap-1">
                  <NavLink to="/admin/moderation" data-testid="nav-admin-moderation">
                    Moderation
                  </NavLink>
                  <NavLink to="/admin/users" data-testid="nav-admin-users">
                    Accounts
                  </NavLink>
                  <NavLink to="/admin/notes" data-testid="nav-admin-notes">
                    All notes
                  </NavLink>
                  <NavLink to="/admin/categories" data-testid="nav-admin-categories">
                    Categories
                  </NavLink>
                </span>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="ml-auto"
                onClick={signOut}
                data-testid="sign-out"
              >
                Sign out
              </Button>
            </>
          ) : (
            <span className="ml-auto flex items-center gap-1">
              <NavLink to="/login" data-testid="nav-login">
                Sign in
              </NavLink>
              <Button asChild size="sm">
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
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">{children}</main>
    </div>
  );
}
