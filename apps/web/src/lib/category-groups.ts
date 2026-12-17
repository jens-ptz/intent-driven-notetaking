import type { CategoryGroup, CategoryView } from '@notes/shared';

export const CATEGORY_GROUPS: readonly CategoryGroup[] = ['SUBJECTS', 'REGIONS', 'PERIODS'];

export const CATEGORY_GROUP_LABELS: Record<CategoryGroup, string> = {
  SUBJECTS: 'Subjects',
  REGIONS: 'Regions',
  PERIODS: 'Periods',
};

export interface GroupedCategorySection<T> {
  group: CategoryGroup;
  label: string;
  items: T[];
}

/**
 * Buckets categories into Subjects -> Regions -> Periods, sorting each bucket
 * by sortOrder ascending then display name ascending, and omitting empty groups.
 */
export function groupCategories<
  T extends Pick<CategoryView, 'name' | 'group' | 'sortOrder'>,
>(categories: readonly T[]): GroupedCategorySection<T>[] {
  const buckets = new Map<CategoryGroup, T[]>(
    CATEGORY_GROUPS.map((group) => [group, []]),
  );

  for (const category of categories) {
    const bucket = buckets.get(category.group) ?? buckets.get('SUBJECTS');
    bucket?.push(category);
  }

  const sections: GroupedCategorySection<T>[] = [];
  for (const group of CATEGORY_GROUPS) {
    const items = buckets.get(group) ?? [];
    if (items.length === 0) {
      continue;
    }
    items.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
    sections.push({
      group,
      label: CATEGORY_GROUP_LABELS[group],
      items,
    });
  }
  return sections;
}
