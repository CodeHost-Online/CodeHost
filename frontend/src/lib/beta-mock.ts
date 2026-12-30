'use client';

export function isBetaMode(): boolean {
  if (process.env.NEXT_PUBLIC_BETA_MODE === 'true') {
    if (typeof window !== 'undefined' && !localStorage.getItem('token')) {
      localStorage.setItem('token', 'beta-demo-token');
    }
    return true;
  }
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('beta') === '1') {
    localStorage.setItem('codehost_beta_mode', '1');
    if (!localStorage.getItem('token')) {
      localStorage.setItem('token', 'beta-demo-token');
    }
    return true;
  }
  if (params.get('beta') === '0') {
    localStorage.removeItem('codehost_beta_mode');
    return false;
  }
  if (localStorage.getItem('codehost_beta_mode') === '1') {
    if (!localStorage.getItem('token')) {
      localStorage.setItem('token', 'beta-demo-token');
    }
    return true;
  }
  return false;
}

export interface BetaUser {
  id: string;
  email: string;
  username: string;
  name: string;
  role: string;
  tier: string;
  serverLimit: number;
  emailVerified: boolean;
  createdAt: string;
}

export interface BetaTransaction {
  id: string;
  amount: number;
  type: string;
  description: string;
  createdAt: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
}

export interface BetaProject {
  id: string;
  name: string;
  status: string;
  tier: string;
  port: number;
  buildCommand?: string;
  startCommand?: string;
  dockerfileOverride?: string;
  envVars?: Record<string, string>;
  repoUrl?: string;
  repoBranch?: string;
  repoSubdir?: string;
  customDomain?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BetaDeployment {
  id: string;
  status: string;
  source: string;
  logs: string;
  createdAt: string;
}

export interface BetaFileItem {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  children?: BetaFileItem[];
  updatedAt?: string;
}

interface BetaState {
  user: BetaUser;
  wallet: { id: string; balance: number };
  transactions: BetaTransaction[];
  projects: BetaProject[];
  deployments: Record<string, BetaDeployment[]>;
  files: Record<string, Record<string, string>>;
  logs: Record<string, string>;
}

const STORAGE_KEY = 'codehost_beta_state_v1';

const BETA_TIERS = [
  { id: 'free', label: 'Free', memory: 128 * 1024 * 1024, cpus: 0.25, storage: 512 * 1024 * 1024, creditsPerMonth: 0, maxProjects: 2, priceInr: 0 },
  { id: 'basic', label: 'Basic', memory: 256 * 1024 * 1024, cpus: 0.5, storage: 1024 * 1024 * 1024, creditsPerMonth: 50, maxProjects: 5, priceInr: 80 },
  { id: 'pro', label: 'Pro', memory: 512 * 1024 * 1024, cpus: 1, storage: 2 * 1024 * 1024 * 1024, creditsPerMonth: 150, maxProjects: 15, priceInr: 240 },
  { id: 'business', label: 'Business', memory: 1024 * 1024 * 1024, cpus: 2, storage: 5 * 1024 * 1024 * 1024, creditsPerMonth: 400, maxProjects: 50, priceInr: 640 },
];

const BETA_PACKAGES = [
  { credits: 50, priceInr: 80, priceUsd: 1.0, label: 'Starter', savings: null },
  { credits: 100, priceInr: 160, priceUsd: 2.0, label: 'Developer', savings: 'Popular' },
  { credits: 300, priceInr: 400, priceUsd: 5.0, label: 'Team', savings: '17% savings' },
  { credits: 600, priceInr: 720, priceUsd: 9.0, label: 'Pro Scale', savings: '25% savings' },
];

function createDefaultState(): BetaState {
  const now = Date.now();
  const iso = (offsetMs = 0) => new Date(now + offsetMs).toISOString();

  return {
    user: {
      id: 'beta-user-1',
      email: 'beta@code-host.online',
      username: 'betatester',
      name: 'Beta Tester',
      role: 'USER',
      tier: 'pro',
      serverLimit: 5,
      emailVerified: true,
      createdAt: iso(-14 * 86400_000),
    },
    wallet: { id: 'beta-wallet-1', balance: 250 },
    transactions: [
      {
        id: 'tx-beta-1001',
        amount: 150,
        type: 'purchase',
        description: 'Developer Pack (150 Credits)',
        createdAt: iso(-2 * 86400_000),
        razorpayOrderId: 'order_beta_901234',
        razorpayPaymentId: 'pay_beta_881209',
      },
      {
        id: 'tx-beta-1002',
        amount: -50,
        type: 'tier_charge',
        description: 'Monthly Basic Tier renewal (node-api-worker)',
        createdAt: iso(-4 * 86400_000),
      },
      {
        id: 'tx-beta-1003',
        amount: 100,
        type: 'purchase',
        description: 'Developer Pack (100 Credits)',
        createdAt: iso(-9 * 86400_000),
        razorpayOrderId: 'order_beta_704112',
        razorpayPaymentId: 'pay_beta_662310',
      },
      {
        id: 'tx-beta-1004',
        amount: 50,
        type: 'referral_bonus',
        description: 'Welcome & Referral Bonus',
        createdAt: iso(-14 * 86400_000),
      },
    ],
    projects: [
      {
        id: 'beta-proj-1',
        name: 'nextjs-portfolio',
        status: 'running',
        tier: 'pro',
        port: 3000,
        buildCommand: 'npm run build',
        startCommand: 'npm start',
        envVars: {
          NODE_ENV: 'production',
          NEXT_PUBLIC_SITE_URL: 'https://nextjs-portfolio.code-host.online',
          PORT: '3000',
        },
        repoUrl: 'https://github.com/CodeHost-Online/nextjs-starter',
        repoBranch: 'main',
        createdAt: iso(-10 * 86400_000),
        updatedAt: iso(-120_000),
      },
      {
        id: 'beta-proj-2',
        name: 'fastapi-backend',
        status: 'stopped',
        tier: 'free',
        port: 8000,
        buildCommand: 'pip install -r requirements.txt',
        startCommand: 'uvicorn main:app --host 0.0.0.0 --port 8000',
        envVars: {
          PYTHONUNBUFFERED: '1',
          ENV: 'beta',
        },
        repoUrl: 'https://github.com/CodeHost-Online/fastapi-starter',
        repoBranch: 'main',
        createdAt: iso(-7 * 86400_000),
        updatedAt: iso(-3600_000),
      },
      {
        id: 'beta-proj-3',
        name: 'node-api-worker',
        status: 'running',
        tier: 'basic',
        port: 4000,
        buildCommand: 'npm install',
        startCommand: 'node src/index.js',
        envVars: {
          LOG_LEVEL: 'info',
          PORT: '4000',
        },
        createdAt: iso(-5 * 86400_000),
        updatedAt: iso(-600_000),
      },
    ],
    deployments: {
      'beta-proj-1': [
        {
          id: 'dep-beta-101',
          status: 'success',
          source: 'github',
          logs: '> Cloning repository...\n> Installing dependencies (npm ci)...\n> Running npm run build...\n> Compiled successfully in 14.2s\n> Container started on port 3000\n> Your app is now live!',
          createdAt: iso(-2 * 3600_000),
        },
        {
          id: 'dep-beta-100',
          status: 'failed',
          source: 'zip',
          logs: '> Extracting archive...\n> Installing dependencies...\n> Error: Missing NEXT_PUBLIC_SITE_URL environment variable during build.',
          createdAt: iso(-26 * 3600_000),
        },
      ],
      'beta-proj-2': [
        {
          id: 'dep-beta-201',
          status: 'success',
          source: 'github',
          logs: '> Installing Python 3.11 dependencies...\n> Uvicorn ready on 0.0.0.0:8000',
          createdAt: iso(-3 * 86400_000),
        },
      ],
      'beta-proj-3': [
        {
          id: 'dep-beta-301',
          status: 'success',
          source: 'files',
          logs: '> Building Node.js worker...\n> Server listening on port 4000\n> Your app is now live!',
          createdAt: iso(-1 * 86400_000),
        },
      ],
    },
    files: {
      'beta-proj-1': {
        'package.json': JSON.stringify(
          {
            name: 'nextjs-portfolio',
            version: '1.0.0',
            private: true,
            scripts: {
              dev: 'next dev',
              build: 'next build',
              start: 'next start',
            },
            dependencies: {
              next: '16.1.6',
              react: '19.2.3',
              'react-dom': '19.2.3',
            },
          },
          null,
          2
        ),
        'src/app/page.tsx': `export default function HomePage() {\n  return (\n    <main style={{ padding: '3rem', fontFamily: 'system-ui' }}>\n      <h1>CodeHost Beta Preview</h1>\n      <p>Edit this file directly in the Project Code Console UI.</p>\n    </main>\n  );\n}\n`,
        'src/app/api/health/route.ts': `import { NextResponse } from 'next/server';\n\nexport async function GET() {\n  return NextResponse.json({ status: 'ok', env: 'beta' });\n}\n`,
        'README.md': `# Next.js Portfolio\n\nHosted on CodeHost Beta UI.\n`,
        '.env.example': `NODE_ENV=production\nPORT=3000\n`,
      },
      'beta-proj-2': {
        'main.py': `from fastapi import FastAPI\n\napp = FastAPI(title="CodeHost Beta API")\n\n@app.get("/health")\ndef health():\n    return {"status": "ok", "mode": "beta"}\n`,
        'requirements.txt': `fastapi==0.115.0\nuvicorn[standard]==0.32.0\n`,
        'README.md': `# FastAPI Backend\n\nPython API starter running on CodeHost.\n`,
      },
      'beta-proj-3': {
        'package.json': JSON.stringify(
          {
            name: 'node-api-worker',
            version: '1.0.0',
            scripts: { start: 'node src/index.js' },
          },
          null,
          2
        ),
        'src/index.js': `const http = require('http');\nconst port = process.env.PORT || 4000;\n\nhttp.createServer((req, res) => {\n  res.writeHead(200, { 'Content-Type': 'application/json' });\n  res.end(JSON.stringify({ ok: true, service: 'node-api-worker' }));\n}).listen(port, () => console.log('Listening on', port));\n`,
      },
    },
    logs: {
      'beta-proj-1': [
        `${iso(-60_000)} > nextjs-portfolio@1.0.0 start`,
        `${iso(-55_000)} > next start -p 3000`,
        `${iso(-50_000)} Ready in 412ms on http://0.0.0.0:3000`,
        `${iso(-30_000)} "GET / HTTP/1.1" 200 4812`,
        `${iso(-15_000)} "GET /api/health HTTP/1.1" 200 42`,
      ].join('\n'),
      'beta-proj-2': 'Container not running.',
      'beta-proj-3': [
        `${iso(-45_000)} > node src/index.js`,
        `${iso(-40_000)} Listening on 4000`,
        `${iso(-10_000)} "GET / HTTP/1.1" 200 64`,
      ].join('\n'),
    },
  };
}

function loadState(): BetaState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as BetaState;
  } catch {
    const fresh = createDefaultState();
    return fresh;
  }
}

function saveState(state: BetaState) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function resetBetaState() {
  const fresh = createDefaultState();
  saveState(fresh);
  return fresh;
}

function buildFileTree(fileMap: Record<string, string>): BetaFileItem[] {
  const root: BetaFileItem[] = [];

  for (const [fullPath, content] of Object.entries(fileMap)) {
    const parts = fullPath.split('/').filter(Boolean);
    let currentLevel = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const partialPath = parts.slice(0, i + 1).join('/');
      const isFile = i === parts.length - 1;

      if (isFile) {
        if (part === '.keep') continue;
        currentLevel.push({
          name: part,
          path: partialPath,
          type: 'file',
          size: content.length,
          updatedAt: new Date().toISOString(),
        });
      } else {
        let dir = currentLevel.find((item) => item.type === 'directory' && item.path === partialPath);
        if (!dir) {
          dir = {
            name: part,
            path: partialPath,
            type: 'directory',
            children: [],
          };
          currentLevel.push(dir);
        }
        currentLevel = dir.children!;
      }
    }
  }

  const sortTree = (items: BetaFileItem[]) => {
    items.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const item of items) {
      if (item.children) sortTree(item.children);
    }
  };

  sortTree(root);
  return root;
}

export function simulateBetaPayment(opts: {
  credits?: number;
  planType?: 'hackathon';
  label?: string;
}) {
  const state = loadState();
  const now = new Date().toISOString();
  const id = `tx-beta-${Date.now()}`;

  if (opts.planType === 'hackathon') {
    state.user.tier = 'pro';
    state.user.serverLimit = Math.max(state.user.serverLimit, 10);
    const tx: BetaTransaction = {
      id,
      amount: 100,
      type: 'purchase',
      description: 'Weekend Hackathon Pass (72h Pro Access + 100 Bonus Credits)',
      createdAt: now,
      razorpayOrderId: `order_beta_${Date.now().toString().slice(-6)}`,
      razorpayPaymentId: `pay_beta_${Date.now().toString().slice(-6)}`,
    };
    state.wallet.balance += 100;
    state.transactions.unshift(tx);
    saveState(state);
    return { success: true, transaction: tx, wallet: state.wallet };
  }

  const credits = opts.credits || 100;
  const tx: BetaTransaction = {
    id,
    amount: credits,
    type: 'purchase',
    description: opts.label || `${credits} Credits Top-Up (Beta Test)`,
    createdAt: now,
    razorpayOrderId: `order_beta_${Date.now().toString().slice(-6)}`,
    razorpayPaymentId: `pay_beta_${Date.now().toString().slice(-6)}`,
  };
  state.wallet.balance += credits;
  state.transactions.unshift(tx);
  saveState(state);
  return { success: true, transaction: tx, wallet: state.wallet };
}

function parseBody(options?: RequestInit): Record<string, unknown> {
  if (!options?.body || typeof options.body !== 'string') return {};
  try {
    return JSON.parse(options.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function handleBetaApi(endpoint: string, options: RequestInit = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const [pathOnly, queryString] = endpoint.split('?');
  const searchParams = new URLSearchParams(queryString || '');
  const state = loadState();
  const now = new Date().toISOString();

  // Auth
  if (pathOnly === '/auth/me') {
    return { user: state.user };
  }
  if (pathOnly === '/auth/login' || pathOnly === '/auth/register') {
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', 'beta-demo-token');
      localStorage.setItem('refreshToken', 'beta-demo-refresh');
    }
    return { accessToken: 'beta-demo-token', refreshToken: 'beta-demo-refresh', user: state.user };
  }
  if (pathOnly === '/auth/mcp-token') {
    return { token: 'beta_mock_mcp_token_90d' };
  }
  if (pathOnly === '/auth/change-password' || pathOnly === '/auth/resend-verification') {
    return { ok: true, message: 'Beta mode: action simulated.' };
  }

  // Billing & After-Payment
  if (pathOnly === '/billing/wallet') {
    return { wallet: state.wallet, transactions: state.transactions };
  }
  if (pathOnly === '/billing/transactions') {
    return { transactions: state.transactions };
  }
  if (pathOnly.startsWith('/billing/transactions/')) {
    const txId = pathOnly.replace('/billing/transactions/', '');
    const tx = state.transactions.find((t) => t.id === txId) || state.transactions[0];
    return {
      transaction: {
        ...tx,
        wallet: {
          user: {
            email: state.user.email,
            name: state.user.name,
            username: state.user.username,
          },
        },
      },
    };
  }
  if (pathOnly === '/billing/tiers') {
    return {
      tiers: BETA_TIERS,
      creditPackages: BETA_PACKAGES,
      creditPriceInr: 1.6,
      creditPriceUsd: 0.02,
      razorpayKeyId: 'rzp_test_beta_mock',
    };
  }
  if (pathOnly === '/billing/razorpay/create-order') {
    const body = parseBody(options);
    const credits = typeof body.credits === 'number' ? body.credits : 100;
    return {
      orderId: `order_beta_${Date.now()}`,
      amount: Math.round(credits * 1.6 * 100),
      currency: 'INR',
      keyId: 'rzp_test_beta_mock',
    };
  }
  if (pathOnly === '/billing/razorpay/verify') {
    const body = parseBody(options);
    const res = simulateBetaPayment({
      credits: typeof body.credits === 'number' ? body.credits : undefined,
      planType: body.planType === 'hackathon' ? 'hackathon' : undefined,
    });
    return res;
  }

  // Referrals & Certificates
  if (pathOnly === '/referrals' || pathOnly === '/referrals/stats') {
    return {
      referralCode: 'BETA50',
      referralUrl: typeof window !== 'undefined' ? `${window.location.origin}/signup?ref=BETA50` : 'https://code-host.online/signup?ref=BETA50',
      totalReferred: 2,
      totalEarnedCredits: 100,
      rewardPerReferral: 50,
      bonusForReferee: 25,
      referredBy: null,
      recentReferrals: [
        {
          id: 'ref-1',
          refereeUsername: 'alexdev',
          refereeName: 'Alex Rivera',
          refereeAvatarUrl: null,
          rewardCredits: 50,
          status: 'completed',
          createdAt: new Date(Date.now() - 3 * 86400_000).toISOString(),
        },
      ],
      referrals: [],
    };
  }
  if (pathOnly === '/certificates/my-status') {
    return { claimed: false, eligible: true, certificate: null, qualifyingProject: state.projects[0]?.name || 'nextjs-portfolio' };
  }
  if (pathOnly === '/certificates/claim') {
    return {
      success: true,
      certificate: { id: 'beta-cert-1', certNumber: 'CH-BETA-001', certUrl: '/certificate/beta-cert-1', issuedAt: now },
    };
  }

  // Projects
  if (pathOnly === '/projects/unlock-slot' && method === 'POST') {
    if (state.wallet.balance < 25) {
      return { error: 'Not enough credits in Beta wallet' };
    }
    state.wallet.balance -= 25;
    state.user.serverLimit += 1;
    state.transactions.unshift({
      id: `tx-beta-${Date.now()}`,
      amount: -25,
      type: 'tier_charge',
      description: 'Unlocked +1 extra server slot',
      createdAt: now,
    });
    saveState(state);
    return { ok: true, serverLimit: state.user.serverLimit, wallet: state.wallet };
  }

  if (pathOnly.startsWith('/projects/check-name/')) {
    const candidate = pathOnly.replace('/projects/check-name/', '').toLowerCase();
    const exists = state.projects.some((p) => p.name.toLowerCase() === candidate);
    return { available: !exists };
  }

  if (pathOnly === '/projects') {
    if (method === 'POST') {
      const body = parseBody(options);
      const id = `beta-proj-${Date.now()}`;
      const newProject: BetaProject = {
        id,
        name: String(body.name || `beta-app-${state.projects.length + 1}`),
        status: 'running',
        tier: String(body.tier || 'free'),
        port: 3000,
        buildCommand: 'npm install && npm run build',
        startCommand: 'npm start',
        envVars: { NODE_ENV: 'production' },
        createdAt: now,
        updatedAt: now,
      };
      state.projects.unshift(newProject);
      state.deployments[id] = [
        {
          id: `dep-${Date.now()}`,
          status: 'success',
          source: 'template',
          logs: `> Initializing ${newProject.name}...\n> Template provisioned\n> Your app is now live!`,
          createdAt: now,
        },
      ];
      state.files[id] = {
        'package.json': JSON.stringify({ name: newProject.name, version: '1.0.0', scripts: { start: 'node index.js' } }, null, 2),
        'index.js': `console.log("Hello from ${newProject.name}!");\n`,
        'README.md': `# ${newProject.name}\n\nCreated in Beta UI Mode.\n`,
      };
      state.logs[id] = `${now} > ${newProject.name} started on port 3000`;
      saveState(state);
      return { project: newProject };
    }
    return { projects: state.projects };
  }

  if (pathOnly.startsWith('/projects/')) {
    const rest = pathOnly.replace('/projects/', '');
    const [projId, subAction] = rest.split('/');
    const projIdx = state.projects.findIndex((p) => p.id === projId);
    const project = projIdx >= 0 ? state.projects[projIdx] : state.projects[0];

    if (!subAction) {
      if (method === 'PUT' || method === 'PATCH') {
        const body = parseBody(options);
        const updated: BetaProject = {
          ...project,
          ...body,
          envVars: (body.envVars as Record<string, string>) ?? project.envVars,
          updatedAt: now,
        };
        if (projIdx >= 0) state.projects[projIdx] = updated;
        saveState(state);
        return { project: updated };
      }
      if (method === 'DELETE') {
        if (projIdx >= 0) state.projects.splice(projIdx, 1);
        saveState(state);
        return { ok: true };
      }
      return { project };
    }

    if (subAction === 'logs') {
      return { logs: state.logs[project.id] || `${now} > Container ready.` };
    }
    if (subAction === 'renew') {
      project.status = 'running';
      project.updatedAt = now;
      saveState(state);
      return { ok: true, started: true, message: '7-day uptime timer renewed (Beta).' };
    }
    if (subAction === 'stop') {
      project.status = 'stopped';
      project.updatedAt = now;
      saveState(state);
      return { ok: true, project };
    }
    if (subAction === 'restart' || subAction === 'redeploy') {
      project.status = 'running';
      project.updatedAt = now;
      if (subAction === 'redeploy') {
        state.deployments[project.id] = state.deployments[project.id] || [];
        state.deployments[project.id].unshift({
          id: `dep-${Date.now()}`,
          status: 'success',
          source: 'redeploy',
          logs: `> Rebuilding ${project.name}...\n> Build completed in 3.8s\n> Your app is now live!`,
          createdAt: now,
        });
      }
      saveState(state);
      return { ok: true, project };
    }
    if (subAction === 'tier') {
      const body = parseBody(options);
      project.tier = String(body.tier || project.tier);
      project.updatedAt = now;
      saveState(state);
      return { ok: true, project };
    }
    if (subAction === 'rename') {
      const body = parseBody(options);
      if (typeof body.name === 'string' && body.name.trim()) {
        project.name = body.name.trim();
        project.updatedAt = now;
        saveState(state);
      }
      return { ok: true, project };
    }
  }

  // Deployments
  if (pathOnly.startsWith('/deployments/')) {
    const rest = pathOnly.replace('/deployments/', '');
    const [projId, subAction] = rest.split('/');
    if (subAction === 'github' && method === 'POST') {
      const body = parseBody(options);
      const proj = state.projects.find((p) => p.id === projId);
      if (proj) {
        proj.repoUrl = String(body.repoUrl || proj.repoUrl || '');
        proj.repoBranch = String(body.branch || 'main');
        proj.status = 'running';
        proj.updatedAt = now;
      }
      state.deployments[projId] = state.deployments[projId] || [];
      state.deployments[projId].unshift({
        id: `dep-${Date.now()}`,
        status: 'success',
        source: 'github',
        logs: `> Cloning ${body.repoUrl || 'repository'} (${body.branch || 'main'})...\n> Build succeeded in 6.4s\n> Your app is now live!`,
        createdAt: now,
      });
      saveState(state);
      return { ok: true };
    }
    return { deployments: state.deployments[projId] || [] };
  }

  // Files (Project Code Console File Manager)
  if (pathOnly.startsWith('/files/')) {
    const rest = pathOnly.replace('/files/', '');
    const [projId, subAction] = rest.split('/');
    const fileMap = (state.files[projId] = state.files[projId] || {
      'README.md': `# Project ${projId}\n\nBeta file workspace.\n`,
    });

    if (subAction === 'content') {
      const filePath = searchParams.get('filePath') || '';
      return { content: fileMap[filePath] ?? '' };
    }
    if (subAction === 'deploy' && method === 'POST') {
      const proj = state.projects.find((p) => p.id === projId);
      if (proj) {
        proj.status = 'running';
        proj.updatedAt = now;
      }
      state.deployments[projId] = state.deployments[projId] || [];
      state.deployments[projId].unshift({
        id: `dep-${Date.now()}`,
        status: 'success',
        source: 'files',
        logs: `> Packaging edited files...\n> Container restarted\n> Your app is now live!`,
        createdAt: now,
      });
      saveState(state);
      return { ok: true };
    }
    if (!subAction) {
      if (method === 'POST') {
        const body = parseBody(options);
        const filePath = String(body.filePath || '');
        if (filePath) {
          fileMap[filePath] = String(body.content ?? '');
          saveState(state);
        }
        return { ok: true };
      }
      if (method === 'DELETE') {
        const filePath = searchParams.get('filePath') || '';
        for (const key of Object.keys(fileMap)) {
          if (key === filePath || key.startsWith(`${filePath}/`)) {
            delete fileMap[key];
          }
        }
        saveState(state);
        return { ok: true };
      }
      return { files: buildFileTree(fileMap) };
    }
  }

  return { ok: true };
}
