# Development & Deployment Guide

## Prerequisites

- **Node.js**: `>= 20.12.0` (verified on Node `24.x`)
- **npm**: `>= 10.x`
- **Database**: MySQL `8.0+` or TiDB Cloud Serverless

## Local Setup

1. **Install all workspace dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `backend/.env.example` to `backend/.env` (or configure root `.env`) with your MySQL credentials or `DATABASE_URL`.
3. **Generate Prisma Client & sync schema:**
   ```bash
   npm run prisma:generate
   npm run prisma:push
   npm run db:seed
   ```
4. **Start frontend + backend in development mode:**
   ```bash
   npm run dev
   ```
   - Backend API runs on `http://127.0.0.1:3000`
   - Frontend Vite dev server runs on `http://127.0.0.1:5173` (with `/api` proxied to `http://127.0.0.1:3000`)

## Workspace Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Starts backend (`tsx watch`) and frontend (`vite`) concurrently |
| `npm run dev:backend` | Starts backend only |
| `npm run dev:frontend` | Starts frontend Vite server only |
| `npm run build` | Generates Prisma Client and builds `frontend/dist` |
| `npm run lint` | Runs `tsc --noEmit` across both `backend` and `frontend` |
| `npm run test` | Runs backend Vitest unit and integration test suite |
| `npm run prisma:generate` | Regenerates `@prisma/client` from `backend/prisma/schema.prisma` |
| `npm run prisma:migrate` | Applies Prisma migrations (`prisma migrate deploy`) |
| `npm run db:seed` | Idempotently seeds demo accounts, catalog, promos, orders, and messages |

## Production Deployment (Vercel + Render + TiDB Cloud)

- **Backend (Render)**: Configured via [`render.yaml`](../render.yaml). Runs `npm ci --include=dev && npm --workspace backend run build` (`prisma generate`) and starts with `npm --workspace backend run start`. Supports either `DATABASE_URL` or individual `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true` variables.
- **Frontend (Vercel)**: Configured via [`vercel.json`](../vercel.json). Installs and builds the `frontend` workspace (`frontend/dist`) and proxies `/api/:path*` to the Render backend with `x-vercel-enable-rewrite-caching: 0` so session cookies remain same-origin and dynamic API responses are never cached.
