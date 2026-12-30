# API Reference

Base URL: **`https://api.code-host.online`** (local dev: `http://localhost:4000`).

All protected endpoints expect:

```http
Authorization: Bearer <JWT_TOKEN>
```

---

## 1. Authentication & Sessions

- **Access Token**: Short-lived `HS256` JWT carrying `id`, `tv` (`tokenVersion`), and `jti`.
- **Refresh Token**: Stored in the `Session` table and rotated via `POST /auth/refresh`.
- **Revocation**: Logout revokes the active `jti` in Redis and deletes the refresh session. Password changes increment `User.tokenVersion`, invalidating existing tokens and Socket.IO sessions immediately.
- **MCP Token**: `POST /auth/mcp-token` issues a **90-day JWT** (`scope: "mcp"`) for headless AI agents. MCP tokens are rejected on Socket.IO handshake.
- **CORS**: Allows `APP_URL`, `https://<DOMAIN>`, and `https://www.<DOMAIN>` (plus `localhost:3000` / `127.0.0.1:3000` outside production).

---

## 2. Mounted Express Routers (`backend/src/index.ts`)

| Prefix | Router File | Purpose |
|---|---|---|
| `/auth` | `backend/src/routes/auth.ts` | Register, login, refresh, logout, `me`, email verification, password reset/change, `mcp-token` |
| `/auth/oauth` | `backend/src/routes/oauth.ts` | Google & GitHub OAuth sign-in and account linking |
| `/projects` | `backend/src/routes/projects.ts` | CRUD, name check, restart/stop/redeploy/renew, logs |
| `/deployments` | `backend/src/routes/deployments.ts` | ZIP upload, public GitHub deploy, latest deployment history |
| `/files` | `backend/src/routes/files.ts` | Workspace file list/read/write/delete & deploy from files |
| `/billing` & `/api` | `backend/src/routes/billing.ts` | Wallet, transactions, tiers/packages, slot unlock, Razorpay create-order/verify/webhook |
| `/referrals` | `backend/src/routes/referrals.ts` | Referral code validation & stats |
| `/certificates` | `backend/src/routes/certificates.ts` | Claim & publicly verify deployment certificates |
| `/mcp` & `/api/mcp` | `backend/src/routes/mcp.ts` | Streamable HTTP JSON-RPC 2.0 MCP server & discovery metadata |
| `/contact` | `backend/src/routes/contact.ts` | Contact form submission |
| `/admin` | `backend/src/routes/admin.ts` | Admin-only platform controls (requires live verified `ADMIN` role) |

---

## 3. Core REST Endpoints

### Public & System
- `GET /health` — Checks PostgreSQL (`SELECT 1`) and Redis (`PING`), cached 2s (`200 { status: "healthy", database: "ok", redis: "ok" }` or `500`).
- `GET /stats/public` — Returns `{ runningServers }` (cached 30s).
- `GET /favicon.ico`, `/icon.svg`, `/logo.png`, `/logo.svg` — `302` redirects to `APP_URL` assets so browser/MCP clients resolve brand icons cleanly.
- `GET /mcp` — Returns MCP discovery metadata including SEP-973 icons.

### Auth (`/auth`)
- `POST /auth/login` — `{ identifier, password }` → `{ accessToken, refreshToken, user }`
- `POST /auth/register` — Account creation with username/email validation, disposable-email blocking, optional `referralCode`, `acceptedTos`, `turnstileToken`
- `POST /auth/refresh` — `{ refreshToken }` → rotates tokens
- `GET /auth/me` — Current authenticated user profile & `serverLimit`
- `POST /auth/mcp-token` — Issues 90-day JWT for MCP clients
- `POST /auth/change-password` — `{ currentPassword?, newPassword }` → updates password, increments `tokenVersion`, returns fresh tokens
- `POST /auth/logout` — Revokes active JWT `jti` and deletes refresh session

### Projects (`/projects`)
- `GET /projects` — List projects owned by the authenticated user
- `POST /projects` — `{ name, tier }` → creates project (enforces `serverLimit`, atomically deducts tier credits if paid)
- `GET /projects/:id` — Fetch single project configuration
- `PUT /projects/:id` — Update `name`, `buildCommand`, `startCommand`, `dockerfileOverride`, `envVars`, `tier`, or `customDomain` (paid tiers only)
- `POST /projects/:id/restart` | `/stop` | `/redeploy` | `/renew` — Lifecycle controls
- `GET /projects/:id/logs` — Recent container logs
- `DELETE /projects/:id` — Stop container, remove image/resources, and delete project

### Deployments (`/deployments`)
- `POST /deployments/:projectId` — Multipart `.zip` upload (`code` field, max **50 MB**)
- `POST /deployments/:projectId/github` — `{ repoUrl, branch?, subdir? }` → clones public GitHub repo & deploys
- `GET /deployments/:projectId` — Latest 10 deployments and statuses

### Workspace Files (`/files`)
- `POST /files/:projectId` — `{ filePath, content }` → write file inside project workspace
- `POST /files/:projectId/deploy` — Build and deploy directly from saved workspace files

### Billing (`/billing` or `/api`)
- `GET /billing/wallet` — Current wallet balance
- `GET /billing/tiers` — Tier definitions, `creditPackages`, pricing rates, and public Razorpay key ID
- `GET /billing/transactions` — Credit transaction ledger
- `POST /billing/unlock-slot` — Permanently increments `serverLimit` by `+1` for `25` credits
- `POST /billing/razorpay/create-order` — Creates INR Razorpay order (credit packs, custom `>= 10 cr`, or `planType: "hackathon"`)
- `POST /billing/razorpay/verify` — Verifies checkout signature and grants credits atomically
- `POST /billing/razorpay/webhook` (also `/billing/webhook`, `/api/webhook`, `/api/razorpay/webhook`) — HMAC-verified Razorpay webhook (uses captured `req.rawBody`)

---

## 4. Realtime Logs & Stats (Socket.IO)

Connect to `https://api.code-host.online` with `auth: { token: "<ACCESS_TOKEN>" }` (or `Authorization: Bearer <ACCESS_TOKEN>` header).

| Direction | Event | Payload / Behavior |
|---|---|---|
| Client → Server | `join-project-logs` | `projectId: string` — verifies live ownership (or verified `ADMIN`), joins `project:<projectId>`, sends initial stats if running |
| Client → Server | `leave-project-logs` | `projectId: string` — leaves the room |
| Server → Client | `log` | `{ message, timestamp, type }` — live build/runtime stdout & stderr lines |
| Server → Client | `stats` | `{ cpu, memory: { usage, limit, percent } }` — pushed every 5s for active subscribed running containers |

---

## 5. Error Codes & Maintenance Mode

| Status | Meaning |
|---|---|
| `400` | Validation error, invalid `.zip` upload, or malformed JSON body |
| `401` | Missing, expired, invalid, or revoked JWT |
| `402` | Insufficient wallet credits for requested tier upgrade or slot unlock |
| `403` | Unauthorized resource access, unverified email, banned/policy violation, or invalid Razorpay ownership/currency |
| `409` | Deployment concurrency lock already held for this project |
| `413` | Uploaded `.zip` exceeds 50 MB |
| `429` | Rate limit exceeded |
| `503` | Scheduled maintenance mode (`system:maintenance` Redis key set to `'true'`); exempt paths (`/health`, `/auth`, `/admin`, `/contact`, `/stats/public`, brand icons, Razorpay webhooks) and verified `ADMIN` JWTs remain accessible |

---

## 6. Related Docs

- [`mcp-and-ai.md`](mcp-and-ai.md) — MCP JSON-RPC 2.0 endpoint and 17 tools
- [`billing-and-tiers.md`](billing-and-tiers.md) — Pricing and credit ledger semantics
- [`security-and-operations.md`](security-and-operations.md) — Security headers, rate limits, and abuse prevention
