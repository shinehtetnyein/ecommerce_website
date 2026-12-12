import express, { type Express } from 'express';
import session from 'express-session';
import swaggerUi from 'swagger-ui-express';
import { createCorsMiddleware } from './config/cors.js';
import {
  COOKIE_SAME_SITE,
  COOKIE_SECURE,
  PUBLIC_DIR,
  SESSION_SECRET,
} from './config/env.js';
import { requestLoggerMiddleware } from './config/logger.js';
import { errorMiddleware } from './middlewares/errorHandler.js';
import { apiRouter } from './routes/index.js';
import { AppError } from './shared/errors/AppError.js';
import { requestContextMiddleware } from './shared/utils/apiResponse.js';
import { openApiSpec } from './shared/utils/openapi.js';
import { PrismaSessionStore } from './shared/utils/sessionStore.js';

export function createApp(): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.use(createCorsMiddleware());
  app.use(express.static(PUBLIC_DIR));
  app.use(requestContextMiddleware);
  app.use(requestLoggerMiddleware);
  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());

  app.use(
    session({
      secret: SESSION_SECRET,
      store: new PrismaSessionStore(),
      resave: false,
      saveUninitialized: true,
      cookie: {
        httpOnly: true,
        sameSite: COOKIE_SAME_SITE,
        secure: COOKIE_SECURE,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      },
    })
  );

  app.get('/api/v1/openapi.json', (_req, res) => {
    res.json(openApiSpec);
  });
  app.get('/api/openapi.json', (_req, res) => {
    res.json(openApiSpec);
  });

  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(openApiSpec, {
      customSiteTitle: 'Vanguard Atelier API v1 Docs',
    })
  );
  app.use(
    '/api/v1/docs',
    swaggerUi.serve,
    swaggerUi.setup(openApiSpec, {
      customSiteTitle: 'Vanguard Atelier API v1 Docs',
    })
  );

  const noStoreApiCache: express.RequestHandler = (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  };

  app.use('/api/v1', noStoreApiCache, apiRouter);
  app.use('/api', noStoreApiCache, apiRouter);
  app.use('/api', (_req, _res, next) => {
    next(new AppError(404, 'API endpoint not found.', 'ENDPOINT_NOT_FOUND'));
  });
  app.use(errorMiddleware);

  return app;
}
