import { Controller, Get } from '@nestjs/common';
import type { TagList } from '@notes/shared';
import { Public } from '../auth/public.decorator';
import { TagsService } from './tags.service';

/** The Tag Index's data. Unpaginated: bounded by the tags in public use. */
@Controller('public/tags')
export class PublicTagsController {
  constructor(private readonly tags: TagsService) {}

  @Public()
  @Get()
  async list(): Promise<TagList> {
    const tags = await this.tags.listPublic();
    return {
      items: tags.map((tag) => ({ id: tag.id, name: tag.name, noteCount: tag.noteCount })),
    };
  }
}
