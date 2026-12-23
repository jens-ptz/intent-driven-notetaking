import pg from 'pg';
import {
  API_DIR,
  REPO_ROOT,
  DATABASE_URL,
  DB_NAME,
  MAINTENANCE_URL,
  SEED_ADMIN_EMAIL,
  SEED_ADMIN_PASSWORD,
  SEED_ADMIN_USER_NAME,
  apiEnv,
} from './config.js';
import { exec } from './processes.js';

const { Client, Pool } = pg;

let pool;
/**
 * The seed administrator's password hash, computed once for the whole run.
 *
 * Per-scenario reset inserts this row with plain SQL because hashing with
 * argon2 93 times would dominate the suite's runtime. The real seed script is
 * still exercised for real by the platform-foundation scenarios, which invoke
 * it as their "the platform is initialized" step.
 */
let adminPasswordHash;

export function db() {
  if (!pool) {
    pool = new Pool({ connectionString: DATABASE_URL });
  }
  return pool;
}

/** Creates the dedicated test database if it is not there yet. */
export async function ensureDatabase() {
  const client = new Client({ connectionString: MAINTENANCE_URL });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      DB_NAME,
    ]);
    if (rowCount === 0) {
      await client.query(`CREATE DATABASE "${DB_NAME}"`);
    }
  } finally {
    await client.end();
  }
}

export async function migrate() {
  await exec('npx', ['prisma', 'migrate', 'deploy'], {
    cwd: API_DIR,
    env: { ...apiEnv(), DATABASE_URL },
  });
}

/** Runs the application's real seed script against the test database. */
export async function runRealSeed() {
  await exec('npx', ['tsx', 'prisma/seed.ts'], {
    cwd: API_DIR,
    env: { ...apiEnv(), DATABASE_URL },
  });
}

export async function captureAdminPasswordHash() {
  await runRealSeed();
  const { rows } = await db().query('SELECT password_hash FROM users WHERE user_name = $1', [
    SEED_ADMIN_USER_NAME,
  ]);
  adminPasswordHash = rows[0].password_hash;
}

export async function truncateAll() {
  const sql =
    'TRUNCATE TABLE refresh_tokens, video_previews, note_assets, asset_blobs, assets, note_access, note_categories, note_tags, notes, categories, note_type_templates, note_types, tags, users RESTART IDENTITY CASCADE';
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      await db().query(sql);
      return;
    } catch (error) {
      if (error && error.code === '40P01' && attempt < 5) {
        await new Promise((resolve) => setTimeout(resolve, 50 * attempt));
        continue;
      }
      throw error;
    }
  }
}

export async function insertSeedNoteTypes() {
  await db().query(
    `INSERT INTO note_types (name, slug, description, sort_order, created_at, updated_at)
     VALUES
       ('Standard', 'standard', 'General markdown note', 1, now(), now()),
       ('Person', 'person', 'Thinker, author, or historical figure', 2, now(), now()),
       ('Concept', 'concept', 'Philosophical or technical concept', 3, now(), now()),
       ('Quote', 'quote', 'Short attributed quotation', 4, now(), now()),
       ('Extract', 'extract', 'Longer passage or excerpt from a source', 5, now(), now()),
       ('Image', 'image', 'Visual illustration or photograph note', 6, now(), now()),
       ('Video', 'video', 'Video reference or embedded media note', 7, now(), now()),
       ('Audio', 'audio', 'Audio recording, lecture, or podcast note', 8, now(), now()),
       ('Code', 'code', 'Code snippet or technical implementation note', 9, now(), now()),
       ('Web Bookmark', 'web-bookmark', 'Annotated link to a web resource', 10, now(), now()),
       ('Chart', 'chart', 'Data chart or quantitative visual note', 11, now(), now()),
       ('Equation', 'equation', 'Mathematical or logical formula note', 12, now(), now()),
       ('Diagram', 'diagram', 'Structured schematic or conceptual diagram', 13, now(), now())`,
  );
}

export async function insertSeedAdministrator() {
  await db().query(
    `INSERT INTO users (first_name, last_name, email, user_name, password_hash, roles, created_at, updated_at)
     VALUES ('Hans', 'Admin', $1, $2, $3, ARRAY['USER','ADMIN']::"Role"[], now(), now())`,
    [SEED_ADMIN_EMAIL, SEED_ADMIN_USER_NAME, adminPasswordHash],
  );
}

/** The state every scenario starts from: empty, plus the guaranteed administrator & built-in note types. */
export async function resetToSeededState() {
  await truncateAll();
  await insertSeedAdministrator();
  await insertSeedNoteTypes();
}

export const seedAdminPassword = SEED_ADMIN_PASSWORD;

export async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}

/** Stops the database container so the unhealthy health check can be observed. */
export async function stopDatabase() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
  await exec('docker', ['compose', 'stop', 'db'], { cwd: REPO_ROOT });
}

export async function startDatabase() {
  await exec('docker', ['compose', 'start', 'db'], { cwd: REPO_ROOT });
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    try {
      await exec('docker', ['exec', 'notes-db', 'pg_isready', '-U', 'notes'], { cwd: REPO_ROOT });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error('The database never came back after being stopped');
}
