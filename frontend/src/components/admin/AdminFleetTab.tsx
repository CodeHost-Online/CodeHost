'use client';

import React from 'react';
import Link from 'next/link';
import {
  ExternalLink,
  Loader2,
  Play,
  Power,
  RotateCw,
  Search,
  Sliders,
  Terminal,
  Trash2,
} from 'lucide-react';
import DropdownSelect from '@/components/DropdownSelect';
import UserAvatar from '@/components/UserAvatar';
import type { AdminProject } from './types';

interface AdminFleetTabProps {
  projects: AdminProject[];
  filteredProjects: AdminProject[];
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  tierFilter: string;
  onTierFilterChange: (val: string) => void;
  actionLoading: string | null;
  onStartAllServers: () => void;
  onUpdateProjectTier: (id: string, tier: string) => void;
  onStartProject: (id: string, name: string) => void;
  onRestartProject: (id: string, name: string) => void;
  onOpenLogs: (project: AdminProject) => void;
  onKillProject: (id: string, name: string) => void;
  onDeleteProject: (id: string, name: string) => void;
}

export default function AdminFleetTab({
  projects,
  filteredProjects,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  tierFilter,
  onTierFilterChange,
  actionLoading,
  onStartAllServers,
  onUpdateProjectTier,
  onStartProject,
  onRestartProject,
  onOpenLogs,
  onKillProject,
  onDeleteProject,
}: AdminFleetTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-400">
            Containers · {projects.length} total
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A0B0F] dark:text-slate-100 tracking-tight mt-0.5">
            Compute Fleet
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Inspect, restart, change tiers, or tail live logs across all deployed apps.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartAllServers}
          disabled={actionLoading === 'start-all'}
          className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center space-x-1.5 transition-colors disabled:opacity-50 cursor-pointer shrink-0 self-start sm:self-auto shadow-xs"
        >
          {actionLoading === 'start-all' ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
          <span>Start All Servers</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-[#11151E] p-4 rounded-2xl border border-slate-200/85 dark:border-[#232A3A] shadow-2xs dark:shadow-none">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Filter by project, username, or owner email..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-9 pl-10 pr-4 bg-slate-50 dark:bg-[#161B26] border border-slate-200 dark:border-[#232A3A] rounded-xl text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0052FF] dark:focus:border-[#3B82F6] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DropdownSelect
            value={statusFilter}
            onChange={onStatusFilterChange}
            ariaLabel="Filter projects by status"
            className="min-w-[132px] rounded-xl"
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'running', label: 'Running' },
              { value: 'idle', label: 'Idle' },
              { value: 'stopped', label: 'Stopped' },
              { value: 'building', label: 'Building' },
              { value: 'failed', label: 'Failed' },
            ]}
          />

          <DropdownSelect
            value={tierFilter}
            onChange={onTierFilterChange}
            ariaLabel="Filter projects by tier"
            className="min-w-[144px] rounded-xl"
            options={[
              { value: 'all', label: 'All Tiers' },
              { value: 'free', label: 'Free Tier' },
              { value: 'basic', label: 'Starter (₹80)' },
              { value: 'pro', label: 'Pro (₹240)' },
              { value: 'business', label: 'Business (₹640)' },
            ]}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl shadow-2xs dark:shadow-none overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 dark:bg-[#161B26] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200 dark:border-[#1B2230]">
              <tr>
                <th className="px-5 py-3.5">Container / App</th>
                <th className="px-5 py-3.5">Owner</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Tier &amp; Specs</th>
                <th className="px-5 py-3.5">Port</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1B2230]">
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center text-slate-400 font-semibold">
                    No matching projects in compute fleet.
                  </td>
                </tr>
              ) : (
                filteredProjects.map((p) => {
                  const statusLower = p.status.toLowerCase();
                  const isRunning = statusLower === 'running';
                  const isFailed = statusLower === 'failed' || statusLower === 'error';
                  const currentTier = (p.tier || 'free').toLowerCase();
                  const liveDomain = p.customDomain || `${p.name.toLowerCase()}.code-host.online`;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-[#161B26] transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-500/30 flex items-center justify-center font-mono font-bold text-[#0052FF] dark:text-[#8AB4FF] text-xs shrink-0">
                            {p.framework?.slice(0, 2).toUpperCase() || 'CH'}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-[#0A0B0F] dark:text-slate-100 flex items-center space-x-1.5">
                              <Link
                                href={`/dashboard/project/${p.id}`}
                                className="hover:text-[#0052FF] dark:hover:text-[#5B94FF] transition-colors truncate"
                              >
                                {p.name}
                              </Link>
                              <a
                                href={`https://${liveDomain}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Open https://${liveDomain}`}
                                className="text-[#0052FF] dark:text-[#5B94FF] hover:opacity-80 shrink-0"
                              >
                                <ExternalLink size={12} />
                              </a>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono truncate block">
                              {liveDomain} · {p.id.slice(0, 8)}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center space-x-2">
                          <UserAvatar user={p.user} size="xs" />
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                              {p.user?.username || 'Unknown'}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">{p.user?.email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full font-mono font-bold capitalize text-[10px] border ${
                            isRunning
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                              : isFailed
                              ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                              : 'bg-slate-100 dark:bg-[#1C2230] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#2B354B]'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isRunning ? 'bg-emerald-500 animate-pulse' : isFailed ? 'bg-rose-500' : 'bg-slate-400'}`} />
                          <span>{p.status}</span>
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <DropdownSelect
                          value={currentTier}
                          onChange={(v) => onUpdateProjectTier(p.id, v)}
                          disabled={actionLoading === `tier-${p.id}`}
                          ariaLabel={`Change tier for ${p.name}`}
                          size="xs"
                          className="min-w-[162px] font-bold uppercase text-[#0052FF] dark:text-[#8AB4FF]"
                          options={[
                            { value: 'free', label: 'Free (0.5 CPU / 128MB)' },
                            { value: 'basic', label: 'Starter (1 CPU / 256MB)' },
                            { value: 'pro', label: 'Pro (2 CPU / 512MB)' },
                            { value: 'business', label: 'Business (4 CPU / 1GB)' },
                          ]}
                        />
                      </td>

                      <td className="px-5 py-4 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {p.port ? `:${p.port}` : 'Auto'}
                      </td>

                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end space-x-1.5">
                          <Link
                            href={`/dashboard/project/${p.id}`}
                            title="Manage in Dashboard Console"
                            className="p-1.5 rounded-lg bg-slate-50 dark:bg-[#161B26] hover:bg-blue-50 dark:hover:bg-blue-500/15 text-slate-600 dark:text-slate-300 hover:text-[#0052FF] dark:hover:text-[#5B94FF] border border-slate-200 dark:border-[#232A3A] transition-colors"
                          >
                            <Sliders size={13} />
                          </Link>

                          {!isRunning ? (
                            <button
                              type="button"
                              onClick={() => onStartProject(p.id, p.name)}
                              disabled={actionLoading === `start-${p.id}`}
                              title="Start Container"
                              className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              {actionLoading === `start-${p.id}` ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onRestartProject(p.id, p.name)}
                              disabled={actionLoading === `restart-${p.id}`}
                              title="Restart Container"
                              className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-[#0052FF] dark:text-[#5B94FF] border border-blue-200 dark:border-blue-500/30 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              {actionLoading === `restart-${p.id}` ? <Loader2 size={13} className="animate-spin" /> : <RotateCw size={13} />}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onOpenLogs(p)}
                            title="View Container Logs"
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#1C2230] hover:bg-slate-200 dark:hover:bg-[#242C3D] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#2B354B] transition-colors cursor-pointer"
                          >
                            <Terminal size={13} />
                          </button>

                          {isRunning && (
                            <button
                              type="button"
                              onClick={() => onKillProject(p.id, p.name)}
                              disabled={actionLoading === `kill-${p.id}`}
                              title="Stop Container"
                              className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              {actionLoading === `kill-${p.id}` ? <Loader2 size={13} className="animate-spin" /> : <Power size={13} />}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onDeleteProject(p.id, p.name)}
                            disabled={actionLoading === `delete-proj-${p.id}`}
                            title="Permanently Delete Project"
                            className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            {actionLoading === `delete-proj-${p.id}` ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
