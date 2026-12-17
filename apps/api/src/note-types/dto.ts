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
