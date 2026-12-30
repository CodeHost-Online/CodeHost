# Security, Data Model & Operations

Overview of CodeHost's security boundaries, Prisma schema, CI/CD pipeline, and production operations.

---

## 1. Security Controls

### Workload & Deploy Protection (`CodeHost Shield`)
- **`BuilderService.scanSourceForProhibitedWorkloads`**: Scans uploaded archives, cloned GitHub repos, workspace files, and environment variables before building. Blocks:
  - Proxy servers, VPNs, and traffic tunneling (e.g., Argo/WARP keep-alive bundles, Python stdlib WebSocket tunnels)
  - Nezha C2 agents and obfuscated droppers
  - Cryptocurrency miners and prohibited env vars (e.g., `NEZHA_SERVER`)
- **`validateProjectName`** (`backend/src/lib/validation.ts`): Rejects offensive, NSFW, reserved, and proxy/tunnel terms without Scunthorpe false positives.
- **`resolveSafeProjectPath`**: Rejects root references, `..` traversal segments, and Windows reserved device names.
- **`validateGithubRepoInput`**: Blocks SSRF targets, embedded credentials, and git-option injection; accepts valid public GitHub repository specs.

### Auth, Signup & Abuse Prevention
- **JWT & session security**: `HS256` signature verification, `tokenVersion` invalidation on password change, Redis `jti` revocation on logout, and live DB verification of `ADMIN` role + `emailVerified` on admin and Socket.IO actions.
- **Signup protections** (`backend/src/lib/disposable-email.ts`, `backend/src/routes/auth.ts`):
  - Blocks known disposable email domains, parent subdomains, and `BLOCKED_EMAIL_DOMAINS` env overrides (permits legitimate personal, university, and privacy domains).
  - Detects likely alt accounts / referral farming (same-local cross-domain alts, numeric suffixes, Gmail aliases).
  - Supports Cloudflare Turnstile (`TURNSTILE_SECRET_KEY` / `NEXT_PUBLIC_TURNSTILE_SITE_KEY`).
  - Rate limited via `express-rate-limit` (`SIGNUP_RATE_LIMIT_MAX`, default `4`) with configurable `TRUST_PROXY`.
- **HTTP security headers** (`backend/src/index.ts`): Disables `x-powered-by`; sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin`.

---

## 2. Prisma Data Model (`database/prisma/schema.prisma`)

PostgreSQL 15 database managed via Prisma 5.22 (**8 models**):

| Model | Key Fields & Relationships |
|---|---|
| `User` | `id`, `email` (unique), `username` (unique), `role` (`USER`/`ADMIN`), `tier`, `tierExpiresAt`, `serverLimit`, `emailVerified`, `tokenVersion`, `referralCode`, OAuth `(provider, providerId)` unique |
| `Session` | `userId` → `User` (`Cascade`), `token` (unique), `expiresAt` |
| `Project` | `id`, `name` (unique subdomain), `userId` → `User` (`Cascade`), `status`, `tier`, `containerId`, `port`, `buildCommand`, `startCommand`, `dockerfileOverride`, `envVars` (`Json`), `repoUrl`/`repoBranch`/`repoSubdir`, `customDomain` (unique) |
| `Wallet` | `userId` (unique) → `User` (`Cascade`), `balance` (`Int`) |
| `Transaction` | `walletId` → `Wallet`, `amount`, `type`, `razorpayOrderId`, `razorpayPaymentId` (unique), `projectId` → `Project` (`SetNull`) |
| `Deployment` | `projectId` → `Project` (`Cascade`), `status`, `source` (`zip`/`github`/`files`), `logs` |
| `Referral` | `referrerId` & `refereeId` (unique) → `User`, `referrerReward` (`50`), `refereeReward` (`25`), `status` |
| `Certificate` | `certNumber` (unique), `userId` (unique) → `User`, `projectId` → `Project` (`SetNull`), `recipientName`, `framework`, `liveUrl` |

---

## 3. Maintenance Mode

Setting Redis key `system:maintenance` to `'true'` returns **`HTTP 503`** across non-exempt API routes:

- **Exempt routes**: `/health`, `/auth`, `/admin`, `/contact`, `/stats/public`, brand icons (`/favicon.ico`, `/icon.svg`, `/logo.png`, `/logo.svg`), and Razorpay webhooks.
- **Admin bypass**: Requests with a valid, non-revoked JWT belonging to a live verified `ADMIN` pass through.
- **Fail-open**: If Redis is temporarily unreachable, middleware lets requests proceed rather than taking down the API.

---

## 4. CI/CD Pipeline (`.github/workflows/deploy.yml`)

Triggered on pushes and pull requests to `main` (concurrency group `codehost-${{ github.ref }}`, `cancel-in-progress: false`).

1. **`verify` (PRs & pushes)**:
   - Node.js 20 + `npm ci`
   - `prisma generate` & `prisma validate`
   - `npm run lint --workspace=frontend`
   - `npm run build` (`NEXT_PUBLIC_API_URL=https://api.code-host.online`)
   - `npm test` (`65` backend tests)
2. **`build-and-push` (pushes to `main` only)**:
   - Builds and pushes multi-stage Docker images to GHCR with GitHub Actions cache:
     - `ghcr.io/codehost-online/codehost-api:latest` (+ commit SHA tag)
     - `ghcr.io/codehost-online/codehost-web:latest` (+ commit SHA tag)
   - Passes `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` build args to `web`.
3. **`deploy` (pushes to `main` only)**:
   - Connects to the VPS over SSH (`VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` GitHub Actions secrets) and runs:
     ```bash
     cd /srv/services/code-host/infra
     git pull
     docker compose pull
     docker compose up -d --remove-orphans
     ```

---

## 5. Production Operations & Custom Error Pages

- **Custom edge error pages** (`infra/error-pages/`):
  - `50x.html` — Branded upstream error page when an app container fails to respond
  - `no-index.html` — Branded helper page when a live static container is missing a root `index.html`
- **Container & data layout on VPS**:
  - Repo path: `/srv/services/code-host` (remote: `https://github.com/CodeHost-Online/CodeHost.git`)
  - Persistent data: `/srv/services/code-host/data/` (`postgres`, `redis`, `api_tmp`, `api_storage` — **never** tracked in git)
  - Note: `infra/.env` lives strictly on the VPS and is excluded from git and Docker contexts.
- **Health checks**:
  - Web: `https://code-host.online` (`HTTP 200`)
  - API: `https://api.code-host.online/health` (`{"status":"healthy","database":"ok","redis":"ok"}`)
  - Public status page: `https://code-host.online/status`

---

## 6. Related Docs

- [`architecture.md`](architecture.md) — Runtime topology and containers
- [`deployment-engine.md`](deployment-engine.md) — Container isolation and build locks
- [`../AGENT.md`](../AGENT.md) — Rules for preserving security invariants
