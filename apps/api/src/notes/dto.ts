import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEmpty,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  DEFAULT_PAGE_LIMIT,
  EDITORIAL_STATUSES,
  MAX_PAGE_LIMIT,
  NOTE_ACCESS_PRESETS,
  NOTE_ACCESS_SCOPES,
  NOTE_RIGHTS,
  TITLE_MAX_LENGTH,
  type EditorialStatus,
  type NoteAccessPreset,
  type NoteAccessScope,
  type NoteRight,
} from '@notes/shared';

export class CreateNoteDto {
  @IsString()
  @MinLength(1, { message: 'A title is required' })
  @MaxLength(TITLE_MAX_LENGTH)
  title!: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  abstract?: string | null;

  @IsString()
  text!: string;

  @IsOptional()
  @IsInt()
  noteTypeId?: number;

  @IsOptional()
  @IsIn(EDITORIAL_STATUSES)
  editorialStatus?: EditorialStatus;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsInt({ each: true })
  categoryIds?: number[];
}

export class UpdateNoteDto {
  @IsEmpty({ message: 'noteTypeId cannot be changed after creation' })
  noteTypeId?: never;

  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'A title is required' })
  @MaxLength(TITLE_MAX_LENGTH)
  title?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  abstract?: string | null;

  @IsOptional()
  @IsString()
  text?: string;

  @IsOptional()
  @IsIn(EDITORIAL_STATUSES)
  editorialStatus?: EditorialStatus;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsInt({ each: true })
  categoryIds?: number[];
}

export class ListNotesQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = DEFAULT_PAGE_LIMIT;

  @IsOptional()
  @IsString()
  tag?: string;

  @IsOptional()
  @IsString()
  tags?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  noteType?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsIn(NOTE_ACCESS_SCOPES)
  access?: NoteAccessScope;

  static clampLimit(limit: number | undefined): number {
    return Math.min(limit ?? DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT);
  }
}

export class GrantNoteAccessDto {
  @IsOptional()
  @IsIn(NOTE_ACCESS_PRESETS)
  preset?: NoteAccessPreset;

  @IsOptional()
  @IsArray()
  @IsIn(NOTE_RIGHTS, { each: true })
  rights?: NoteRight[];
}

export class TransferOwnershipDto {
  @IsString()
  @MinLength(1, { message: 'targetUserName is required' })
  targetUserName!: string;
}
