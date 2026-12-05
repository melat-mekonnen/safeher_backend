import { Router } from 'express';
import { env } from '../config/env.js';
import { sequelize, databaseConfig } from '../database/sequelize.js';
import { testDatabaseConnection } from '../config/database.js';
import authRoutes from '../modules/auth/auth.routes.js';
import userRoutes from '../modules/users/users.routes.js';
import contentRoutes from '../modules/awareness-content/content.routes.js';
import learningRoutes from '../modules/learning/learning.routes.js';
import scenarioRoutes from '../modules/scenarios/scenarios.routes.js';
import communityRoutes from '../modules/community/community.routes.js';
import moderationRoutes from '../modules/moderation/moderation.routes.js';
import challengeRoutes from '../modules/challenges/challenge.routes.js';
import serviceDirectoryRoutes from '../modules/services/service-directory.routes.js';
import eventRoutes from '../modules/events/event.routes.js';
import organizationRoutes from '../modules/organizations/organization.routes.js';
import billingRoutes from '../modules/billing/billing.routes.js';
import notificationRoutes from '../modules/notifications/notification.routes.js';
import analyticsRoutes from '../modules/analytics/analytics.routes.js';
import adminRoutes from '../modules/admin/admin.routes.js';
import aiRoutes from '../modules/ai-assistant/ai.routes.js';
import offlineRoutes from '../modules/offline/offline.routes.js';

export const routes = Router();

routes.use('/auth', authRoutes);
routes.use('/users', userRoutes);
routes.use('/', contentRoutes);
routes.use('/', learningRoutes);
routes.use('/', scenarioRoutes);
routes.use('/', communityRoutes);
routes.use('/', moderationRoutes);
routes.use('/', challengeRoutes);
routes.use('/', serviceDirectoryRoutes);
routes.use('/', eventRoutes);
routes.use('/', organizationRoutes);
routes.use('/', billingRoutes);
routes.use('/', notificationRoutes);
routes.use('/', analyticsRoutes);
routes.use('/', adminRoutes);
routes.use('/', aiRoutes);
routes.use('/', offlineRoutes);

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
