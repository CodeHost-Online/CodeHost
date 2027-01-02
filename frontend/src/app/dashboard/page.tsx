"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { fetchApi, getErrorMessage, getErrorStatus, clearClientAuth } from '@/lib/api';
import {
  setDashboardViewMode,
  useDashboardViewMode,
  useHasAuthToken,
  useIsMounted,
  useMinuteClock,
  setCachedUser,
  setCachedWalletBalance,
  useCachedWalletBalance,
} from '@/lib/client-hooks';
import PanelLayout from '@/components/PanelLayout';
import CreditTopUpModal from '@/components/CreditTopUpModal';
import McpSetupCard from '@/components/McpSetupCard';
import OverviewMetricsBar from '@/components/dashboard/OverviewMetricsBar';
import ServerToolbar from '@/components/dashboard/ServerToolbar';
import ServerListView from '@/components/dashboard/ServerListView';
import ServerGridView from '@/components/dashboard/ServerGridView';
import EmptyServersState from '@/components/dashboard/EmptyServersState';
import {
  DashboardProject,
  DashboardUser,
  SortOption,
  StatusFilter,
} from '@/components/dashboard/types';

function DashboardContent() {
  const router = useRouter();
  const isMounted = useIsMounted();
  const hasAuthToken = useHasAuthToken();
  const viewMode = useDashboardViewMode();
  const nowMs = useMinuteClock();

  const [user, setUser] = useState<DashboardUser | null>(null);
  const [resending, setResending] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [projects, setProjects] = useState<DashboardProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | undefined>(undefined);
  const cachedWalletBalance = useCachedWalletBalance();
  const resolvedWalletBalance = walletBalance ?? cachedWalletBalance ?? 0;

  const [isTopUpOpen, setIsTopUpOpen] = useState(false);
  const [isAiPromptOpen, setIsAiPromptOpen] = useState(false);
  const [topUpInitialCredits, setTopUpInitialCredits] = useState<number | undefined>(undefined);
  const [topUpInitialPlanType, setTopUpInitialPlanType] = useState<'hackathon' | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [adminScope, setAdminScope] = useState<'mine' | 'all'>('mine');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('updated');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cardActionLoading, setCardActionLoading] = useState<Record<string, boolean>>({});
  const [bannerError, setBannerError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [unlockingSlot, setUnlockingSlot] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = useCallback((message: string) => {
    setActionNotice(message);
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => {
      setActionNotice('');
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isAiPromptOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAiPromptOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isAiPromptOpen]);

  const isAdmin = user?.role === 'ADMIN';
  const effectiveScope: 'mine' | 'all' = isAdmin ? adminScope : 'mine';

  const fetchDashboardData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const projectsPath = effectiveScope === 'all' ? '/projects?scope=all' : '/projects';
      const [meData, projData, walletData] = await Promise.all([
        fetchApi('/auth/me'),
        fetchApi(projectsPath),
        fetchApi('/billing/wallet').catch(() => null),
      ]);

      setUser(meData.user);
      setProjects(projData.projects);
      if (walletData?.wallet?.balance !== undefined) {
        setWalletBalance(walletData.wallet.balance);
        setCachedWalletBalance(walletData.wallet.balance);
      }

      if (typeof window !== 'undefined') {
        setCachedUser(meData.user);
        if (effectiveScope === 'mine') {
          localStorage.setItem('codehost_projects_cache', JSON.stringify(projData.projects));
        }
        if (walletData?.wallet) {
          localStorage.setItem('codehost_wallet_cache', JSON.stringify(walletData.wallet));
        }
      }
    } catch (err: unknown) {
      const status = getErrorStatus(err);
      if (status === 401 || status === 403 || status === 404) {
        clearClientAuth();
        router.replace('/login');
      } else if (isManual) {
        setBannerError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router, effectiveScope]);

  useEffect(() => {
    if (isMounted && !hasAuthToken) {
      router.replace('/login');
      return;
    }

    const cacheTimer = setTimeout(() => {
      if (typeof window !== 'undefined' && localStorage.getItem('token')) {
        try {
          const cachedUser = localStorage.getItem('codehost_user_cache');
          const cachedProjects = localStorage.getItem('codehost_projects_cache');
          const cachedWallet = localStorage.getItem('codehost_wallet_cache');
          if (cachedUser) {
            setUser(JSON.parse(cachedUser));
            setLoading(false);
          }
          if (cachedProjects) {
            setProjects(JSON.parse(cachedProjects));
          }
          if (cachedWallet) {
            const parsedBal = JSON.parse(cachedWallet)?.balance;
            if (typeof parsedBal === 'number') {
              setWalletBalance(parsedBal);
            }
          }
        } catch {
          // Ignore JSON parse errors
        }
      }
      if (hasAuthToken) {
        void fetchDashboardData(false);
      }
    }, 0);

    return () => clearTimeout(cacheTimer);
  }, [isMounted, hasAuthToken, router, fetchDashboardData]);

  // '/' keyboard shortcut focuses server search; Escape clears or blurs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isEditing =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isEditing) {
        if (searchInputRef.current) {
          e.preventDefault();
          searchInputRef.current.focus();
        }
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        if (searchQuery) {
          setSearchQuery('');
        } else {
          searchInputRef.current?.blur();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchQuery]);

  // Auto-poll every 5s while at least one server is actively building
  const hasBuildingProject = useMemo(
    () => projects.some((p) => p.status === 'building' || p.status === 'queued'),
    [projects]
  );

  useEffect(() => {
    if (!hasBuildingProject || !hasAuthToken) return;
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        void fetchDashboardData(false);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [hasBuildingProject, hasAuthToken, fetchDashboardData]);

  const handleResendVerification = async () => {
    setResending(true);
    setBannerError('');
    try {
      await fetchApi('/auth/resend-verification', { method: 'POST' });
      setVerificationSent(true);
    } catch (err: unknown) {
      setBannerError(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const openTopUpModal = useCallback((credits = 100) => {
    setTopUpInitialPlanType(null);
    setTopUpInitialCredits(credits);
    setIsTopUpOpen(true);
  }, []);

  const handleUnlockSlot = async () => {
    setBannerError('');
    if (resolvedWalletBalance < 25) {
      openTopUpModal(50);
      return;
    }

    setUnlockingSlot(true);
    try {
      const data = await fetchApi('/billing/unlock-slot', { method: 'POST' });
      if (typeof data?.balance === 'number') {
        setWalletBalance(data.balance);
        setCachedWalletBalance(data.balance);
      }
      if (typeof data?.serverLimit === 'number' && user) {
        const updatedUser = { ...user, serverLimit: data.serverLimit };
        setUser(updatedUser);
        setCachedUser(updatedUser);
      }
      showNotice('Unlocked +1 server slot. You can now create a new server.');
    } catch (err: unknown) {
      const status = getErrorStatus(err);
      if (status === 402) {
        openTopUpModal(50);
      } else {
        setBannerError(getErrorMessage(err));
      }
    } finally {
      setUnlockingSlot(false);
    }
  };

  const handleCardQuickAction = async (
    projectId: string,
    projectName: string,
    action: 'restart' | 'stop'
  ) => {
    setBannerError('');
    setCardActionLoading((prev) => ({ ...prev, [projectId]: true }));
    try {
      await fetchApi(`/projects/${projectId}/${action}`, { method: 'POST' });
      await fetchDashboardData(false);
      showNotice(
        action === 'stop'
          ? `${projectName} stopped.`
          : `${projectName} wake signal sent.`
      );
    } catch (err: unknown) {
      setBannerError(getErrorMessage(err));
    } finally {
      setCardActionLoading((prev) => ({ ...prev, [projectId]: false }));
    }
  };

  const handleCopyUrl = (projectId: string, domain: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(`https://${domain}`)
      .then(() => {
        setCopiedId(projectId);
        setTimeout(() => {
          setCopiedId((prev) => (prev === projectId ? null : prev));
        }, 2000);
      })
      .catch(() => {});
  };

  const statusCounts = useMemo(() => {
    let running = 0;
    let sleeping = 0;
    let building = 0;
    let failed = 0;
    for (const p of projects) {
      if (p.status === 'running') running++;
      else if (p.status === 'idle' || p.status === 'stopped') sleeping++;
      else if (p.status === 'building' || p.status === 'queued') building++;
      else if (p.status === 'failed') failed++;
    }
    return { all: projects.length, running, sleeping, building, failed };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (statusFilter === 'running' && p.status !== 'running') return false;
      if (statusFilter === 'sleeping' && p.status !== 'idle' && p.status !== 'stopped') return false;
      if (statusFilter === 'building' && p.status !== 'building' && p.status !== 'queued') return false;
      if (statusFilter === 'failed' && p.status !== 'failed') return false;
      if (q) {
        const domain = (p.customDomain || `${p.name}.code-host.online`).toLowerCase();
        const repo = (p.repoUrl || '').toLowerCase();
        const ownerName = (p.user?.username || '').toLowerCase();
        const ownerEmail = (p.user?.email || '').toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !domain.includes(q) &&
          !repo.includes(q) &&
          !ownerName.includes(q) &&
          !ownerEmail.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      const aTime = new Date(a.updatedAt || a.createdAt).getTime();
      const bTime = new Date(b.updatedAt || b.createdAt).getTime();
      return bTime - aTime;
    });

    return list;
  }, [projects, searchQuery, statusFilter, sortBy]);

  if (!isMounted || !hasAuthToken) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#090B10] flex flex-col items-center justify-center space-y-3 text-slate-500 dark:text-slate-400">
        <Loader2 className="h-7 w-7 animate-spin text-[#0052FF]" />
        <p className="text-xs font-medium tracking-wide">Loading workspace...</p>
      </div>
    );
  }

  const isUnverified = Boolean(user && user.emailVerified === false);
  const serverLimit = user?.serverLimit || 1;
  const ownProjectsCount =
    effectiveScope === 'all'
      ? projects.filter((p) => !p.user?.email || p.user.email === user?.email).length
      : projects.length;
  const isLimitReached = ownProjectsCount >= serverLimit;

  return (
    <PanelLayout
      user={user}
      projectName="Projects"
      walletBalance={walletBalance}
      onBalanceUpdate={(newBal) => setWalletBalance(newBal)}
    >
      <div className="flex flex-col space-y-6">
        {/* Email Verification Banner */}
        {isUnverified && (
          <div className="rounded-xl bg-amber-50/90 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center space-x-3">
              <AlertCircle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <p className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-100">Verify your email address</p>
                <p className="text-xs text-amber-800 dark:text-amber-200/90 mt-0.5">
                  {verificationSent ? (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                      Verification email sent. Check your inbox and spam folder.
                    </span>
                  ) : (
                    <>
                      Server creation unlocks as soon as your email is verified.{' '}
                      <button
                        type="button"
                        onClick={handleResendVerification}
                        disabled={resending}
                        className="underline hover:no-underline font-semibold cursor-pointer"
                      >
                        {resending ? 'Sending...' : 'Resend verification email'}
                      </button>
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Action Notice / Error Banners */}
        {actionNotice && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-3 animate-fadeIn">
            <div className="flex items-center space-x-2">
              <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{actionNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionNotice('')}
              aria-label="Dismiss notice"
              className="text-emerald-500 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-200 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {bannerError && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <AlertCircle size={15} className="text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{bannerError}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerError('')}
              aria-label="Dismiss error"
              className="text-rose-400 hover:text-rose-700 dark:hover:text-rose-200 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Architectural Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
          <div>
            <p className="text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-400">
              Workspace {user?.username ? `· ${user.username}` : ''}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A0B0F] dark:text-slate-100 tracking-tight mt-0.5">
              Projects
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {effectiveScope === 'all'
                ? 'Viewing and managing all user projects across CodeHost.'
                : 'Deploy, monitor, and control your cloud containers from one control surface.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isAdmin && (
              <div
                role="group"
                aria-label="Server scope"
                className="bg-slate-100/90 dark:bg-[#161B26] p-1 rounded-xl border border-slate-200/80 dark:border-[#232A3A] inline-flex items-center gap-0.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (adminScope !== 'mine') {
                      setRefreshing(true);
                      setAdminScope('mine');
                    }
                  }}
                  aria-pressed={effectiveScope === 'mine'}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    effectiveScope === 'mine'
                      ? 'bg-white dark:bg-[#1C2230] text-[#0A0B0F] dark:text-slate-100 shadow-2xs dark:shadow-none'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  My Projects
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (adminScope !== 'all') {
                      setRefreshing(true);
                      setAdminScope('all');
                    }
                  }}
                  aria-pressed={effectiveScope === 'all'}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    effectiveScope === 'all'
                      ? 'bg-white dark:bg-[#1C2230] text-[#0052FF] dark:text-[#8AB4FF] shadow-2xs dark:shadow-none'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  All Users
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setIsAiPromptOpen(true)}
              className="inline-flex items-center space-x-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer bg-white dark:bg-[#161B26] hover:bg-slate-50 dark:hover:bg-[#1C2230] border-slate-200 dark:border-[#232A3A] text-slate-700 dark:text-slate-200"
              title="Open AI / MCP setup prompt and token guide"
            >
              <Sparkles size={14} className="text-[#0052FF] dark:text-[#5B94FF]" />
              <span>AI Prompt</span>
            </button>

            {projects.length > 0 && (
              isUnverified ? (
                <span
                  title="Verify your email to create projects"
                  className="inline-flex items-center space-x-1.5 rounded-xl bg-slate-200 dark:bg-[#1C2230] px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 cursor-not-allowed select-none"
                >
                  <Plus size={15} />
                  <span>New Project</span>
                </span>
              ) : isLimitReached ? (
                <button
                  type="button"
                  onClick={handleUnlockSlot}
                  disabled={unlockingSlot}
                  className="inline-flex items-center space-x-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 hover:bg-[#0052FF] dark:hover:bg-[#0052FF] px-4 py-2.5 text-xs font-semibold text-white dark:text-[#0A0B0F] dark:hover:text-white shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  {unlockingSlot ? <Loader2 size={14} className="animate-spin" /> : <Plus size={15} />}
                  <span>{unlockingSlot ? 'Unlocking...' : 'Unlock +1 Slot (25 cr)'}</span>
                </button>
              ) : (
                <Link
                  href="/dashboard/new"
                  className="inline-flex items-center space-x-1.5 rounded-xl bg-[#0052FF] hover:bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors"
                >
                  <Plus size={15} />
                  <span>New Project</span>
                </Link>
              )
            )}
          </div>
        </div>

        {/* Main Workspace */}
        {loading && !user ? (
          <div className="space-y-5 animate-pulse">
            {/* Overview Metrics Bar Skeleton */}
            <div className="bg-white dark:bg-[#11151E] rounded-2xl border border-slate-200/85 dark:border-[#232A3A] overflow-hidden">
              <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-[#1B2230]">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="p-5 space-y-2.5">
                    <div className="h-3 w-24 bg-slate-100 dark:bg-[#1B2230] rounded" />
                    <div className="h-7 w-20 bg-slate-100 dark:bg-[#1B2230] rounded" />
                    <div className="h-3 w-32 bg-slate-100 dark:bg-[#1B2230] rounded" />
                  </div>
                ))}
              </div>
            </div>

            {/* Server List Skeleton */}
            <div className="bg-white dark:bg-[#11151E] rounded-2xl border border-slate-200/85 dark:border-[#232A3A] overflow-hidden">
              <div className="h-10 bg-slate-50 dark:bg-[#161B26] border-b border-slate-100 dark:border-[#1B2230]" />
              {[1, 2, 3].map((row) => (
                <div key={row} className="px-5 py-4 border-t border-slate-100 dark:border-[#1B2230] first:border-t-0 flex items-center justify-between gap-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-[#1B2230]" />
                    <div className="space-y-1.5">
                      <div className="h-4 w-32 bg-slate-100 dark:bg-[#1B2230] rounded" />
                      <div className="h-3 w-44 bg-slate-100 dark:bg-[#1B2230] rounded" />
                    </div>
                  </div>
                  <div className="hidden sm:block h-6 w-20 rounded-full bg-slate-100 dark:bg-[#1B2230]" />
                  <div className="h-8 w-24 rounded-lg bg-slate-100 dark:bg-[#1B2230]" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <OverviewMetricsBar
              projects={projects}
              serverLimit={serverLimit}
              walletBalance={resolvedWalletBalance}
              unlockingSlot={unlockingSlot}
              onUnlockSlot={handleUnlockSlot}
              onOpenTopUp={() => openTopUpModal(100)}
            />

            {projects.length === 0 ? (
              <EmptyServersState isUnverified={isUnverified} />
            ) : (
              <div className="space-y-4">
                <ServerToolbar
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  statusCounts={statusCounts}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  searchInputRef={searchInputRef}
                  searchPlaceholder={effectiveScope === 'all' ? 'Search servers, URLs, or owners...' : 'Search servers or URLs...'}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  viewMode={viewMode}
                  onViewModeChange={setDashboardViewMode}
                  refreshing={refreshing}
                  onRefresh={() => void fetchDashboardData(true)}
                  hasBuildingProject={hasBuildingProject}
                />

                {filteredProjects.length === 0 ? (
                  <div className="bg-white dark:bg-[#11151E] rounded-2xl border border-slate-200/85 dark:border-[#232A3A] p-10 text-center space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#1C2230] text-slate-400 flex items-center justify-center mx-auto">
                      <Search size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">No servers match your filters</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Try clearing your search query or switching back to all statuses.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setStatusFilter('all');
                      }}
                      className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-[#1C2230] hover:bg-slate-200 dark:hover:bg-[#242C3D] text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : viewMode === 'list' ? (
                  <ServerListView
                    projects={filteredProjects}
                    nowMs={nowMs}
                    copiedId={copiedId}
                    onCopyUrl={handleCopyUrl}
                    cardActionLoading={cardActionLoading}
                    onQuickAction={(id, name, action) => void handleCardQuickAction(id, name, action)}
                    showOwner={effectiveScope === 'all'}
                  />
                ) : (
                  <ServerGridView
                    projects={filteredProjects}
                    nowMs={nowMs}
                    copiedId={copiedId}
                    onCopyUrl={handleCopyUrl}
                    cardActionLoading={cardActionLoading}
                    onQuickAction={(id, name, action) => void handleCardQuickAction(id, name, action)}
                    showOwner={effectiveScope === 'all'}
                  />
                )}
              </div>
            )}
          </>
        )}
      </div>

      {isAiPromptOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-black/75 backdrop-blur-xs p-4"
          onClick={() => setIsAiPromptOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Deploy with AI Prompt"
            className="w-full max-w-xl bg-white dark:bg-[#11151E] rounded-3xl border border-slate-200 dark:border-[#232A3A] shadow-2xl dark:shadow-black/60 p-6 space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsAiPromptOpen(false)}
              aria-label="Close AI Prompt modal"
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1C2230] cursor-pointer"
            >
              <X size={18} />
            </button>
            <McpSetupCard
              projectId={projects.length === 1 ? projects[0].id : undefined}
              projectName={projects.length === 1 ? projects[0].name : undefined}
            />
          </div>
        </div>
      )}

      <CreditTopUpModal
        isOpen={isTopUpOpen}
        onClose={() => setIsTopUpOpen(false)}
        onSuccess={(newBal) => setWalletBalance(newBal)}
        initialCredits={topUpInitialCredits}
        initialPlanType={topUpInitialPlanType}
      />
    </PanelLayout>
  );
}

export default function Dashboard() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#090B10] flex flex-col items-center justify-center space-y-3 text-slate-500 dark:text-slate-400">
          <Loader2 className="h-7 w-7 animate-spin text-[#0052FF]" />
          <p className="text-xs font-medium tracking-wide">Loading workspace...</p>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
