import {
  Activity,
  Box,
  Cloud,
  Code2,
  Cpu,
  Database,
  Globe,
  Layers,
  Rocket,
  Server,
  Sparkles,
  Terminal,
  Workflow,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export interface DashboardUser {
  email: string;
  username: string;
  role: string;
  serverLimit: number;
  emailVerified?: boolean;
  name?: string | null;
  avatarUrl?: string | null;
  provider?: string | null;
  tier?: string;
}

export interface DashboardProject {
  id: string;
  name: string;
  status: string;
  tier?: string;
  port?: number | null;
  customDomain?: string | null;
  repoUrl?: string | null;
  repoBranch?: string | null;
  userId?: string;
  user?: {
    id?: string;
    username: string;
    email: string;
  } | null;
  createdAt: string;
  updatedAt?: string;
}

export type StatusFilter = 'all' | 'running' | 'sleeping' | 'building' | 'failed';
export type SortOption = 'updated' | 'newest' | 'name';

export interface TierSpec {
  label: string;
  cpus: number;
  ramMb: number;
  storageGb: number;
  creditsPerMonth: number;
  badgeClass: string;
}

export const TIER_SPECS: Record<string, TierSpec> = {
  free: {
    label: 'Free',
    cpus: 0.5,
    ramMb: 128,
    storageGb: 1,
    creditsPerMonth: 0,
    badgeClass: 'bg-slate-100 dark:bg-[#1C2230] text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-[#2B354B]',
  },
  basic: {
    label: 'Basic',
    cpus: 1,
    ramMb: 256,
    storageGb: 2,
    creditsPerMonth: 50,
    badgeClass: 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-500/30',
  },
  pro: {
    label: 'Pro',
    cpus: 2,
    ramMb: 512,
    storageGb: 5,
    creditsPerMonth: 150,
    badgeClass: 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-500/30',
  },
  business: {
    label: 'Business',
    cpus: 4,
    ramMb: 1024,
    storageGb: 10,
    creditsPerMonth: 400,
    badgeClass: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-500/30',
  },
};

export function getTierSpec(tier?: string): TierSpec {
  const key = (tier || 'free').toLowerCase();
  return TIER_SPECS[key] || TIER_SPECS.free;
}

export function formatRamMb(mb: number): string {
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(mb % 1024 === 0 ? 0 : 1)} GB`;
  }
  return `${mb} MB`;
}

export interface StatusMeta {
  label: string;
  dotClass: string;
  pillClass: string;
  barClass: string;
  pulse: boolean;
}

export function getStatusMeta(status: string): StatusMeta {
  switch (status) {
    case 'running':
      return {
        label: 'Online',
        dotClass: 'bg-emerald-500',
        pillClass: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30',
        barClass: 'bg-emerald-500',
        pulse: true,
      };
    case 'building':
    case 'queued':
      return {
        label: 'Building',
        dotClass: 'bg-[#0052FF]',
        pillClass: 'bg-blue-50 dark:bg-blue-500/15 text-[#0052FF] dark:text-[#8AB4FF] border-blue-200/80 dark:border-blue-500/30',
        barClass: 'bg-[#0052FF]',
        pulse: true,
      };
    case 'idle':
      return {
        label: 'Sleeping',
        dotClass: 'bg-slate-400',
        pillClass: 'bg-slate-100 dark:bg-[#1C2230] text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-[#2B354B]',
        barClass: 'bg-slate-300 dark:bg-slate-600',
        pulse: false,
      };
    case 'stopped':
      return {
        label: 'Offline',
        dotClass: 'bg-amber-500',
        pillClass: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30',
        barClass: 'bg-amber-400',
        pulse: false,
      };
    case 'failed':
      return {
        label: 'Failed',
        dotClass: 'bg-rose-500',
        pillClass: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/30',
        barClass: 'bg-rose-500',
        pulse: false,
      };
    default:
      return {
        label: status || 'Unknown',
        dotClass: 'bg-slate-400',
        pillClass: 'bg-slate-100 dark:bg-[#1C2230] text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-[#2B354B]',
        barClass: 'bg-slate-300 dark:bg-slate-600',
        pulse: false,
      };
  }
}

export function parseRepoSlug(repoUrl?: string | null): string | null {
  if (!repoUrl) return null;
  const cleaned = repoUrl.trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  if (!cleaned) return null;
  try {
    const url = new URL(cleaned);
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]}/${parts[1]}`;
    }
    return parts.join('/') || cleaned;
  } catch {
    const sshMatch = cleaned.match(/:([^/]+\/[^/]+)$/);
    if (sshMatch) return sshMatch[1];
    return cleaned.replace(/^https?:\/\/(www\.)?github\.com\//i, '');
  }
}

export function getProjectMonogram(name: string): string {
  const parts = name
    .trim()
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  const compact = name.replace(/[^a-zA-Z0-9]/g, '');
  if (compact.length >= 2) {
    return compact.slice(0, 2).toUpperCase();
  }
  return (compact || 'SV').toUpperCase();
}

export function formatRelativeTime(iso?: string): string {
  if (!iso) return 'recently';
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return 'recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 60) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function formatExactTime(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString();
}

export const FREE_TIER_CYCLE_DAYS = 7;

export function getFreeRenewalRemainingMs(
  project: { status: string; tier?: string; updatedAt?: string; createdAt?: string },
  nowMs: number | null
): number | null {
  if (nowMs === null) return null;
  if (project.status !== 'running') return null;
  if (project.tier && project.tier !== 'free') return null;
  const baseIso = project.updatedAt || project.createdAt;
  if (!baseIso) return null;
  const baseMs = new Date(baseIso).getTime();
  if (Number.isNaN(baseMs)) return null;
  const expiresAtMs = baseMs + FREE_TIER_CYCLE_DAYS * 24 * 60 * 60 * 1000;
  return Math.max(0, expiresAtMs - nowMs);
}

export function isFreeRenewalSoon(
  project: { status: string; tier?: string; updatedAt?: string; createdAt?: string },
  nowMs: number | null
): boolean {
  const remaining = getFreeRenewalRemainingMs(project, nowMs);
  return remaining !== null && remaining <= 48 * 60 * 60 * 1000;
}

export interface ServerIconMeta {
  icon: LucideIcon;
  containerClass: string;
}

const SERVER_ICONS: LucideIcon[] = [
  Code2,
  Terminal,
  Cpu,
  Layers,
  Server,
  Database,
  Box,
  Cloud,
  Zap,
  Rocket,
  Sparkles,
  Workflow,
  Globe,
  Activity,
];

const SERVER_ICON_COLORS: string[] = [
  'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-200/70 dark:border-blue-500/30',
  'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-500/30',
  'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-500/30',
  'bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-200/70 dark:border-sky-500/30',
  'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-500/30',
  'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-500/30',
  'bg-teal-50 dark:bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-200/70 dark:border-teal-500/30',
  'bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-200/70 dark:border-violet-500/30',
];

export function getServerIconMeta(name: string): ServerIconMeta {
  const key = (name || 'server').toLowerCase();
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  const abs = Math.abs(hash);
  return {
    icon: SERVER_ICONS[abs % SERVER_ICONS.length],
    containerClass: SERVER_ICON_COLORS[(abs >> 3) % SERVER_ICON_COLORS.length],
  };
}
