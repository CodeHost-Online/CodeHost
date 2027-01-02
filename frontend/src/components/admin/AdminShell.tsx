'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Box,
  CheckCircle2,
  ChevronRight,
  DollarSign,
  Menu,
  Moon,
  PanelLeft,
  Radio,
  RefreshCw,
  Server,
  Sun,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import UserAvatar from '@/components/UserAvatar';
import {
  setSidebarCollapsed,
  toggleDashboardTheme,
  useIsMounted,
  useResolvedDashboardTheme,
  useSidebarCollapsed,
} from '@/lib/client-hooks';
import type { AdminAuthUser, AdminTab } from './types';

interface AdminShellProps {
  children: React.ReactNode;
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  user: AdminAuthUser | null;
  projectCount: number;
  userCount: number;
  flaggedCount: number;
  maintenanceMode: boolean;
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  refreshing: boolean;
  onRefresh: () => void;
  notification: { type: 'success' | 'error'; message: string } | null;
  onDismissNotification: () => void;
}

interface NavDef {
  id: AdminTab;
  label: string;
  icon: LucideIcon;
  badge?: number | string;
  alertBadge?: number;
}

const TAB_TITLES: Record<AdminTab, string> = {
  overview: 'Overview',
  fleet: 'Compute Fleet',
  revenue: 'Revenue & Ledger',
  users: 'Users & IAM',
  host: 'Host Node',
};

export default function AdminShell({
  children,
  activeTab,
  onTabChange,
  user,
  projectCount,
  userCount,
  flaggedCount,
  maintenanceMode,
  autoRefresh,
  onToggleAutoRefresh,
  refreshing,
  onRefresh,
  notification,
  onDismissNotification,
}: AdminShellProps) {
  const isSidebarOpen = !useSidebarCollapsed();
  const mounted = useIsMounted();
  const isDark = useResolvedDashboardTheme() === 'dark';
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    if (!isMobileOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMobileOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isMobileOpen]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const handler = () => setIsMobileOpen(false);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const telemetryNav: NavDef[] = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'fleet', label: 'Fleet', icon: Box, badge: projectCount },
    { id: 'host', label: 'Host Node', icon: Server },
  ];

  const opsNav: NavDef[] = [
    { id: 'users', label: 'Users', icon: Users, badge: userCount, alertBadge: flaggedCount },
    { id: 'revenue', label: 'Revenue', icon: DollarSign },
  ];

  const renderNavItem = (item: NavDef) => {
    const active = activeTab === item.id;
    const Icon = item.icon;
    return (
      <button
        key={item.id}
        type="button"
        title={!isSidebarOpen ? item.label : undefined}
        onClick={() => {
          onTabChange(item.id);
          setIsMobileOpen(false);
          if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        className={`relative w-full flex items-center px-3 py-2 rounded-lg text-[13px] transition-colors group cursor-pointer ${
          isSidebarOpen ? 'space-x-2.5' : 'md:justify-center md:space-x-0 space-x-2.5'
        } ${
          active
            ? 'bg-blue-50/80 dark:bg-[#0052FF]/15 text-slate-900 dark:text-slate-100 font-semibold border border-blue-200/60 dark:border-[#0052FF]/35'
            : 'text-slate-600 dark:text-slate-400 font-medium hover:bg-slate-100/75 dark:hover:bg-[#1C2230] hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
        }`}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#0052FF]"
          />
        )}
        <Icon
          size={16}
          className={`shrink-0 transition-colors ${
            active
              ? 'text-[#0052FF] dark:text-[#5B94FF]'
              : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200'
          }`}
        />
        <span className={`truncate ${!isSidebarOpen && 'md:hidden'}`}>{item.label}</span>
        {isSidebarOpen && (item.alertBadge ?? 0) > 0 && (
          <span className="ml-auto text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30">
            {item.alertBadge}
          </span>
        )}
        {isSidebarOpen && item.badge !== undefined && !(item.alertBadge ?? 0) && (
          <span
            className={`ml-auto text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
              active
                ? 'bg-blue-100 dark:bg-[#0052FF]/25 text-[#0052FF] dark:text-[#8AB4FF]'
                : 'bg-slate-100 dark:bg-[#1C2230] text-slate-600 dark:text-slate-300'
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#090B10] flex font-sans text-[#0A0B0F] dark:text-slate-100 selection:bg-blue-100 selection:text-blue-900 dark:selection:bg-blue-500/30 dark:selection:text-blue-100 relative overflow-x-clip">
      {/* Toast */}
      {notification && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-[90] animate-fadeIn max-w-sm"
        >
          <div
            className={`flex items-center space-x-3 px-4 py-3 rounded-2xl shadow-xl dark:shadow-black/60 border backdrop-blur-md ${
              notification.type === 'success'
                ? 'bg-emerald-50 dark:bg-[#11151E] border-emerald-200 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-[#11151E] border-rose-200 dark:border-rose-500/40 text-rose-800 dark:text-rose-300'
            }`}
          >
            {notification.type === 'success' ? (
              <CheckCircle2 size={17} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle size={17} className="text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <span className="text-xs font-semibold leading-snug">{notification.message}</span>
            <button
              type="button"
              onClick={onDismissNotification}
              aria-label="Dismiss notification"
              className="opacity-60 hover:opacity-100 ml-1 shrink-0 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 bg-slate-900/40 dark:bg-black/65 backdrop-blur-xs z-40 md:hidden transition-opacity"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-[#0D1017] text-slate-600 dark:text-slate-300 transition-transform md:transition-all duration-200 ease-in-out border-r border-slate-200/80 dark:border-[#1E2534] flex flex-col h-full ${
          isMobileOpen
            ? 'translate-x-0 visible pointer-events-auto'
            : '-translate-x-full invisible pointer-events-none md:translate-x-0 md:visible md:pointer-events-auto'
        } ${isSidebarOpen ? 'md:w-[240px]' : 'md:w-[68px]'}`}
      >
        {/* Brand */}
        <div
          className={`h-14 border-b border-slate-200/75 dark:border-[#1E2534] flex items-center shrink-0 ${
            isSidebarOpen ? 'px-4 justify-between' : 'px-4 md:px-0 md:justify-center justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => onTabChange('overview')}
            className="flex items-center space-x-2.5 cursor-pointer hover:opacity-90 transition-opacity min-w-0"
          >
            <Logo className="w-7 h-7 shrink-0" />
            <div className={`flex items-center space-x-1.5 min-w-0 ${!isSidebarOpen && 'md:hidden'}`}>
              <span className="text-base font-extrabold tracking-tight text-[#0A0B0F] dark:text-slate-100">
                Code<span className="text-[#0052FF]">Host</span>
              </span>
              <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-500/15 text-[#0052FF] dark:text-[#8AB4FF] border border-blue-200/80 dark:border-blue-500/30 shrink-0">
                Admin
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1C2230] cursor-pointer"
            aria-label="Close admin menu"
          >
            <X size={17} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          <div>
            <p
              className={`px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 ${
                !isSidebarOpen && 'md:hidden'
              }`}
            >
              Telemetry
            </p>
            <div className="space-y-1">{telemetryNav.map(renderNavItem)}</div>
          </div>

          <div>
            <p
              className={`px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 ${
                !isSidebarOpen && 'md:hidden'
              }`}
            >
              Operations
            </p>
            <div className="space-y-1">{opsNav.map(renderNavItem)}</div>
          </div>
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-slate-200/75 dark:border-[#1E2534] mt-auto space-y-2.5">
          {maintenanceMode && isSidebarOpen && (
            <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-[11px] font-bold text-amber-800 dark:text-amber-200 flex items-center space-x-2">
              <AlertTriangle size={13} className="shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="truncate">Maintenance Active</span>
            </div>
          )}

          <Link
            href="/dashboard"
            title={!isSidebarOpen ? 'Exit to Dashboard' : undefined}
            className={`w-full flex items-center px-3 py-2 rounded-xl border border-slate-200/80 dark:border-[#232A3A] bg-slate-50/80 dark:bg-[#11151E] hover:bg-slate-100 dark:hover:bg-[#1C2230] text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors ${
              isSidebarOpen ? 'space-x-2' : 'md:justify-center md:space-x-0 space-x-2'
            }`}
          >
            <ArrowLeft size={14} className="shrink-0 text-slate-400" />
            <span className={`truncate ${!isSidebarOpen && 'md:hidden'}`}>User Dashboard</span>
          </Link>

          <div
            className={`pt-2 border-t border-slate-100 dark:border-[#1B2230] flex items-center justify-center space-x-1.5 text-[10px] font-medium text-slate-400 ${
              !isSidebarOpen && 'md:hidden'
            }`}
          >
            <span className="inline-flex items-center justify-center rounded-[3px] dark:bg-white dark:px-1 dark:py-[1px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/csky-logo.png" alt="CSky" className="h-3 w-auto object-contain opacity-80 dark:opacity-100" />
            </span>
            <span>Infrastructure by CSky</span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div
        className={`flex-1 w-full min-w-0 md:transition-[margin-left] md:duration-200 md:ease-in-out flex flex-col pb-20 md:pb-0 ${
          isSidebarOpen ? 'md:ml-[240px]' : 'md:ml-[68px]'
        }`}
      >
        {/* Top Bar */}
        <header className="bg-white/85 dark:bg-[#0D1017]/85 backdrop-blur-md border-b border-slate-200/80 dark:border-[#1E2534] sticky top-0 z-20 h-14 flex items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center space-x-2 sm:space-x-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              className="md:hidden p-1.5 -ml-1.5 text-slate-500 dark:text-slate-400 hover:text-[#0A0B0F] dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1C2230] rounded-lg transition-colors cursor-pointer"
              aria-label="Open admin menu"
            >
              <Menu size={18} />
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed(isSidebarOpen)}
              className="hidden md:flex p-1.5 -ml-1.5 text-slate-400 hover:text-[#0A0B0F] dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1C2230] rounded-lg transition-colors cursor-pointer"
              aria-label="Toggle sidebar"
              title={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              <PanelLeft size={17} />
            </button>

            <div className="h-4 w-px bg-slate-200 dark:bg-[#232A3A] mx-0.5 shrink-0" />

            <div className="flex items-center space-x-1.5 text-xs min-w-0">
              <button
                type="button"
                onClick={() => onTabChange('overview')}
                className="hidden sm:inline text-slate-400 hover:text-[#0052FF] dark:hover:text-[#5B94FF] font-medium transition shrink-0 cursor-pointer"
              >
                Admin
              </button>
              <ChevronRight size={12} className="hidden sm:block text-slate-300 dark:text-slate-600 shrink-0" />
              <span className="text-[#0A0B0F] dark:text-slate-100 font-semibold tracking-tight truncate max-w-[130px] sm:max-w-none">
                {TAB_TITLES[activeTab]}
              </span>
            </div>

            <span className="hidden lg:inline-flex items-center space-x-1.5 ml-2 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Node Online</span>
            </span>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={onToggleAutoRefresh}
              title="Toggle 10s auto-refresh"
              className={`h-8 inline-flex items-center space-x-1.5 text-[11px] font-semibold px-2.5 rounded-lg border transition-colors cursor-pointer ${
                autoRefresh
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-[#161B26] border-slate-200 dark:border-[#232A3A] text-slate-500 dark:text-slate-400'
              }`}
            >
              <Radio size={12} className={autoRefresh ? 'animate-pulse text-emerald-600 dark:text-emerald-400' : ''} />
              <span className="hidden sm:inline">{autoRefresh ? 'Auto 10s' : 'Paused'}</span>
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              title="Refresh admin data"
              aria-label="Refresh admin data"
              className="h-8 px-2.5 inline-flex items-center space-x-1.5 text-[11px] font-semibold bg-white dark:bg-[#161B26] hover:bg-slate-50 dark:hover:bg-[#1C2230] text-slate-700 dark:text-slate-200 rounded-lg border border-slate-200/90 dark:border-[#232A3A] transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw size={12} className={refreshing ? 'animate-spin text-[#0052FF] dark:text-[#5B94FF]' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={(e) => toggleDashboardTheme({ x: e.clientX, y: e.clientY })}
              aria-label={mounted && isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={mounted && isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-white dark:bg-[#161B26] border border-slate-200/90 dark:border-[#232A3A] text-slate-500 dark:text-slate-300 hover:text-[#0A0B0F] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#1C2230] transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Sun size={15} className="hidden dark:block text-amber-400" />
              <Moon size={15} className="block dark:hidden" />
            </button>

            <Link
              href="/dashboard/profile"
              title={user ? `${user.username} (Admin)` : 'Profile'}
              className="hover:opacity-90 transition-opacity inline-flex items-center justify-center rounded-full"
            >
              {user ? (
                <UserAvatar user={user} size="sm" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-200/80 dark:bg-[#1B2230] animate-pulse border border-slate-200/80 dark:border-[#232A3A]" />
              )}
            </Link>
          </div>
        </header>

        <main className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12 max-w-[1360px] w-full mx-auto flex-1">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#0D1017]/95 backdrop-blur-md border-t border-slate-200/90 dark:border-[#1E2534] px-1 py-1.5 flex items-center justify-around pb-[max(0.6rem,env(safe-area-inset-bottom))]">
        {([
          { id: 'overview', label: 'Overview', icon: Activity },
          { id: 'fleet', label: 'Fleet', icon: Box },
          { id: 'users', label: 'Users', icon: Users },
          { id: 'revenue', label: 'Revenue', icon: DollarSign },
          { id: 'host', label: 'Host', icon: Server },
        ] as const).map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => { onTabChange(tab.id); if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' }); }}
              className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-lg transition-colors cursor-pointer ${
                active ? 'text-[#0052FF] dark:text-[#5B94FF] font-semibold' : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Icon size={17} />
              <span className="text-[10px] mt-0.5 tracking-tight truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
