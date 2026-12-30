# Architecture

CodeHost is structured as an **npm workspaces + Turborepo monorepo** deploying a multi-container control plane alongside isolated user application containers.

---

## 1. Monorepo Workspace Graph

```text
CodeHost/
├── frontend/          (web)               Next.js 16 App Router UI (standalone Docker runner)
├── backend/           (@codehost/api)     Express 4 API, Socket.IO, MCP server, Docker orchestration
├── billing/           (@codehost/billing) Standalone Razorpay billing service workspace
├── database/          (@codehost/database) Prisma 5.22 schema, migrations, generated client
├── packages/
│   ├── config/        (@codehost/config)  Zod envSchema + single-source-of-truth tiers & packs
│   ├── docker/        (@codehost/docker)  Dockerode singleton & UTF-8-safe log demuxer
│   ├── logger/        (@codehost/logger)  Pino structured logger with field redaction
│   ├── redis/         (@codehost/redis)   Shared Redis 7 client
│   └── types/         (@codehost/types)   Shared TypeScript interfaces
├── infra/                                 Docker Compose, .env.example, custom error pages
└── docs/                                  Markdown documentation
```

Turborepo (`turbo.json`) coordinates task execution (`build` depends on `^build`, `lint` depends on `^lint`, `dev` runs persistent without cache).

---

## 2. Production Runtime Topology

```text
Internet / Cloudflare
        │
        ▼
Nginx Reverse Proxy + ACME Companion (external Docker network: `proxy`)
   ├── code-host.online / www.code-host.online  ──►  codehost-web (:3000)
   ├── api.code-host.online                     ──►  codehost-api (:4000)
   ├── <project>.code-host.online               ──►  codehost-run-<projectId> (auto-detected port)
   └── <custom-domain> (paid tiers)             ──►  codehost-run-<projectId>
```

### Core Platform Containers (`infra/docker-compose.yml`)

| Container | Image | Port | Role |
|---|---|---|---|
| `codehost-db` | `postgres:15-alpine` | `5432` (internal) | Primary database (`../data/postgres`) with healthcheck |
| `codehost-redis` | `redis:7-alpine` | `6379` (internal) | Deploy locks, JWT `jti` revocation, maintenance flag (`../data/redis`) |
| `codehost-api` | `ghcr.io/codehost-online/codehost-api:latest` | `4000` | Control-plane API, Socket.IO, MCP server, mounts `/var/run/docker.sock` |
| `codehost-web` | `ghcr.io/codehost-online/codehost-web:latest` | `3000` | Next.js 16 standalone server |

Both `codehost-api` and `codehost-web` join the internal `default` network (for Postgres/Redis) and the external `proxy` network (for edge routing and TLS).

> **Multi-stage Docker build (`Dockerfile`)**: Stage `deps` installs workspace dependencies and runs `prisma generate`. Stages `api-builder` and `web-builder` compile via `turbo run build --filter=...`. Runner stages `api` (runs `prisma migrate deploy` on boot before `node backend/dist/index.js`) and `web` (runs `node frontend/server.js`) ship minimal production artifacts.

---

## 3. Shared Internal Packages

- **`@codehost/config`** (`packages/config/`)
  - `index.ts`: Loads `.env` / `infra/.env` and validates all environment variables via Zod (`envSchema`).
  - `tiers.ts`: Exports `RESOURCE_TIERS`, `CREDIT_PACKAGES`, `CREDIT_PRICE_USD`, and `CREDIT_PRICE_INR`.
- **`@codehost/database`** (`database/`)
  - Exports the shared `prisma` client generated from `database/prisma/schema.prisma`.
  - Targets both `native` and `linux-musl-openssl-3.0.x` (Alpine Docker runners).
- **`@codehost/docker`** (`packages/docker/`)
  - Provides the singleton Dockerode connection and `createDockerLogDemuxer`, which safely reassembles split UTF-8 frames from Docker multiplexed log streams.
- **`@codehost/logger`** (`packages/logger/`)
  - Pino logger with structured context and automatic secret/field redaction.
- **`@codehost/redis`** (`packages/redis/`)
  - Shared Redis client used for distributed locks, JWT revocation lists, and maintenance mode (`system:maintenance`).
- **`@codehost/types`** (`packages/types/`)
  - Common domain types shared across workspaces.

---

## 4. Realtime Telemetry & WebSocket Architecture

`backend/src/index.ts` attaches **Socket.IO 4** directly to the Express HTTP server:

- **Handshake auth**: Validates the Bearer/handshake JWT with `HS256`, rejects `scope: "mcp"` and `typ: "refresh"` tokens, checks Redis `jti` revocation, and verifies live `tokenVersion` against PostgreSQL.
- **Room authorization**: On `join-project-logs`, checks live ownership (or live verified `ADMIN` role) before joining `project:<projectId>`.
- **Bounded stats poller**: Every 5 seconds, collects only currently subscribed `project:*` rooms with `status: 'running'` and queries `RunnerService.getStats()` in batches of 5.

---

## 5. Background Lifecycle Jobs & Graceful Shutdown

`backend/src/services/lifecycle.ts` starts background maintenance loops on API boot (skipped when `NODE_ENV === 'test'`):

- Free-tier 7-day active cycle checks, 24-hour reminder emails, and pausing unrenewed containers.
- Container reconciliation (syncing database state with exited/crashed/OOM-killed Docker containers).
- Storage quota enforcement and recurring billing/tier expiration handling (e.g., 72-hour Weekend Hackathon Pass expiry).

On `SIGTERM` or `SIGINT`, `backend/src/index.ts` clears the stats interval, stops lifecycle jobs, closes Socket.IO, drains HTTP connections, disconnects Prisma and Redis, and enforces a 10-second hard exit timeout.

---

## 6. Related Docs

- [`deployment-engine.md`](deployment-engine.md) — How code builds and runs inside isolated containers
- [`api-reference.md`](api-reference.md) — REST and WebSocket endpoints
- [`security-and-operations.md`](security-and-operations.md) — Data model, CI/CD, and security architecture
