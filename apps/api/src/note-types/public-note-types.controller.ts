import { Controller, Get } from '@nestjs/common';
import type { NoteTypeList } from '@notes/shared';
import { Public } from '../auth/public.decorator';
import { NoteTypesService } from './note-types.service';

@Controller('public/note-types')
export class PublicNoteTypesController {
  constructor(private readonly noteTypes: NoteTypesService) {}

  @Public()
  @Get()
  list(): Promise<NoteTypeList> {
    return this.noteTypes.listPublic();
  }
}
