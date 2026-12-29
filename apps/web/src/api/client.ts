import type {
  AdminFavoriteList,
  AdminNoteTypeList,
  AdminNoteTypeView,
  AdminUserSummary,
  AssetDescription,
  AssetList,
  AssetView,
  VideoPreviewView,
  CategoryList,
  CategoryNotesPage,
  CategoryView,
  CategoryWriteRequest,
  EditorialStatus,
  FavoriteStatusView,
  LoginRequest,
  NoteTemplateList,
  NoteTemplateView,
  NoteTemplateWriteRequest,
  NoteTypeList,
  NoteTypeWriteRequest,
  NoteView,
  Page,
  PublicNoteView,
  RegisterRequest,
  TagList,
  UserProfile,
} from '@notes/shared';

const BASE = '/api/v1';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
    message: string,
  ) {
    super(message);
  }
}

const SKIP_REFRESH_PATHS = new Set(['/auth/login', '/auth/logout', '/auth/refresh']);

let refreshInFlight: Promise<boolean> | null = null;

function tryRefresh(): Promise<boolean> {
  if (refreshInFlight) {
    return refreshInFlight;
  }
  refreshInFlight = fetch(`${BASE}/auth/refresh`, {
    method: 'POST',
    credentials: 'same-origin',
  })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  allowRefresh = true,
): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    method,
    // Session cookies are httpOnly, so they travel automatically and never
    // reach page scripts (ADR-0009).
    credentials: 'same-origin',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 401 && allowRefresh && !SKIP_REFRESH_PATHS.has(path)) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      return request<T>(method, path, body, false);
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const payload = text === '' ? undefined : JSON.parse(text);

  if (!response.ok) {
    const message = Array.isArray(payload?.message)
      ? payload.message.join(', ')
      : (payload?.message ?? response.statusText);
    throw new ApiError(response.status, payload?.code, message);
  }

  return payload as T;
}

export type AssetUploadResult =
  | { ok: true; asset: AssetView; created: boolean }
  | { ok: false; status: number; code?: string; message: string; details: Record<string, unknown> };

/**
 * Describes one Asset, or answers `null` when this reader may not read it.
 *
 * Asked for every Asset embedded in a Note, also on public pages. The owner
 * receives the full view; a reader the Asset is shared with through a Note
 * receives only its kind and type.
 *
 * A reader without a session is served as a visitor rather than refused, so
 * an owner whose session has just run out looks like a visitor and is told
 * the Asset does not exist. With `renew`, the session is therefore renewed
 * once and the question asked again before giving up. Visitors pass `false`:
 * they have no session to renew.
 */
async function describeAsset(
  id: string,
  renew: boolean,
): Promise<AssetView | AssetDescription | null> {
  const response = await fetch(`${BASE}/assets/${id}`, { credentials: 'same-origin' });
  if (response.ok) {
    return (await response.json()) as AssetView | AssetDescription;
  }
  if (renew && response.status === 404 && (await tryRefresh())) {
    return describeAsset(id, false);
  }
  return null;
}

/**
 * Makes sure the platform holds a preview of a YouTube video and answers its
 * title, or `null` when the video has none (unknown to YouTube, not to be
 * embedded, or YouTube could not be reached). Asked by the editor only: the
 * platform's server contacts YouTube, never this browser.
 */
async function ensureVideoPreview(videoId: string): Promise<VideoPreviewView | null> {
  try {
    return await request<VideoPreviewView>('POST', `/video-previews/youtube/${videoId}`);
  } catch {
    return null;
  }
}

/**
 * Uploads one file to the Asset Library. A refusal is an ordinary outcome
 * here, not an exception: several files are uploaded one after another and
 * each reports its own result, with the size and limit the server gives.
 */
async function uploadAsset(file: File, allowRefresh = true): Promise<AssetUploadResult> {
  const form = new FormData();
  form.append('file', file, file.name);
  const response = await fetch(`${BASE}/assets`, {
    method: 'POST',
    credentials: 'same-origin',
    body: form,
  });
  if (response.status === 401 && allowRefresh && (await tryRefresh())) {
    return uploadAsset(file, false);
  }
  const text = await response.text();
  let payload: Record<string, unknown> = {};
  try {
    payload = text === '' ? {} : (JSON.parse(text) as Record<string, unknown>);
  } catch {
    // A proxy or the body parser answered with something that is not JSON.
  }
  if (!response.ok) {
    const message = Array.isArray(payload.message)
      ? payload.message.join(', ')
      : typeof payload.message === 'string'
        ? payload.message
        : response.statusText;
    return {
      ok: false,
      status: response.status,
      code: typeof payload.code === 'string' ? payload.code : undefined,
      message,
      details: payload,
    };
  }
  return { ok: true, asset: payload as unknown as AssetView, created: response.status === 201 };
}

/**
 * Reads every page of a list endpoint. The screens show whole lists, and the
 * API caps a single page at 100 items, so one request is not always enough.
 */
async function requestAll<T>(path: string): Promise<Page<T>> {
  const separator = path.includes('?') ? '&' : '?';
  const items: T[] = [];
  let total = 0;
  for (let page = 1; ; page += 1) {
    const chunk = await request<Page<T>>('GET', `${path}${separator}page=${page}&limit=100`);
    items.push(...chunk.items);
    total = chunk.total;
    if (chunk.items.length === 0 || items.length >= total) {
      return { items, page: 1, limit: items.length, total };
    }
  }
}

export const api = {
  login: (body: LoginRequest) => request<{ status: string }>('POST', '/auth/login', body),
  logout: () => request<{ status: string }>('POST', '/auth/logout'),
  register: (body: RegisterRequest) => request<UserProfile>('POST', '/users/register', body),
  me: () => request<UserProfile>('GET', '/users/me'),

  publicFeed: (
    filter?: string | { tag?: string; tags?: string[]; category?: string; noteType?: string },
    category?: string,
  ) => {
    const params = new URLSearchParams();
    if (typeof filter === 'string') {
      params.set('tag', filter);
      if (category) params.set('category', category);
    } else if (filter) {
      if (filter.tag) params.set('tag', filter.tag);
      if (filter.tags && filter.tags.length > 0) params.set('tags', filter.tags.join(','));
      if (filter.category) params.set('category', filter.category);
      if (filter.noteType) params.set('noteType', filter.noteType);
    } else if (category) {
      params.set('category', category);
    }
    const qs = params.toString();
    return requestAll<PublicNoteView>(`/public/notes${qs ? `?${qs}` : ''}`);
  },
  ownerNotes: (userName: string) =>
    requestAll<PublicNoteView>(`/public/owners/${encodeURIComponent(userName)}/notes`),
  publicNote: (id: number) => request<PublicNoteView>('GET', `/public/notes/${id}`),

  myNotes: (filter?: { noteType?: string; status?: string }) => {
    const params = new URLSearchParams();
    if (filter?.noteType) {
      params.set('noteType', filter.noteType);
    }
    if (filter?.status) {
      params.set('status', filter.status);
    }
    const qs = params.toString();
    return requestAll<NoteView>(`/notes${qs ? `?${qs}` : ''}`);
  },
  note: (id: number) => request<NoteView>('GET', `/notes/${id}`),
  createNote: (body: {
    title: string;
    abstract?: string | null;
    text: string;
    noteTypeId?: number;
    editorialStatus?: EditorialStatus;
    tags?: string[];
    categoryIds?: number[];
  }) => request<NoteView>('POST', '/notes', body),
  updateNote: (
    id: number,
    body: {
      title?: string;
      abstract?: string | null;
      text?: string;
      editorialStatus?: EditorialStatus;
      tags?: string[];
      categoryIds?: number[];
    },
  ) => request<NoteView>('PATCH', `/notes/${id}`, body),
  deleteNote: (id: number) => request<void>('DELETE', `/notes/${id}`),
  requestPublication: (id: number) =>
    request<NoteView>('POST', `/notes/${id}/publication-request`),
  withdraw: (id: number) => request<NoteView>('DELETE', `/notes/${id}/publication`),
  favoriteNote: (id: number) => request<FavoriteStatusView>('PUT', `/notes/${id}/favorite`),
  unfavoriteNote: (id: number) => request<FavoriteStatusView>('DELETE', `/notes/${id}/favorite`),

  publicTags: () => request<TagList>('GET', '/public/tags'),
  publicNoteTypes: () => request<NoteTypeList>('GET', '/public/note-types'),
  publicCategories: () => request<CategoryList>('GET', '/public/categories'),
  categoryNotes: async (slug: string): Promise<CategoryNotesPage> => {
    const path = `/public/categories/${encodeURIComponent(slug)}/notes`;
    const items: PublicNoteView[] = [];
    let total = 0;
    let category: CategoryView | undefined;
    for (let page = 1; ; page += 1) {
      const chunk = await request<CategoryNotesPage>('GET', `${path}?page=${page}&limit=100`);
      category = chunk.category;
      items.push(...chunk.items);
      total = chunk.total;
      if (chunk.items.length === 0 || items.length >= total) {
        return { category, items, page: 1, limit: items.length, total };
      }
    }
  },

  adminCategories: () => request<CategoryList>('GET', '/admin/categories'),
  createCategory: (body: CategoryWriteRequest) =>
    request<CategoryView>('POST', '/admin/categories', body),
  updateCategory: (id: number, body: Partial<CategoryWriteRequest>) =>
    request<CategoryView>('PATCH', `/admin/categories/${id}`, body),
  deleteCategory: (id: number) => request<void>('DELETE', `/admin/categories/${id}`),

  assets: (deleted = false) =>
    request<AssetList>('GET', `/assets${deleted ? '?deleted=true' : ''}`),
  uploadAsset,
  describeAsset,
  ensureVideoPreview,
  /** Where the platform serves its stored thumbnail of a YouTube video. */
  videoThumbnailUrl: (videoId: string) => `${BASE}/video-previews/youtube/${videoId}/thumbnail`,
  /** Where an Asset's bytes are served; for the `src` of a media element. */
  assetContentUrl: (id: string) => `${BASE}/assets/${id}/content`,
  renameAsset: (id: string, name: string) => request<AssetView>('PATCH', `/assets/${id}`, { name }),
  deleteAsset: (id: string) => request<void>('DELETE', `/assets/${id}`),
  restoreAsset: (id: string) => request<AssetView>('POST', `/assets/${id}/restore`),

  adminNoteTypes: () => request<AdminNoteTypeList>('GET', '/admin/note-types'),
  createNoteType: (body: NoteTypeWriteRequest) =>
    request<AdminNoteTypeView>('POST', '/admin/note-types', body),
  updateNoteType: (id: number, body: Partial<NoteTypeWriteRequest>) =>
    request<AdminNoteTypeView>('PATCH', `/admin/note-types/${id}`, body),
  deleteNoteType: (id: number) => request<void>('DELETE', `/admin/note-types/${id}`),

  noteTemplates: (noteTypeId: number) =>
    request<NoteTemplateList>('GET', `/note-types/${noteTypeId}/templates`),
  adminNoteTemplates: (noteTypeId: number) =>
    request<NoteTemplateList>('GET', `/admin/note-types/${noteTypeId}/templates`),
  createNoteTemplate: (noteTypeId: number, body: NoteTemplateWriteRequest) =>
    request<NoteTemplateView>('POST', `/admin/note-types/${noteTypeId}/templates`, body),
  updateNoteTemplate: (noteTypeId: number, id: number, body: Partial<NoteTemplateWriteRequest>) =>
    request<NoteTemplateView>('PATCH', `/admin/note-types/${noteTypeId}/templates/${id}`, body),
  deleteNoteTemplate: (noteTypeId: number, id: number) =>
    request<void>('DELETE', `/admin/note-types/${noteTypeId}/templates/${id}`),

  moderationQueue: () => requestAll<NoteView>('/admin/moderation'),
  approve: (id: number) => request<NoteView>('POST', `/admin/notes/${id}/approve`),
  reject: (id: number, reason: string) =>
    request<NoteView>('POST', `/admin/notes/${id}/reject`, { reason }),
  adminNotes: () => requestAll<NoteView>('/admin/notes'),
  adminDeleteNote: (id: number) => request<void>('DELETE', `/admin/notes/${id}`),
  adminUsers: () => requestAll<AdminUserSummary>('/admin/users'),
  adminFavorites: (userName?: string) => {
    const trimmed = userName?.trim();
    const qs = trimmed ? `?userName=${encodeURIComponent(trimmed)}` : '';
    return request<AdminFavoriteList>('GET', `/admin/favorites${qs}`);
  },
  ban: (id: number) => request<void>('POST', `/admin/users/${id}/ban`),
  unban: (id: number) => request<void>('DELETE', `/admin/users/${id}/ban`),
  adminDeleteUser: (id: number) => request<void>('DELETE', `/admin/users/${id}`),
};
