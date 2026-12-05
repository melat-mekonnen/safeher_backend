import { env } from '../src/config/env.js';

if (!env.DATABASE_URL) {
  console.error('Seeding blocked: DATABASE_URL is not configured.');
  process.exit(1);
}
console.log('Seeding execution is intentionally disabled in the initial foundation phase.');
