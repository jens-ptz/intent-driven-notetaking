import { Controller, Get } from '@nestjs/common';
import type { TagList } from '@notes/shared';
import type { AccountContext } from '../auth/account-context';
import { OptionalSession, Reader } from '../auth/optional-session.decorator';
import { TagsService } from './tags.service';

/** The Tag Index's data. Unpaginated: bounded by the tags in public use. */
@Controller('public/tags')
export class PublicTagsController {
  constructor(private readonly tags: TagsService) {}

  @OptionalSession()
  @Get()
  async list(@Reader() reader?: AccountContext): Promise<TagList> {
    const [tags, favoriteCount, recentCount] = await Promise.all([
      this.tags.listPublic(),
      reader ? this.tags.countPublicFavorites(reader.id) : Promise.resolve(undefined),
      reader ? this.tags.countPublicRecent(reader.id) : Promise.resolve(undefined),
    ]);
    return {
      items: tags.map((tag) => ({ id: tag.id, name: tag.name, noteCount: tag.noteCount })),
      ...(favoriteCount === undefined ? {} : { favoriteCount }),
      ...(recentCount === undefined ? {} : { recentCount }),
    };
  }
}
