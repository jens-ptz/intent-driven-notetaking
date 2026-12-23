import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import {
  ASSET_MAX_BYTES,
  type AssetDescription,
  type AssetList,
  type AssetView,
} from '@notes/shared';
import type { AccountContext } from '../auth/account-context';
import { OptionalSession, Reader } from '../auth/optional-session.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { AssetsService } from './assets.service';
import { RenameAssetDto, UploadAssetDto } from './dto';

/** The slice of Multer's file object this controller uses. */
interface MultipartFile {
  buffer: Buffer;
  originalname: string;
}

// Above the largest per-kind limit, so a file just over its limit reaches the
// service and is refused with its size and limit rather than a bare 413.
const UPLOAD_CEILING_BYTES = ASSET_MAX_BYTES.video + 1024 * 1024;

/**
 * Tells the browser that this response is inert: run nothing in it, load
 * nothing from it, and do not second-guess its type. This, and showing Assets
 * only as media elements, is what makes an uploaded file safe to serve. It
 * holds for anything that slips past the upload checks.
 */
const CONTENT_SECURITY_POLICY = "default-src 'none'; style-src 'unsafe-inline'; sandbox";

/**
 * A user's own Asset Library. Every route is behind the session guard except
 * the two that read one Asset: those also serve the readers of a Note that
 * uses it, with or without a session (ADR-0013).
 */
@Controller('assets')
export class AssetsController {
  constructor(private readonly assets: AssetsService) {}

  @Get()
  list(
    @CurrentUser() account: AccountContext,
    @Query('deleted') deleted?: string,
  ): Promise<AssetList> {
    return this.assets.list(account.id, deleted === 'true');
  }

  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: UPLOAD_CEILING_BYTES, files: 1 } }))
  async upload(
    @CurrentUser() account: AccountContext,
    @UploadedFile() file: MultipartFile | undefined,
    @Body() dto: UploadAssetDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AssetView> {
    if (!file) {
      throw new BadRequestException('Send the file in a multipart field named "file"');
    }
    const { asset, created } = await this.assets.upload(
      account.id,
      {
        buffer: file.buffer,
        // Multer reads the multipart file name as latin1; browsers send UTF-8.
        originalName: Buffer.from(file.originalname, 'latin1').toString('utf8'),
      },
      dto.name,
    );
    // 201 for a new Asset; 200 when the owner already had this file.
    response.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return asset;
  }

  @Get(':id')
  @OptionalSession()
  describe(
    @Reader() reader: AccountContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AssetView | AssetDescription> {
    return this.assets.describe(reader, id);
  }

  @Get(':id/content')
  @OptionalSession()
  async content(
    @Reader() reader: AccountContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('range') rangeHeader: string | undefined,
    @Headers('if-none-match') ifNoneMatch: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    const { asset, owned, bytes, range } = await this.assets.content(reader, id, rangeHeader);
    const etag = `"${asset.sha256}"`;

    response.set({
      'Content-Type': asset.mimeType,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': CONTENT_SECURITY_POLICY,
      // The name is the owner's; a reader a Note shares the file with is not told it.
      'Content-Disposition': owned
        ? `inline; filename*=UTF-8''${encodeURIComponent(asset.name)}`
        : 'inline',
      // Reuse cached bytes, but ask every time whether they may still be shown.
      'Cache-Control': 'private, no-cache',
      ETag: etag,
      'Accept-Ranges': 'bytes',
    });

    if (!range && ifNoneMatch === etag) {
      response.status(HttpStatus.NOT_MODIFIED).end();
      return;
    }
    if (range) {
      response.status(HttpStatus.PARTIAL_CONTENT);
      response.set('Content-Range', `bytes ${range.start}-${range.end}/${asset.sizeBytes}`);
    }
    response.set('Content-Length', String(bytes.length));
    response.end(bytes);
  }

  @Patch(':id')
  rename(
    @CurrentUser() account: AccountContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RenameAssetDto,
  ): Promise<AssetView> {
    return this.assets.rename(account.id, id, dto.name);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() account: AccountContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.assets.remove(account.id, id);
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  restore(
    @CurrentUser() account: AccountContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AssetView> {
    return this.assets.restore(account.id, id);
  }
}
