import { After, AfterAll, Before, BeforeAll, BeforeStep, setDefaultTimeout } from '@cucumber/cucumber';
import { REPO_ROOT } from './config.js';
import { closeBrowser, closeScenarioBrowser } from './browser.js';
import {
  captureAdminPasswordHash,
  closeDatabase,
  ensureDatabase,
  migrate,
  resetToSeededState,
  startDatabase,
} from './database.js';
import { exec, flushStaleApiConnections, startApi, startWeb, stopAll } from './processes.js';
import { resetYouTubeStub, startYouTubeStub, stopYouTubeStub } from './youtube-stub.js';

// Booting the database, building the API and launching a browser all happen
// inside the suite, so one command runs everything from nothing.
setDefaultTimeout(30_000);

BeforeAll({ timeout: 300_000 }, async () => {
  await exec('docker', ['compose', 'up', '-d', 'db'], { cwd: REPO_ROOT });
  await waitForPostgres();
  await ensureDatabase();
  await migrate();
  await exec('npx', ['nest', 'build'], { cwd: `${REPO_ROOT}/apps/api` });
  await captureAdminPasswordHash();
  await startYouTubeStub();
  await startApi();
  await startWeb();
});

async function waitForPostgres() {
  const deadline = Date.now() + 60_000;
  let lastError = 'not attempted';
  while (Date.now() < deadline) {
    try {
      await exec('docker', ['exec', 'notes-db', 'pg_isready', '-U', 'notes'], { cwd: REPO_ROOT });
      return;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error(`PostgreSQL never became ready: ${lastError}`);
}

// Every scenario starts from an empty database plus the guaranteed
// administrator, so scenarios are order-independent and none inherits another's
// leftovers.
Before(async function ({ pickle }) {
  // A handful of steps ("Priya signs out", "she is signed in") mean one thing
  // over HTTP and another in a browser. The feature path is what distinguishes
  // them, exactly as the cucumber profiles do.
  this.isWeb = pickle.uri.includes('web-client');
  await resetToSeededState();
  resetYouTubeStub();
});

// Whether the running step is a precondition ("Context"), an action or an
// outcome. A sentence such as "the note type X has the template Y" sets the
// state up under Given and asserts it under Then; one step definition serves
// both and reads this to know which.
BeforeStep(function ({ pickleStep }) {
  this.stepType = pickleStep.type;
});

After(async function () {
  // A scenario that took the database away puts it back, so the next
  // scenario's reset finds something to reset.
  if (this.databaseStopped) {
    await startDatabase();
    await flushStaleApiConnections();
    this.databaseStopped = false;
  }
  await closeScenarioBrowser(this);
});

AfterAll(async () => {
  await closeBrowser();
  await stopAll();
  await stopYouTubeStub();
  await closeDatabase();
});
