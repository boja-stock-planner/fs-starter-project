import { loadConfig } from './config.js';
import { createPool } from './shared/db.js';
import { createApp } from './app.js';
import { createMlClient } from './shared/mlClient/createMlClient.js';

const config = loadConfig();
const db = createPool(config.databaseUrl);
const server = createApp({ config, db, mlClient: createMlClient(config) }).listen(config.port);

function shutdown() {
  server.close(async () => {
    await db.end();
    process.exit(0);
  });
}

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
