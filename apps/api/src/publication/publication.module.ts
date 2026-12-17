import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { PublicCategoriesController } from '../categories/public-categories.controller';
import { NotesModule } from '../notes/notes.module';
import { NotePublicationController } from './publication.controller';
import { PublicationService } from './publication.service';
import { PublicNotesController } from './public.controller';
import { PublicOwnersController } from './public-owners.controller';

@Module({
  imports: [NotesModule, CategoriesModule],
  controllers: [
    NotePublicationController,
    PublicNotesController,
    PublicOwnersController,
    PublicCategoriesController,
  ],
  providers: [PublicationService],
  exports: [PublicationService],
})
export class PublicationModule {}
