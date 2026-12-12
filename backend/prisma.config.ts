import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'prisma/config';

if (typeof process.loadEnvFile === 'function') {
  for (const envPath of [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '..', '.env'),
  ]) {
    if (fs.existsSync(envPath)) {
      process.loadEnvFile(envPath);
      break;
    }
  }
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
});
