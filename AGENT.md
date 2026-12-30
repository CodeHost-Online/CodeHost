# AGENT.md — AI Contributor Guide for CodeHost

Read this file first before making any changes to [`CodeHost-Online/CodeHost`](https://github.com/CodeHost-Online/CodeHost). It captures the repository structure, invariants, security boundaries, task playbooks, and exact CI verification commands.

---

## 1. Monorepo Map

CodeHost uses **npm workspaces** + **Turborepo** (`node >= 20`, `npm@10.9.0`).

| Path | Package Name | Purpose |
|---|---|---|
| `frontend/` | `web` | Next.js 16 App Router (React 19, Tailwind CSS 4, Radix UI, standalone output) |
| `backend/` | `@codehost/api` | Express 4 + TypeScript (ESM) control-plane API, Socket.IO, MCP server, Docker builder/runner |
| `backend/test/` | — | 12 unit/invariant test suites (`node:test`, run via `npm test`) |
| `billing/` | `@codehost/billing` | Standalone billing microservice workspace (Express + Razorpay) |
| `database/` | `@codehost/database` | Prisma 5.22 schema (`database/prisma/schema.prisma`), migrations, and shared Prisma client |
| `packages/config/` | `@codehost/config` | Zod `envSchema` (`index.ts`) and tier/credit constants (`tiers.ts`) |
| `packages/docker/` | `@codehost/docker` | Dockerode singleton and UTF-8-safe log stream demuxer |
| `packages/logger/` | `@codehost/logger` | Pino structured logger with field redaction |
| `packages/redis/` | `@codehost/redis` | Shared Redis 7 client |
| `packages/types/` | `@codehost/types` | Shared TypeScript interfaces |
| `infra/` | — | `docker-compose.yml`, `.env.example`, custom error pages (`50x.html`, `no-index.html`) |
| `docs/` | — | Platform documentation ([`docs/README.md`](docs/README.md)) |
| `.github/workflows/deploy.yml` | — | CI/CD pipeline (`verify` → `build-and-push` → `deploy`) |

---

## 2. Non-Negotiable Platform Invariants

1. **Single Source of Truth for Pricing & Tiers**
   - Tiers and credit packs live in `packages/config/tiers.ts` (`RESOURCE_TIERS`, `CREDIT_PACKAGES`, `CREDIT_PRICE_INR`, `CREDIT_PRICE_USD`).
   - Whenever you change pricing, quotas, or credit packs, update all consumers together: `frontend/src/app/dashboard/billing/page.tsx`, `frontend/src/app/docs/page.tsx`, `frontend/public/llms.txt`, `frontend/public/llms-full.txt`, and `docs/billing-and-tiers.md`.
   - `backend/test/tiers.test.ts` enforces `free < basic < pro < business` monotonicity and pack discounts.

2. **Truthful Product Copy Rules**
   - Free tier is **`₹0` on a 7-day renewable active cycle** (with 24h email reminder and 1-click renewal) — do **not** claim "30m auto-sleep / 800ms cold start" or unrenewed "free tier forever".
   - Managed 1-click databases are **coming soon** — external database URLs (`DATABASE_URL`, `REDIS_URL`, etc.) via env vars are supported today.
   - GitHub deployments accept **public repository URL + branch (+ optional subdir)** — automated push webhooks are coming soon.

3. **ESM & Relative Import Extensions**
   - `backend/`, `billing/`, and `packages/*` use `"type": "module"`.
   - Always use explicit `.js` extensions on relative imports in backend and package TypeScript files (e.g., `import { env } from './config.js';`).

4. **Frontend ESLint 9 & React 19 Compiler Rules**
   - `frontend/` uses `eslint-config-next@16.1.6` with `babel-plugin-react-compiler`.
   - **`react-hooks/set-state-in-effect` is enforced as an error.** Never call `setState` synchronously inside a `useEffect` body. Trigger state updates from event handlers, async callbacks, or `requestAnimationFrame` / event listeners.
   - Keep `npm run lint --workspace=frontend` at **0 errors and 0 warnings** (no unused imports or variables).

5. **Security Boundaries — Never Weaken**
   - Do **not** weaken or bypass:
     - `BuilderService.scanSourceForProhibitedWorkloads` (`CodeHost Shield`: blocks proxies, VPNs, tunnels, Nezha C2, obfuscated droppers, crypto miners)
     - `validateProjectName` (blocks offensive/NSFW/proxy/tunnel terms without Scunthorpe false positives)
     - `resolveSafeProjectPath` (blocks path traversal, root refs, dot segments, Windows reserved device names)
     - `validateGithubRepoInput` (blocks SSRF, embedded credentials, git-option injection)
     - `isDisposableEmail` and signup risk/rate-limit checks
     - Razorpay order/verify checks (`INR` currency enforcement, `notes.userId` ownership check, HMAC signature validation)
     - Live JWT validation (`tokenVersion`, Redis `jti` revocation, `emailVerified` gate for `ADMIN` actions)
     - Container isolation (`no-new-privileges:true`, cgroup Memory/MemorySwap/CPU, `PidsLimit: 128`, `json-file` log rotation)

6. **Zero Unicode Emojis in Transactional Emails**
   - `backend/test/email.test.ts` asserts that `backend/src/lib/email.ts` and `sendPasswordResetEmail` contain **zero unicode emojis**. Keep all transactional email templates clean and emoji-free.

7. **Secrets & Untracked Files**
   - Never commit `.env`, `infra/.env`, `data/`, `*.pem`, `*.key`, or API tokens.
   - Never read or print real secrets from `infra/.env` into logs, PRs, or docs.

---

## 3. Mandatory Verification Checklist (Exact CI Parity)

Run these commands from the repository root before opening a PR (identical to `.github/workflows/deploy.yml`):

```bash
# 1. Install dependencies (if needed)
npm ci

# 2. Generate & validate Prisma schema
DATABASE_URL=postgresql://user:pass@localhost:5432/codehost \
  npx prisma generate --schema=database/prisma/schema.prisma
DATABASE_URL=postgresql://user:pass@localhost:5432/codehost \
  npx prisma validate --schema=database/prisma/schema.prisma

# 3. Lint frontend (must be 0 errors, 0 warnings)
npm run lint --workspace=frontend

# 4. Build all workspaces
NEXT_PUBLIC_API_URL=https://api.code-host.online npm run build

# 5. Run unit & invariant tests (65 tests across backend/test/*.test.ts)
npm test
```

> **Note:** On environments without a writable workspace or local Node 20, run these steps inside a Docker container built from `Dockerfile --target deps` (excluding `data/`).

---

## 4. Task Playbooks ("Where to Edit")

| Task | Files to Update |
|---|---|
| **Add/modify a REST endpoint** | Router in `backend/src/routes/<name>.ts` (mounted in `backend/src/index.ts`), update `docs/api-reference.md` and `frontend/public/llms-full.txt` if public, add tests in `backend/test/`. |
| **Add/modify an MCP tool** | Handler in `backend/src/routes/mcp.ts`, metadata/catalog in `backend/src/mcp/catalog.ts` (and `intelligence.ts` if diagnostic/context), tests in `backend/test/mcp.test.ts`, plus `docs/mcp-and-ai.md` and `frontend/public/llms-full.txt`. |
| **Change Prisma schema** | Edit `database/prisma/schema.prisma`, create a proper Prisma migration under `database/prisma/migrations/`, run `prisma generate` + `prisma validate`, and update `docs/security-and-operations.md` if models change. |
| **Add/edit a frontend page or component** | `frontend/src/app/...` or `frontend/src/components/...`. Set route `metadata.title` in layouts/server pages (dashboard routes inherit `Dashboard | CodeHost` from `frontend/src/app/dashboard/layout.tsx`). Verify `1280×800`, `1024×768`, and `390×844` responsiveness. |
| **Change tiers, quotas, or credit packs** | `packages/config/tiers.ts` first, then sync billing UI, `/docs`, `frontend/public/llms*.txt`, `docs/billing-and-tiers.md`, and run `npm test`. |
| **Modify Docker build/runtime logic** | `backend/src/services/builder.ts`, `backend/src/services/runner.ts`, `backend/src/services/lifecycle.ts`, `backend/src/services/deploy-lock.ts`, and verify against `backend/test/security-and-builder.test.ts`, `lifecycle-reliability.test.ts`, and `proxy-routing-diagnostics.test.ts`. |
| **Update CI/CD or Compose config** | `.github/workflows/deploy.yml`, `Dockerfile`, `infra/docker-compose.yml` (always use lowercase `ghcr.io/codehost-online/...` image names). |

---

## 5. Git & Pull Request Conventions

- **Branch naming**: `feat/<short-name>`, `fix/<short-name>`, `docs/<short-name>`, `security/<short-name>`, `chore/<short-name>`.
- **Commit messages**: Conventional Commits (`feat:`, `fix:`, `docs:`, `security:`, `chore:`, `perf:`, `refactor:`). Keep changes focused and minimal.
- **Keep docs synchronized**: Any change to public endpoints, MCP tools, pricing/tiers, environment variables, or deployment behavior must update the relevant file(s) in `docs/` (and `frontend/public/llms*.txt` for public/AI-facing changes).
- **CI gate**: Merging to `main` triggers `.github/workflows/deploy.yml`, which runs `verify`, pushes `ghcr.io/codehost-online/codehost-api:latest` & `ghcr.io/codehost-online/codehost-web:latest`, and deploys to production automatically. Only submit PRs that pass every command in Section 3.
