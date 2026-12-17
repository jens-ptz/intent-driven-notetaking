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
import type { AdminNoteTypeList, AdminNoteTypeView } from '@notes/shared';
import { RequireRoles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateNoteTypeDto, UpdateNoteTypeDto } from './dto';
import { NoteTypesService } from './note-types.service';

@Controller('admin/note-types')
@UseGuards(RolesGuard)
@RequireRoles(Role.ADMIN)
export class AdminNoteTypesController {
  constructor(private readonly noteTypes: NoteTypesService) {}

  @Get()
  list(): Promise<AdminNoteTypeList> {
    return this.noteTypes.listAdmin();
  }

  @Post()
  create(@Body() dto: CreateNoteTypeDto): Promise<AdminNoteTypeView> {
    return this.noteTypes.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateNoteTypeDto,
  ): Promise<AdminNoteTypeView> {
    return this.noteTypes.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.noteTypes.remove(id);
  }
}
