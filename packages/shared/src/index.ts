/** Roles an account can hold. A registration request can never grant ADMIN. */
export const ROLES = ['USER', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

/** Where a note sits in the moderated publication lifecycle (ADR-0005). */
export const PUBLICATION_STATES = ['PRIVATE', 'PENDING', 'PUBLISHED'] as const;
export type PublicationState = (typeof PUBLICATION_STATES)[number];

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
  rejectionReason: string | null;
  ownerId: number;
  ownerUserName: string;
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
export const DEFAULT_NOTE_TYPE_SLUG = 'standard';
export const TITLE_MAX_LENGTH = 200;
export const ABSTRACT_MAX_LENGTH = 140;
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
  ALREADY_REQUESTED: 'ALREADY_REQUESTED',
} as const;
export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
