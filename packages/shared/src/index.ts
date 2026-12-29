/** Roles an account can hold. A registration request can never grant ADMIN. */
export const ROLES = ['USER', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

/** Where a note sits in the moderated publication lifecycle (ADR-0005). */
export const PUBLICATION_STATES = ['PRIVATE', 'PENDING', 'PUBLISHED'] as const;
export type PublicationState = (typeof PUBLICATION_STATES)[number];

/** Authoring/curation maturity of a note, orthogonal to PublicationState. */
export const EDITORIAL_STATUSES = [
  'DRAFT',
  'IN_PROGRESS',
  'IN_REVIEW',
  'NEEDS_REVIEW',
  'DONE',
] as const;
export type EditorialStatus = (typeof EDITORIAL_STATUSES)[number];

export const EDITORIAL_STATUS_SLUGS: Record<EditorialStatus, string> = {
  DRAFT: 'draft',
  IN_PROGRESS: 'in-progress',
  IN_REVIEW: 'in-review',
  NEEDS_REVIEW: 'needs-review',
  DONE: 'done',
};

/** Granular permissions held on a Note via NoteAccess (ADR-0010). */
export const NOTE_RIGHTS = ['READ', 'EDIT', 'DELETE', 'SHARE', 'TRANSFER_OWNERSHIP'] as const;
export type NoteRight = (typeof NOTE_RIGHTS)[number];

export const OWNER_RIGHTS: readonly NoteRight[] = [
  'READ',
  'EDIT',
  'DELETE',
  'SHARE',
  'TRANSFER_OWNERSHIP',
];
export const COLLABORATOR_RIGHTS: readonly NoteRight[] = ['READ', 'EDIT', 'DELETE', 'SHARE'];
export const READER_RIGHTS: readonly NoteRight[] = ['READ'];

export const NOTE_ACCESS_PRESETS = ['reader', 'collaborator'] as const;
export type NoteAccessPreset = (typeof NOTE_ACCESS_PRESETS)[number];

export const NOTE_ACCESS_SCOPES = ['all', 'owned', 'shared'] as const;
export type NoteAccessScope = (typeof NOTE_ACCESS_SCOPES)[number];

export interface NoteAccessView {
  userId: number;
  userName: string;
  isOwner: boolean;
  rights: NoteRight[];
}

export interface NoteAccessList {
  items: NoteAccessView[];
}

export interface GrantNoteAccessRequest {
  preset?: NoteAccessPreset;
  rights?: NoteRight[];
}

export interface TransferOwnershipRequest {
  targetUserName: string;
}

export interface UserProfile {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  userName: string;
  roles: Role[];
}

/** What an administrator sees about an account. */
export interface AdminUserSummary extends UserProfile {
  banned: boolean;
  createdAt: string;
}

export interface TagView {
  id: number;
  name: string;
  noteCount?: number;
}

/** Every tag the platform holds; small enough to return unpaginated. */
export interface TagList {
  items: TagView[];
  /** Number of published notes favorited by the current signed-in reader; omitted for anonymous visitors. */
  favoriteCount?: number;
  /** Number of recently viewed published notes (0..20) for the current signed-in reader; omitted for anonymous visitors. */
  recentCount?: number;
}

export const FAVORITE_PSEUDO_TAG = 'favorite';
export const RECENT_PSEUDO_TAG = 'recent';
export const RECENT_NOTES_LIMIT = 20;
export const RESERVED_TAG_NAMES: ReadonlySet<string> = new Set([
  FAVORITE_PSEUDO_TAG,
  RECENT_PSEUDO_TAG,
]);

export interface FavoriteStatusView {
  noteId: number;
  isFavorite: boolean;
}

export interface AdminFavoriteView {
  noteId: number;
  noteTitle: string;
  publicationState: PublicationState;
  ownerId: number;
  ownerUserName: string;
  userId: number;
  userName: string;
  createdAt: string;
}

export interface AdminFavoriteList {
  items: AdminFavoriteView[];
}

/** Fixed domain sections organizing curated Categories. */
export const CATEGORY_GROUPS = ['SUBJECTS', 'REGIONS', 'PERIODS'] as const;
export type CategoryGroup = (typeof CATEGORY_GROUPS)[number];

export const CATEGORY_GROUP_LABELS: Record<CategoryGroup, string> = {
  SUBJECTS: 'Subjects',
  REGIONS: 'Regions',
  PERIODS: 'Periods',
};

export interface CategoryView {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  group: CategoryGroup;
  sortOrder: number;
  noteCount?: number;
}

/** Every live category the platform holds; curated and small enough to return unpaginated. */
export interface CategoryList {
  items: CategoryView[];
}

export interface CategoryWriteRequest {
  name: string;
  description?: string | null;
  group?: CategoryGroup;
  sortOrder?: number;
}

export interface CategoryNotesPage extends Page<PublicNoteView> {
  category: CategoryView;
}

export interface NoteTypeView {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  noteCount?: number;
}

export interface AdminNoteTypeView extends NoteTypeView {
  totalNoteCount: number;
  locked: boolean;
  templateCount: number;
}

export type AssetKind = 'image' | 'audio' | 'video';

/** One uploaded media file in a user's Asset Library. Its bytes never change. */
export interface AssetView {
  id: string;
  name: string;
  kind: AssetKind;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  /** Set while the Asset sits in "Recently deleted". */
  deletedAt: string | null;
  /** Until when a deleted Asset can still be restored; null for a live one. */
  restorableUntil: string | null;
  /** How many of the owner's live Notes embed this Asset. */
  usedInNotes: number;
  /** True for a picture whose metadata carries a location (GPS). */
  hasLocation: boolean;
}

/**
 * What a reader who is not the owner learns about an Asset that a Note shares
 * with them: enough to choose the right media element, and nothing else.
 */
export interface AssetDescription {
  id: string;
  kind: AssetKind;
  mimeType: string;
}

/**
 * The stored title of a video on another site, and whether the platform also
 * holds its thumbnail. Fetched once while a Note is edited; readers get it
 * from the platform, never from the other site.
 */
export interface VideoPreviewView {
  videoId: string;
  title: string;
  hasThumbnail: boolean;
}

/** A YouTube video id: exactly eleven of these characters. */
export const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** A Note that uses an Asset, as named when deleting the Asset is refused. */
export interface AssetUsingNote {
  id: number;
  title: string;
}

export interface AssetList {
  items: AssetView[];
  /** Total size of the user's live Assets, and the most it may reach. */
  usedBytes: number;
  limitBytes: number;
}

/** Why an SVG was refused; the first violation found. */
export type SvgRejectionReason =
  | 'script'
  | 'event attribute'
  | 'link'
  | 'foreignObject'
  | 'external reference'
  | 'entity'
  | 'unsupported element'
  | 'unsupported attribute'
  | 'malformed';

/** A named markdown skeleton an author can start a Note of its Note Type from. */
export interface NoteTemplateView {
  id: number;
  noteTypeId: number;
  name: string;
  body: string;
  sortOrder: number;
}

export interface NoteTemplateList {
  items: NoteTemplateView[];
}

export interface NoteTemplateWriteRequest {
  name: string;
  body: string;
  sortOrder?: number;
}

export interface NoteTypeList {
  items: NoteTypeView[];
}

export interface AdminNoteTypeList {
  items: AdminNoteTypeView[];
}

export interface NoteTypeWriteRequest {
  name: string;
  description?: string | null;
  sortOrder?: number;
}

export interface NoteView {
  id: number;
  title: string;
  abstract: string | null;
  text: string;
  noteType: NoteTypeView;
  tags: TagView[];
  categories: CategoryView[];
  publicationState: PublicationState;
  editorialStatus: EditorialStatus;
  rejectionReason: string | null;
  ownerId: number;
  ownerUserName: string;
  isOwner: boolean;
  myRights: NoteRight[];
  isFavorite?: boolean;
  isRecent?: boolean;
  lastViewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A note as an anonymous visitor sees it: no owner id, no moderation detail. */
export interface PublicNoteView {
  id: number;
  title: string;
  abstract: string | null;
  text: string;
  noteType: NoteTypeView;
  tags: TagView[];
  categories: CategoryView[];
  ownerUserName: string;
  isFavorite?: boolean;
  isRecent?: boolean;
  lastViewedAt?: string | null;
  publishedAt: string;
  updatedAt: string;
}

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  userName: string;
  password: string;
}

/** One field, resolved against both email and user name (see authentication spec). */
export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface NoteWriteRequest {
  title: string;
  abstract?: string | null;
  text: string;
  noteTypeId?: number;
  editorialStatus?: EditorialStatus;
  tags?: string[];
  categoryIds?: number[];
}

export interface RejectRequest {
  reason: string;
}

export const TAG_MAX_LENGTH = 32;
export const CATEGORY_NAME_MAX_LENGTH = 64;
export const CATEGORY_DESCRIPTION_MAX_LENGTH = 300;
export const NOTE_TYPE_NAME_MAX_LENGTH = 64;
export const NOTE_TYPE_DESCRIPTION_MAX_LENGTH = 300;
/** Sizes in bytes; a file exactly at its limit is accepted. */
export const ASSET_MAX_BYTES = {
  image: 1 * 1024 * 1024,
  audio: 2 * 1024 * 1024,
  video: 5 * 1024 * 1024,
} as const;
/** Total size of one user's live Assets. */
export const ASSET_LIBRARY_MAX_BYTES = 500 * 1024 * 1024;
export const ASSET_NAME_MAX_LENGTH = 120;
/** How long a deleted Asset can be restored before its bytes are removed (ADR-0011). */
export const ASSET_RETENTION_DAYS = 15;

/**
 * The address the library serves an Asset's bytes at, as it is written into a
 * Note. A Note "uses" every Asset whose address appears in its text or
 * abstract; the web client recognises the same shape when it renders media.
 */
const EMBEDDED_ASSET_ADDRESS =
  /\/api\/v1\/assets\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/content/gi;

/** The ids of the Assets whose address appears in `text`, each once, lower-cased. */
export function extractEmbeddedAssetIds(text: string | null | undefined): string[] {
  if (!text) {
    return [];
  }
  const ids = new Set<string>();
  for (const match of text.matchAll(EMBEDDED_ASSET_ADDRESS)) {
    if (match[1]) {
      ids.add(match[1].toLowerCase());
    }
  }
  return [...ids];
}
export const NOTE_TEMPLATE_NAME_MAX_LENGTH = 64;
export const NOTE_TEMPLATE_BODY_MAX_LENGTH = 10000;
/** Marks, in a Note Template body, where text the author already wrote belongs. */
export const NOTE_TEMPLATE_CONTENT_MARKER = '{{content}}';
export const DEFAULT_NOTE_TYPE_SLUG = 'standard';
export const TITLE_MAX_LENGTH = 100;
export const ABSTRACT_MAX_LENGTH = 300;
export const PASSWORD_MIN_LENGTH = 8;
export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 100;

/** Error codes the client distinguishes. */
export const ERROR_CODES = {
  ACCOUNT_BANNED: 'ACCOUNT_BANNED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  EMAIL_TAKEN: 'EMAIL_TAKEN',
  USER_NAME_TAKEN: 'USER_NAME_TAKEN',
  INVALID_TAG: 'INVALID_TAG',
  INVALID_CATEGORY: 'INVALID_CATEGORY',
  CATEGORY_TAKEN: 'CATEGORY_TAKEN',
  INVALID_NOTE_TYPE: 'INVALID_NOTE_TYPE',
  NOTE_TYPE_TAKEN: 'NOTE_TYPE_TAKEN',
  NOTE_TYPE_IN_USE: 'NOTE_TYPE_IN_USE',
  NOTE_TEMPLATE_TAKEN: 'NOTE_TEMPLATE_TAKEN',
  ASSET_TYPE_NOT_ALLOWED: 'ASSET_TYPE_NOT_ALLOWED',
  ASSET_TOO_LARGE: 'ASSET_TOO_LARGE',
  ASSET_SVG_REJECTED: 'ASSET_SVG_REJECTED',
  ASSET_LIBRARY_FULL: 'ASSET_LIBRARY_FULL',
  ASSET_PURGED: 'ASSET_PURGED',
  ASSET_IN_USE: 'ASSET_IN_USE',
  NOTE_ASSET_HAS_LOCATION: 'NOTE_ASSET_HAS_LOCATION',
  ALREADY_REQUESTED: 'ALREADY_REQUESTED',
  TARGET_ACCOUNT_BANNED: 'TARGET_ACCOUNT_BANNED',
  ALREADY_OWNER: 'ALREADY_OWNER',
} as const;
export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
