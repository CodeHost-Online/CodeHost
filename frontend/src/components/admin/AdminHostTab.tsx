'use client';

import React from 'react';
import {
  Box,
  Database,
  Loader2,
  Mail,
  Power,
  RotateCw,
  ShieldAlert,
  Trash2,
  Zap,
} from 'lucide-react';
import { formatUptime, type SystemMetrics } from './types';

interface AdminHostTabProps {
  systemMetrics: SystemMetrics | null;
  maintenanceMode: boolean;
  smtpStatus: { configured: boolean; from?: string } | null;
  actionLoading: string | null;
  onFlushRedis: () => void;
  onPruneSystem: () => void;
  onClearSessions: () => void;
  onToggleMaintenance: () => void;
  onSendTrustpilotCampaign: () => void;
}

export default function AdminHostTab({
  systemMetrics,
  maintenanceMode,
  smtpStatus,
  actionLoading,
  onFlushRedis,
  onPruneSystem,
  onClearSessions,
  onToggleMaintenance,
  onSendTrustpilotCampaign,
}: AdminHostTabProps) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-400">
          Infrastructure &amp; Maintenance
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A0B0F] dark:text-slate-100 tracking-tight mt-0.5">
          Host Node
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Inspect VPS specifications, database &amp; cache stores, and run maintenance actions.
        </p>
      </div>

      {/* Host Specs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-5 shadow-2xs dark:shadow-none">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Node Architecture</span>
          <div className="text-lg font-black text-[#0A0B0F] dark:text-slate-100 mt-1 font-mono">
            {systemMetrics?.host?.arch?.toUpperCase() || 'X64'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            {systemMetrics?.host?.platform} · {systemMetrics?.host?.release}
          </div>
        </div>

        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-5 shadow-2xs dark:shadow-none">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Server Hostname</span>
          <div className="text-lg font-black text-[#0A0B0F] dark:text-slate-100 mt-1 truncate font-mono">
            {systemMetrics?.host?.hostname || 'codehost-vps'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Node.js {systemMetrics?.host?.nodeVersion || 'v20'}
          </div>
        </div>

        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-5 shadow-2xs dark:shadow-none">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">System Uptime</span>
          <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
            {formatUptime(systemMetrics?.host?.uptimeSeconds || 0)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Continuous host uptime</div>
        </div>

        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-5 shadow-2xs dark:shadow-none">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Docker Daemon</span>
          <div className="text-lg font-black text-[#0052FF] dark:text-[#5B94FF] mt-1 font-mono">
            {systemMetrics?.docker?.containersRunning || 0} Running
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            v{systemMetrics?.docker?.serverVersion || '27.0'} Active
          </div>
        </div>
      </div>

      {/* Infrastructure Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-6 shadow-2xs dark:shadow-none flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-500/30 flex items-center justify-center text-[#0052FF] dark:text-[#5B94FF] shrink-0">
                <Database size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#0A0B0F] dark:text-slate-100">PostgreSQL Storage</h4>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Healthy &amp; Connected</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
              Prisma ORM connected to primary cluster with connection pooling.
            </p>
          </div>
          <button
            type="button"
            onClick={onClearSessions}
            disabled={actionLoading === 'clear-sessions'}
            className="w-full py-2.5 bg-slate-50 dark:bg-[#161B26] hover:bg-slate-100 dark:hover:bg-[#1C2230] text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-[#232A3A] transition-colors disabled:opacity-50 inline-flex items-center justify-center space-x-2 cursor-pointer"
          >
            {actionLoading === 'clear-sessions' ? <Loader2 size={13} className="animate-spin" /> : <ShieldAlert size={13} className="text-[#0052FF] dark:text-[#5B94FF]" />}
            <span>Purge Expired Sessions</span>
          </button>
        </div>

        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-6 shadow-2xs dark:shadow-none flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-500/15 border border-purple-100 dark:border-purple-500/30 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0">
                <Zap size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#0A0B0F] dark:text-slate-100">Redis Cache Store</h4>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Ping Latency: ~1ms</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
              Used for real-time telemetry buffering, rate limiting, and session caching.
            </p>
          </div>
          <button
            type="button"
            onClick={onFlushRedis}
            disabled={actionLoading === 'flush-redis'}
            className="w-full py-2.5 bg-slate-50 dark:bg-[#161B26] hover:bg-slate-100 dark:hover:bg-[#1C2230] text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-[#232A3A] transition-colors disabled:opacity-50 inline-flex items-center justify-center space-x-2 cursor-pointer"
          >
            {actionLoading === 'flush-redis' ? <Loader2 size={13} className="animate-spin" /> : <RotateCw size={13} className="text-amber-500" />}
            <span>Flush Redis In-Memory Keys</span>
          </button>
        </div>

        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-6 shadow-2xs dark:shadow-none flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-100 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                <Box size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#0A0B0F] dark:text-slate-100">Docker Fleet Pruning</h4>
                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
                  {systemMetrics?.docker?.imagesTotal || 0} images stored
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
              Purge dangling builder images and stopped dead containers to reclaim disk space.
            </p>
          </div>
          <button
            type="button"
            onClick={onPruneSystem}
            disabled={actionLoading === 'prune'}
            className="w-full py-2.5 bg-slate-50 dark:bg-[#161B26] hover:bg-slate-100 dark:hover:bg-[#1C2230] text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-[#232A3A] transition-colors disabled:opacity-50 inline-flex items-center justify-center space-x-2 cursor-pointer"
          >
            {actionLoading === 'prune' ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} className="text-rose-500" />}
            <span>Run Full Docker Prune</span>
          </button>
        </div>
      </div>

      {/* Maintenance & Email Campaign Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-[#0A0B0F] dark:text-slate-100 flex items-center space-x-2">
              <Power size={15} className={maintenanceMode ? 'text-amber-500' : 'text-slate-400'} />
              <span>Maintenance Mode</span>
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pause non-admin write operations and deployments during critical upgrades.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleMaintenance}
            disabled={actionLoading === 'maintenance'}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors shrink-0 cursor-pointer disabled:opacity-50 ${
              maintenanceMode
                ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500'
                : 'bg-slate-900 dark:bg-slate-100 hover:bg-[#0052FF] dark:hover:bg-[#0052FF] text-white dark:text-[#0A0B0F] dark:hover:text-white border-transparent'
            }`}
          >
            {maintenanceMode ? 'Disable Maintenance' : 'Enable Maintenance'}
          </button>
        </div>

        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <h4 className="text-sm font-bold text-[#0A0B0F] dark:text-slate-100 flex items-center space-x-2">
                <Mail size={15} className="text-[#00B67A]" />
                <span>Trustpilot Review Campaign</span>
              </h4>
              {smtpStatus && (
                <span
                  className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${
                    smtpStatus.configured
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                      : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                  }`}
                >
                  {smtpStatus.configured ? 'SMTP Live' : 'SMTP Off'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Send the 1-minute Trustpilot review invite to all verified CodeHost users.
            </p>
          </div>
          <button
            type="button"
            onClick={onSendTrustpilotCampaign}
            disabled={actionLoading === 'trustpilot-campaign'}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shrink-0 cursor-pointer disabled:opacity-50 inline-flex items-center space-x-1.5"
          >
            {actionLoading === 'trustpilot-campaign' && <Loader2 size={13} className="animate-spin" />}
            <span>Send Campaign</span>
          </button>
        </div>
      </div>
    </div>
  );
}
