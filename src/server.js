import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

const app = createApp();
const server = app.listen(env.API_PORT, () => {
  const baseUrl = `http://localhost:${env.API_PORT}`;
  console.log(`SafeHer backend: ${baseUrl}`);
  console.log(`Swagger docs: ${baseUrl}/api/docs`);
  console.log(`Health: ${baseUrl}${env.API_PREFIX}/health`);
  logger.info({
    port: env.API_PORT,
    apiPrefix: env.API_PREFIX,
    docs: '/api/docs',
  }, 'SafeHer backend started');
});

function shutdown(signal) {
  logger.info({ signal }, 'Shutting down SafeHer backend');
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
