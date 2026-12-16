import { Module } from '@nestjs/common';
import { TagsController } from '../tags/tags.controller';
import { TagsService } from '../tags/tags.service';
import { NotesController } from './notes.controller';
import { NotesRepository } from './notes.repository';
import { NotesService } from './notes.service';

@Module({
  controllers: [NotesController, TagsController],
  providers: [NotesService, NotesRepository, TagsService],
  exports: [NotesService, NotesRepository, TagsService],
})
export class NotesModule {}
