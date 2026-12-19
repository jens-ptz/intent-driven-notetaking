import { createHash, randomBytes } from 'node:crypto';
import { ForbiddenException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { ERROR_CODES } from '@notes/shared';
import { APP_CONFIG, type AppConfig } from '../config/env';
import { UsersRepository } from '../users/users.repository';
import { RefreshTokensRepository } from './refresh-tokens.repository';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

/** Hashing lives here so registration and sign-in cannot drift apart. */
@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly jwt: JwtService,
    private readonly refreshTokens: RefreshTokensRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  hashPassword(password: string): Promise<string> {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  /**
   * Returns a signed access JWT and an opaque rotating refresh token, or throws.
   *
   * An unknown identifier and a wrong password produce the identical failure,
   * so sign-in cannot be used to discover which accounts exist. The dummy
   * verify on the unknown-identifier path keeps the timing comparable too.
   */
  async signIn(identifier: string, password: string): Promise<SessionTokens> {
    const account = await this.users.findLiveByIdentifier(identifier);

    if (!account) {
      await argon2.verify(
        '$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHRzb21lc2FsdA$5Xh8Y0zP8vY4hZ7Yq0kX0pYQ2vHqYQ4nR7wV8Y1lS0M',
        password,
      ).catch(() => false);
      throw this.invalidCredentials();
    }

    const correct = await argon2.verify(account.passwordHash, password).catch(() => false);
    if (!correct) {
      throw this.invalidCredentials();
    }

    // A banned account is refused distinctly: the person already knows the
    // account exists, and hiding the ban would just look like a broken password.
    if (account.bannedAt) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: ERROR_CODES.ACCOUNT_BANNED,
        message: 'This account is banned',
      });
    }

    const accessToken = await this.jwt.signAsync({ sub: account.id });
    const refreshToken = this.generateRefreshToken();
    const expiresAt = new Date(Date.now() + this.config.refreshTokenTtlDays * MS_PER_DAY);
    await this.refreshTokens.create({
      userId: account.id,
      tokenHash: this.hashRefreshToken(refreshToken),
      expiresAt,
    });

    return { accessToken, refreshToken };
  }

  /**
   * Validates a refresh token cookie, revalidates the owning account (ADR-0003),
   * rotates the refresh token atomically (ADR-0009), and returns fresh cookies.
   */
  async refresh(rawToken: string | undefined): Promise<SessionTokens> {
    if (!rawToken) {
      throw new UnauthorizedException('Authentication required');
    }

    const now = new Date();
    const existing = await this.refreshTokens.findByTokenHash(this.hashRefreshToken(rawToken));
    if (!existing || existing.expiresAt <= now) {
      throw new UnauthorizedException('Authentication required');
    }

    if (!existing.user || existing.user.deletedAt !== null) {
      await this.refreshTokens.revokeByTokenHash(existing.tokenHash, now);
      throw new UnauthorizedException('Authentication required');
    }

    if (existing.user.bannedAt !== null) {
      await this.refreshTokens.revokeAllForUser(existing.user.id, now);
      throw new ForbiddenException({
        statusCode: 403,
        code: ERROR_CODES.ACCOUNT_BANNED,
        message: 'This account is banned',
      });
    }

    if (existing.revokedAt !== null) {
      throw new UnauthorizedException('Authentication required');
    }

    const nextRefreshToken = this.generateRefreshToken();
    const nextExpiresAt = new Date(now.getTime() + this.config.refreshTokenTtlDays * MS_PER_DAY);
    const rotated = await this.refreshTokens.rotate(
      existing.id,
      {
        userId: existing.user.id,
        tokenHash: this.hashRefreshToken(nextRefreshToken),
        expiresAt: nextExpiresAt,
      },
      now,
    );
    if (!rotated) {
      throw new UnauthorizedException('Authentication required');
    }

    const accessToken = await this.jwt.signAsync({ sub: existing.user.id });
    return { accessToken, refreshToken: nextRefreshToken };
  }

  async revokeRefreshToken(rawToken: string | undefined): Promise<void> {
    if (!rawToken) {
      return;
    }
    await this.refreshTokens.revokeByTokenHash(this.hashRefreshToken(rawToken));
  }

  private generateRefreshToken(): string {
    return randomBytes(32).toString('base64url');
  }

  private hashRefreshToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  private invalidCredentials(): UnauthorizedException {
    return new UnauthorizedException({
      statusCode: 401,
      code: ERROR_CODES.INVALID_CREDENTIALS,
      message: 'Invalid credentials',
    });
  }
}
