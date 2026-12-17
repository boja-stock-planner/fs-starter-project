import { loadConfig } from './config.js';
import { createPool } from './shared/db.js';
import { createApp } from './app.js';

const config = loadConfig();
const db = createPool(config.databaseUrl);
createApp({ config, db }).listen(config.port);
