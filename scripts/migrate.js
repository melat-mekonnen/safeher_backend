import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { env } from '../src/config/env.js';
import { sequelize } from '../src/database/sequelize.js';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.resolve(scriptDir, '../src/database/migrations');
const TRACKING_TABLE = 'schema_migrations';

async function ensureTrackingTable() {
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS ${TRACKING_TABLE} (
      name VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);
}

async function appliedMigrations() {
  const [rows] = await sequelize.query(`SELECT name FROM ${TRACKING_TABLE} ORDER BY name`);
  return new Set(rows.map((row) => row.name));
}

async function listMigrationFiles() {
  return fs.readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.js'))
    .sort();
}

async function main() {
  if (!env.DATABASE_URL) {
    console.error('Migration blocked: DATABASE_URL is not configured.');
    process.exit(1);
  }

  const statusOnly = process.argv.includes('--status');
  await sequelize.authenticate();
  await ensureTrackingTable();

  const files = await listMigrationFiles();
  const applied = await appliedMigrations();

  if (statusOnly) {
    for (const file of files) {
      console.log(`${applied.has(file) ? 'applied' : 'pending'}  ${file}`);
    }
    await sequelize.close();
    return;
  }

  let ran = 0;
  for (const file of files) {
    if (applied.has(file)) continue;
    const migration = await import(pathToFileURL(path.join(migrationsDir, file)).href);
    console.log(`Applying migration: ${file}`);
    await migration.up({ sequelize, queryInterface: sequelize.getQueryInterface() });
    await sequelize.query(`INSERT INTO ${TRACKING_TABLE} (name) VALUES ($1)`, { bind: [file] });
    ran += 1;
    console.log(`Applied migration: ${file}`);
  }

  console.log(ran === 0 ? 'No pending migrations.' : `Applied ${ran} migration(s).`);
  await sequelize.close();
}

main().catch(async (error) => {
  console.error(`Migration failed: ${error.message}`);
  try { await sequelize.close(); } catch { /* ignore */ }
  process.exit(1);
});
