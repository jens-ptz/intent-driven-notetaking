import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api/client';
import { classifyNoteMedia, type CardVisualCandidate } from '@/lib/note-media';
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

const CARD_VISUAL = '!m-0 block max-h-[100px] w-auto max-w-full rounded-md object-contain';
// In a tile the medium fills the square it is given.
const CARD_TILE = '!m-0 block h-full w-full object-cover';

/**
 * `thumb`: a small picture between a card's title and text, at most 100 pixels
 * tall. `tile`: the square at the left of a wide card, which also stands in for
 * media that has no picture, such as audio.
 */
export type CardVisualVariant = 'thumb' | 'tile';

/** Audio, or a video the platform has no still of: a symbol in place of a picture. */
function MediaSymbol({
  kind,
  label,
  testId,
}: {
  kind: 'audio' | 'video';
  label: string;
  testId: string;
}): JSX.Element {
  return (
    <span
      role="img"
      aria-label={label || (kind === 'audio' ? 'Audio' : 'Video')}
      data-testid={testId}
      data-visual={kind === 'audio' ? 'audio' : 'video-symbol'}
      className="flex h-full w-full items-center justify-center text-muted-foreground"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-10 fill-current">
        {kind === 'audio' ? (
          <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
        ) : (
          <path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z" />
        )}
      </svg>
    </span>
  );
}

/** A small play mark over a still, so a video is not taken for a picture. */
function PlayMark(): JSX.Element {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-black/55 text-white">
        <svg viewBox="0 0 24 24" className="ml-0.5 size-4 fill-current">
          <path d="M8 5v14l11-7z" />
        </svg>
      </span>
    </span>
  );
}

/**
 * One candidate for a card's small picture. Renders it, or calls `onNone` when
 * it turns out there is nothing to show: an Asset that is audio or that this
 * reader may not see, a picture that fails to load, a video the platform holds
 * no thumbnail for.
 */
function CardVisualCandidateView({
  candidate,
  variant,
  testId,
  onNone,
}: {
  candidate: CardVisualCandidate;
  variant: CardVisualVariant;
  testId: string;
  onNone: () => void;
}): JSX.Element | null {
  const tile = variant === 'tile';
  const { user } = useSession();
  const signedIn = Boolean(user);
  const assetId = candidate.type === 'asset' ? candidate.id : null;
  const { data, isPending } = useQuery({
    queryKey: ['asset-description', assetId, signedIn],
    queryFn: () => api.describeAsset(assetId!, signedIn),
    enabled: assetId !== null,
    retry: false,
  });

  const deleted = Boolean(data && 'deletedAt' in data && data.deletedAt !== null);
  const assetKind = data && !deleted ? data.kind : null;
  // A tile also shows audio, as a symbol; a thumb has no place for it.
  const showable = assetKind === 'image' || assetKind === 'video' || (tile && assetKind === 'audio');
  const nothing = candidate.type === 'asset' && !isPending && !showable;
  useEffect(() => {
    if (nothing) {
      onNone();
    }
  }, [nothing, onNone]);

  if (candidate.type === 'symbol') {
    return <MediaSymbol kind={candidate.kind} label={candidate.label} testId={testId} />;
  }
  if (candidate.type === 'asset' && !showable) {
    return null;
  }
  if (candidate.type === 'asset' && assetKind === 'audio') {
    return <MediaSymbol kind="audio" label={candidate.label} testId={testId} />;
  }
  if (candidate.type === 'youtube') {
    return (
      <span className={tile ? 'relative block h-full w-full' : 'relative inline-block max-w-full'}>
        <img
          src={api.videoThumbnailUrl(candidate.id)}
          alt={candidate.label}
          loading="lazy"
          data-testid={testId}
          data-visual="youtube"
          onError={onNone}
          // YouTube's still is landscape; a short is shown as an upright cut of it.
          className={
            tile
              ? CARD_TILE
              : `${CARD_VISUAL} ${candidate.upright ? 'aspect-[9/16] object-cover' : 'aspect-video object-cover'} h-[100px]`
          }
        />
        <PlayMark />
      </span>
    );
  }
  if (candidate.type === 'asset' && assetKind === 'video') {
    return (
      <span className={tile ? 'relative block h-full w-full' : 'relative inline-block max-w-full'}>
        {/* The first frame, from the platform's own copy. Never plays here. */}
        <video
          src={`${candidate.src}#t=0.1`}
          preload="metadata"
          muted
          playsInline
          aria-label={candidate.label}
          data-testid={testId}
          data-visual="video"
          onError={onNone}
          className={tile ? CARD_TILE : `${CARD_VISUAL} min-h-[56px] min-w-[100px] bg-muted`}
        />
        <PlayMark />
      </span>
    );
  }
  return (
    <img
      src={candidate.src}
      alt={candidate.label}
      loading="lazy"
      data-testid={testId}
      data-visual="picture"
      onError={onNone}
      className={tile ? CARD_TILE : CARD_VISUAL}
    />
  );
}

/**
 * The small picture on a note card, never taller than 100 pixels: the first
 * thing embedded in the Note that can be shown as one. A candidate that turns
 * out to have nothing to show gives way to the next; with none left the card
 * simply has no picture.
 */
export function CardVisual({
  candidates,
  variant = 'thumb',
  testId,
}: {
  candidates: CardVisualCandidate[];
  variant?: CardVisualVariant;
  testId: string;
}): JSX.Element | null {
  const [index, setIndex] = useState(0);
  // Moves on from this candidate only: told twice about the same one (React
  // runs effects twice in development), it still advances by one.
  const next = useCallback(
    () => setIndex((current) => (current === index ? index + 1 : current)),
    [index],
  );
  const candidate = candidates[index];
  if (!candidate) {
    return null;
  }
  return (
    <CardVisualCandidateView
      key={index}
      candidate={candidate}
      variant={variant}
      testId={testId}
      onNone={next}
    />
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
