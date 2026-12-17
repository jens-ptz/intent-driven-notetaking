import { PrismaClient, Role } from '@prisma/client';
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

export const SEED_PHILOSOPHY_CATEGORIES: ReadonlyArray<{ name: string; description: string }> = [
  // Main historical periods of Western philosophy (6)
  {
    name: 'Ancient Philosophy',
    description: 'Pre-Socratics, Plato, Aristotle, and Hellenistic schools through late antiquity',
  },
  {
    name: 'Medieval Philosophy',
    description: 'Scholasticism and Christian, Islamic, and Jewish medieval thought',
  },
  {
    name: 'Renaissance Philosophy',
    description: 'Humanism, natural philosophy, and the transition from scholasticism to modernity',
  },
  {
    name: 'Early Modern Philosophy',
    description: 'Rationalism, empiricism, and Enlightenment thought from Descartes to Kant',
  },
  {
    name: '19th-Century Philosophy',
    description: 'German idealism, utilitarianism, Marxism, existential precursors, and pragmatism',
  },
  {
    name: 'Contemporary Philosophy',
    description: '20th- and 21st-century analytic, continental, and applied philosophical traditions',
  },

  // Main branches of contemporary philosophy (10)
  {
    name: 'Metaphysics',
    description: 'Being, reality, causation, time, identity, and modality',
  },
  {
    name: 'Epistemology',
    description: 'Knowledge, justification, belief, skepticism, and truth',
  },
  {
    name: 'Ethics',
    description: 'Metaethics, normative ethical theories, and applied moral questions',
  },
  {
    name: 'Logic',
    description: 'Formal and informal reasoning, validity, proof, and foundations of logic',
  },
  {
    name: 'Political Philosophy',
    description: 'Justice, legitimacy, rights, liberty, democracy, and the state',
  },
  {
    name: 'Aesthetics',
    description: 'Art, beauty, taste, and aesthetic experience',
  },
  {
    name: 'Philosophy of Mind',
    description: 'Consciousness, intentionality, mental causation, and the mind-body problem',
  },
  {
    name: 'Philosophy of Language',
    description: 'Meaning, reference, truth, speech acts, and linguistic structure',
  },
  {
    name: 'Philosophy of Science',
    description: 'Scientific method, explanation, realism, and foundations of the sciences',
  },
  {
    name: 'Philosophy of Religion',
    description: 'Theism, atheism, religious experience, faith, and the problem of evil',
  },

  // Non-Western philosophies (6)
  {
    name: 'Indian Philosophy',
    description: 'Orthodox Hindu darsanas, Buddhism, Jainism, and classical Indian traditions',
  },
  {
    name: 'Chinese Philosophy',
    description: 'Confucianism, Daoism, Mohism, Legalism, and Neo-Confucianism',
  },
  {
    name: 'Buddhist Philosophy',
    description: 'Theravada, Mahayana, Madhyamaka, Yogacara, and Zen philosophical thought',
  },
  {
    name: 'Islamic Philosophy',
    description: 'Falsafa, Kalam, Avicenna, Averroes, Illuminationism, and Sufi metaphysics',
  },
  {
    name: 'Japanese Philosophy',
    description: 'Zen thought, Shinto philosophy, and the Kyoto School',
  },
  {
    name: 'African Philosophy',
    description: 'Ubuntu, sage philosophy, ethnophilosophy, and postcolonial African thought',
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
    data: SEED_PHILOSOPHY_CATEGORIES.map(({ name, description }) => ({
      name,
      slug: deriveCategorySlug(name),
      description,
    })),
  });
}

async function main(): Promise<void> {
  await seedAdministrator();
  await seedCategories();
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
