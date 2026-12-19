import type { CookieOptions, Response } from 'express';
import type { AppConfig } from '../config/env';

export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';
export const REFRESH_TOKEN_COOKIE_PATH = '/api/v1/auth';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const DURATION_UNIT_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: MS_PER_DAY,
};

function parseDurationMs(expr: string): number | undefined {
  const match = /^(\d+)\s*([smhd])?$/i.exec(expr.trim());
  if (!match) {
    return undefined;
  }
  const amount = Number(match[1]);
  const unit = (match[2] ?? 's').toLowerCase();
  const multiplier = DURATION_UNIT_MS[unit];
  if (!Number.isFinite(amount) || amount <= 0 || !multiplier) {
    return undefined;
  }
  return amount * multiplier;
}

function baseOptions(config: AppConfig, path: string): CookieOptions {
  return {
    httpOnly: true,
    // Lax already withholds cookies from cross-site non-GET requests, and no
    // state change hides behind a GET (ADR-0009).
    sameSite: 'lax',
    secure: config.cookieSecure,
    path,
  };
}

export function setAccessTokenCookie(response: Response, config: AppConfig, token: string): void {
  const maxAge = parseDurationMs(config.jwtExpiresIn);
  response.cookie(ACCESS_TOKEN_COOKIE, token, {
    ...baseOptions(config, '/'),
    ...(maxAge === undefined ? {} : { maxAge }),
  });
}

export function clearAccessTokenCookie(response: Response, config: AppConfig): void {
  response.clearCookie(ACCESS_TOKEN_COOKIE, baseOptions(config, '/'));
}

export function setRefreshTokenCookie(response: Response, config: AppConfig, token: string): void {
  response.cookie(REFRESH_TOKEN_COOKIE, token, {
    ...baseOptions(config, REFRESH_TOKEN_COOKIE_PATH),
    maxAge: config.refreshTokenTtlDays * MS_PER_DAY,
  });
}

export function clearRefreshTokenCookie(response: Response, config: AppConfig): void {
  response.clearCookie(REFRESH_TOKEN_COOKIE, baseOptions(config, REFRESH_TOKEN_COOKIE_PATH));
}
