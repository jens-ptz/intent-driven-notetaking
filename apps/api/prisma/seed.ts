import { CategoryGroup, PrismaClient, Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { deriveCategorySlug } from '../src/categories/category-slug';

/**
 * Guarantees the hans.admin administrator exists (platform-foundation).
 *
 * Idempotent by contract: running this against a database that already holds
 * the account must not create a second one and must not alter the existing one.
 * That second half matters - re-seeding must not silently reset a password an
 * operator changed.
 *
 * The default password is for LOCAL DEVELOPMENT ONLY. See the risk recorded in
 * the change design: this platform must not be exposed to anyone until
 * SEED_ADMIN_PASSWORD is set to something else.
 */
export const SEED_ADMIN_USER_NAME = 'hans.admin';
export const SEED_ADMIN_EMAIL = 'hans.admin@example.com';

export const SEED_PHILOSOPHY_CATEGORIES: ReadonlyArray<{
  name: string;
  description: string;
  group: CategoryGroup;
  sortOrder: number;
}> = [
  // Main historical periods of Western philosophy (6, chronological)
  {
    name: 'Ancient Philosophy',
    description: 'Pre-Socratics, Plato, Aristotle, and Hellenistic schools through late antiquity',
    group: CategoryGroup.PERIODS,
    sortOrder: 1,
  },
  {
    name: 'Medieval Philosophy',
    description: 'Scholasticism and Christian, Islamic, and Jewish medieval thought',
    group: CategoryGroup.PERIODS,
    sortOrder: 2,
  },
  {
    name: 'Renaissance Philosophy',
    description: 'Humanism, natural philosophy, and the transition from scholasticism to modernity',
    group: CategoryGroup.PERIODS,
    sortOrder: 3,
  },
  {
    name: 'Early Modern Philosophy',
    description: 'Rationalism, empiricism, and Enlightenment thought from Descartes to Kant',
    group: CategoryGroup.PERIODS,
    sortOrder: 4,
  },
  {
    name: '19th-Century Philosophy',
    description: 'German idealism, utilitarianism, Marxism, existential precursors, and pragmatism',
    group: CategoryGroup.PERIODS,
    sortOrder: 5,
  },
  {
    name: 'Contemporary Philosophy',
    description: '20th- and 21st-century analytic, continental, and applied philosophical traditions',
    group: CategoryGroup.PERIODS,
    sortOrder: 6,
  },

  // Main branches of contemporary philosophy (10, Subjects)
  {
    name: 'Metaphysics',
    description: 'Being, reality, causation, time, identity, and modality',
    group: CategoryGroup.SUBJECTS,
    sortOrder: 0,
  },
  {
    name: 'Epistemology',
    description: 'Knowledge, justification, belief, skepticism, and truth',
    group: CategoryGroup.SUBJECTS,
    sortOrder: 0,
  },
  {
    name: 'Ethics',
    description: 'Metaethics, normative ethical theories, and applied moral questions',
    group: CategoryGroup.SUBJECTS,
    sortOrder: 0,
  },
  {
    name: 'Logic',
    description: 'Formal and informal reasoning, validity, proof, and foundations of logic',
    group: CategoryGroup.SUBJECTS,
    sortOrder: 0,
  },
  {
    name: 'Political Philosophy',
    description: 'Justice, legitimacy, rights, liberty, democracy, and the state',
    group: CategoryGroup.SUBJECTS,
    sortOrder: 0,
  },
  {
    name: 'Aesthetics',
    description: 'Art, beauty, taste, and aesthetic experience',
    group: CategoryGroup.SUBJECTS,
    sortOrder: 0,
  },
  {
    name: 'Philosophy of Mind',
    description: 'Consciousness, intentionality, mental causation, and the mind-body problem',
    group: CategoryGroup.SUBJECTS,
    sortOrder: 0,
  },
  {
    name: 'Philosophy of Language',
    description: 'Meaning, reference, truth, speech acts, and linguistic structure',
    group: CategoryGroup.SUBJECTS,
    sortOrder: 0,
  },
  {
    name: 'Philosophy of Science',
    description: 'Scientific method, explanation, realism, and foundations of the sciences',
    group: CategoryGroup.SUBJECTS,
    sortOrder: 0,
  },
  {
    name: 'Philosophy of Religion',
    description: 'Theism, atheism, religious experience, faith, and the problem of evil',
    group: CategoryGroup.SUBJECTS,
    sortOrder: 0,
  },

  // Non-Western philosophies (6, Regions)
  {
    name: 'Indian Philosophy',
    description: 'Orthodox Hindu darsanas, Buddhism, Jainism, and classical Indian traditions',
    group: CategoryGroup.REGIONS,
    sortOrder: 0,
  },
  {
    name: 'Chinese Philosophy',
    description: 'Confucianism, Daoism, Mohism, Legalism, and Neo-Confucianism',
    group: CategoryGroup.REGIONS,
    sortOrder: 0,
  },
  {
    name: 'Buddhist Philosophy',
    description: 'Theravada, Mahayana, Madhyamaka, Yogacara, and Zen philosophical thought',
    group: CategoryGroup.REGIONS,
    sortOrder: 0,
  },
  {
    name: 'Islamic Philosophy',
    description: 'Falsafa, Kalam, Avicenna, Averroes, Illuminationism, and Sufi metaphysics',
    group: CategoryGroup.REGIONS,
    sortOrder: 0,
  },
  {
    name: 'Japanese Philosophy',
    description: 'Zen thought, Shinto philosophy, and the Kyoto School',
    group: CategoryGroup.REGIONS,
    sortOrder: 0,
  },
  {
    name: 'African Philosophy',
    description: 'Ubuntu, sage philosophy, ethnophilosophy, and postcolonial African thought',
    group: CategoryGroup.REGIONS,
    sortOrder: 0,
  },
];

const prisma = new PrismaClient();

export async function seedAdministrator(client: PrismaClient = prisma): Promise<void> {
  const existing = await client.user.findFirst({
    where: { userName: SEED_ADMIN_USER_NAME, deletedAt: null },
  });

  if (existing) {
    return;
  }

  const password = process.env.SEED_ADMIN_PASSWORD ?? 'p@assw0rt';

  await client.user.create({
    data: {
      firstName: 'Hans',
      lastName: 'Admin',
      email: SEED_ADMIN_EMAIL,
      userName: SEED_ADMIN_USER_NAME,
      passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
      roles: [Role.USER, Role.ADMIN],
    },
  });
}

/**
 * Guarantees the 22 curated philosophy categories exist after initializing an
 * empty categories table (platform-foundation).
 *
 * Checking total row count (live and soft-deleted) makes re-seeding idempotent:
 * it never duplicates categories, never overwrites administrator edits or
 * renames, and never resurrects a category an administrator soft-deleted.
 */
export async function seedCategories(client: PrismaClient = prisma): Promise<void> {
  const existingCount = await client.category.count();
  if (existingCount > 0) {
    return;
  }

  await client.category.createMany({
    data: SEED_PHILOSOPHY_CATEGORIES.map(({ name, description, group, sortOrder }) => ({
      name,
      slug: deriveCategorySlug(name),
      description,
      group,
      sortOrder,
    })),
  });
}

export const SEED_NOTE_TYPES: ReadonlyArray<{
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}> = [
  { name: 'Standard', slug: 'standard', description: 'General markdown note', sortOrder: 1 },
  { name: 'Person', slug: 'person', description: 'Thinker, author, or historical figure', sortOrder: 2 },
  { name: 'Concept', slug: 'concept', description: 'Philosophical or technical concept', sortOrder: 3 },
  { name: 'Quote', slug: 'quote', description: 'Short attributed quotation', sortOrder: 4 },
  { name: 'Extract', slug: 'extract', description: 'Longer passage or excerpt from a source', sortOrder: 5 },
  { name: 'Image', slug: 'image', description: 'Visual illustration or photograph note', sortOrder: 6 },
  { name: 'Video', slug: 'video', description: 'Video reference or embedded media note', sortOrder: 7 },
  { name: 'Audio', slug: 'audio', description: 'Audio recording, lecture, or podcast note', sortOrder: 8 },
  { name: 'Code', slug: 'code', description: 'Code snippet or technical implementation note', sortOrder: 9 },
  { name: 'Web Bookmark', slug: 'web-bookmark', description: 'Annotated link to a web resource', sortOrder: 10 },
  { name: 'Chart', slug: 'chart', description: 'Data chart or quantitative visual note', sortOrder: 11 },
  { name: 'Equation', slug: 'equation', description: 'Mathematical or logical formula note', sortOrder: 12 },
  { name: 'Diagram', slug: 'diagram', description: 'Structured schematic or conceptual diagram', sortOrder: 13 },
];

export async function seedNoteTypes(client: PrismaClient = prisma): Promise<void> {
  const existingCount = await client.noteType.count();
  if (existingCount === 0) {
    await client.noteType.createMany({ data: [...SEED_NOTE_TYPES] });
    return;
  }

  // Always guarantee the built-in 'standard' default exists for note creation,
  // without duplicating or resurrecting other deleted unused note types.
  const hasStandard = await client.noteType.findFirst({
    where: { slug: 'standard', deletedAt: null },
  });
  if (!hasStandard) {
    const standard = SEED_NOTE_TYPES[0];
    if (standard) {
      await client.noteType.create({ data: { ...standard } });
    }
  }
}

async function main(): Promise<void> {
  await seedAdministrator();
  await seedCategories();
  await seedNoteTypes();
}

if (require.main === module) {
  main()
    .then(async () => {
      await prisma.$disconnect();
    })
    .catch(async (error: unknown) => {
      console.error(error);
      await prisma.$disconnect();
      process.exit(1);
    });
}
