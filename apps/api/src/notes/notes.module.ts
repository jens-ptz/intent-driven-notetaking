import { Module } from '@nestjs/common';
import { PublicTagsController } from '../tags/public-tags.controller';
import { TagsService } from '../tags/tags.service';
import { NotesController } from './notes.controller';
import { NotesRepository } from './notes.repository';
import { NotesService } from './notes.service';

@Module({
  controllers: [NotesController, PublicTagsController],
  providers: [NotesService, NotesRepository, TagsService],
  exports: [NotesService, NotesRepository, TagsService],
})
export class NotesModule {}
