import express, { type Express } from 'express';
import session from 'express-session';
import swaggerUi from 'swagger-ui-express';
import {
  COOKIE_SAME_SITE,
  COOKIE_SECURE,
  CORS_ORIGINS,
  PUBLIC_DIR,
  SESSION_SECRET,
} from './config/env.js';
import { MySQLSessionStore } from './db/sessionStore.js';
import { openApiSpec } from './docs/openapi.js';
import { AppError, errorMiddleware } from './middleware/errorHandler.js';
import { apiRouter } from './routes/index.js';
import { requestContextMiddleware } from './utils/apiResponse.js';

export function createApp(): Express {
  const app = express();

  app.set('trust proxy', 1);

  if (CORS_ORIGINS.length > 0) {
    app.use((req, res, next) => {
      const origin = req.headers.origin;
      if (origin && (CORS_ORIGINS.includes('*') || CORS_ORIGINS.includes(origin))) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader(
          'Access-Control-Allow-Methods',
          'GET,POST,PUT,PATCH,DELETE,OPTIONS'
        );
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type,Authorization,Idempotency-Key,X-Request-Id'
        );
        res.setHeader(
          'Access-Control-Expose-Headers',
          'X-Request-Id,X-Idempotency-Replayed'
        );
      }
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
  }

  app.use(express.static(PUBLIC_DIR));
  app.use(requestContextMiddleware);
  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());

  app.use(
    session({
      secret: SESSION_SECRET,
      store: new MySQLSessionStore(),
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
