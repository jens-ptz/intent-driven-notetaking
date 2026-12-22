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
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import type { NoteTemplateList, NoteTemplateView } from '@notes/shared';
import { RequireRoles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateNoteTemplateDto, UpdateNoteTemplateDto } from './dto';
import { NoteTemplatesService } from './note-templates.service';

/** Administrators manage the Note Templates of any live Note Type, locked or not. */
@Controller('admin/note-types/:noteTypeId/templates')
@UseGuards(RolesGuard)
@RequireRoles(Role.ADMIN)
export class AdminNoteTemplatesController {
  constructor(private readonly templates: NoteTemplatesService) {}

  @Get()
  list(@Param('noteTypeId', ParseIntPipe) noteTypeId: number): Promise<NoteTemplateList> {
    return this.templates.list(noteTypeId);
  }

  @Post()
  create(
    @Param('noteTypeId', ParseIntPipe) noteTypeId: number,
    @Body() dto: CreateNoteTemplateDto,
  ): Promise<NoteTemplateView> {
    return this.templates.create(noteTypeId, dto);
  }

  @Patch(':id')
  update(
    @Param('noteTypeId', ParseIntPipe) noteTypeId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateNoteTemplateDto,
  ): Promise<NoteTemplateView> {
    return this.templates.update(noteTypeId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('noteTypeId', ParseIntPipe) noteTypeId: number,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    return this.templates.remove(noteTypeId, id);
  }
}
