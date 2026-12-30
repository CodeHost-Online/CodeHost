# MCP Server & AI Integration

CodeHost ships a native **Streamable HTTP JSON-RPC 2.0 Model Context Protocol (MCP)** server so LLMs and coding agents (Claude Desktop, Cursor, Windsurf, Antigravity, custom agents) can create projects, write files, trigger builds, inspect logs, diagnose failures, and manage plans autonomously.

---

## 1. Connection & Discovery

- **Discovery (`GET`)**: `https://api.code-host.online/mcp` (includes SEP-973 `serverInfo` icons/metadata)
- **JSON-RPC Endpoint (`POST`)**: `https://api.code-host.online/mcp` (alias: `https://api.code-host.online/api/mcp`)
- **Protocol Version**: `2024-11-05`
- **Authentication**:
  - Header `Authorization: Bearer <MCP_JWT_TOKEN>` (mint a **90-day JWT** from `/dashboard/profile` or `POST /auth/mcp-token`), **or**
  - Call `codehost_login` with `{ identifier, password }` and pass `token` in subsequent tool arguments.

### Example Client Configuration

```json
{
  "mcpServers": {
    "codehost": {
      "url": "https://api.code-host.online/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_90_DAY_MCP_TOKEN"
      }
    }
  }
}
```

### Supported JSON-RPC Methods
- `initialize`
- `notifications/initialized`
- `ping`
- `prompts/list` & `prompts/get`
- `resources/list` & `resources/read`
- `tools/list` & `tools/call`

---

## 2. All 17 MCP Tools

Implemented across `backend/src/routes/mcp.ts`, `backend/src/mcp/catalog.ts`, and `backend/src/mcp/intelligence.ts`.

| # | Tool Name | Auth | Required Args | Summary |
|---|---|---|---|---|
| 1 | `codehost_login` | Public | `identifier`, `password` | Exchange email/username + password for a JWT |
| 2 | `get_account_context` | Yes | — | Account tier, wallet balance, slots, verified milestones, certificate URL, recommendations |
| 3 | `list_projects` | Yes | — | List owned projects with status, tier, live URL, and deep links |
| 4 | `get_project` | Yes | `projectId` | Non-secret config (`envVars` keys only, never values) + latest 5 deployments |
| 5 | `diagnose_project` | Yes | `projectId` | Exit code / OOMKilled checks, build logs, source check, 7-day renewal status, doc links |
| 6 | `create_project` | Yes | `name` | Create project/subdomain (`3–50` lowercase alphanumeric/hyphen chars); optional `tier`, commands, `envVars` |
| 7 | `update_project_config` | Yes | `projectId` | Update commands, `envVars`, `customDomain` (paid tiers), or `tier` (`confirmPlanChange: true` required for paid upgrades) |
| 8 | `deploy_github` | Yes | `projectId`, `repoUrl` | Clone and deploy a public GitHub repo (`branch?`, `subdir?`) |
| 9 | `write_project_files` | Yes | `projectId`, `files` | Write `Array<{ path, content }>` directly into project workspace |
| 10 | `deploy_files` | Yes | `projectId` | Build and launch container from saved workspace files |
| 11 | `get_project_logs` | Yes | `projectId` | Live stdout/stderr logs (`tail?`), build status, and newly unlocked milestones |
| 12 | `control_project` | Yes | `projectId`, `action` | `restart`, `stop`, `redeploy`, `renew` (+7d free cycle), or `delete` (`confirm: true` required) |
| 13 | `claim_certificate` | Yes | — | Check eligibility and claim Certified Cloud Deployer certificate |
| 14 | `get_wallet_and_tiers` | Yes | — | Wallet balance, `serverLimit`, full tier and credit pack specs |
| 15 | `get_pricing_and_plans` | Optional | — | Live tier comparisons, credit bundles, slot unlock pricing, Hackathon Pass details |
| 16 | `search_docs` | Public | `query` | Natural-language search over CodeHost docs with `/docs#...` deep links (`limit?`) |
| 17 | `navigate_platform` | Optional | `intent` | Resolve validated deep links for billing, hackathon pass, settings, logs, docs, status, or certificates |

---

## 3. MCP Resources (5)

| URI | Purpose |
|---|---|
| `codehost://docs/overview` | Platform overview and capabilities |
| `codehost://docs/index` | Documentation index and anchors |
| `codehost://docs/troubleshooting` | Deployment & runtime troubleshooting guide |
| `codehost://config/tiers` | Live tier & credit pack definitions from `@codehost/config` |
| `codehost://navigation/routes` | Validated frontend route & deep-link map |

---

## 4. MCP Prompts (3)

- `deploy_workspace` — End-to-end prompt guiding an agent to create a project, write files, deploy, and verify live logs.
- `troubleshoot_deployment` — Structured diagnostic flow using `diagnose_project` and `get_project_logs`.
- `choose_plan` — Compares workload requirements against live tiers, Hackathon Pass, and credit bundles.

---

## 5. Machine-Readable Documentation (`llms*.txt`)

Served directly from `frontend/public/` and indexed in `robots.txt` and `sitemap.xml`:

- **`https://code-host.online/llms.txt`** — Concise platform summary, tiers, stacks, and MCP quickstart.
- **`https://code-host.online/llms-full.txt`** — Extended REST API reference and full MCP tool JSON schemas.

When adding or changing MCP tools, public endpoints, or pricing, update `frontend/public/llms.txt`, `frontend/public/llms-full.txt`, and this guide in the same PR.

---

## 6. Related Docs

- [`api-reference.md`](api-reference.md) — REST endpoints and token lifecycle
- [`billing-and-tiers.md`](billing-and-tiers.md) — Live values exposed by `get_pricing_and_plans`
- [`../AGENT.md`](../AGENT.md) — Guide for AI agents contributing code to this repository
