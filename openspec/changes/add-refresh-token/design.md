## Context

The API currently issues a single 1-hour JWT in an `HttpOnly`, `SameSite=Lax` cookie (`access_token`) with no refresh mechanism (ADR-0002). Every protected route runs `OriginGuard` (CSRF check on mutating requests) and `AuthGuard`, which verifies the JWT and reloads the **Account** from PostgreSQL on every request (ADR-0003). `apps/web/src/main.tsx` clears `['session']` on `401` so `<RequireSession>` redirects to `/login`.

When `access_token` expires after 1 hour, users are unexpectedly booted to `/login`. Adding a simple, database-backed, rotating `refresh_token` cookie lets users stay signed in for up to 30 days (sliding) while keeping both tokens inaccessible to JavaScript (`HttpOnly`) and preserving immediate revocation on sign-out, ban, and account deletion.

## Goals / Non-Goals

**Goals:**
- Raise the default **Access Token Cookie** lifetime from `1h` to `2h` (`JWT_EXPIRES_IN`).
- Issue a 30-day (`REFRESH_TOKEN_TTL_DAYS`, default `30`) opaque refresh token on sign-in, stored as a SHA-256 hex digest in PostgreSQL (`refresh_tokens`).
- Carry the refresh token in an `HttpOnly`, `SameSite=Lax` cookie (`refresh_token`) scoped to `path: '/api/v1/auth'` with `maxAge` matching 30 days so it survives browser restarts.
- Add `POST /api/v1/auth/refresh` (`@Public()`, CSRF-protected by `OriginGuard`) that validates the token, revalidates the owning **Account** (ADR-0003), rotates the refresh token atomically inside a transaction (sliding 30-day window), and sets both new cookies.
- Revoke the presented refresh token on `POST /api/v1/auth/logout`, and revoke all live refresh tokens for a user on ban and account deletion.
- Add single-flight transparent `401` refresh + single retry in `apps/web/src/api/client.ts` (skipping `/auth/login`, `/auth/logout`, `/auth/refresh`) so concurrent requests on page load never race against token rotation.
- Supersede ADR-0002 with ADR-0009 while leaving ADR-0002 untouched.

**Non-Goals:**
- Token-family reuse-detection revocation cascades (simple single-use rejection returns `401` and clears both cookies).
- "Sign out of all devices" UI or active-sessions listing.
- Background cleanup cron for expired rows in `refresh_tokens`.
- Storing JWTs or refresh tokens in `localStorage` or `Authorization: Bearer` headers.

## Decisions

### 1. Opaque SHA-256-Hashed Refresh Token in PostgreSQL vs. Stateless JWT

- **Decision**: Generate a cryptographically random 32-byte opaque token (`crypto.randomBytes(32).toString('base64url')`), send the raw token in the `HttpOnly` `refresh_token` cookie, and store only its SHA-256 hex digest (`crypto.createHash('sha256').update(raw).digest('hex')`) in `refresh_tokens`.
- **Why**:
  - Signing out immediately revokes the token server-side — even if someone copied the cookie beforehand.
  - Because only the SHA-256 digest is stored, a read-only database dump does not expose usable refresh tokens. (SHA-256 is appropriate here because 256-bit random tokens have full entropy and cannot be brute-forced, unlike user passwords which remain on `argon2id`.)
  - Simpler than a second JWT signing secret (`JWT_REFRESH_SECRET` is not needed) and directly supports single-use rotation.

### 2. Prisma Schema & Migration (`refresh_tokens`)

Add to `apps/api/prisma/schema.prisma`:

```prisma
model RefreshToken {
  id        Int       @id @default(autoincrement())
  userId    Int       @map("user_id")
  tokenHash String    @unique @map("token_hash")
  expiresAt DateTime  @map("expires_at")
  revokedAt DateTime? @map("revoked_at")
  createdAt DateTime  @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, revokedAt])
  @@map("refresh_tokens")
}
```

And add `refreshTokens RefreshToken[]` to `User`.
- `revokedAt` stays consistent with ADR-0004's soft-revocation/soft-delete style.
- `tokenHash` is globally unique because each 256-bit random token is distinct.
- One row per sign-in allows multiple browsers/devices concurrently.

### 3. Configuration & Cookie Attributes

- In `apps/api/src/config/env.ts`:
  - `jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '2h'`
  - `refreshTokenTtlDays: Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 30)` (validate finite positive integer; fail loudly on boot if invalid).
- In `apps/api/src/auth/cookie.ts`:
  - `export const ACCESS_TOKEN_COOKIE = 'access_token';`
  - `export const REFRESH_TOKEN_COOKIE = 'refresh_token';`
  - `access_token` options: `{ httpOnly: true, sameSite: 'lax', secure: config.cookieSecure, path: '/', maxAge: parseDurationMs(config.jwtExpiresIn) }` (simple helper supporting `s`, `m`, `h`, `d` suffixes so `maxAge` matches the JWT `exp`; omit `maxAge` if unparseable rather than crashing).
  - `refresh_token` options: `{ httpOnly: true, sameSite: 'lax', secure: config.cookieSecure, path: '/api/v1/auth', maxAge: config.refreshTokenTtlDays * 24 * 60 * 60 * 1000 }`.
  - Scoping `refresh_token` to `path: '/api/v1/auth'` ensures the browser never sends the long-lived token on regular `/api/v1/notes` or `/api/v1/public` requests — only on `/api/v1/auth/*` (including `/refresh` and `/logout`).
  - `clearAccessTokenCookie` and `clearRefreshTokenCookie` MUST pass the exact matching `path` (`'/'` vs `'/api/v1/auth'`), `httpOnly`, `sameSite`, and `secure` (without `maxAge`) so browsers remove the cookies reliably.
  - Note: in `acceptance-tests/support/config.js`, update `JWT_EXPIRES_IN` if desired (or leave `'1h'` / `'2h'`; tests explicitly control/drop cookies rather than sleeping for 2h).

### 4. `POST /api/v1/auth/refresh` & Atomic Rotation

- Decorated with `@Public()` and `@Post('refresh')` (`@HttpCode(HttpStatus.OK)`). Because it is a `POST`, the global `OriginGuard` automatically enforces `Origin === WEB_ORIGIN` for browser requests (CSRF defence).
- `AuthService.refresh(rawToken: string | undefined)`:
  1. If `!rawToken`, throw `UnauthorizedException('Authentication required')`.
  2. Hash `rawToken` → `tokenHash`.
  3. Look up the row with `tokenHash` (including its `user` or querying `users.findLiveById`).
  4. If missing, `revokedAt !== null`, or `expiresAt <= now`, throw `UnauthorizedException('Authentication required')`.
  5. Revalidate the **Account** (ADR-0003):
     - If `!user || user.deletedAt !== null`, revoke the token (or leave it; revoking is tidy) and throw `UnauthorizedException('Authentication required')`.
     - If `user.bannedAt !== null`, throw `ForbiddenException({ statusCode: 403, code: ERROR_CODES.ACCOUNT_BANNED, message: 'This account is banned' })` (matches `AuthGuard`).
  6. Generate a new 32-byte raw token + `newTokenHash` + `newExpiresAt = now + refreshTokenTtlDays * 86_400_000` (sliding 30-day window).
  7. In a Prisma `$transaction`:
     - `updateMany({ where: { id: existing.id, revokedAt: null }, data: { revokedAt: now } })` — if `count !== 1`, a concurrent refresh already consumed this token; throw `UnauthorizedException('Authentication required')` so double-rotation can never mint two tokens!
     - `create({ data: { userId: user.id, tokenHash: newTokenHash, expiresAt: newExpiresAt } })`.
  8. Sign a new `accessToken = await this.jwt.signAsync({ sub: user.id })` and return `{ accessToken, refreshToken: newRawToken }`.
- In `AuthController.refresh`:
  - On success: set both `access_token` and `refresh_token` cookies and return `{ status: 'refreshed' }`.
  - On error (`401` / `403`): clear both `access_token` and `refresh_token` cookies and rethrow.
- In `AuthController.logout`:
  - Read `request.cookies?.[REFRESH_TOKEN_COOKIE]`; if present, call `await this.auth.revokeRefreshToken(rawToken)`.
  - Clear both cookies and return `{ status: 'signed-out' }`.
- In `AdminService.ban`, `AdminService.deleteUser`, and `UsersService.deleteOwnAccount`:
  - Call `await this.refreshTokens.revokeAllForUser(targetId)` so all live tokens for that user are marked `revokedAt = now()`. (`AuthModule` is already `@Global()`, so exporting `RefreshTokensRepository` makes it injectable everywhere without extra module imports.)

### 5. Web Client Single-Flight Refresh (`apps/web/src/api/client.ts`)

- Maintain a module-level singleton: `let refreshInFlight: Promise<boolean> | null = null;`.
- `const SKIP_REFRESH_PATHS = new Set(['/auth/login', '/auth/logout', '/auth/refresh']);`
- Helper `tryRefresh(): Promise<boolean>`:
  - If `refreshInFlight` is non-null, return it.
  - Otherwise start `fetch('/api/v1/auth/refresh', { method: 'POST', credentials: 'same-origin' })`, resolve `true` on `response.ok` else `false`, and clear `refreshInFlight = null` in `finally`.
- In `request<T>(method, path, body, allowRetry = true)`:
  - If `response.status === 401 && allowRetry && !SKIP_REFRESH_PATHS.has(path)`:
    - `const refreshed = await tryRefresh();`
    - If `refreshed`, return `request<T>(method, path, body, false)`.
  - Otherwise proceed with normal JSON parsing / throwing `ApiError`.
- Why this works smoothly with concurrent requests & `SessionProvider`:
  - If a returning user opens `/notes` after 3 hours, `api.me()` and `api.myNotes()` (if cached session existed) both hit `401`, both await the single `tryRefresh()` call (avoiding the rotation race condition), and once the new `access_token` cookie is set, both retry once and succeed.
  - When an anonymous visitor loads `/`, `api.me()` hits `401`, `tryRefresh()` gets `401` (no cookie), returns `false`, and `SessionProvider` catches the `401` and resolves to `null`. (Note: one extra `POST /auth/refresh` on anonymous boot, which is tiny and completely standard when `HttpOnly` cookies cannot be inspected by JS.)

### 6. Acceptance Suite Helpers

- `acceptance-tests/support/database.js`: add `refresh_tokens` to `truncateAll()`.
- `acceptance-tests/support/world.js`: verify `storeCookies` / `cookieHeader` stores both `access_token` and `refresh_token` and removes either when expired (`Expires=Thu, 01 Jan 1970`). Existing `storeCookies` already handles multiple `Set-Cookie` headers and ignores `Path`, which works cleanly for API scenarios (and note we can verify `Path=/api/v1/auth` and `HttpOnly` directly on the `Set-Cookie` header if desired).
- `acceptance-tests/support/browser-session.js`: add a helper `signInBrowserWithRefresh(world, person)` that injects both `access_token` (`url: WEB_BASE_URL`) and `refresh_token` (`url: `${WEB_BASE_URL}/api/v1/auth`` or `path: '/api/v1/auth'`) from `world.jarFor(person)` (or signs in via the form) so browser scenarios can drop `access_token` alone and test silent refresh.

## Risks / Trade-offs

- **Extra 401 on anonymous cold page load**: Because JS cannot see whether an `HttpOnly` `refresh_token` cookie exists, `SessionProvider`'s `api.me()` `401` triggers one `POST /api/v1/auth/refresh` `401` for signed-out visitors. This is normal for the dual-`HttpOnly`-cookie pattern and costs ~1ms.
- **No token-family reuse cascade**: If an attacker stole a refresh token, used it first, and the legitimate user later presented the old token, the legitimate user's request fails (`401`) rather than revoking the attacker's newly minted token. Acceptable for the requested "simple implementation"; can be upgraded later by adding a `familyId` column without breaking any API contract.
- **Unexpired row accumulation**: Expired `refresh_tokens` rows remain in PostgreSQL until purged. Trivial to add a periodic `DELETE FROM refresh_tokens WHERE expires_at < now()` later if needed.
- **Two parallel browser tabs refreshing at the exact same millisecond**: The atomic `updateMany` ensures only one tab's rotation succeeds; the other tab receives `401` and gets signed out. In practice rare because single-tab requests are coalesced by `refreshInFlight` and access tokens last 2 hours.

## Open Questions

None — assumptions (DB-backed SHA-256 hashed rotating token, sliding 30-day window, simple single-use rejection without family cascades) are recorded explicitly above and in `proposal.md` for user review before apply.
