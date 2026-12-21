import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { notesListPath } from '@/lib/note-url';
import { parseSelectedTags } from '@/lib/tag-selection';

/**
 * Legacy `/tags/:name?with=a,b` route redirects cleanly to the canonical
 * `/public/notes?tags=...` listing so bookmarks and external links keep working.
 */
export function TagPage(): JSX.Element {
  const { name } = useParams();
  const [searchParams] = useSearchParams();
  const selectedTags = parseSelectedTags(name, searchParams);
  const noteType = searchParams.get('noteType') ?? undefined;
  return <Navigate to={notesListPath('public', selectedTags, noteType)} replace />;
}
