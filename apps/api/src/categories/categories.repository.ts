import { Injectable } from '@nestjs/common';
import { Category, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Every query states `deletedAt: null` itself (ADR-0004).
 */
@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  listLive(): Promise<Category[]> {
    return this.prisma.category.findMany({
      where: { deletedAt: null },
      orderBy: { name: 'asc' },
    });
  }

  findLiveById(id: number): Promise<Category | null> {
    return this.prisma.category.findFirst({
      where: { id, deletedAt: null },
    });
  }

  findLiveBySlug(slug: string): Promise<Category | null> {
    return this.prisma.category.findFirst({
      where: { slug, deletedAt: null },
    });
  }

  findLiveByIds(ids: readonly number[]): Promise<Category[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }
    return this.prisma.category.findMany({
      where: { id: { in: [...ids] }, deletedAt: null },
    });
  }

  create(data: { name: string; slug: string; description: string | null }): Promise<Category> {
    return this.prisma.category.create({ data });
  }

  update(id: number, data: Prisma.CategoryUpdateInput): Promise<Category> {
    return this.prisma.category.update({ where: { id }, data });
  }

  async softDelete(id: number): Promise<void> {
    await this.prisma.category.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
