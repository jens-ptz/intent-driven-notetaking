import { Controller, Get } from '@nestjs/common';
import type { TagList } from '@notes/shared';
import { TagsService } from './tags.service';

/**
 * Authenticated like every route not marked @Public: tag names are shared
 * across owners and may come from private notes, so they are not shown to
 * anonymous visitors.
 */
@Controller('tags')
export class TagsController {
  constructor(private readonly tags: TagsService) {}

  @Get()
  async list(): Promise<TagList> {
    const tags = await this.tags.listAll();
    return { items: tags.map((tag) => ({ id: tag.id, name: tag.name })) };
  }
}
