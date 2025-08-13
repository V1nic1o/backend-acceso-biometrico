import { Sequelize } from 'sequelize';
import { env } from './env.js';

export const sequelize = new Sequelize(env.databaseUrl, {
  dialect: 'postgres',
  logging: false,
  dialectOptions: {
    // Neon requiere SSL
    ssl: { require: true, rejectUnauthorized: false }
  }
});