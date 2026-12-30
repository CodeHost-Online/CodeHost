# CodeHost Documentation

Welcome to the repository documentation for **CodeHost** (`https://code-host.online`), a developer-first Platform as a Service (PaaS) built as a Turborepo monorepo.

If you are an **AI coding agent** contributing to this repository, start with [`../AGENT.md`](../AGENT.md).

## Guides

| Document | Description |
|---|---|
| [`architecture.md`](architecture.md) | Monorepo workspace map, runtime topology, shared packages, Socket.IO architecture, and background lifecycle jobs |
| [`local-development.md`](local-development.md) | Prerequisites, complete environment variable reference, running locally with Compose or Turborepo, linting, building, and testing |
| [`deployment-engine.md`](deployment-engine.md) | Deploy sources (Templates, GitHub, ZIP, File Manager/MCP), 20+ stack detection, port detection, Redis locks, sandbox isolation, and the 7-day free renewal cycle |
| [`api-reference.md`](api-reference.md) | Control Plane REST API (`https://api.code-host.online`), authentication & JWT revocation, mounted routers, Socket.IO events, and error responses |
| [`mcp-and-ai.md`](mcp-and-ai.md) | Streamable HTTP JSON-RPC 2.0 MCP server (`/mcp`), client setup, all 17 tools, 5 resources, 3 prompts, and `llms*.txt` |
| [`billing-and-tiers.md`](billing-and-tiers.md) | Prepaid credit model (`1 cr = ₹1.60 / $0.02`), resource tiers, credit packs, Hackathon Pass, slot unlocks, Razorpay verification, and referrals |
| [`security-and-operations.md`](security-and-operations.md) | `CodeHost Shield` workload scanning, validation/abuse guards, Prisma data model, maintenance mode, CI/CD, and VPS operations |

## Other Key Files

- [`../README.md`](../README.md) — Project overview, capabilities, quick start, and license
- [`../AGENT.md`](../AGENT.md) — Invariants, task playbooks, and CI checklist for AI coding agents
- [`../frontend/public/llms.txt`](../frontend/public/llms.txt) — Concise machine-readable summary served at `/llms.txt`
- [`../frontend/public/llms-full.txt`](../frontend/public/llms-full.txt) — Extended machine-readable API & MCP reference served at `/llms-full.txt`
