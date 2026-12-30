<p align="center">
  <img src="frontend/public/logo.svg" alt="CodeHost Logo" width="120" />
</p>

<h1 align="center">CodeHost</h1>

<p align="center">
  <strong>Cloud Platform &amp; PaaS Built for Developers and Students</strong><br>
  <em>Deploy repositories, starter templates, ZIP archives, and Docker containers in seconds with automated HTTPS, isolated sandboxes, AI-native MCP tools, and transparent prepaid credits.</em>
</p>

<p align="center">
  <a href="https://code-host.online"><img src="https://img.shields.io/badge/Production-Live%20Platform-0052FF?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Platform"></a>
  <a href="https://github.com/CodeHost-Online/CodeHost/actions/workflows/deploy.yml"><img src="https://github.com/CodeHost-Online/CodeHost/actions/workflows/deploy.yml/badge.svg" alt="CI/CD Status"></a>
  <a href="https://discord.gg/gsh2qpEXT4"><img src="https://img.shields.io/badge/Discord-Join%20Community-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord"></a>
  <img src="https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge" alt="License">
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/Docker-Containers-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker">
</p>

---

## Overview

**CodeHost** is a developer-first Platform as a Service (PaaS) built as a Turborepo monorepo. It removes server administration by auto-detecting 20+ frameworks, building isolated Docker containers behind an automated Let's Encrypt TLS edge proxy, streaming live logs over authenticated Socket.IO connections, and exposing a native **Model Context Protocol (MCP)** server so AI coding agents can deploy and troubleshoot apps directly.

- **Live Platform**: [https://code-host.online](https://code-host.online)
- **Web Documentation**: [https://code-host.online/docs](https://code-host.online/docs)
- **System Status**: [https://code-host.online/status](https://code-host.online/status)
- **MCP Server**: `https://api.code-host.online/mcp`
- **LLM Context**: [llms.txt](https://code-host.online/llms.txt) | [llms-full.txt](https://code-host.online/llms-full.txt)
- **Discord Community**: [https://discord.gg/gsh2qpEXT4](https://discord.gg/gsh2qpEXT4)

---

## Key Capabilities

- **One-Click Starter Templates**: Launch pre-configured web, backend, and AI starter projects that write real files and trigger deployment automatically upon creation.
- **Multi-Source Deployments**:
  - **Public GitHub Repositories** (`repoUrl`, `branch`, optional `subdir`) — automated push webhooks are coming soon.
  - **ZIP Uploads** (up to 50 MB) directly from the dashboard console.
  - **Built-in Browser File Manager** for creating, editing, and deploying files inline.
  - **AI / MCP Direct File Deployment** via `write_project_files` and `deploy_files`.
- **Universal Stack Auto-Detection**: Zero-config Docker image generation for Next.js, Node.js, Express, Bun, Deno, Python (FastAPI, Django, Flask), Go, Rust, Java, PHP, .NET, Ruby, Static HTML, and custom `Dockerfile` overrides.
- **7-Day Renewable Free Tier & 24/7 Paid Tiers**:
  - Free-tier containers (`₹0`) stay online on a **7-day renewable active cycle** with a 24-hour email reminder and 1-click renewal.
  - Paid tiers (`Basic`, `Pro`, `Business`) and the **Weekend Hackathon Pass** run **24/7 always-on**.
- **Automated Subdomains & Custom Domains**: Every project gets a free `https://<project-name>.code-host.online` subdomain with automated Let's Encrypt TLS. Custom apex and subdomains with automated SSL are included on paid tiers.
- **External Databases & Environment Variables**: Configure `DATABASE_URL`, `REDIS_URL`, and secrets via Table or Raw JSON / `.env` editor. One-click managed databases are on the roadmap (*coming soon*).
- **Transparent Prepaid Credits & Referrals**: Zero-overage guarantee (`1 credit = ₹1.60 / $0.02`) via Razorpay (UPI, Cards, NetBanking). Self-serve `+1` permanent slot unlocks cost `25 cr`; referrals reward `+50 cr` to referrers and `+25 cr` to verified referees.
- **Security & Reliability**: `CodeHost Shield` workload scanner, Redis atomic per-project deploy locks (`409 Conflict`), cgroup RAM/CPU/PIDs limits (`PidsLimit: 128`, `no-new-privileges:true`), live authenticated Socket.IO logs, and verifiable deployment certificates.
- **AI-Native MCP Server**: Streamable HTTP JSON-RPC 2.0 server at `https://api.code-host.online/mcp` with **17 tools**, **5 resources**, **3 prompts**, and SEP-973 brand icons.

---

## Documentation

Full platform documentation lives in [`docs/`](docs/README.md):

| Guide | What It Covers |
|---|---|
| [`docs/README.md`](docs/README.md) | Documentation hub and quick navigation |
| [`docs/architecture.md`](docs/architecture.md) | Monorepo layout, runtime topology, shared packages, background jobs |
| [`docs/local-development.md`](docs/local-development.md) | Prerequisites, environment variables, local dev, lint, build & tests |
| [`docs/deployment-engine.md`](docs/deployment-engine.md) | Deploy sources, stack/port detection, deploy locks, sandbox limits, 7-day cycle |
| [`docs/api-reference.md`](docs/api-reference.md) | REST endpoints, JWT/MCP auth, Socket.IO events, error codes |
| [`docs/mcp-and-ai.md`](docs/mcp-and-ai.md) | Streamable HTTP MCP server, all 17 tools, 5 resources, 3 prompts, `llms.txt` |
| [`docs/billing-and-tiers.md`](docs/billing-and-tiers.md) | Resource tiers, credit bundles, Hackathon Pass, Razorpay webhooks, referrals |
| [`docs/security-and-operations.md`](docs/security-and-operations.md) | CodeHost Shield, abuse guards, Prisma schema, maintenance mode, CI/CD & VPS ops |
| [`AGENT.md`](AGENT.md) | Contributor guide and invariants for AI coding agents |

---

## System Architecture

```text
                              [ Incoming HTTPS Traffic ]
                                          |
                                          v
                   +---------------------------------------------+
                   |      Nginx Reverse Proxy + ACME TLS         |
                   |  - Automated Let's Encrypt Certificates     |
                   |  - Wildcard *.code-host.online & Custom DNS |
                   +----------------------+----------------------+
                                          |
                  +-----------------------+-----------------------+
                  v                                               v
   +------------------------------+               +------------------------------+
   |   Frontend Web (Next.js 16)  |               |  Control Plane API (Express) |
   |  - App Router & Standalone   |<--Socket.IO-->|  - JWT + OAuth (Google, GH)  |
   |  - Tailwind CSS 4 + Radix UI |               |  - MCP Server (/mcp)         |
   |  - Razorpay Checkout         |               |  - Prisma (PostgreSQL 15)    |
   +------------------------------+               |  - Redis 7 (Locks & Revoke)  |
                                                  +--------------+---------------+
                                                                 |
                                                                 v
                                                  +------------------------------+
                                                  |       Docker Runtime         |
                                                  |  - Isolated App Containers   |
                                                  |  - cgroup CPU / RAM / PIDs   |
                                                  |  - Live Log & Stats Stream   |
                                                  +------------------------------+
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16 (App Router, standalone), React 19, TypeScript 5, Tailwind CSS 4, Radix UI, Lucide React, Recharts, Socket.IO Client, React Hook Form + Zod |
| **Backend** | Express 4, TypeScript 5 (ESM), Socket.IO 4, Zod, Nodemailer, Razorpay SDK, `express-rate-limit`, Multer, `adm-zip`, `tar-fs` |
| **Database & Cache** | PostgreSQL 15 (Prisma ORM 5.22), Redis 7 (`ioredis`) |
| **Infrastructure** | Docker Engine, Docker Compose, Nginx + ACME companion, GitHub Actions + GHCR, Turborepo |
| **Payments** | Razorpay (INR — UPI, Cards, NetBanking) |

---

## Resource Plans & Credit Bundles

Single source of truth: [`packages/config/tiers.ts`](packages/config/tiers.ts). (`1 credit = ₹1.60 INR / $0.02 USD`)

| Tier | Credits / Month | Monthly Price | RAM | vCPU | NVMe Storage | Max Projects | Uptime Policy | Custom Domains | Daily Builds |
|---|---|---|---|---|---|---|---|---|---|
| **Free** | 0 | ₹0 | 128 MB | 0.5 | 1 GB | 1 (+1 slot / 25 cr) | 7-day renewable cycle | `.code-host.online` only | 10 / day |
| **Basic** | 50 | ₹80 ($1.00) | 256 MB | 1.0 | 2 GB | 3 | 24/7 Always-On | Included (Free TLS) | Unlimited |
| **Pro** | 150 | ₹240 ($3.00) | 512 MB | 2.0 | 5 GB | 5 | 24/7 Always-On | Included (Free TLS) | Unlimited |
| **Business** | 400 | ₹640 ($8.00) | 1 GB | 4.0 | 10 GB | 10 | 24/7 Always-On | Included (Free TLS) | Unlimited |
| **Hackathon Pass** | +50 bonus | ₹49 (72h one-time) | 512 MB | 2.0 | 5 GB | Up to 5 | 24/7 Always-On | Included (Free TLS) | Unlimited |

**Credit Top-Up Bundles:** Starter (`50 cr` / ₹80), Developer (`100 cr` / ₹160), Team (`300 cr` / ₹400, 17% savings), Pro Scale (`600 cr` / ₹720, 25% savings), or Custom (`>= 10 cr` / ₹16).

---

## Local Development & Self-Hosting

See [`docs/local-development.md`](docs/local-development.md) for the complete environment variable table and troubleshooting notes.

### Prerequisites
- Node.js 20+ and npm 10+
- Docker Engine and Docker Compose
- Git

### Quick Start (Docker Compose)
```bash
git clone https://github.com/CodeHost-Online/CodeHost.git
cd CodeHost

cp infra/.env.example infra/.env
# Edit infra/.env with DB credentials, JWT_SECRET, JWT_REFRESH_SECRET, and optional OAuth/SMTP/Razorpay keys

docker network create proxy
docker compose -f infra/docker-compose.yml up -d
```

### Verify Changes (Matches CI)
```bash
npm ci
DATABASE_URL=postgresql://user:pass@localhost:5432/codehost npx prisma generate --schema=database/prisma/schema.prisma
DATABASE_URL=postgresql://user:pass@localhost:5432/codehost npx prisma validate --schema=database/prisma/schema.prisma
npm run lint --workspace=frontend
NEXT_PUBLIC_API_URL=https://api.code-host.online npm run build
npm test
```

---

## Repository Structure

```text
CodeHost/
├── backend/         # Express TypeScript API server (@codehost/api) & unit tests
├── billing/         # Standalone billing service (@codehost/billing)
├── database/        # Prisma schema, migrations, and client (@codehost/database)
├── docs/            # Platform technical documentation (Markdown)
├── frontend/        # Next.js 16 web application (web) & llms*.txt
├── infra/           # Docker Compose, .env.example, custom error pages
├── packages/        # Shared packages: config, docker, logger, redis, types
├── .github/         # CI/CD workflow (deploy.yml)
├── AGENT.md         # Instructions for AI coding agents contributing to CodeHost
├── Dockerfile       # Multi-stage build (deps, api-builder, web-builder, api, web)
├── turbo.json       # Turborepo task pipeline
└── package.json     # npm workspaces root
```

---

## Contributing

Contributions, bug reports, and feature PRs are welcome:
1. Fork [`CodeHost-Online/CodeHost`](https://github.com/CodeHost-Online/CodeHost).
2. Create a feature branch (`git checkout -b feat/your-change`).
3. Follow repository conventions and verify all CI checks pass locally.
4. **Using an AI coding agent?** Point it at [`AGENT.md`](AGENT.md) first so it respects platform invariants, ESM rules, React Compiler lint checks, and security guards.
5. Open a Pull Request against `main`.

---

## License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for details.

Maintained by [CodeHost Online](https://github.com/CodeHost-Online) — founded by [Arsh Pathan](https://github.com/Arsh-Pathan).
