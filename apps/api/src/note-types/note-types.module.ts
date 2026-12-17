import { Module } from '@nestjs/common';
import { AdminNoteTypesController } from './admin-note-types.controller';
import { NoteTypesRepository } from './note-types.repository';
import { NoteTypesService } from './note-types.service';
import { PublicNoteTypesController } from './public-note-types.controller';

@Module({
  controllers: [AdminNoteTypesController, PublicNoteTypesController],
  providers: [NoteTypesService, NoteTypesRepository],
  exports: [NoteTypesService, NoteTypesRepository],
})
export class NoteTypesModule {}
