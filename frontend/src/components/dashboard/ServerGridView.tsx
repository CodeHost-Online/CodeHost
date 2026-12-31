'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  FolderCode,
  GitBranch,
  Globe,
  Loader2,
  Play,
  Square,
  Terminal,
} from 'lucide-react';
import {
  DashboardProject,
  formatExactTime,
  formatRamMb,
  formatRelativeTime,
  getServerIconMeta,
  getStatusMeta,
  getTierSpec,
  isFreeRenewalSoon,
  parseRepoSlug,
} from './types';

interface ServerGridViewProps {
  projects: DashboardProject[];
  nowMs: number | null;
  copiedId: string | null;
  onCopyUrl: (projectId: string, domain: string) => void;
  cardActionLoading: Record<string, boolean>;
  onQuickAction: (projectId: string, projectName: string, action: 'restart' | 'stop') => void;
  showOwner?: boolean;
}

export default function ServerGridView({
  projects,
  nowMs,
  copiedId,
  onCopyUrl,
  cardActionLoading,
  onQuickAction,
  showOwner = false,
}: ServerGridViewProps) {
  const gridColsClass =
    projects.length === 1
      ? 'grid-cols-1 max-w-xl'
      : projects.length === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

  return (
    <div className={`grid ${gridColsClass} gap-5`}>
      {projects.map((project, index) => {
        const status = getStatusMeta(project.status);
        const tier = getTierSpec(project.tier);
        const domain = project.customDomain || `${project.name.toLowerCase()}.code-host.online`;
        const repoSlug = parseRepoSlug(project.repoUrl);
        const iconMeta = getServerIconMeta(project.name);
        const ServerIcon = iconMeta.icon;
        const isRunning = project.status === 'running';
        const isBuilding = project.status === 'building' || project.status === 'queued';
        const busy = Boolean(cardActionLoading[project.id]);
        const updatedAt = project.updatedAt || project.createdAt;
        const renewSoon = isFreeRenewalSoon(project, nowMs);
        const staggerDelay = `${Math.min(index * 40, 200)}ms`;

        return (
          <div
            key={project.id}
            style={{ animationDelay: staggerDelay }}
            className="group bg-white dark:bg-[#11151E] rounded-2xl border border-slate-200/85 dark:border-[#232A3A] overflow-hidden hover:border-slate-300 dark:hover:border-[#3B82F6]/60 hover:shadow-md dark:hover:shadow-black/30 transition-all flex flex-col justify-between animate-fadeIn shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none"
          >
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              {/* Card Header */}
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center space-x-3 min-w-0">
                    <Link
                      href={`/dashboard/project/${project.id}`}
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${iconMeta.containerClass}`}
                    >
                      <ServerIcon size={18} />
                    </Link>
                    <div className="min-w-0">
                      <Link
                        href={`/dashboard/project/${project.id}`}
                        className="block text-base font-bold text-[#0A0B0F] dark:text-slate-100 group-hover:text-[#0052FF] dark:group-hover:text-[#5B94FF] transition-colors truncate"
                      >
                        {project.name}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        {project.customDomain ? (
                          <span className="text-[10px] font-mono font-semibold text-[#0052FF] dark:text-[#5B94FF]">
                            Custom domain
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono text-slate-400">code-host.online</span>
                        )}
                        {showOwner && project.user && (
                          <span
                            title={project.user.email}
                            className="text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-[#1C2230] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-[#2B354B]"
                          >
                            @{project.user.username}
                          </span>
                        )}
                        {renewSoon && (
                          <Link
                            href={`/dashboard/project/${project.id}?renew=1`}
                            className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.2 rounded bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/90 dark:border-amber-500/30 hover:bg-amber-100 dark:hover:bg-amber-500/25"
                          >
                            Renew soon
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${status.pillClass}`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full mr-1.5 ${status.dotClass} ${
                        status.pulse ? 'animate-pulse' : ''
                      }`}
                    />
                    {status.label}
                  </span>
                </div>

                {/* Recessed URL Bar */}
                <div className="bg-slate-50/90 dark:bg-[#161B26] border border-slate-200/80 dark:border-[#232A3A] rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2 min-w-0">
                    <Globe size={13} className={isRunning ? 'text-[#0052FF] dark:text-[#5B94FF] shrink-0' : 'text-slate-400 shrink-0'} />
                    <span
                      className={`text-xs font-mono truncate ${
                        isRunning ? 'text-slate-700 dark:text-slate-300' : 'text-slate-400'
                      }`}
                    >
                      {domain}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCopyUrl(project.id, domain)}
                      title="Copy server URL"
                      aria-label={`Copy URL for ${project.name}`}
                      className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-[#242C3D] transition-colors cursor-pointer"
                    >
                      {copiedId === project.id ? (
                        <Check size={13} className="text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy size={12} />
                      )}
                    </button>
                    {isRunning && (
                      <a
                        href={`https://${domain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Open https://${domain}`}
                        aria-label={`Open ${project.name}`}
                        className="p-1 rounded-md text-slate-400 hover:text-[#0052FF] dark:hover:text-[#5B94FF] hover:bg-blue-50 dark:hover:bg-blue-500/15 transition-colors"
                      >
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>

                {/* 2-Cell Inset Metadata Strip */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-slate-200/75 dark:border-[#1B2230] bg-slate-50/40 dark:bg-[#161B26] px-3 py-2 min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Source
                    </p>
                    <div className="mt-1 flex items-center space-x-1.5 min-w-0">
                      {repoSlug ? (
                        <>
                          <GitBranch size={12} className="text-[#0052FF] dark:text-[#5B94FF] shrink-0" />
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate" title={repoSlug}>
                            {repoSlug}
                          </span>
                        </>
                      ) : (
                        <>
                          <FolderCode size={12} className="text-slate-400 shrink-0" />
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">Files / ZIP</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200/75 dark:border-[#1B2230] bg-slate-50/40 dark:bg-[#161B26] px-3 py-2 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Compute
                      </p>
                      <span
                        className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase border ${tier.badgeClass}`}
                      >
                        {tier.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 truncate tabular-nums">
                      {tier.cpus} vCPU · {formatRamMb(tier.ramMb)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-3.5 border-t border-slate-100 dark:border-[#1B2230] flex items-center justify-between gap-2">
                <span
                  title={formatExactTime(updatedAt)}
                  className="text-[11px] text-slate-400 font-medium truncate"
                >
                  Updated {formatRelativeTime(updatedAt)}
                </span>

                <div className="flex items-center space-x-1.5 shrink-0">
                  {!isBuilding && (
                    <button
                      type="button"
                      onClick={() => onQuickAction(project.id, project.name, isRunning ? 'stop' : 'restart')}
                      disabled={busy}
                      className={`h-8 px-2.5 inline-flex items-center space-x-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                        isRunning
                          ? 'bg-white dark:bg-[#161B26] border-slate-200/90 dark:border-[#232A3A] text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-500/40'
                          : 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25'
                      }`}
                    >
                      {busy ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : isRunning ? (
                        <Square size={11} />
                      ) : (
                        <Play size={11} />
                      )}
                      <span>{isRunning ? 'Stop' : 'Wake'}</span>
                    </button>
                  )}

                  <Link
                    href={`/dashboard/project/${project.id}`}
                    className="h-8 px-2.5 inline-flex items-center space-x-1 rounded-lg bg-slate-900 dark:bg-slate-100 hover:bg-[#0052FF] dark:hover:bg-[#0052FF] text-white dark:text-[#0A0B0F] dark:hover:text-white text-[11px] font-semibold transition-colors"
                  >
                    <Terminal size={12} />
                    <span>Console</span>
                    <ArrowUpRight size={11} className="opacity-75" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
