import { Injectable } from '@nestjs/common';
import { Category, CategoryGroup, Prisma } from '@prisma/client';
import { publicNoteWhere } from '../notes/notes.repository';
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
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async listLiveWithPublicCounts(): Promise<Array<Category & { noteCount: number }>> {
    const visible = publicNoteWhere();
    const rows = await this.prisma.category.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { notes: { where: { note: visible } } } } },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return rows.map(({ _count, ...category }) => ({ ...category, noteCount: _count.notes }));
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

  create(data: {
    name: string;
    slug: string;
    description: string | null;
    group: CategoryGroup;
    sortOrder: number;
  }): Promise<Category> {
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
