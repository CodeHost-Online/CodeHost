'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Box,
  Cpu,
  Database,
  DollarSign,
  HardDrive,
  Loader2,
  Mail,
  Play,
  Power,
  RotateCw,
  ShieldAlert,
  Sliders,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useIsMounted, useResolvedDashboardTheme } from '@/lib/client-hooks';
import type { AdminHealth, AdminStats, RevenueAnalytics, SystemMetrics } from './types';

interface AdminOverviewTabProps {
  stats: AdminStats | null;
  systemMetrics: SystemMetrics | null;
  revenueData: RevenueAnalytics | null;
  health: AdminHealth | null;
  maintenanceMode: boolean;
  actionLoading: string | null;
  onStartAllServers: () => void;
  onOpenEmailModal: () => void;
  onSendTrustpilotCampaign: () => void;
  onPruneSystem: () => void;
  onFlushRedis: () => void;
  onClearSessions: () => void;
  onToggleMaintenance: () => void;
}

export default function AdminOverviewTab({
  stats,
  systemMetrics,
  revenueData,
  health,
  maintenanceMode,
  actionLoading,
  onStartAllServers,
  onOpenEmailModal,
  onSendTrustpilotCampaign,
  onPruneSystem,
  onFlushRedis,
  onClearSessions,
  onToggleMaintenance,
}: AdminOverviewTabProps) {
  const isMounted = useIsMounted();
  const isDark = useResolvedDashboardTheme() === 'dark';

  const gridStroke = isDark ? '#1E2534' : '#F1F5F9';
  const axisStroke = isDark ? '#64748B' : '#94A3B8';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0D1017' : '#FFFFFF',
    borderColor: isDark ? '#2B354B' : '#E3E7EF',
    borderRadius: 12,
    fontSize: 12,
    color: isDark ? '#F1F5F9' : '#0A0B0F',
    boxShadow: isDark ? '0 12px 30px rgba(0,0,0,0.5)' : '0 8px 24px rgba(15,23,42,0.08)',
  };

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div>
        <p className="text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-400">
          Platform Control Center
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A0B0F] dark:text-slate-100 tracking-tight mt-0.5">
          Overview &amp; Telemetry
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Real-time host resource utilization, fleet health, and revenue summary.
        </p>
      </div>

      {/* 4-Cell Architectural KPI Strip */}
      <div className="bg-white dark:bg-[#11151E] rounded-2xl border border-slate-200/85 dark:border-[#232A3A] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div className="grid grid-cols-2 xl:grid-cols-4">
          {/* Gross Revenue */}
          <div className="p-4 sm:p-5 border-b border-r border-slate-200/80 dark:border-[#1B2230] xl:border-b-0 flex flex-col min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                Gross Revenue
              </span>
              <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/30 shrink-0">
                <DollarSign size={14} />
              </div>
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0A0B0F] dark:text-slate-100 tracking-tight font-mono tabular-nums">
              ₹{(revenueData?.summary?.totalRevenueInr || 0).toLocaleString()}
            </div>
            <div className="mt-auto pt-2 flex items-center space-x-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
              <TrendingUp size={12} className="shrink-0" />
              <span className="truncate">MRR: ₹{(revenueData?.summary?.estimatedMrr || 0).toLocaleString()}/mo</span>
            </div>
          </div>

          {/* Containers Running */}
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-[#1B2230] xl:border-b-0 xl:border-r flex flex-col min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                Containers
              </span>
              <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-[#0052FF] dark:text-[#5B94FF] border border-blue-100 dark:border-blue-500/30 shrink-0">
                <Box size={14} />
              </div>
            </div>
            <div className="mt-2 flex items-baseline space-x-1.5 font-mono tabular-nums">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#0A0B0F] dark:text-slate-100 tracking-tight">
                {stats?.activeContainers || 0}
              </span>
              <span className="text-xs font-medium text-slate-400">
                / {stats?.projects || 0} total
              </span>
            </div>
            <div className="mt-auto pt-2 flex items-center space-x-1 text-[11px] text-blue-600 dark:text-[#5B94FF] font-semibold">
              <Zap size={12} className="shrink-0" />
              <span className="truncate">{systemMetrics?.docker?.imagesTotal || 0} Docker images</span>
            </div>
          </div>

          {/* Host CPU */}
          <div className="p-4 sm:p-5 border-r border-slate-200/80 dark:border-[#1B2230] flex flex-col min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                Host CPU
              </span>
              <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-500/30 shrink-0">
                <Cpu size={14} />
              </div>
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0A0B0F] dark:text-slate-100 tracking-tight font-mono tabular-nums">
              {systemMetrics?.cpu?.percent ?? 0}%
            </div>
            <p className="mt-auto pt-2 text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
              {systemMetrics?.cpu?.cores || 1} Cores · Load {(systemMetrics?.cpu?.loadAvg?.[0] ?? 0).toFixed(2)}
            </p>
          </div>

          {/* Host Memory */}
          <div className="p-4 sm:p-5 flex flex-col min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                Host RAM
              </span>
              <div className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-500/30 shrink-0">
                <HardDrive size={14} />
              </div>
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0A0B0F] dark:text-slate-100 tracking-tight font-mono tabular-nums">
              {systemMetrics?.memory?.percent ?? 0}%
            </div>
            <p className="mt-auto pt-2 text-[11px] text-purple-600 dark:text-purple-400 font-semibold truncate">
              {systemMetrics?.memory?.usedGb || '0'} / {systemMetrics?.memory?.totalGb || '0'} GB
            </p>
          </div>
        </div>
      </div>

      {/* Telemetry Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-6 shadow-2xs dark:shadow-none overflow-hidden min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-[#0A0B0F] dark:text-slate-100 tracking-tight flex items-center space-x-2">
                <Cpu size={16} className="text-[#0052FF] dark:text-[#5B94FF] shrink-0" />
                <span className="truncate">CPU Utilization Trend</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {systemMetrics?.cpu?.model || 'Host Processor'} · {systemMetrics?.cpu?.cores || 1} Virtual Cores
              </p>
            </div>
            <span className="text-2xl font-black font-mono tabular-nums text-[#0052FF] dark:text-[#5B94FF] shrink-0 ml-3">
              {systemMetrics?.cpu?.percent ?? 0}%
            </span>
          </div>

          <div className="h-64 w-full">
            {isMounted && systemMetrics?.history && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={systemMetrics.history} margin={{ top: 8, right: 18, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="timestamp" stroke={axisStroke} tick={{ fontSize: 10, fill: axisStroke }} interval="preserveStartEnd" minTickGap={40} />
                  <YAxis stroke={axisStroke} domain={[0, 100]} tick={{ fontSize: 10, fill: axisStroke }} unit="%" width={44} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    labelStyle={{ color: isDark ? '#94A3B8' : '#5E677D', fontWeight: 600 }}
                    formatter={(value) => [`${value ?? 0}%`, 'CPU Usage']}
                  />
                  <Area
                    type="monotone"
                    dataKey="cpu"
                    stroke={isDark ? '#3B82F6' : '#0052FF'}
                    strokeWidth={2}
                    fill={isDark ? '#1D4ED8' : '#DBEAFE'}
                    fillOpacity={isDark ? 0.25 : 0.45}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-6 shadow-2xs dark:shadow-none overflow-hidden min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-[#0A0B0F] dark:text-slate-100 tracking-tight flex items-center space-x-2">
                <HardDrive size={16} className="text-purple-600 dark:text-purple-400 shrink-0" />
                <span className="truncate">Host Memory (RAM) History</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {systemMetrics?.memory?.usedGb || '0'} GB Used of {systemMetrics?.memory?.totalGb || '0'} GB Total
              </p>
            </div>
            <span className="text-2xl font-black font-mono tabular-nums text-purple-600 dark:text-purple-400 shrink-0 ml-3">
              {systemMetrics?.memory?.percent ?? 0}%
            </span>
          </div>

          <div className="h-64 w-full">
            {isMounted && systemMetrics?.history && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={systemMetrics.history} margin={{ top: 8, right: 18, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="timestamp" stroke={axisStroke} tick={{ fontSize: 10, fill: axisStroke }} interval="preserveStartEnd" minTickGap={40} />
                  <YAxis stroke={axisStroke} domain={[0, 100]} tick={{ fontSize: 10, fill: axisStroke }} unit="%" width={44} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    labelStyle={{ color: isDark ? '#94A3B8' : '#5E677D', fontWeight: 600 }}
                    formatter={(value) => [`${value ?? 0}%`, 'Memory Usage']}
                  />
                  <Area
                    type="monotone"
                    dataKey="memory"
                    stroke={isDark ? '#A78BFA' : '#7C3AED'}
                    strokeWidth={2}
                    fill={isDark ? '#6D28D9' : '#F3E8FF'}
                    fillOpacity={isDark ? 0.25 : 0.45}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bottom 3-Column Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Storage Breakdown */}
        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-6 shadow-2xs dark:shadow-none">
          <div className="flex items-center justify-between mb-4 gap-2">
            <h3 className="text-sm font-extrabold text-[#0A0B0F] dark:text-slate-100 flex items-center space-x-2">
              <Database size={16} className="text-[#0052FF] dark:text-[#5B94FF] shrink-0" />
              <span>Disk Footprint</span>
            </h3>
            <span className="text-[11px] font-mono font-bold text-[#0052FF] dark:text-[#8AB4FF] bg-blue-50 dark:bg-blue-500/15 px-2.5 py-0.5 rounded-md border border-blue-200 dark:border-blue-500/30 whitespace-nowrap">
              {systemMetrics?.disk?.percent ?? 0}% Used
            </span>
          </div>

          <div className="w-full bg-slate-100 dark:bg-[#1C2230] rounded-full h-2.5 mb-5 overflow-hidden">
            <div
              className="bg-[#0052FF] h-2.5 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, systemMetrics?.disk?.percent ?? 0)}%` }}
            />
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Used Storage</span>
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{systemMetrics?.disk?.usedGb || '0'} GB</span>
            </div>
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Free Available</span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{systemMetrics?.disk?.freeGb || '0'} GB</span>
            </div>
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Total Capacity</span>
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{systemMetrics?.disk?.totalGb || '0'} GB</span>
            </div>
            <div className="flex justify-between text-slate-500 dark:text-slate-400 pt-2.5 border-t border-slate-100 dark:border-[#1B2230]">
              <span>Docker Images</span>
              <span className="font-mono font-bold text-[#0052FF] dark:text-[#5B94FF]">{systemMetrics?.docker?.imagesTotal || 0} Images</span>
            </div>
          </div>
        </div>

        {/* Service Health */}
        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-6 shadow-2xs dark:shadow-none">
          <h3 className="text-sm font-extrabold text-[#0A0B0F] dark:text-slate-100 flex items-center space-x-2 mb-4">
            <Sliders size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Platform Health Checks</span>
          </h3>

          <div className="space-y-3">
            {[
              { name: 'PostgreSQL DB', ok: health?.database?.status === 'healthy', msg: health?.database?.message || 'Nominal' },
              { name: 'Redis Cache', ok: health?.redis?.status === 'healthy', msg: health?.redis?.message || 'Nominal' },
              { name: 'Docker Daemon', ok: health?.docker?.status === 'healthy', msg: `v${systemMetrics?.docker?.serverVersion || '27.0'}` },
            ].map((svc) => (
              <div
                key={svc.name}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#161B26] border border-slate-200/70 dark:border-[#232A3A]"
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${svc.ok ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{svc.name}</span>
                </div>
                <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 shrink-0 ml-2">
                  {svc.msg}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Ops */}
        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-6 shadow-2xs dark:shadow-none flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-[#0A0B0F] dark:text-slate-100 flex items-center space-x-2 mb-1">
              <Zap size={16} className="text-amber-500 shrink-0" />
              <span>Quick Fleet Operations</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4">
              Trigger cluster sanitation, emails, and cache purges without SSH.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={onStartAllServers}
              disabled={actionLoading === 'start-all'}
              className="flex items-center justify-center space-x-2 py-2 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-500/30 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {actionLoading === 'start-all' ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
              <span>Start All Eligible Servers</span>
            </button>

            <button
              type="button"
              onClick={onOpenEmailModal}
              className="flex items-center justify-center space-x-2 py-2 px-3 rounded-xl bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-[#0052FF] dark:text-[#8AB4FF] text-xs font-bold border border-blue-200 dark:border-blue-500/30 transition-colors cursor-pointer"
            >
              <Mail size={13} />
              <span>Send User / Fleet Email</span>
            </button>

            <button
              type="button"
              onClick={onSendTrustpilotCampaign}
              disabled={actionLoading === 'trustpilot-campaign'}
              className="flex items-center justify-center space-x-2 py-2 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-500/30 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {actionLoading === 'trustpilot-campaign' ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Mail size={13} className="text-[#00B67A]" />
              )}
              <span>Send Trustpilot Review Email</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onPruneSystem}
                disabled={actionLoading === 'prune'}
                className="flex items-center justify-center space-x-1.5 py-2 px-2 rounded-xl bg-slate-50 dark:bg-[#161B26] hover:bg-slate-100 dark:hover:bg-[#1C2230] text-slate-700 dark:text-slate-200 text-[11px] font-bold border border-slate-200 dark:border-[#232A3A] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {actionLoading === 'prune' ? <Loader2 size={12} className="animate-spin text-rose-500" /> : <Trash2 size={12} className="text-rose-500" />}
                <span>Docker Prune</span>
              </button>

              <button
                type="button"
                onClick={onFlushRedis}
                disabled={actionLoading === 'flush-redis'}
                className="flex items-center justify-center space-x-1.5 py-2 px-2 rounded-xl bg-slate-50 dark:bg-[#161B26] hover:bg-slate-100 dark:hover:bg-[#1C2230] text-slate-700 dark:text-slate-200 text-[11px] font-bold border border-slate-200 dark:border-[#232A3A] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {actionLoading === 'flush-redis' ? <Loader2 size={12} className="animate-spin text-amber-500" /> : <RotateCw size={12} className="text-amber-500" />}
                <span>Flush Redis</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onClearSessions}
                disabled={actionLoading === 'clear-sessions'}
                className="flex items-center justify-center space-x-1.5 py-2 px-2 rounded-xl bg-slate-50 dark:bg-[#161B26] hover:bg-slate-100 dark:hover:bg-[#1C2230] text-slate-700 dark:text-slate-200 text-[11px] font-bold border border-slate-200 dark:border-[#232A3A] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {actionLoading === 'clear-sessions' ? <Loader2 size={12} className="animate-spin text-blue-500" /> : <ShieldAlert size={12} className="text-blue-500 dark:text-[#5B94FF]" />}
                <span>Clear Sessions</span>
              </button>

              <button
                type="button"
                onClick={onToggleMaintenance}
                disabled={actionLoading === 'maintenance'}
                className={`flex items-center justify-center space-x-1.5 py-2 px-2 rounded-xl text-[11px] font-bold border transition-colors disabled:opacity-50 cursor-pointer ${
                  maintenanceMode
                    ? 'bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/40'
                    : 'bg-slate-50 dark:bg-[#161B26] hover:bg-slate-100 dark:hover:bg-[#1C2230] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#232A3A]'
                }`}
              >
                {actionLoading === 'maintenance' ? <Loader2 size={12} className="animate-spin text-amber-600" /> : <Power size={12} className={maintenanceMode ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'} />}
                <span>{maintenanceMode ? 'Exit Maint.' : 'Maintenance'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
