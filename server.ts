import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { createApp } from './src/server/app.js';
import { DIST_DIR, IS_PRODUCTION, PORT } from './src/server/config/env.js';
import { closePool } from './src/server/db/client.js';
import { seedDatabase } from './src/server/db/seed.js';

async function startServer(): Promise<void> {
  await seedDatabase();
  const app = createApp();

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('/{*splat}', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = (): void => {
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch(async (error) => {
  console.error('Failed to start server:', error);
  await closePool();
  process.exit(1);
});
