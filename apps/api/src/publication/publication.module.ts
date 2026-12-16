import { Module } from '@nestjs/common';
import { NotesModule } from '../notes/notes.module';
import { NotePublicationController } from './publication.controller';
import { PublicationService } from './publication.service';
import { PublicNotesController } from './public.controller';
import { PublicOwnersController } from './public-owners.controller';

@Module({
  imports: [NotesModule],
  controllers: [NotePublicationController, PublicNotesController, PublicOwnersController],
  providers: [PublicationService],
  exports: [PublicationService],
})
export class PublicationModule {}
