import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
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

/**
 * A YouTube video. Nothing is asked of YouTube until the reader presses play:
 * until then this is a block of our own with the label and a link, showing the
 * thumbnail the platform stored while the Note was edited. The player
 * that replaces it comes from YouTube's privacy-enhanced address and is built
 * from the recognised video id alone, in a frame that may play a video and
 * nothing else (it cannot navigate this page).
 */
function YouTubeEmbed({
  id,
  upright,
  startSeconds,
  label,
}: {
  id: string;
  upright: boolean;
  startSeconds: number | null;
  label: string;
}): JSX.Element {
  const [started, setStarted] = useState(false);
  // The platform's own copy of the thumbnail. Whether there is one is found
  // out by asking for it: until it has loaded, and if it never does, the
  // placeholder says in words what playing will do.
  const [thumbnail, setThumbnail] = useState<'loading' | 'shown' | 'none'>('loading');
  const watchUrl = upright
    ? `https://www.youtube.com/shorts/${id}`
    : `https://www.youtube.com/watch?v=${id}`;
  const playerUrl = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1${
    startSeconds === null ? '' : `&start=${startSeconds}`
  }`;
  // The video's own shape from the start, so the text does not jump when the
  // player arrives. A short is upright and kept narrow.
  const shape = upright ? 'aspect-[9/16] w-full max-w-64' : 'aspect-video w-full max-w-2xl';

  return (
    <span
      data-testid="note-media"
      data-media-kind="youtube"
      data-media-label={label}
      data-video-id={id}
      data-started={started ? 'true' : 'false'}
      className={PLAYER_WRAPPER}
    >
      <span
        data-testid="youtube-frame"
        className={`relative block overflow-hidden rounded-md border bg-muted ${shape}`}
      >
        {started ? (
          <iframe
            src={playerUrl}
            title={label || 'YouTube video'}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
            referrerPolicy="strict-origin-when-cross-origin"
            loading="lazy"
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
            {thumbnail === 'none' ? null : (
              <img
                src={api.videoThumbnailUrl(id)}
                alt=""
                data-testid="youtube-thumbnail"
                onLoad={() => setThumbnail('shown')}
                onError={() => setThumbnail('none')}
                // The article styling gives every image a margin; this one fills its frame.
                className={`absolute inset-0 !m-0 h-full w-full max-w-none object-cover transition-opacity ${
                  thumbnail === 'shown' ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}
            <button
              type="button"
              data-testid="youtube-play"
              aria-label={label ? `Play "${label}" from YouTube` : 'Play video from YouTube'}
              onClick={() => setStarted(true)}
              className="relative flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-2 ring-white/70 transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="ml-0.5 size-6 fill-current">
                <path d="M8 5v14l11-7z" />
              </svg>
            </button>
            {thumbnail === 'shown' ? null : (
              <span data-testid="youtube-notice" className="relative text-xs text-muted-foreground">
                Playing loads this video from YouTube.
              </span>
            )}
          </span>
        )}
      </span>
      <span className={CAPTION}>
        {label ? `${label} · ` : ''}
        <a
          href={watchUrl}
          data-testid="youtube-link"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4"
        >
          Open on YouTube
        </a>
      </span>
    </span>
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
  if (target.type === 'youtube') {
    // Where a Note is only summarised there is no room for a player.
    return mode === 'label' ? (
      <span data-testid="note-media" data-media-kind="label" data-media-label={label}>
        {label}
      </span>
    ) : (
      <YouTubeEmbed
        id={target.id}
        upright={target.upright}
        startSeconds={target.startSeconds}
        label={label}
      />
    );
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
