import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Category, CategoryGroup as PrismaCategoryGroup, Prisma } from '@prisma/client';
import {
  CATEGORY_GROUPS,
  ERROR_CODES,
  type CategoryGroup,
  type CategoryList,
  type CategoryView,
} from '@notes/shared';
import {
  InvalidCategoryError,
  normalizeCategoryDescription,
  normalizeCategoryName,
} from './category-slug';
import { CategoriesRepository } from './categories.repository';
import type { CreateCategoryDto, UpdateCategoryDto } from './dto';

function parseCategoryGroup(raw: string | undefined): PrismaCategoryGroup {
  if (raw === undefined) {
    return PrismaCategoryGroup.SUBJECTS;
  }
  if ((CATEGORY_GROUPS as readonly string[]).includes(raw)) {
    return raw as PrismaCategoryGroup;
  }
  throw new InvalidCategoryError(`"${raw}" is not a valid category group`);
}

export function toCategoryView(
  category: Category & { noteCount?: number },
): CategoryView {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    group: category.group as CategoryGroup,
    sortOrder: category.sortOrder,
    ...(category.noteCount === undefined ? {} : { noteCount: category.noteCount }),
  };
}

@Injectable()
export class CategoriesService {
  constructor(private readonly categories: CategoriesRepository) {}

  async listLive(): Promise<CategoryList> {
    const rows = await this.categories.listLive();
    return { items: rows.map(toCategoryView) };
  }

  async listPublicIndex(): Promise<CategoryList> {
    const rows = await this.categories.listLiveWithPublicCounts();
    return { items: rows.map(toCategoryView) };
  }

  async requireLiveBySlug(slug: string): Promise<Category> {
    const row = await this.categories.findLiveBySlug(slug);
    if (!row) {
      throw new NotFoundException('That category does not exist');
    }
    return row;
  }

  async create(dto: CreateCategoryDto): Promise<CategoryView> {
    let normalized: { name: string; slug: string };
    let description: string | null;
    let group: PrismaCategoryGroup;
    const sortOrder = dto.sortOrder ?? 0;
    try {
      normalized = normalizeCategoryName(dto.name);
      description = normalizeCategoryDescription(dto.description);
      group = parseCategoryGroup(dto.group);
    } catch (error) {
      if (error instanceof InvalidCategoryError) {
        throw new BadRequestException({
          statusCode: 400,
          code: ERROR_CODES.INVALID_CATEGORY,
          message: error.message,
        });
      }
      throw error;
    }

    const duplicate = await this.categories.findLiveBySlug(normalized.slug);
    if (duplicate) {
      throw new ConflictException({
        statusCode: 409,
        code: ERROR_CODES.CATEGORY_TAKEN,
        message: `A category with slug "${normalized.slug}" already exists`,
      });
    }

    try {
      return toCategoryView(
        await this.categories.create({
          name: normalized.name,
          slug: normalized.slug,
          description,
          group,
          sortOrder,
        }),
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          statusCode: 409,
          code: ERROR_CODES.CATEGORY_TAKEN,
          message: `A category with slug "${normalized.slug}" already exists`,
        });
      }
      throw error;
    }
  }

  async update(id: number, dto: UpdateCategoryDto): Promise<CategoryView> {
    const existing = await this.categories.findLiveById(id);
    if (!existing) {
      throw new NotFoundException('That category does not exist');
    }

    const patch: Prisma.CategoryUpdateInput = {};
    try {
      if (dto.name !== undefined) {
        const { name, slug } = normalizeCategoryName(dto.name);
        const duplicate = await this.categories.findLiveBySlug(slug);
        if (duplicate && duplicate.id !== id) {
          throw new ConflictException({
            statusCode: 409,
            code: ERROR_CODES.CATEGORY_TAKEN,
            message: `A category with slug "${slug}" already exists`,
          });
        }
        patch.name = name;
        patch.slug = slug;
      }
      if (dto.description !== undefined) {
        patch.description = normalizeCategoryDescription(dto.description);
      }
      if (dto.group !== undefined) {
        patch.group = parseCategoryGroup(dto.group);
      }
      if (dto.sortOrder !== undefined) {
        patch.sortOrder = dto.sortOrder;
      }
    } catch (error) {
      if (error instanceof InvalidCategoryError) {
        throw new BadRequestException({
          statusCode: 400,
          code: ERROR_CODES.INVALID_CATEGORY,
          message: error.message,
        });
      }
      throw error;
    }

    try {
      return toCategoryView(await this.categories.update(id, patch));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          statusCode: 409,
          code: ERROR_CODES.CATEGORY_TAKEN,
          message: 'A category with that slug already exists',
        });
      }
      throw error;
    }
  }

  async remove(id: number): Promise<void> {
    const existing = await this.categories.findLiveById(id);
    if (!existing) {
      throw new NotFoundException('That category does not exist');
    }
    await this.categories.softDelete(id);
  }

  /**
   * Validates that every supplied id refers to a live category and returns a
   * deduplicated id list. Throws 400 INVALID_CATEGORY if any id is unknown or
   * soft-deleted, because non-admins cannot create categories.
   */
  async resolveLiveIds(rawIds: readonly number[] | undefined): Promise<number[] | undefined> {
    if (rawIds === undefined) {
      return undefined;
    }
    const unique = [...new Set(rawIds)];
    if (unique.length === 0) {
      return [];
    }
    const live = await this.categories.findLiveByIds(unique);
    if (live.length !== unique.length) {
      throw new BadRequestException({
        statusCode: 400,
        code: ERROR_CODES.INVALID_CATEGORY,
        message: 'One or more categories do not exist',
      });
    }
    return unique;
  }
}
