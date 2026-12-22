import { Module } from '@nestjs/common';
import { AdminNoteTemplatesController } from './admin-note-templates.controller';
import { AdminNoteTypesController } from './admin-note-types.controller';
import { NoteTemplatesController } from './note-templates.controller';
import { NoteTemplatesRepository } from './note-templates.repository';
import { NoteTemplatesService } from './note-templates.service';
import { NoteTypesRepository } from './note-types.repository';
import { NoteTypesService } from './note-types.service';
import { PublicNoteTypesController } from './public-note-types.controller';

@Module({
  controllers: [
    AdminNoteTypesController,
    AdminNoteTemplatesController,
    NoteTemplatesController,
    PublicNoteTypesController,
  ],
  providers: [NoteTypesService, NoteTypesRepository, NoteTemplatesService, NoteTemplatesRepository],
  exports: [NoteTypesService, NoteTypesRepository],
})
export class NoteTypesModule {}
