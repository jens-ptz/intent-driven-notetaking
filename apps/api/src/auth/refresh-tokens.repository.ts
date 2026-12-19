import { Injectable } from '@nestjs/common';
import type { RefreshToken, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type RefreshTokenWithUser = RefreshToken & { user: User };

@Injectable()
export class RefreshTokensRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: { userId: number; tokenHash: string; expiresAt: Date }): Promise<RefreshToken> {
    return this.prisma.refreshToken.create({ data });
  }

  findByTokenHash(tokenHash: string): Promise<RefreshTokenWithUser | null> {
    return this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
  }

  /**
   * Atomically revokes an unrevoked refresh token and inserts its replacement.
   * Returns null if a concurrent request already consumed `existingId`.
   */
  rotate(
    existingId: number,
    replacement: { userId: number; tokenHash: string; expiresAt: Date },
    now: Date,
  ): Promise<RefreshToken | null> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.refreshToken.updateMany({
        where: { id: existingId, revokedAt: null },
        data: { revokedAt: now },
      });
      if (updated.count !== 1) {
        return null;
      }
      return tx.refreshToken.create({ data: replacement });
    });
  }

  async revokeByTokenHash(tokenHash: string, now = new Date()): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: now },
    });
  }

  async revokeAllForUser(userId: number, now = new Date()): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });
  }
}
