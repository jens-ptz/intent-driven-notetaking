import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Layout } from './components/Layout';
import { Loading } from './components/Loading';
import { PageTransition } from './components/PageTransition';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AssetLibraryPage } from './pages/AssetLibraryPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CategoryPage } from './pages/CategoryPage';
import { LoginPage } from './pages/LoginPage';
import { NoteDetailPage } from './pages/NoteDetailPage';
import { NoteEditorPage } from './pages/NoteEditorPage';
import { NoteListPage } from './pages/NoteListPage';
import { PublicFeedPage } from './pages/PublicFeedPage';
import { PublicNotePage } from './pages/PublicNotePage';
import { OwnerPage } from './pages/OwnerPage';
import { RegisterPage } from './pages/RegisterPage';
import { TagPage } from './pages/TagPage';
import { TagsPage } from './pages/TagsPage';
import { AdminNotesPage } from './pages/admin/AllNotesPage';
import { AdminCategoriesPage } from './pages/admin/CategoriesPage';
import { AdminFavoritesPage } from './pages/admin/FavoritesPage';
import { ModerationPage } from './pages/admin/ModerationPage';
import { AdminNoteTypesPage } from './pages/admin/NoteTypesPage';
import { AdminUsersPage } from './pages/admin/UsersPage';
import { FEATURES } from '@/lib/features';
import { useSession } from './session';

function RequireSession({
  children,
  isExiting = false,
}: {
  children: ReactNode;
  isExiting?: boolean;
}): JSX.Element | null {
  const { user, isLoading } = useSession();
  if (isLoading) {
    return <Loading />;
  }
  if (!user) {
    return isExiting ? null : <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

/**
 * The admin area is refused outright rather than shown empty or broken, so a
 * regular user who guesses the URL gets a clear answer.
 */
function RequireAdmin({
  children,
  isExiting = false,
}: {
  children: ReactNode;
  isExiting?: boolean;
}): JSX.Element | null {
  const { user, isAdmin, isLoading } = useSession();
  if (isLoading) {
    return <Loading />;
  }
  if (!user) {
    return isExiting ? null : <Navigate to="/login" replace />;
  }
  if (!isAdmin) {
    return (
      <Alert variant="destructive" data-testid="admin-forbidden">
        <AlertDescription>This area requires the admin role.</AlertDescription>
      </Alert>
    );
  }
  return <>{children}</>;
}

export function App(): JSX.Element {
  return (
    <Layout>
      <PageTransition>
        {(displayLocation, stage) => {
          const isExiting = stage === 'exiting';
          return (
          <Routes location={displayLocation}>
            <Route path="/" element={<PublicFeedPage />} />
            <Route path="/public/notes" element={<PublicFeedPage />} />
            <Route path="/public/notes/:idSlug" element={<PublicNotePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/notes"
              element={
                <RequireSession isExiting={isExiting}>
                  <NoteListPage />
                </RequireSession>
              }
            />
            <Route
              path="/library"
              element={
                <RequireSession isExiting={isExiting}>
                  <AssetLibraryPage />
                </RequireSession>
              }
            />
            <Route
              path="/notes/new"
              element={
                <RequireSession isExiting={isExiting}>
                  <NoteEditorPage />
                </RequireSession>
              }
            />
            <Route
              path="/notes/:idSlug"
              element={
                <RequireSession isExiting={isExiting}>
                  <NoteDetailPage />
                </RequireSession>
              }
            />
            <Route
              path="/notes/:idSlug/edit"
              element={
                <RequireSession isExiting={isExiting}>
                  <NoteEditorPage />
                </RequireSession>
              }
            />
        <Route
          path="/categories"
          element={FEATURES.categories ? <CategoriesPage /> : <Navigate to="/" replace />}
        />
        <Route
          path="/categories/:slug"
          element={FEATURES.categories ? <CategoryPage /> : <Navigate to="/" replace />}
        />
        <Route path="/tags" element={<TagsPage />} />
        <Route path="/tags/:name" element={<TagPage />} />
        <Route path="/users/:userName" element={<OwnerPage />} />
        <Route
          path="/admin/moderation"
          element={
            <RequireAdmin isExiting={isExiting}>
              <ModerationPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RequireAdmin isExiting={isExiting}>
              <AdminUsersPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/notes"
          element={
            <RequireAdmin isExiting={isExiting}>
              <AdminNotesPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/categories"
          element={
            FEATURES.categories ? (
              <RequireAdmin isExiting={isExiting}>
                <AdminCategoriesPage />
              </RequireAdmin>
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/admin/note-types"
          element={
            <RequireAdmin isExiting={isExiting}>
              <AdminNoteTypesPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/favorites"
          element={
            <RequireAdmin isExiting={isExiting}>
              <AdminFavoritesPage />
            </RequireAdmin>
          }
        />
          </Routes>
          );
        }}
      </PageTransition>
    </Layout>
  );
}
