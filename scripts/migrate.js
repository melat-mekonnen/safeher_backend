import { env } from '../src/config/env.js';

if (!env.DATABASE_URL) {
  console.error('Migration blocked: DATABASE_URL is not configured.');
  process.exit(1);
}
console.log('Migration execution is intentionally disabled in the initial foundation phase.');
