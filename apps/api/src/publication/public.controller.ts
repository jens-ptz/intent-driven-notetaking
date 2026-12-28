import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import type { Page, PublicNoteView } from '@notes/shared';
import { MAX_PAGE_LIMIT, DEFAULT_PAGE_LIMIT } from '@notes/shared';
import type { AccountContext } from '../auth/account-context';
import { OptionalSession, Reader } from '../auth/optional-session.decorator';
import { FeedQuery } from './dto';
import { PublicationService } from './publication.service';

/** The public feed and public note read paths (session-optional for personal favorites). */
@Controller('public/notes')
export class PublicNotesController {
  constructor(private readonly publication: PublicationService) {}

  @OptionalSession()
  @Get()
  feed(
    @Query() query: FeedQuery,
    @Reader() reader?: AccountContext,
  ): Promise<Page<PublicNoteView>> {
    return this.publication.feed({
      page: query.page ?? 1,
      limit: Math.min(query.limit ?? DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT),
      tag: query.tag,
      tags: query.tags,
      category: query.category,
      noteType: query.noteType,
      viewerUserId: reader?.id,
    });
  }

  @OptionalSession()
  @Get(':id')
  read(
    @Param('id', ParseIntPipe) id: number,
    @Reader() reader?: AccountContext,
  ): Promise<PublicNoteView> {
    return this.publication.readPublic(id, reader?.id);
  }
}
