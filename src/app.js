import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { corsOptions } from './config/cors.js';
import { helmetOptions } from './config/security.js';
import { swaggerSpec } from './config/swagger.js';
import { routes } from './routes/index.js';
import { rateLimiter } from './middlewares/rate-limiter.middleware.js';
import { requestLogger } from './middlewares/request-logger.middleware.js';
import { errorHandler } from './middlewares/error-handler.middleware.js';
import { notFound } from './middlewares/not-found.middleware.js';
import { env } from './config/env.js';
import './database/association-registry.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet(helmetOptions));
  app.use(cors(corsOptions));
  app.use(requestLogger);
  app.use(rateLimiter);
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.get('/', (_request, response) => {
    response.redirect('/api/docs/');
  });
  app.get('/api/docs/openapi.json', (_request, response) => {
    response.status(200).json(swaggerSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.use(env.API_PREFIX, routes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
