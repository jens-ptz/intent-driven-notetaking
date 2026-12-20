import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { NoteTypesModule } from '../note-types/note-types.module';
import { PublicTagsController } from '../tags/public-tags.controller';
import { TagsService } from '../tags/tags.service';
import { UsersModule } from '../users/users.module';
import { NotesController } from './notes.controller';
import { NotesRepository } from './notes.repository';
import { NotesService } from './notes.service';

@Module({
  imports: [CategoriesModule, NoteTypesModule, UsersModule],
  controllers: [NotesController, PublicTagsController],
  providers: [NotesService, NotesRepository, TagsService],
  exports: [NotesService, NotesRepository, TagsService],
})
export class NotesModule {}
