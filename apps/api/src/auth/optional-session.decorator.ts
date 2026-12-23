import { ExecutionContext, SetMetadata, createParamDecorator } from '@nestjs/common';
import type { Request } from 'express';
import type { AccountContext } from './account-context';

export const IS_SESSION_OPTIONAL = 'isSessionOptional';

/**
 * Marks a route that serves both readers with a session and readers without.
 *
 * A valid session is used exactly as on a protected route: the account is
 * reloaded on the request (ADR-0003). Without one, or with one that is no
 * longer good, the request goes through as a visitor's. A banned account is a
 * visitor here too: what the public may read stays readable to it, and
 * nothing more.
 */
export const OptionalSession = (): MethodDecorator & ClassDecorator =>
  SetMetadata(IS_SESSION_OPTIONAL, true);

/** The account behind the request on a session-optional route, if any. */
export const Reader = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AccountContext | undefined =>
    context.switchToHttp().getRequest<Request & { account?: AccountContext }>().account,
);
