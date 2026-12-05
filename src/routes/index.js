import { Router } from 'express';
import { env } from '../config/env.js';
import { sequelize, databaseConfig } from '../database/sequelize.js';
import { testDatabaseConnection } from '../config/database.js';
import authRoutes from '../modules/auth/auth.routes.js';
import userRoutes from '../modules/users/users.routes.js';
import contentRoutes from '../modules/awareness-content/content.routes.js';
import learningRoutes from '../modules/learning/learning.routes.js';
import scenarioRoutes from '../modules/scenarios/scenarios.routes.js';

export const routes = Router();

routes.use('/auth', authRoutes);
routes.use('/users', userRoutes);
routes.use('/', contentRoutes);
routes.use('/', learningRoutes);
routes.use('/', scenarioRoutes);

/**
 * @openapi
 * /health:
 *   get:
 *     summary: API liveness check
 *     responses:
 *       200:
 *         description: API is running
 */
routes.get('/health', (_request, response) => {
  response.status(200).json({
    success: true,
    data: { status: 'ok', service: 'safeher-backend' },
    error: null,
  });
});

/**
 * @openapi
 * /health/ready:
 *   get:
 *     summary: API readiness check
 *     responses:
 *       200:
 *         description: Database status
 */
routes.get('/health/ready', async (_request, response) => {
  const database = await testDatabaseConnection(sequelize);
  databaseConfig.status = database.status;
  response.status(200).json({
    success: true,
    data: {
      status: 'ready',
      apiPrefix: env.API_PREFIX,
      database,
    },
    error: null,
  });
});
