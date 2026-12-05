import { env } from './env.js';

export function getDatabaseConfig() {
  const configured = Boolean(env.DATABASE_URL);
  return {
    configured,
    dialect: 'postgres',
    dialectOptions: configured && env.DB_SSL === 'true'
      ? { ssl: { require: true, rejectUnauthorized: false } }
      : {},
  };
}

export async function testDatabaseConnection(sequelize) {
  if (!env.DATABASE_URL) return { status: 'disconnected', configured: false, connected: false };
  try {
    await sequelize.authenticate();
    return { status: 'connected', configured: true, connected: true };
  } catch (error) {
    return { status: 'error', configured: true, connected: false, error: error.message };
  }
}
