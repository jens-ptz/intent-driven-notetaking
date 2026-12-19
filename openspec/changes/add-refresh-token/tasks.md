## 1. Configuration and database schema

- [ ] 1.1 Update `apps/api/src/config/env.ts` to default `jwtExpiresIn` (`JWT_EXPIRES_IN`) to `'2h'` and add `refreshTokenTtlDays` (`REFRESH_TOKEN_TTL_DAYS`, default `30`, validated as a positive finite integer). Update `.env.example` with `JWT_EXPIRES_IN="2h"` and `REFRESH_TOKEN_TTL_DAYS=30` (and update the comment referencing ADR-0009).
- [ ] 1.2 Add the `RefreshToken` (`refresh_tokens`) model to `apps/api/prisma/schema.prisma` (`id`, `userId`, `tokenHash` `@unique`, `expiresAt`, `revokedAt?`, `createdAt`, `@@index([userId, revokedAt])`, FK → `User` with `onDelete: Cascade`) and `refreshTokens RefreshToken[]` on `User`.
- [ ] 1.3 Create the Prisma SQL migration `add_refresh_tokens`, run `prisma generate`, and apply it to the local dev database (`DB_PORT=5434`).

## 2. API auth service, cookies, and revocation hooks

- [ ] 2.1 Update `apps/api/src/auth/cookie.ts` to add `REFRESH_TOKEN_COOKIE = 'refresh_token'`, `setRefreshTokenCookie` (`HttpOnly`, `SameSite=Lax`, `Secure` from config, `path: '/api/v1/auth'`, `maxAge` = `refreshTokenTtlDays * 86_400_000`), `clearRefreshTokenCookie` (matching `path` without `maxAge`), and `maxAge` on `setAccessTokenCookie` parsed from `jwtExpiresIn` (keeping `clearAccessTokenCookie` without `maxAge`).
- [ ] 2.2 Create `apps/api/src/auth/refresh-tokens.repository.ts` with `create`, `findByTokenHash`, `rotate` (atomic `$transaction` using `updateMany({ where: { id, revokedAt: null }, data: { revokedAt } })` + `create`, throwing/returning `null` if `count !== 1`), `revokeByTokenHash`, and `revokeAllForUser`. Register and export it in `apps/api/src/auth/auth.module.ts`.
- [ ] 2.3 Update `apps/api/src/auth/auth.service.ts` to generate 32-byte `base64url` opaque refresh tokens (SHA-256 hex hashed for storage), return `{ accessToken, refreshToken }` from `signIn`, and add `refresh(rawToken)` (checking live/unrevoked/unexpired, revalidating `User` per ADR-0003 returning `401` if deleted/missing and `403 ACCOUNT_BANNED` if banned, rotating atomically with sliding 30-day `expiresAt`) and `revokeRefreshToken(rawToken)`.
- [ ] 2.4 Update `apps/api/src/auth/auth.controller.ts` to set both cookies on `POST /auth/login`, revoke the presented refresh token and clear both cookies on `POST /auth/logout`, and add `@Public() @Post('refresh')` (`@HttpCode(HttpStatus.OK)`) setting both rotated cookies on success and clearing both cookies on `401`/`403` errors.
- [ ] 2.5 Inject `RefreshTokensRepository` into `apps/api/src/admin/admin.service.ts` (`ban`, `deleteUser`) and `apps/api/src/users/users.service.ts` (`deleteOwnAccount`) to call `revokeAllForUser(id)` alongside the existing ADR-0003 checks.

## 3. Web client single-flight refresh

- [ ] 3.1 Update `apps/web/src/api/client.ts` to add a deduplicated `tryRefresh()` (`POST /api/v1/auth/refresh`, `credentials: 'same-origin'`, single in-flight promise) and retry a `401` response once on success (skipping `/auth/login`, `/auth/logout`, `/auth/refresh` to prevent loops).
- [ ] 3.2 Verify `apps/web/src/main.tsx` (`clearExpiredSession` on `401`) and `apps/web/src/session.tsx` still redirect cleanly to `/login` when refresh fails and stay signed in when refresh succeeds.

## 4. Build, Acceptance Suite, and validation

- [ ] 4.1 Type-check and build `apps/api` (`nest build`) and `apps/web` (`tsc --noEmit && vite build`).
- [ ] 4.2 Update `acceptance-tests/support/database.js` (`truncateAll` includes `refresh_tokens`) and `acceptance-tests/support/browser-session.js` (helper `signInBrowserWithRefresh` injecting both cookies with matching paths).
- [ ] 4.3 Add step definitions in `acceptance-tests/step-definitions/authentication.steps.js` and `acceptance-tests/step-definitions/web-client.steps.js` for all new `Carry Session`, `Refresh Session`, and `Maintain Session` scenarios (updating any existing step affected by `refresh_token`).
- [ ] 4.4 Run `acceptance-tests` (`-p api` and `-p web` against `DB_PORT=5434`, including `Refresh Session` and `Maintain Session`) and verify all scenarios pass.
- [ ] 4.5 Run `openspec validate add-refresh-token --type change` and confirm `docs/erd.svg` update or follow-up note if desired.
