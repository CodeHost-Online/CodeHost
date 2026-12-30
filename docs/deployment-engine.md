# Deployment Engine

CodeHost builds and runs user workloads inside isolated Docker containers managed by `backend/src/services/builder.ts`, `runner.ts`, `deploy-lock.ts`, and `lifecycle.ts`.

---

## 1. Supported Deployment Sources

| Source | Endpoint / Mechanism | Details |
|---|---|---|
| **Starter Templates** | Dashboard `/dashboard/new?template=<id>` | Writes starter files into the project workspace and immediately triggers `/files/:projectId/deploy`. |
| **Public GitHub Repo** | `POST /deployments/:projectId/github` | Accepts `{ repoUrl, branch?, subdir? }`. Validates URL against SSRF, credentials, and git-option injection. *Automated push webhooks are coming soon.* |
| **ZIP Archive Upload** | `POST /deployments/:projectId` | Multipart upload (`code` field), maximum **50 MB**. Returns `413` if oversized, `400` if non-`.zip`. |
| **File Manager & MCP** | `POST /files/:projectId` → `POST /files/:projectId/deploy` | Browser File Manager or AI agent (`write_project_files` + `deploy_files`). Uses `resolveSafeProjectPath` to prevent traversal. |

Single-wrapper archives (e.g., GitHub's `MyApp-main/` top-level folder) are detected and unwrapped automatically.

---

## 2. Automatic Stack Detection & Port Resolution

Before generating a Dockerfile, `BuilderService` scans the project source tree (and ignores previously auto-generated Dockerfiles when re-detecting):

- **User-provided `Dockerfile` / `dockerfileOverride`**: Takes priority and bypasses automatic detection.
- **Full-stack monorepos**: Detects `frontend` + Python `backend` and `client` + Node.js `server` layouts.
- **Auto-detected stacks (20+)**: Next.js, Vite, React/Vue/Svelte/Astro static builds, Node.js/Express, Bun, Deno, Python (FastAPI, Django, Flask, bare Python), Go, Rust, Java (including Gradle), PHP, .NET, Ruby, and Static HTML fallback.
- **Webroot hygiene**: Strips `Dockerfile` and `.env` from Static HTML and PHP webroots so secrets and build specs are never served publicly.

### Port Auto-Detection
CodeHost automatically resolves the container's listening port by scanning:
1. `Dockerfile` (`EXPOSE` and `ENV PORT`)
2. `nginx.conf` (`listen` directives)
3. Built Docker image `ExposedPorts`

Traffic is routed from the reverse proxy (`VIRTUAL_HOST`, `LETSENCRYPT_HOST`) straight to the resolved container port.

---

## 3. Build Pipeline & Concurrency Locks

1. **Email verification & slot check**: Unverified accounts cannot deploy; project creation enforces `serverLimit`.
2. **Distributed Redis deploy lock** (`backend/src/services/deploy-lock.ts`): Acquires an atomic per-project lock so overlapping builds cannot race. Concurrent deploy attempts receive **`409 Conflict`**.
3. **CodeHost Shield scan** (`BuilderService.scanSourceForProhibitedWorkloads`): Blocks prohibited workloads (proxies, VPNs, tunnels, Nezha C2, obfuscated droppers, keep-alive bundles, crypto miners, and banned env vars) *before* Docker builds run.
4. **Build sandbox limits**:
   - **Free tier**: 512 MB RAM build sandbox, 3-minute timeout, **10 builds/day**.
   - **Paid tiers & Hackathon Pass**: 2 GB RAM build sandbox, 10-minute timeout, **unlimited daily builds**.
5. **Runtime swap & health routing**: Replaces the previous `codehost-run-<projectId>` container on the `proxy` Docker network and streams stdout/stderr logs in real time.

---

## 4. Container Isolation & Runtime Guarantees

Every deployed container (`codehost-run-<projectId>`) runs with:

- **Security options**: `no-new-privileges:true`
- **cgroup limits**: Strict `Memory`, `MemorySwap`, CPU (`NanoCpus`), and `PidsLimit: 128` mapped from `packages/config/tiers.ts`
- **Log rotation**: Docker `json-file` driver (`max-size: 10m`, `max-file: 3`)
- **Restart policy**: `on-failure` with `MaximumRetryCount: 3`
- **Network**: Connected to the `proxy` bridge network without host networking access
- **Log demuxing**: UTF-8-safe frame reassembly (`createDockerLogDemuxer` in `@codehost/docker`)

---

## 5. Project Lifecycle & 7-Day Free Renewal Cycle

| Status | Meaning |
|---|---|
| `idle` | Newly created project with no deployed build yet (`UNDEPLOYED` in UI; `Start`/`Redeploy`/`Stop`/`Open App` disabled until first deploy) |
| `building` | Active Docker image build in progress (holding Redis deploy lock) |
| `running` | Live container serving traffic over HTTPS |
| `stopped` | Manually stopped or paused after 7-day free-tier window / zero credit balance |
| `failed` | Last build or startup failed — inspect live terminal logs or call `diagnose_project` via MCP |

- **Free Tier (`₹0`)**: Containers stay active for **7 days (168 hours)** per cycle. CodeHost emails a 1-click renewal link **24 hours before pausing**. Renew anytime via email link, the project console (`Renew (+7 Days)`), or MCP (`control_project` with `action: "renew"`).
- **Paid Tiers (`Basic`, `Pro`, `Business`) & Hackathon Pass**: Run **24/7 always-on** with no weekly renewal required.

---

## 6. Custom Domains & Subdomains

- Every project automatically gets `https://<project-name>.code-host.online` with automated Let's Encrypt TLS.
- **Custom domains** (apex or subdomain) are supported on `Basic`, `Pro`, and `Business` tiers: configure an `A` record pointing to the cluster IP and set `customDomain` in project **Settings** (or via MCP `update_project_config`). TLS certificates are issued automatically.

---

## 7. Related Docs

- [`api-reference.md`](api-reference.md) — Deployment, project, file, and WebSocket endpoints
- [`mcp-and-ai.md`](mcp-and-ai.md) — Deploying and diagnosing via AI agents
- [`security-and-operations.md`](security-and-operations.md) — Shield scanner rules and custom error pages
