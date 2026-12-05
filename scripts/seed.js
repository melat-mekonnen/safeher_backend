import { env } from '../src/config/env.js';
import { sequelize } from '../src/database/sequelize.js';
import * as seeders from '../src/database/seeders/index.js';

const runner = process.argv.includes('--status') ? null : (process.argv[2] || 'all');

async function main() {
  if (!env.DATABASE_URL) {
    console.error('Seeding blocked: DATABASE_URL is not configured.');
    process.exit(1);
  }
  await sequelize.authenticate();

  const list = Object.values(seeders).filter((entry) => entry && typeof entry.up === 'function');
  if (!list.length) {
    console.log('No seeders registered.');
    await sequelize.close();
    return;
  }
  for (const seeder of list) {
    if (runner && runner !== 'all' && seeder.name !== runner) continue;
    console.log(`Running seeder: ${seeder.name || 'anonymous'}`);
    await seeder.up({ sequelize });
    console.log(`Completed seeder: ${seeder.name || 'anonymous'}`);
  }
  await sequelize.close();
}

main().catch(async (error) => {
  console.error(`Seeding failed: ${error.message}`);
  try { await sequelize.close(); } catch { /* ignore */ }
  process.exit(1);
});
