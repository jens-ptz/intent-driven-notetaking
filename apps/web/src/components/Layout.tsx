import { Link, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { api } from '../api/client';
import { useSession } from '../session';
import { Button } from '@/components/ui/button';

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

  async function signOut(): Promise<void> {
    await api.logout();
    // Leave the protected page before the session clears; otherwise the route
    // guard redirects to /login in the same tick and wins over the feed.
    navigate('/');
    await refresh();
  }

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <nav className="mx-auto flex h-14 max-w-4xl items-center gap-1 px-4">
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
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">{children}</main>
    </div>
  );
}
