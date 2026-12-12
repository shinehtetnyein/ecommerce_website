import { PrismaClient } from '@prisma/client';
import { DATABASE_URL, IS_PRODUCTION } from './env.js';

declare global {
  var __prismaClient: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  globalThis.__prismaClient ??
  new PrismaClient({
    datasources: {
      db: {
        url: DATABASE_URL,
      },
    },
    log: IS_PRODUCTION ? ['error'] : ['warn', 'error'],
  });

if (!IS_PRODUCTION) {
  globalThis.__prismaClient = prisma;
}

export async function connectDatabase(): Promise<void> {
  await prisma.$connect();
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
