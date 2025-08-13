import app from './app.js';
import { sequelize } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import './models/index.js';

(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync(); // en prod: usar migraciones
    app.listen(env.port, () => logger.info(`API on :${env.port}`));
  } catch (err) {
    logger.error('DB connection failed', err);
    process.exit(1);
  }
})();