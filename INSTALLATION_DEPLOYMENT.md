# Installation & Deployment Guide — Vanguard Atelier

## 1. Development Environment Requirements

| Requirement | Verified / Expected Version | Notes |
| :--- | :--- | :--- |
| **Node.js** | `>= 20.12.0` (Node `24.x` LTS verified locally; project uses `v24.13.1` / `npm 11.8.0`) | Built-in `process.loadEnvFile` (`src/server/config/env.ts`) requires Node `>= 20.12` (or `>= 21.7`) |
| **npm** | `>= 10.x` | Used for dependency install and workspace scripts (`package.json`) |
| **MySQL Server** | `MySQL 8.0+` (InnoDB engine, `utf8mb4` support) | Schema relies on `DATETIME(3)`, `UNSIGNED` ints, `InnoDB` foreign keys, and `utf8mb4_unicode_ci` |
| **Operating System** | Windows, macOS, or Linux | Development environment uses cross-platform `node:*` APIs and `tsx` |

*(Note: No Dockerfiles or `docker-compose.yml` exist in the repository despite the `.editorconfig` reference.)*

---

## 2. Installation Steps

1. **Navigate to the project directory:**
   ```bash
   cd ecommerce_website
   ```

2. **Install Node.js dependencies:**
   ```bash
   npm install
   ```

3. **Create the local environment file:**
   Copy `.env.example` to `.env`:
   ```bash
   # Linux / macOS
   cp .env.example .env

   # Windows PowerShell
   Copy-Item .env.example .env
   ```

4. **Configure environment variables in `.env`** (see Section 3 below).

5. **Ensure MySQL service is running** on `DB_HOST:DB_PORT` (default `127.0.0.1:3306`) and your configured `DB_USER` has privileges to execute `CREATE DATABASE`, `CREATE TABLE`, `ALTER TABLE`, and standard DML statements.

6. **Initialize the database schema and seed initial data:**
   ```bash
   npm run db:seed
   ```
   This script runs [`src/server/db/seed.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/db/seed.ts), automatically creates the database if it does not exist, executes pending migrations in `schema_migrations`, and inserts starter accounts, promo codes, 8 Dell laptop models, 13 color variants, reviews, sample orders, and a support inquiry if `products` is empty.

---

## 3. Environment Variable Configuration

All environment configuration is loaded in [`src/server/config/env.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/config/env.ts) using Node's native `process.loadEnvFile(envPath)` when `.env` exists at the repository root.

> **Security Warning:** Never commit `.env` (already excluded by `.gitignore`), and never use placeholder development defaults in production.

| Variable | Required | Placeholder / Example Value | Default in `env.ts` | Description |
| :--- | :--- | :--- | :--- | :--- |
| `NODE_ENV` | Recommended (`production` in prod) | `development` / `production` | `development` | Controls Vite middleware vs. `dist/` static SPA serving and hides dev token previews in auth APIs when `production` |
| `PORT` | Optional | `3000` | `3000` | HTTP server listen port (`0.0.0.0`) |
| `SESSION_SECRET` | **Required in Prod** | `<generate-strong-64-char-hex-secret>` | Dev string fallback; ephemeral random bytes if unset in prod | Signs Express session cookies (`connect.sid`) |
| `JWT_SECRET` | **Required in Prod** | `<generate-different-64-char-hex-secret>` | Falls back to `SESSION_SECRET` or ephemeral random bytes in prod | HMAC-SHA256 signing secret for user & admin Bearer JWTs |
| `JWT_TTL_SECONDS` | Optional | `604800` | `604800` (7 days) | Bearer JWT expiration lifetime in seconds |
| `DB_HOST` | Yes | `127.0.0.1` | `127.0.0.1` | MySQL host |
| `DB_PORT` | Optional | `3306` | `3306` | MySQL TCP port |
| `DB_USER` | Yes | `<your_mysql_username>` | `root` | MySQL username |
| `DB_PASSWORD` | Yes (when DB requires auth) | `<your_mysql_password>` | `""` (empty string) | MySQL user password |
| `DB_NAME` | Yes | `ecommerce_website` | `ecommerce_website` | Target MySQL schema name (restricted to `[a-zA-Z0-9_]+`) |

Example `.env` template with placeholders:
```env
NODE_ENV=development
PORT=3000
SESSION_SECRET=replace_with_unique_random_session_secret
JWT_SECRET=replace_with_unique_random_jwt_secret
JWT_TTL_SECONDS=604800

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=ecommerce_website
```

---

## 4. Database Setup, Migrations & Maintenance CLI

`server.ts` invokes `seedDatabase()` automatically at startup, which runs pending migrations cleanly. You can also manage the database using these NPM scripts:

| Command | Script Entry | Purpose |
| :--- | :--- | :--- |
| `npm run db:seed` | `tsx src/server/db/seed.ts` | Creates database if absent, runs migrations `v1` & `v2`, and seeds starter records idempotently |
| `npm run db:inspect` | `tsx src/server/db/inspect.ts` | Prints all MySQL tables and row counts in the active schema |
| `npm run db:inspect -- <table> [limit]` | `tsx src/server/db/inspect.ts` | Displays up to `limit` rows (default `50`, max `200`) from a specific table (e.g., `npm run db:inspect -- orders 20`) |
| `npm run db:backup -- [label]` | `tsx src/server/db/backup.ts backup` | Exports all 17 tables as a JSON snapshot under `backups/backup-<timestamp>[-label].json` |
| `npm run db:backup -- list` | `tsx src/server/db/backup.ts list` | Lists existing JSON snapshots in `backups/` |
| `npm run db:restore -- <file>` | `tsx src/server/db/backup.ts restore` | Transactionally restores tables from a JSON snapshot inside `backups/` or relative/absolute path |

---

## 5. Running the Front-End & Back-End in Development

Both the front-end and back-end are served on a **single unified origin** from [`server.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/server.ts):

```bash
npm run dev
```

- Runs `tsx watch server.ts`.
- Automatically reloads the Express server when `server.ts` or `src/server/*` files change.
- Mounts Vite in `middlewareMode: true` (`appType: 'spa'`), serving React `src/client/*` with Hot Module Replacement (HMR) and Tailwind CSS v4 compilation.
- Default URLs:
  - **Storefront:** `http://localhost:3000/`
  - **Admin Console:** `http://localhost:3000/admin` (also linked from the storefront footer under **Admin Console**)
  - **Swagger API Docs:** `http://localhost:3000/api/docs` (or `/api/v1/docs`)
  - **Health Check:** `http://localhost:3000/api/v1/health`

---

## 6. Build & Production Deployment Process

### 6.1 Type Check & Production Build
1. **Verify strict TypeScript types (`tsconfig.json`):**
   ```bash
   npm run lint
   ```
   Executes `tsc --noEmit` across `server.ts`, `vite.config.ts`, and `src/**/*`.

2. **Compile the front-end production bundle:**
   ```bash
   npm run build
   ```
   Executes `vite build`, compiling optimized static assets into `dist/`.

### 6.2 Starting the Production Server
Set `NODE_ENV=production` (plus persistent `SESSION_SECRET`, `JWT_SECRET`, and production `DB_*` variables) and start the server:

```bash
# Linux / macOS
NODE_ENV=production npm start

# Windows PowerShell
$env:NODE_ENV="production"; npm start
```

When `IS_PRODUCTION === true`:
- `server.ts` serves compiled assets statically from `dist/` and falls back non-`/api/*` `GET` routes to `dist/index.html` for SPA client routing.
- `authService` omits `devToken`, `devVerificationToken`, and `previewUrl` links from password-reset and verification API responses.

### 6.3 Production Deployment Checklist
1. **Set Persistent Secrets:** Explicitly provide unique, high-entropy `SESSION_SECRET` and `JWT_SECRET` values. If omitted in production, `env.ts` falls back to runtime-generated random keys, breaking active sessions/JWTs after every restart.
2. **Terminate TLS via Reverse Proxy:** Place the Express process (`PORT=3000`, `trust proxy = 1`) behind Nginx, Caddy, or a cloud load balancer serving HTTPS. Note `public/images/img/dell/` stores user-uploaded product images on local disk — mount persistent volume storage if running in containers.
3. **Update or Disable Seeded Demo Credentials:** Before exposing the deployment publicly, change the passwords/emails of the seeded `super_admin` and demo customer accounts in MySQL (and note `GuestAccountView.tsx` / `AdminLoginView.tsx` currently initialize login inputs with demo values in client code).
4. **Database Backup Before Upgrades:** Run `npm run db:backup -- pre-deploy` before deploying schema changes.

---

## 7. Common Issues & Troubleshooting

| Symptom / Error | Likely Cause | Resolution |
| :--- | :--- | :--- |
| **`Failed to start server` / `ECONNREFUSED 127.0.0.1:3306`** | MySQL server is stopped, wrong port/host, or invalid `DB_USER`/`DB_PASSWORD` | Start the MySQL daemon, verify `.env` connection details, and test `npm run db:seed` |
| **`DB_NAME must contain only letters, numbers, and underscores.`** | `DB_NAME` in `.env` contains hyphens, spaces, or special characters | Rename `DB_NAME` to alphanumeric + underscores only (e.g., `ecommerce_website`) |
| **Users signed out unexpectedly in production** | `SESSION_SECRET` or `JWT_SECRET` is missing in production `.env`, causing ephemeral per-boot secrets | Configure static `SESSION_SECRET` and `JWT_SECRET` environment variables |
| **`Uploaded image exceeds the 5 MB limit.` / `400 UPLOAD_ERROR`** | File uploaded in `AddProductModal` exceeds 5 MB or lacks an `image/*` MIME type | Resize image below 5 MB and upload standard PNG/JPEG/WebP formats |
| **`404` when refreshing `/shop` or `/admin` in prod** | Frontend served separately without running `npm run build` or SPA fallback | Run `npm run build` cleanly and start via `NODE_ENV=production npm start` |
| **Type errors during `npm run lint`** | Type mismatch after editing shared/client/server contracts | Run `npm run lint` (`tsc --noEmit`) to inspect exact compiler diagnostics |
