import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import type {
  FavoriteStatusView,
  NoteAccessList,
  NoteAccessView,
  NoteView,
  Page,
} from '@notes/shared';
import type { AccountContext } from '../auth/account-context';
import { CurrentUser } from '../common/current-user.decorator';
import {
  CreateNoteDto,
  GrantNoteAccessDto,
  ListNotesQuery,
  TransferOwnershipDto,
  UpdateNoteDto,
} from './dto';
import { NotesService } from './notes.service';

@Controller('notes')
export class NotesController {
  constructor(private readonly notes: NotesService) {}

  @Post()
  create(@CurrentUser() account: AccountContext, @Body() dto: CreateNoteDto): Promise<NoteView> {
    return this.notes.create(account.id, dto);
  }

  @Get()
  list(
    @CurrentUser() account: AccountContext,
    @Query() query: ListNotesQuery,
  ): Promise<Page<NoteView>> {
    return this.notes.listAccessible(account.id, {
      page: query.page ?? 1,
      limit: ListNotesQuery.clampLimit(query.limit),
      tag: query.tag,
      tags: query.tags,
      category: query.category,
      noteType: query.noteType,
      status: query.status,
      access: query.access,
    });
  }

  @Get(':id')
  read(
    @CurrentUser() account: AccountContext,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<NoteView> {
    return this.notes.read(id, account.id);
  }

  @Patch(':id')
  update(
    @CurrentUser() account: AccountContext,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateNoteDto,
  ): Promise<NoteView> {
    return this.notes.update(id, account.id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() account: AccountContext,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    return this.notes.deleteAccessible(id, account.id);
  }

  @Get(':id/access')
  listAccess(
    @CurrentUser() account: AccountContext,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<NoteAccessList> {
    return this.notes.listAccess(id, account.id);
  }

  @Put(':id/access/:userName')
  grantAccess(
    @CurrentUser() account: AccountContext,
    @Param('id', ParseIntPipe) id: number,
    @Param('userName') userName: string,
    @Body() dto: GrantNoteAccessDto,
  ): Promise<NoteAccessView> {
    return this.notes.grantAccess(id, account.id, userName, dto);
  }

  @Delete(':id/access/:userName')
  @HttpCode(HttpStatus.NO_CONTENT)
  revokeAccess(
    @CurrentUser() account: AccountContext,
    @Param('id', ParseIntPipe) id: number,
    @Param('userName') userName: string,
  ): Promise<void> {
    return this.notes.revokeAccess(id, account.id, userName);
  }

  @Post(':id/transfer-ownership')
  @HttpCode(HttpStatus.OK)
  transferOwnership(
    @CurrentUser() account: AccountContext,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: TransferOwnershipDto,
  ): Promise<NoteView> {
    return this.notes.transferOwnership(id, account.id, dto.targetUserName);
  }

  @Put(':id/favorite')
  @HttpCode(HttpStatus.OK)
  addFavorite(
    @CurrentUser() account: AccountContext,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<FavoriteStatusView> {
    return this.notes.addFavorite(id, account.id);
  }

  @Delete(':id/favorite')
  @HttpCode(HttpStatus.OK)
  removeFavorite(
    @CurrentUser() account: AccountContext,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<FavoriteStatusView> {
    return this.notes.removeFavorite(id, account.id);
  }
}
