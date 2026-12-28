import { Controller, Get, Param, Query } from '@nestjs/common';
import type { Page, PublicNoteView } from '@notes/shared';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '@notes/shared';
import type { AccountContext } from '../auth/account-context';
import { OptionalSession, Reader } from '../auth/optional-session.decorator';
import { PageQuery } from './dto';
import { PublicationService } from './publication.service';

/** The Owner Page's data: one owner's notes on the Public Feed, by user name. */
@Controller('public/owners')
export class PublicOwnersController {
  constructor(private readonly publication: PublicationService) {}

  @OptionalSession()
  @Get(':userName/notes')
  notes(
    @Param('userName') userName: string,
    @Query() query: PageQuery,
    @Reader() reader?: AccountContext,
  ): Promise<Page<PublicNoteView>> {
    return this.publication.ownerFeed(userName, {
      page: query.page ?? 1,
      limit: Math.min(query.limit ?? DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT),
      viewerUserId: reader?.id,
    });
  }
}
