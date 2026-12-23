import { IsOptional, IsString } from 'class-validator';

export class UploadAssetDto {
  /** Overrides the uploaded file's own name. */
  @IsOptional()
  @IsString()
  name?: string;
}

// Length is checked in the service after trimming.
export class RenameAssetDto {
  @IsString()
  name!: string;
}
