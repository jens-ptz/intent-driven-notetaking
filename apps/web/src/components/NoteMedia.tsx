import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/client';
import { classifyNoteMedia } from '@/lib/note-media';
import { useSession } from '@/session';

/**
 * `players` where a Note's text is shown in full; `label` where it is only
 * summarised (the abstract on a note card, which is one large link and cannot
 * host working controls).
 */
export type NoteMediaMode = 'players' | 'label';

type MediaKind = 'image' | 'audio' | 'video';

interface NoteMediaProps {
  src?: string;
  label: string;
  title?: string;
  mode: NoteMediaMode;
}

// Everything renders as inline-level elements: the image form sits inside a
// paragraph, where block elements are not allowed.
const PLAYER_WRAPPER = 'my-3 block max-w-full';
const CAPTION = 'mt-1 block text-sm text-muted-foreground';

function Unavailable({ label }: { label: string }): JSX.Element {
  return (
    <span
      role="note"
      data-testid="note-media"
      data-media-kind="unavailable"
      data-media-label={label}
      className="text-sm italic text-muted-foreground"
    >
      Media not available{label ? `: ${label}` : ''}
    </span>
  );
}

function Rendered({
  kind,
  src,
  label,
  title,
  mode,
  preload,
}: {
  kind: MediaKind;
  src: string;
  label: string;
  title?: string;
  mode: NoteMediaMode;
  preload: 'none' | 'metadata';
}): JSX.Element {
  if (kind === 'image') {
    return (
      <img
        src={src}
        alt={label}
        title={title}
        data-testid="note-media"
        data-media-kind="image"
        data-media-label={label}
      />
    );
  }
  if (mode === 'label') {
    return (
      <span data-testid="note-media" data-media-kind="label" data-media-label={label}>
        {label}
      </span>
    );
  }
  return (
    <span
      data-testid="note-media"
      data-media-kind={kind}
      data-media-label={label}
      className={PLAYER_WRAPPER}
    >
      {kind === 'audio' ? (
        <audio
          controls
          preload={preload}
          src={src}
          aria-label={label || 'Audio'}
          className="block w-full max-w-md"
        />
      ) : (
        <video
          controls
          preload={preload}
          src={src}
          aria-label={label || 'Video'}
          className="block w-full max-w-2xl rounded-md"
        />
      )}
      {label ? <span className={CAPTION}>{label}</span> : null}
    </span>
  );
}

/** An Asset: its kind is known only to the library, so it is asked first. */
function AssetMedia({
  id,
  src,
  label,
  title,
  mode,
}: {
  id: string;
  src: string;
  label: string;
  title?: string;
  mode: NoteMediaMode;
}): JSX.Element {
  const { user } = useSession();
  const signedIn = Boolean(user);
  const { data, isPending } = useQuery({
    // Who is asking decides the answer, so signing in or out asks again.
    queryKey: ['asset-description', id, signedIn],
    queryFn: () => api.describeAsset(id, signedIn),
    retry: false,
  });

  if (isPending) {
    return (
      <span
        aria-hidden="true"
        data-testid="note-media"
        data-media-kind="pending"
        data-media-label={label}
        className="inline-block h-10 w-full max-w-md animate-pulse rounded-md bg-muted align-middle"
      />
    );
  }
  // A reader who may not read the Asset, or the owner's Asset in "Recently
  // deleted": the same notice either way, and nothing about what the file is.
  // Only the owner's view carries a deletion time; a shared Asset is live.
  if (!data || ('deletedAt' in data && data.deletedAt !== null)) {
    return <Unavailable label={label} />;
  }
  return (
    <Rendered kind={data.kind} src={src} label={label} title={title} mode={mode} preload="metadata" />
  );
}

/** What one image form in a Note becomes: a picture, a player, or a notice. */
export function NoteMedia({ src, label, title, mode }: NoteMediaProps): JSX.Element | null {
  if (!src) {
    return null;
  }
  const target = classifyNoteMedia(src, window.location.origin);
  if (target.type === 'asset') {
    return <AssetMedia id={target.id} src={src} label={label} title={title} mode={mode} />;
  }
  // A file on another site: nothing is requested from it until the reader
  // presses play. Pictures keep loading at once, as before.
  return (
    <Rendered
      kind={target.type === 'picture' ? 'image' : target.type}
      src={src}
      label={label}
      title={title}
      mode={mode}
      preload="none"
    />
  );
}
