import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  type CategoryList,
  type CategoryNotesPage,
} from '@notes/shared';
import type { AccountContext } from '../auth/account-context';
import { OptionalSession, Reader } from '../auth/optional-session.decorator';
import { Public } from '../auth/public.decorator';
import { PageQuery } from '../publication/dto';
import { PublicationService } from '../publication/publication.service';
import { CategoriesService } from './categories.service';

@Controller('public/categories')
export class PublicCategoriesController {
  constructor(
    private readonly categories: CategoriesService,
    private readonly publication: PublicationService,
  ) {}

  @Public()
  @Get()
  index(): Promise<CategoryList> {
    return this.categories.listPublicIndex();
  }

  @OptionalSession()
  @Get(':slug/notes')
  notes(
    @Param('slug') slug: string,
    @Query() query: PageQuery,
    @Reader() reader?: AccountContext,
  ): Promise<CategoryNotesPage> {
    return this.publication.categoryFeed(slug, {
      page: query.page ?? 1,
      limit: Math.min(query.limit ?? DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT),
      viewerUserId: reader?.id,
    });
  }
}
