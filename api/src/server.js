import { loadConfig } from './config.js';
import { createPool } from './shared/db.js';
import { createApp } from './app.js';
import { createMlClient } from './shared/mlClient/createMlClient.js';

const config = loadConfig();
const db = createPool(config.databaseUrl);
createApp({ config, db, mlClient: createMlClient(config) }).listen(config.port);
