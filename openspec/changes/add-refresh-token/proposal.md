## Why

Today, signing in issues only a single 1-hour **Access Token Cookie** with no refresh mechanism (ADR-0002). Because there is no refresh token, a **Registered User** is silently signed out mid-session whenever an hour passes — even while actively writing or returning to an open tab.

Adding a simple refresh token keeps the browser session alive seamlessly across hours and browser restarts while keeping both credentials out of JavaScript (`HttpOnly`, `SameSite=Lax` cookies) and preserving immediate ban/deletion enforcement (ADR-0003).

**Are 2 hours and 1 month (30 days) acceptable lifetimes?** Yes, for a personal notetaking application with this architecture:
- `AuthGuard` already reloads the **Account** from PostgreSQL on every protected request (ADR-0003), so a ban or deletion takes effect immediately rather than waiting up to 2 hours.
- Both cookies remain `HttpOnly` and `SameSite=Lax` (and the refresh cookie is scoped strictly to `/api/v1/auth`), so page scripts cannot read either token.
- Storing only a SHA-256 hash of an opaque refresh token in PostgreSQL with rotation on refresh and revocation on sign-out / ban / deletion makes a 30-day lifetime safe without complex token-family tracking.

## What Changes

**Update access token lifetime to 2 hours and introduce a 30-day refresh token.**

- Change the default `JWT_EXPIRES_IN` from `'1h'` to `'2h'` in `apps/api/src/config/env.ts` and `.env.example`.
- Add `REFRESH_TOKEN_TTL_DAYS` (default `30`, i.e. 1 month) to `apps/api/src/config/env.ts` and `.env.example`.
- Set matching `maxAge` on `access_token` (derived from `jwtExpiresIn`) and `refresh_token` (`30` days in milliseconds) so the refresh session survives browser restarts.

**Persist hashed, single-use refresh tokens in PostgreSQL.**

- Add a `RefreshToken` (`refresh_tokens`) Prisma model and migration: `id`, `userId` (FK → `users.id`), `tokenHash` (unique SHA-256 hex digest of a 32-byte random opaque token), `expiresAt`, `revokedAt` (nullable, matching soft-revocation), and `createdAt`.
- Add a small `RefreshTokensRepository` under `apps/api/src/auth/`.
- **Recorded assumptions** (easy to adjust before apply):
  - *Storage*: DB-backed hashed opaque token rotated on every refresh (single-use), rather than a stateless JWT refresh cookie, so signing out immediately invalidates a stolen cookie.
  - *Window*: **Sliding 30 days** — each refresh issues a new token expiring 30 days from that refresh (rather than a fixed 30 days from initial sign-in).
  - *Reuse detection*: Simple single-use rejection (presenting an already-rotated/revoked token returns `401` and clears cookies) without multi-device token-family revocation trees.
  - *Multiple devices/browsers*: Each sign-in creates its own `refresh_tokens` row, so signing in on a second browser does not kick out the first; signing out revokes only the presented browser's token, while banning or deleting an **Account** revokes all live tokens for that user.

**Add `POST /api/v1/auth/refresh` and update login / logout / ban / delete.**

- `POST /api/v1/auth/login`: issues both `access_token` (`path: '/'`) and `refresh_token` (`path: '/api/v1/auth'`, `HttpOnly`, `SameSite=Lax`, `Secure` when `COOKIE_SECURE=1`).
- `POST /api/v1/auth/refresh` (`@Public()`, still guarded by `OriginGuard` on `POST`): reads `refresh_token`, verifies it exists and is neither revoked nor expired, revalidates the owning **Account** is live and not banned (ADR-0003: `401` if deleted/missing, `403 ACCOUNT_BANNED` if banned), atomically revokes the old row and creates a fresh rotated token (30d), sets both new cookies, and returns `200 { status: 'refreshed' }`. If missing, unknown, expired, or revoked, clears both cookies and returns `401`.
- `POST /api/v1/auth/logout`: revokes the presented `refresh_token` (if any) and clears both `access_token` and `refresh_token` cookies.
- **Ban & account deletion**: revoke all live `refresh_tokens` for the user in `AdminService.ban`, `AdminService.deleteUser`, and `UsersService.deleteOwnAccount` (defense in depth alongside the ADR-0003 check in `/auth/refresh`).
- *Registration*: `POST /api/v1/users/register` continues not to set cookies; `RegisterPage` already calls `api.login(...)` right after registering, so newly registered users automatically get both cookies.

**Transparent single-flight refresh in the web client.**

- In `apps/web/src/api/client.ts`, when a request (other than `/auth/login`, `/auth/logout`, `/auth/refresh`) receives `401`, trigger a single shared `POST /api/v1/auth/refresh` request (deduplicated via a module-level in-flight promise so concurrent `401`s never race against rotation).
- If refresh succeeds (`200`), retry the original request once.
- If refresh fails, allow the `401` to propagate so `SessionProvider` resolves to `null` and the existing `QueryCache`/`MutationCache` handler redirects protected routes to `/login`.

**Supersede ADR-0002 with ADR-0009.**

- Record a new repository-level ADR (`adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md`) superseding ADR-0002 (leaving ADR-0002 frozen and untouched).

**Not in this change**

- "Log out of all devices" UI or active-sessions management page.
- Automatic background cleanup cron for expired rows in `refresh_tokens` (can be added later if table growth ever matters).
- Token-family reuse-detection revocation cascades.
- Changing `access_token` from an `HttpOnly` cookie to an `Authorization: Bearer` header.

## Capabilities

### New Capabilities

None. Extends the existing `authentication` and `web-client` capabilities.

### Modified Capabilities

- `authentication`:
  - `Carry Session` (modified): updates the sign-in and sign-out contract to issue/clear both the `HttpOnly` **Access Token Cookie** (default 2h) and the `HttpOnly` `refresh_token` cookie (default 30d, scoped to `/api/v1/auth`), and revoke the stored refresh token on sign-out.
  - `Refresh Session` (added): specifies `POST /api/v1/auth/refresh` — rotating the single-use refresh token, issuing a fresh 2h access token, rejecting missing/expired/revoked tokens, and refusing banned or deleted **Accounts** (ADR-0003).
- `web-client`:
  - `Maintain Session` (added — zero overlap with `Read Public Feed`, `Manage Notes`, or `View Owned Note` in `my-notes-card-view-and-actions`): specifies that the browser silently refreshes an expired **Access Token Cookie** using a valid refresh cookie without signing the user out, and signs them out to `/login` when refresh fails.

## Impact

- **Database / Prisma** (`apps/api/prisma`): add `RefreshToken` model to `schema.prisma` (and `refreshTokens RefreshToken[]` relation on `User`) plus a new SQL migration.
- **API** (`apps/api/src`):
  - `config/env.ts`: default `jwtExpiresIn` to `'2h'`, add `refreshTokenTtlDays` (default `30`).
  - `auth/cookie.ts`: add `REFRESH_TOKEN_COOKIE`, `setRefreshTokenCookie` (`path: '/api/v1/auth'`, `maxAge`), `clearRefreshTokenCookie`, and `maxAge` helper for `access_token`.
  - `auth/refresh-tokens.repository.ts`: create, find by hash, atomic rotate (`$transaction`), revoke by hash, revoke all for user.
  - `auth/auth.service.ts`: return `{ accessToken, refreshToken }` from `signIn`, add `refresh(rawToken)` and `revokeRefreshToken(rawToken)`.
  - `auth/auth.controller.ts`: set/clear both cookies on login/logout, add `@Public() @Post('refresh')`.
  - `auth/auth.module.ts`: register/export `RefreshTokensRepository`.
  - `admin/admin.service.ts` & `users/users.service.ts`: call `revokeAllForUser` on ban and account deletion.
- **Web client** (`apps/web/src/api/client.ts`): single-flight refresh on `401` with single retry (skipping `/auth/login`, `/auth/logout`, `/auth/refresh`).
- **Config / Docs**: `.env.example` (`JWT_EXPIRES_IN="2h"`, `REFRESH_TOKEN_TTL_DAYS=30`), `adr/0009-pair-access-jwt-cookie-with-rotating-httponly-refresh-token.md`, and `docs/erd.svg` (optional follow-up or during apply).
- **Acceptance Suite** (`acceptance-tests`): ensure `resetToSeededState` truncates `refresh_tokens`, update `cookieHeader` / `storeCookies` if path filtering matters, add API scenarios for `Refresh Session` and `Carry Session` (logout revocation, rotation, expired/revoked/banned/deleted), and add browser scenario for `Maintain Session` (clearing `access_token` while keeping `refresh_token`).
