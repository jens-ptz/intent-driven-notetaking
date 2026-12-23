import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type ChangeEvent } from 'react';
import type { AssetView } from '@notes/shared';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  ASSET_MAX_BYTES,
  ASSET_RETENTION_DAYS,
  KIND_LABEL,
  describeRefusal,
  formatBytes,
} from '@/lib/assets';
import { usePageMeta } from '@/lib/use-page-meta';

type LibraryView = 'live' | 'deleted';

interface UploadOutcome {
  fileName: string;
  outcome: 'added' | 'already' | 'refused';
  code?: string;
  message: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * An Asset as the browser may show it. Always a media element, never markup
 * placed in the page: shown this way even an SVG cannot run code, and the
 * server's response headers cover the case where its address is opened
 * directly.
 */
function AssetMedia({ asset }: { asset: AssetView }): JSX.Element {
  const src = api.assetContentUrl(asset.id);
  if (asset.kind === 'image') {
    return (
      <img
        src={src}
        alt={asset.name}
        loading="lazy"
        data-testid="library-asset-image"
        className="h-full w-full object-contain"
      />
    );
  }
  if (asset.kind === 'audio') {
    return (
      <audio
        controls
        preload="none"
        src={src}
        data-testid="library-asset-player"
        className="w-full"
        aria-label={`Play ${asset.name}`}
      />
    );
  }
  return (
    <video
      controls
      preload="metadata"
      src={src}
      data-testid="library-asset-player"
      className="h-full w-full bg-black object-contain"
      aria-label={`Play ${asset.name}`}
    />
  );
}

/** A user's own images, audio and video. Only the owner ever sees this page. */
export function AssetLibraryPage(): JSX.Element {
  usePageMeta({ title: 'Library', noindex: true });
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [view, setView] = useState<LibraryView>('live');
  const [outcomes, setOutcomes] = useState<UploadOutcome[]>([]);
  const [uploading, setUploading] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['assets', view],
    queryFn: () => api.assets(view === 'deleted'),
  });

  const refresh = async (): Promise<void> => {
    setError(undefined);
    await queryClient.invalidateQueries({ queryKey: ['assets'] });
  };
  const fail =
    (fallback: string) =>
    (caught: unknown): void =>
      setError(caught instanceof Error ? caught.message : fallback);

  const rename = useMutation({
    mutationFn: (id: string) => api.renameAsset(id, renameValue),
    onSuccess: async () => {
      setRenamingId(null);
      await refresh();
    },
    onError: fail('Could not rename the file'),
  });
  const remove = useMutation({
    mutationFn: api.deleteAsset,
    onSuccess: refresh,
    onError: fail('Could not delete the file'),
  });
  const restore = useMutation({
    mutationFn: api.restoreAsset,
    onSuccess: refresh,
    onError: fail('Could not restore the file'),
  });

  // The image form that embeds the file in a note, ready to paste. Square
  // brackets in the name would end the label early, so they are escaped.
  async function copyEmbedCode(asset: AssetView): Promise<void> {
    const label = asset.name.replace(/[\\[\]]/g, '\\$&');
    try {
      await navigator.clipboard.writeText(`![${label}](${api.assetContentUrl(asset.id)})`);
      setError(undefined);
      setCopiedId(asset.id);
    } catch {
      setError('Could not copy to the clipboard');
    }
  }

  // One request per file, so each is accepted or refused on its own.
  async function handleFiles(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    setError(undefined);
    const results: UploadOutcome[] = [];
    for (const file of files) {
      const result = await api.uploadAsset(file);
      if (result.ok) {
        results.push({
          fileName: file.name,
          outcome: result.created ? 'added' : 'already',
          message: result.created
            ? 'added to your library.'
            : `is already in your library${result.asset.name === file.name ? '' : ` as "${result.asset.name}"`}.`,
        });
      } else {
        results.push({
          fileName: file.name,
          outcome: 'refused',
          code: result.code,
          message: `was refused: ${describeRefusal(file, result)}`,
        });
      }
    }
    setOutcomes(results);
    setUploading(false);
    setView('live');
    await refresh();
  }

  function startRename(asset: AssetView): void {
    setRenamingId(asset.id);
    setRenameValue(asset.name);
    setError(undefined);
  }

  const assets = data?.items ?? [];

  return (
    <section data-testid="asset-library" className="space-y-6">
      <PageHeader
        title="Library"
        description={
          <span>
            Your own images, audio and video. Others see a file only through a note of yours that uses it. Images up to{' '}
            {formatBytes(ASSET_MAX_BYTES.image)}, audio up to {formatBytes(ASSET_MAX_BYTES.audio)},
            video up to {formatBytes(ASSET_MAX_BYTES.video)}; nothing is compressed for you, so
            larger files are best hosted elsewhere and linked.
          </span>
        }
        action={
          <>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,audio/*,video/*"
              data-testid="library-upload-input"
              onChange={(event) => void handleFiles(event)}
              className="sr-only"
              aria-label="Choose files to upload"
            />
            <Button
              type="button"
              data-testid="library-upload"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0"
            >
              {uploading ? 'Uploading…' : 'Upload files'}
            </Button>
          </>
        }
      />

      {outcomes.length > 0 ? (
        <ul data-testid="library-upload-results" className="space-y-1.5" aria-live="polite">
          {outcomes.map((outcome, index) => (
            <li
              key={`${outcome.fileName}-${index}`}
              data-testid="library-upload-result"
              data-file-name={outcome.fileName}
              data-outcome={outcome.outcome}
              data-code={outcome.code}
              className={`rounded-md border px-3 py-2 text-sm ${
                outcome.outcome === 'refused'
                  ? 'border-destructive/40 bg-destructive/5 text-destructive'
                  : 'bg-card text-muted-foreground'
              }`}
            >
              <span className="font-medium break-all">"{outcome.fileName}"</span> {outcome.message}
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <Alert variant="destructive" data-testid="library-error">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Library view"
          className="inline-flex h-9 items-center rounded-md border bg-card p-0.5 shadow-xs"
        >
          <Button
            type="button"
            size="sm"
            variant={view === 'live' ? 'secondary' : 'ghost'}
            aria-pressed={view === 'live'}
            data-testid="library-tab-live"
            onClick={() => setView('live')}
            className="h-7 px-2.5 text-xs"
          >
            Library
          </Button>
          <Button
            type="button"
            size="sm"
            variant={view === 'deleted' ? 'secondary' : 'ghost'}
            aria-pressed={view === 'deleted'}
            data-testid="library-tab-deleted"
            onClick={() => setView('deleted')}
            className="h-7 px-2.5 text-xs"
          >
            Recently deleted
          </Button>
        </div>
        {data ? (
          <p data-testid="library-usage" className="text-xs text-muted-foreground tabular-nums">
            {formatBytes(data.usedBytes)} of {formatBytes(data.limitBytes)} used
          </p>
        ) : null}
      </div>

      {view === 'deleted' ? (
        <p className="text-sm text-muted-foreground">
          Deleted files can be restored for {ASSET_RETENTION_DAYS} days. After that they are removed
          for good.
        </p>
      ) : null}

      {isLoading ? <Loading /> : null}

      {data && assets.length === 0 ? (
        <p data-testid="library-empty" className="text-sm text-muted-foreground">
          {view === 'live' ? 'Your library is empty.' : 'Nothing was deleted recently.'}
        </p>
      ) : null}

      {assets.length > 0 ? (
        <ul
          data-testid="library-assets"
          data-view={view}
          className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-4"
        >
          {assets.map((asset) => (
            <li
              key={asset.id}
              data-testid="library-asset"
              data-asset-name={asset.name}
              data-asset-kind={asset.kind}
              className="min-w-0"
            >
              <Card className="h-full gap-0 overflow-hidden py-0">
                <div
                  className={`flex items-center justify-center bg-muted/40 ${
                    asset.kind === 'audio' ? 'p-3' : 'aspect-[4/3]'
                  }`}
                >
                  <AssetMedia asset={asset} />
                </div>
                <CardContent className="space-y-2 px-3 py-3">
                  {renamingId === asset.id ? (
                    <div className="space-y-2">
                      <Input
                        aria-label="File name"
                        data-testid="library-asset-rename-input"
                        value={renameValue}
                        onChange={(event) => setRenameValue(event.target.value)}
                      />
                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          data-testid="library-asset-rename-save"
                          onClick={() => rename.mutate(asset.id)}
                        >
                          Save
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          data-testid="library-asset-rename-cancel"
                          onClick={() => setRenamingId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p
                        data-testid="library-asset-name"
                        title={asset.name}
                        className="truncate text-sm font-medium"
                      >
                        {asset.name}
                      </p>
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <Badge variant="outline" data-testid="library-asset-kind">
                          {KIND_LABEL[asset.kind]}
                        </Badge>
                        <span data-testid="library-asset-size" className="tabular-nums">
                          {formatBytes(asset.sizeBytes)}
                        </span>
                        {view === 'deleted' && asset.restorableUntil ? (
                          <span>until {formatDate(asset.restorableUntil)}</span>
                        ) : null}
                        {asset.hasLocation ? (
                          <Badge
                            variant="outline"
                            data-testid="library-asset-location"
                            title="This picture carries a location. A note that uses it cannot be published."
                          >
                            Location
                          </Badge>
                        ) : null}
                        {view === 'live' && asset.usedInNotes > 0 ? (
                          <span data-testid="library-asset-usage">
                            Used in {asset.usedInNotes} {asset.usedInNotes === 1 ? 'note' : 'notes'}
                          </span>
                        ) : null}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {view === 'live' ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              data-testid="library-asset-copy-embed"
                              data-copied={copiedId === asset.id ? 'true' : 'false'}
                              onClick={() => void copyEmbedCode(asset)}
                            >
                              {copiedId === asset.id ? 'Copied' : 'Copy embed code'}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              data-testid="library-asset-rename"
                              onClick={() => startRename(asset)}
                            >
                              Rename
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              data-testid="library-asset-delete"
                              onClick={() => remove.mutate(asset.id)}
                            >
                              Delete
                            </Button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            data-testid="library-asset-restore"
                            onClick={() => restore.mutate(asset.id)}
                          >
                            Restore
                          </Button>
                        )}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
