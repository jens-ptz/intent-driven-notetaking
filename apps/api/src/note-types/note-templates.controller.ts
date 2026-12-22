import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import type { NoteTemplateList } from '@notes/shared';
import { NoteTemplatesService } from './note-templates.service';

/**
 * Any signed-in user reads a Note Type's templates, to start a Note from one.
 * Not marked public: only someone with a session can create a Note.
 */
@Controller('note-types/:noteTypeId/templates')
export class NoteTemplatesController {
  constructor(private readonly templates: NoteTemplatesService) {}

  @Get()
  list(@Param('noteTypeId', ParseIntPipe) noteTypeId: number): Promise<NoteTemplateList> {
    return this.templates.list(noteTypeId);
  }
}
