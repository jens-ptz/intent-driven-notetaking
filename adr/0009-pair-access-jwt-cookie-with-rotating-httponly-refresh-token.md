# 0009 Pair the access JWT cookie with a rotating httpOnly refresh token

Status: accepted, supersedes ADR-0002
Date: 2026-12-18
Supersedes: ADR-0002

## Context

ADR-0002 chose a single one-hour `HttpOnly`, `SameSite=Lax` JWT cookie (`access_token`) with no refresh token so page scripts could never steal a session and the client needed no refresh machinery. In practice, signing users out mid-session every hour with no renewal interrupts active writing and forces repeated sign-ins across browser restarts. ADR-0002 explicitly anticipated being superseded when longer-lived sessions mattered.

Because the platform renders user-authored markdown, keeping all session credentials inaccessible to JavaScript (`HttpOnly`) remains essential. ADR-0003 already revalidates the owning account against PostgreSQL on every protected request, so raising the access token lifetime from 1 hour to 2 hours does not delay bans or account deletions.

## Considered Options

- Keep a single `HttpOnly` JWT cookie and simply increase its expiry to 30 days.
- Pair a 2-hour `HttpOnly` JWT `access_token` cookie with a stateless 30-day JWT `refresh_token` cookie (no database table).
- Pair a 2-hour `HttpOnly` JWT `access_token` cookie with a 30-day opaque, SHA-256-hashed, rotating `refresh_token` stored in PostgreSQL and carried in an `HttpOnly` cookie scoped to `/api/v1/auth`.

## Decision

Chosen option: pair a **2-hour `HttpOnly` JWT `access_token` cookie** (`path: '/'`, default `JWT_EXPIRES_IN=2h`) with a **30-day opaque, rotating `refresh_token` cookie** (`HttpOnly`, `SameSite=Lax`, `path: '/api/v1/auth'`, default `REFRESH_TOKEN_TTL_DAYS=30`), storing only its SHA-256 digest in a `refresh_tokens` PostgreSQL table.

- On `POST /api/v1/auth/refresh` (protected by `OriginGuard` CSRF validation), the server verifies the token is neither revoked nor expired, revalidates the owning account is live and not banned (ADR-0003), atomically marks the old row revoked, inserts a fresh 30-day token (sliding window), and returns both new cookies.
- On `POST /api/v1/auth/logout`, the presented refresh token is revoked in the database and both cookies are cleared. Banning or deleting an account revokes all live refresh tokens for that account.
- The SPA client (`apps/web/src/api/client.ts`) deduplicates concurrent `401` responses into a single in-flight refresh request and retries each failed request once.
- A single 30-day JWT and a stateless refresh JWT were rejected because neither allows server-side revocation of a copied cookie on sign-out. Full token-family reuse-detection cascades are deferred to keep the initial design simple.

## Consequences

- Good, because neither the access token nor the refresh token is readable by page scripts (preserving ADR-0002's XSS protection).
- Good, because users stay signed in seamlessly across 2-hour access-token expiries and browser restarts while active.
- Good, because signing out immediately invalidates the refresh token server-side, and a read-only database leak cannot yield raw refresh tokens.
- Good, because scoping `refresh_token` to `path: '/api/v1/auth'` avoids sending the 30-day credential on routine API requests.
- Good, because ADR-0003 still guarantees bans and account deletions take effect on the very next request or refresh.
- Bad, because authentication now owns a `refresh_tokens` database table, a Prisma migration, a `/auth/refresh` endpoint, and single-flight retry logic in the web API client.
- Bad, because an anonymous cold load triggers one extra `401` request to `/auth/refresh` since JavaScript cannot inspect whether an `HttpOnly` refresh cookie is present.
