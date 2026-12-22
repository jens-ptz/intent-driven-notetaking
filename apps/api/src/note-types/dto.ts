import { IsInt, IsOptional, IsString, ValidateIf } from 'class-validator';

export class CreateNoteTypeDto {
  @IsString()
  name!: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpdateNoteTypeDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

// Lengths are checked in the service after trimming, so a name made only of
// spaces is refused like an empty one.
export class CreateNoteTemplateDto {
  @IsString()
  name!: string;

  @IsString()
  body!: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpdateNoteTemplateDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  body?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}
