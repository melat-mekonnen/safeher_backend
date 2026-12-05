import { Sequelize } from 'sequelize';
import { env } from '../config/env.js';

export const databaseConfig = {
  configured: Boolean(env.DATABASE_URL),
  status: env.DATABASE_URL ? 'not-tested' : 'disconnected',
};

export const sequelize = env.DATABASE_URL
  ? new Sequelize(env.DATABASE_URL, {
      dialect: 'postgres',
      logging: false,
      dialectOptions: env.DB_SSL === 'true'
        ? { ssl: { require: true, rejectUnauthorized: false } }
        : {},
    })
  : new Sequelize({
      dialect: 'postgres',
      database: 'safeher_not_configured',
      username: 'safeher_not_configured',
      password: 'safeher_not_configured',
      host: '127.0.0.1',
      port: 5432,
      logging: false,
    });
