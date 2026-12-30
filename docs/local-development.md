# Local Development & Self-Hosting

Everything needed to run, lint, build, test, and self-host CodeHost locally or on a VPS.

---

## 1. Prerequisites

- **Node.js 20+** and **npm 10+** (`packageManager`: `npm@10.9.0`)
- **Docker Engine** and **Docker Compose v2**
- **Git**

---

## 2. Clone & Install

```bash
git clone https://github.com/CodeHost-Online/CodeHost.git
cd CodeHost

# Install all workspace dependencies
npm ci

# Generate Prisma Client (requires a syntactically valid DATABASE_URL)
DATABASE_URL=postgresql://user:pass@localhost:5432/codehost \
  npx prisma generate --schema=database/prisma/schema.prisma
```

---

## 3. Environment Variables

Copy the example file in `infra/`:

```bash
cp infra/.env.example infra/.env
```

All validated backend environment variables are defined in `packages/config/index.ts` (`envSchema`).

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `PORT` | No | `4000` | API server listening port |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection string (`?schema=public`) |
| `REDIS_URL` | No | `redis://localhost:6379` | Redis connection URL |
| `JWT_SECRET` | **Yes** | — | Secret key for signing access/MCP tokens (use 32+ random chars) |
| `JWT_REFRESH_SECRET` | **Yes** | — | Distinct secret key for signing refresh tokens |
| `TRUST_PROXY` | No | `1` | Express `trust proxy` setting (`false`, hop count integer, or string) |
| `DOMAIN` | No | `code-host.online` | Base platform domain for subdomains and CORS |
| `API_DOMAIN` | No | `api.code-host.online` | API subdomain (used in `infra/docker-compose.yml`) |
| `APP_URL` | No | `http://localhost:3000` | Frontend origin (used for CORS, OAuth redirects, email links, icon redirects) |
| `API_URL` | No | `http://localhost:4000` | Public API URL |
| `NEXT_PUBLIC_API_URL` | Build/Web | `https://api.code-host.online` | API URL compiled into the Next.js frontend bundle |
| `LETSENCRYPT_EMAIL` | Compose | `admin@code-host.online` | Email for automated ACME/Let's Encrypt certificates |
| `ADMIN_EMAILS` | No | `""` | Comma-separated emails auto-promoted to `ADMIN` after email verification |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | No | — | Optional Google OAuth credentials |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | No | — | Optional GitHub OAuth credentials |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | No | — | Optional SMTP settings for verification, password reset, renewal reminders, and receipts (logs warning if unset) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | No | — | Optional Razorpay API keys for credit purchases |
| `RAZORPAY_WEBHOOK_SECRET` | No | — | Optional HMAC secret for Razorpay webhook verification |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Build/Web | `""` | Public Razorpay key embedded into frontend build |
| `TURNSTILE_SECRET_KEY` | No | — | Optional Cloudflare Turnstile server-side verification key |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Build/Web | `""` | Optional Cloudflare Turnstile site key for signup |
| `BLOCKED_EMAIL_DOMAINS` | No | `""` | Comma-separated extra disposable/blocked email domains |
| `SIGNUP_RATE_LIMIT_MAX` | No | `4` | Max signup attempts per rate-limit window |
| `MEMORY_LIMIT` | No | — | Optional global memory limit override (positive integer) |
| `PUID`, `PGID`, `DOCKER_GID` | Compose | `1000`, `1000`, `999` | Host UID/GID and Docker socket group ID for `codehost-api` / `codehost-web` |
| `DB_USER`, `DB_PASS`, `DB_NAME` | Compose | `codehost`, —, `codehost` | Postgres container initialization credentials |
| `FREE_TIER_IDLE_MINUTES` | Compose | `30` | Legacy Compose env var in `infra/.env.example` |
| `ENABLE_DOCKER_STORAGE_OPT` | Compose | `false` | Enables Docker storage quota option when host FS supports it |

---

## 4. Running Locally

### Option A: Full Stack with Docker Compose (`infra/docker-compose.yml`)

```bash
# Ensure the external proxy network exists (once)
docker network create proxy

# Start PostgreSQL, Redis, API, and Web
docker compose -f infra/docker-compose.yml up -d

# Check container health
docker ps --filter "name=codehost-"
```

Migrations run automatically when `codehost-api` starts (`prisma migrate deploy --schema=./database/prisma/schema.prisma`). To run them manually:

```bash
docker exec -it codehost-api \
  npx prisma migrate deploy --schema=./database/prisma/schema.prisma
```

### Option B: Turborepo Dev Mode (Hybrid)

Start PostgreSQL and Redis via Docker, then run all dev servers via Turborepo:

```bash
docker compose -f infra/docker-compose.yml up -d postgres redis
npx prisma migrate deploy --schema=database/prisma/schema.prisma
npm run dev
```

Frontend runs on `http://localhost:3000` and API on `http://localhost:4000`.

---

## 5. Linting, Building & Testing (CI Parity)

These match `.github/workflows/deploy.yml` exactly:

```bash
# Prisma validation
DATABASE_URL=postgresql://user:pass@localhost:5432/codehost \
  npx prisma validate --schema=database/prisma/schema.prisma

# Frontend ESLint (Next.js 16 + React Compiler rules; must have 0 errors & 0 warnings)
npm run lint --workspace=frontend

# Production build of all workspaces
NEXT_PUBLIC_API_URL=https://api.code-host.online npm run build

# Backend unit & invariant tests (node:test)
npm test
```

### Backend Test Suites (`backend/test/`)

The test command compiles `tsconfig.test.json` and runs Node's built-in test runner (`node --import ./dist-test/test/setup.js --test dist-test/test/*.test.js`) across **12 test files (65 tests)**:

- `email.test.ts` — Transactional email formatting (verifies zero unicode emojis)
- `lifecycle-reliability.test.ts` — Lifecycle & renewal reliability checks
- `mcp.test.ts` — MCP JSON-RPC protocol, tool catalog, and handlers
- `platform-invariants.test.ts` — Core platform invariants
- `proxy-routing-diagnostics.test.ts` — Port detection & proxy routing diagnostics
- `razorpay.test.ts` — Currency/ownership/signature checks for Razorpay
- `second-pass-audit.test.ts` — Regression tests from audit pass 2
- `security-and-builder.test.ts` — `CodeHost Shield` scanner & build/runtime detection
- `signup-security.test.ts` — Disposable email, alt detection, and signup protection
- `third-pass-audit.test.ts` — GitHub URL validation, safe path checks, audit pass 3
- `tiers.test.ts` — Tier hierarchy and credit package invariants

*(Note: `setup.ts` is the test bootstrap imported via `--import`.)*

---

## 6. Building Production Images Locally

Because `data/postgres` on a live host is owned by the database user, exclude `data/` and `.git/` if copying a build context outside `.dockerignore`:

```bash
docker build --target api -t ghcr.io/codehost-online/codehost-api:latest .
docker build --target web \
  --build-arg NEXT_PUBLIC_API_URL=https://api.code-host.online \
  --build-arg NEXT_PUBLIC_RAZORPAY_KEY_ID="" \
  --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY="" \
  -t ghcr.io/codehost-online/codehost-web:latest .
```

---

## 7. Related Docs

- [`architecture.md`](architecture.md) — Monorepo layout and Docker runtime topology
- [`../AGENT.md`](../AGENT.md) — Contributor checklist and rules for AI agents
