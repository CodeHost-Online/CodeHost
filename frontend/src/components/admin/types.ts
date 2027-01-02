export type AdminTab = 'overview' | 'fleet' | 'revenue' | 'users' | 'host';

export interface SystemMetrics {
  cpu: {
    percent: number;
    cores: number;
    model: string;
    loadAvg: number[];
  };
  memory: {
    percent: number;
    totalBytes: number;
    usedBytes: number;
    freeBytes: number;
    totalGb: string;
    usedGb: string;
    freeGb: string;
  };
  disk: {
    totalBytes: number;
    freeBytes: number;
    usedBytes: number;
    percent: number;
    totalGb: string;
    freeGb: string;
    usedGb: string;
  };
  docker: {
    containersTotal: number;
    containersRunning: number;
    containersStopped: number;
    imagesTotal: number;
    serverVersion: string;
    memTotalGb: string;
  };
  host: {
    platform: string;
    release: string;
    arch: string;
    hostname: string;
    uptimeSeconds: number;
    nodeVersion: string;
  };
  history: Array<{
    timestamp: string;
    cpu: number;
    memory: number;
    disk: number;
  }>;
}

export interface TransactionItem {
  id: string;
  amount: number;
  type: string;
  description: string | null;
  razorpayPaymentId: string | null;
  razorpayOrderId: string | null;
  createdAt: string;
  wallet?: {
    user?: {
      id: string;
      email: string;
      username: string;
      tier?: string;
    };
  };
}

export interface RevenueAnalytics {
  summary: {
    totalRevenueInr: number;
    totalRevenueCredits: number;
    estimatedMrr: number;
    arpu: number;
    paidUsers: number;
    totalUsers: number;
    conversionRate: number;
    totalWalletFloatInr: number;
    totalWalletFloatCredits: number;
    totalReferrals?: number;
    totalReferralCreditsAwarded?: number;
  };
  revenueTrend: Array<{
    date: string;
    revenue: number;
    orders: number;
  }>;
  tierBreakdown: Record<string, { users: number; projects: number; revenueInr: number }>;
  recentTransactions: TransactionItem[];
}

export interface AdminStats {
  activeContainers?: number;
  projects?: number;
  users?: number;
  maintenanceMode?: boolean;
}

export interface AdminHealth {
  database?: { status?: string; message?: string };
  redis?: { status?: string; message?: string };
  docker?: { status?: string; message?: string };
}

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  role: string;
  tier?: string;
  tierExpiresAt?: string | null;
  serverLimit: number;
  emailVerified: boolean;
  provider: string | null;
  referralCode?: string | null;
  createdAt: string;
  riskFlags?: string[];
  wallet: { balance: number } | null;
  _count: { projects: number; referralsMade?: number };
}

export interface AdminProject {
  id: string;
  name: string;
  framework: string;
  status: string;
  port: number;
  customDomain: string | null;
  tier: string;
  createdAt: string;
  user: {
    email: string;
    username: string;
  };
  _count: {
    deployments: number;
  };
}

export interface AdminAuthUser {
  email: string;
  username: string;
  role: string;
  name?: string | null;
  avatarUrl?: string | null;
  provider?: string | null;
}

export function formatUptime(sec: number): string {
  if (!sec) return '0m';
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}
