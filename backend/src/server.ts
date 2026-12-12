import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { seedDatabase } from '../prisma/seed.js';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { DIST_DIR, IS_PRODUCTION, PORT } from './config/env.js';
import { logger } from './config/logger.js';

async function startServer(): Promise<void> {
  await connectDatabase();
  await seedDatabase();

  const app = createApp();

  if (IS_PRODUCTION && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('/{*splat}', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    logger.info(`Server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = (): void => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch(async (error) => {
  logger.error('Failed to start server', {
    error: error instanceof Error ? error.message : String(error),
  });
  await disconnectDatabase();
  process.exit(1);
});
