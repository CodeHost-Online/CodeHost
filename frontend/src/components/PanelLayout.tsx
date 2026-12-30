"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Logo } from './Logo';
import {
  Server,
  Settings,
  LogOut,
  ChevronRight,
  Menu,
  PanelLeft,
  X,
  BookOpen,
  Compass,
  CreditCard,
  LifeBuoy,
  Gift,
  Coins,
  Plus,
  ExternalLink,
  type LucideIcon,
} from 'lucide-react';
import UserAvatar from './UserAvatar';
import CreditTopUpModal from './CreditTopUpModal';
import TrustpilotReviewPrompt from './TrustpilotReviewPrompt';
import { ThemeToggle } from './ThemeToggle';
import { fetchApi, clearClientAuth } from '@/lib/api';
import { isBetaMode, resetBetaState } from '@/lib/beta-mock';
import {
  useSidebarCollapsed,
  setSidebarCollapsed,
  useCachedUser,
  setCachedUser,
  useCachedWalletBalance,
  setCachedWalletBalance,
} from '@/lib/client-hooks';

interface PanelLayoutProps {
  children: React.ReactNode;
  user: {
    email: string;
    username: string;
    role: string;
    name?: string | null;
    avatarUrl?: string | null;
    provider?: string | null;
    tier?: string | null;
  } | null;
  projectName?: string;
  walletBalance?: number;
  onBalanceUpdate?: (newBalance: number) => void;
}

interface NavItem {
  name: string;
  icon: LucideIcon;
  href: string;
  badge?: string;
}

export default function PanelLayout({
  children,
  user,
  projectName,
  walletBalance,
  onBalanceUpdate,
}: PanelLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isSidebarOpen = !useSidebarCollapsed();
  const cachedUser = useCachedUser();
  const cachedBalance = useCachedWalletBalance();
  const effectiveUser = user ?? cachedUser;
  const hasEffectiveUser = Boolean(effectiveUser);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      setCachedUser(user);
    }
  }, [user]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const handleBreakpointChange = () => {
      setIsMobileOpen(false);
    };
    mq.addEventListener('change', handleBreakpointChange);
    return () => {
      mq.removeEventListener('change', handleBreakpointChange);
    };
  }, []);

  useEffect(() => {
    if (walletBalance !== undefined) {
      setCachedWalletBalance(walletBalance);
    }
  }, [walletBalance]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsProfileMenuOpen(false);
      }
    };
    if (isProfileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileMenuOpen]);

  const displayBalance: number | null = walletBalance !== undefined ? walletBalance : (balance ?? cachedBalance);

  useEffect(() => {
    if (hasEffectiveUser && walletBalance === undefined) {
      fetchApi('/billing/wallet')
        .then((data) => {
          if (data?.wallet?.balance !== undefined) {
            setBalance(data.wallet.balance);
            setCachedWalletBalance(data.wallet.balance);
          }
        })
        .catch(() => {});
    }
  }, [hasEffectiveUser, walletBalance]);

  const handleTopUpSuccess = (newBalance: number) => {
    setBalance(newBalance);
    setCachedWalletBalance(newBalance);
    onBalanceUpdate?.(newBalance);
  };

  const handleLogout = async () => {
    const token = localStorage.getItem('token');
    const refreshToken = localStorage.getItem('refreshToken');
    clearClientAuth();
    if (token && refreshToken) {
      void fetch(`${process.env.NEXT_PUBLIC_API_URL || 'https://api.code-host.online'}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ refreshToken }),
      }).catch(() => {});
    }
    router.replace('/login');
  };

  const workspaceNavItems: NavItem[] = [
    { name: 'Projects', icon: Server, href: '/dashboard' },
    { name: 'New Project', icon: Plus, href: '/dashboard/new' },
  ];

  const accountNavItems: NavItem[] = [
    { name: 'Billing', icon: CreditCard, href: '/dashboard/billing' },
    { name: 'Refer & Earn', icon: Gift, href: '/dashboard/referrals', badge: '+50' },
    { name: 'Docs & MCP', icon: BookOpen, href: '/docs' },
  ];

  const isNavActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/dashboard' || Boolean(pathname?.startsWith('/dashboard/project/'));
    }
    if (href === '/dashboard/billing') {
      return Boolean(pathname?.startsWith('/dashboard/billing'));
    }
    return pathname === href;
  };

  const renderNavLink = (item: NavItem) => {
    const isActive = isNavActive(item.href);
    const Icon = item.icon;

    return (
      <Link
        key={item.name}
        href={item.href}
        title={!isSidebarOpen ? item.name : undefined}
        onClick={() => setIsMobileOpen(false)}
        className={`relative flex items-center px-3 py-2 rounded-lg text-[13px] transition-colors group ${
          isSidebarOpen ? 'space-x-2.5' : 'md:justify-center md:space-x-0 space-x-2.5'
        } ${
          isActive
            ? 'bg-blue-50/80 dark:bg-blue-950/60 text-slate-900 dark:text-white font-semibold border border-blue-200/60 dark:border-blue-800/60'
            : 'text-slate-600 dark:text-slate-400 font-medium hover:bg-slate-100/75 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white border border-transparent'
        }`}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#0052FF]"
          />
        )}
        <Icon
          size={16}
          className={`shrink-0 transition-colors ${
            isActive ? 'text-[#0052FF] dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'
          }`}
        />
        <span className={`truncate ${!isSidebarOpen && 'md:hidden'}`}>{item.name}</span>
        {item.badge && isSidebarOpen && (
          <span
            className={`ml-auto text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
              isActive ? 'bg-blue-100 dark:bg-blue-900/60 text-[#0052FF] dark:text-blue-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  const tierLabel = effectiveUser ? (effectiveUser.tier || 'FREE').toUpperCase() : null;

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0B0F] flex font-sans text-[#0A0B0F] dark:text-slate-50 selection:bg-blue-100 dark:selection:bg-blue-900/60 selection:text-blue-900 dark:selection:text-blue-100 relative overflow-x-hidden">
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs z-40 md:hidden transition-opacity"
        />
      )}

      {/* Sidebar Drawer */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-[#0F1117] text-slate-600 dark:text-slate-400 transition-transform md:transition-all duration-200 ease-in-out border-r border-slate-200/80 dark:border-slate-800/90 flex flex-col h-full
          ${isMobileOpen ? 'translate-x-0 visible pointer-events-auto' : '-translate-x-full invisible pointer-events-none md:translate-x-0 md:visible md:pointer-events-auto'}
          ${isSidebarOpen ? 'md:w-[240px]' : 'md:w-[68px]'}
        `}
      >
        {/* Top Brand Row */}
        <div
          className={`h-14 border-b border-slate-200/75 dark:border-slate-800/90 flex items-center shrink-0 ${
            isSidebarOpen ? 'px-4 justify-between' : 'px-4 md:px-0 md:justify-center justify-between'
          }`}
        >
          <Link
            href="/dashboard"
            className="flex items-center space-x-2.5 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <Logo className="w-7 h-7 shrink-0" />
            <span className={`text-lg font-extrabold tracking-tight text-[#0A0B0F] dark:text-white ${!isSidebarOpen && 'md:hidden'}`}>
              Code<span className="text-[#0052FF]">Host</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close menu"
          >
            <X size={17} />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          <div>
            <p
              className={`px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 ${
                !isSidebarOpen && 'md:hidden'
              }`}
            >
              Workspace
            </p>
            <div className="space-y-1">{workspaceNavItems.map(renderNavLink)}</div>
          </div>

          <div>
            <p
              className={`px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 ${
                !isSidebarOpen && 'md:hidden'
              }`}
            >
              Account
            </p>
            <div className="space-y-1">{accountNavItems.map(renderNavLink)}</div>
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-slate-200/75 dark:border-slate-800/90 mt-auto space-y-2.5">
          {/* Credits & Tier Hairline Card */}
          {isSidebarOpen ? (
            <div className="p-3 bg-slate-50/80 dark:bg-slate-900/70 rounded-xl border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center justify-between">
                {tierLabel ? (
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 px-1.5 py-0.5 rounded-md">
                    {tierLabel}
                  </span>
                ) : (
                  <span className="h-5 w-11 rounded-md bg-slate-200/80 dark:bg-slate-800 animate-pulse" aria-hidden="true" />
                )}
                {displayBalance !== null ? (
                  <div className="flex items-center space-x-1 text-slate-900 dark:text-white font-mono font-bold text-xs tabular-nums">
                    <Coins size={12} className="text-amber-500 fill-amber-500 shrink-0" />
                    <span>{displayBalance}</span>
                    <span className="text-[10px] font-medium text-slate-400">cr</span>
                  </div>
                ) : (
                  <span className="h-4 w-12 rounded bg-slate-200/80 dark:bg-slate-800 animate-pulse" aria-hidden="true" />
                )}
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px]">
                {displayBalance !== null ? (
                  <span className="text-slate-500 dark:text-slate-400 truncate">
                    {displayBalance === 0 ? 'Free tier active' : 'Prepaid wallet'}
                  </span>
                ) : (
                  <span className="h-3.5 w-20 rounded bg-slate-200/80 dark:bg-slate-800 animate-pulse" aria-hidden="true" />
                )}
                <button
                  type="button"
                  onClick={() => setIsTopUpOpen(true)}
                  className="font-semibold text-[#0052FF] dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer shrink-0 ml-2"
                >
                  Top up
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsTopUpOpen(true)}
              title={displayBalance !== null ? `${displayBalance} credits — Top up` : 'Top up credits'}
              className="hidden md:flex w-full py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 items-center justify-center transition-colors cursor-pointer"
            >
              <Coins size={16} className="text-amber-500 fill-amber-500" />
            </button>
          )}

          {/* Account Trigger & Popover */}
          <div className="relative" ref={profileMenuRef}>
            <button
              type="button"
              aria-expanded={isProfileMenuOpen}
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className={`w-full p-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/80 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center text-left transition-colors cursor-pointer group ${
                isSidebarOpen ? 'justify-between' : 'md:justify-center justify-between'
              } ${isProfileMenuOpen ? 'ring-2 ring-blue-500/20 border-blue-500/40' : ''}`}
            >
              <div className="flex items-center space-x-2.5 min-w-0">
                {effectiveUser ? (
                  <>
                    <UserAvatar user={effectiveUser} size="sm" />
                    <div className={`flex flex-col min-w-0 ${!isSidebarOpen && 'md:hidden'}`}>
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate group-hover:text-[#0052FF] dark:group-hover:text-blue-400 transition-colors">
                        {effectiveUser.name || effectiveUser.username}
                      </span>
                      <span className="text-[11px] text-slate-400 truncate">
                        {effectiveUser.email}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-8 h-8 rounded-full bg-slate-200/80 dark:bg-slate-800 animate-pulse shrink-0" aria-hidden="true" />
                    <div className={`flex flex-col gap-1.5 min-w-0 ${!isSidebarOpen && 'md:hidden'}`}>
                      <span className="h-3.5 w-24 rounded bg-slate-200/80 dark:bg-slate-800 animate-pulse" aria-hidden="true" />
                      <span className="h-2.5 w-32 rounded bg-slate-200/70 dark:bg-slate-800 animate-pulse" aria-hidden="true" />
                    </div>
                  </>
                )}
              </div>
              <div className={`text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors ${!isSidebarOpen && 'md:hidden'}`}>
                <ChevronRight
                  size={13}
                  className={`transition-transform duration-200 ${isProfileMenuOpen ? '-rotate-90' : 'rotate-90'}`}
                />
              </div>
            </button>

            {isProfileMenuOpen && (
              <div className="absolute bottom-full left-0 mb-2 w-64 bg-white dark:bg-[#11131A] rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl p-3 z-50">
                <div className="flex items-center space-x-2.5 pb-2.5 mb-2 border-b border-slate-100 dark:border-slate-800">
                  {effectiveUser ? (
                    <>
                      <UserAvatar user={effectiveUser} size="sm" />
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {effectiveUser.name || effectiveUser.username}
                        </span>
                        <span className="text-[11px] text-slate-400 truncate">
                          {effectiveUser.email}
                        </span>
                        {tierLabel && (
                          <span className="inline-block mt-1 text-[9px] font-mono font-bold uppercase tracking-wider text-[#0052FF] dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded w-fit">
                            {tierLabel} PLAN
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="w-8 h-8 rounded-full bg-slate-200/80 dark:bg-slate-800 animate-pulse shrink-0" aria-hidden="true" />
                      <div className="flex flex-col gap-1.5 min-w-0">
                        <span className="h-3.5 w-28 rounded bg-slate-200/80 dark:bg-slate-800 animate-pulse" aria-hidden="true" />
                        <span className="h-2.5 w-36 rounded bg-slate-200/70 dark:bg-slate-800 animate-pulse" aria-hidden="true" />
                      </div>
                    </>
                  )}
                </div>

                <div className="space-y-0.5">
                  <Link
                    href="/dashboard/profile"
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="flex items-center space-x-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#0052FF] dark:hover:text-blue-400 transition-colors group cursor-pointer"
                  >
                    <Settings size={14} className="text-slate-400 group-hover:text-[#0052FF] dark:group-hover:text-blue-400" />
                    <span>Profile &amp; Settings</span>
                  </Link>

                  <Link
                    href="/docs"
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="flex items-center space-x-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#0052FF] dark:hover:text-blue-400 transition-colors group cursor-pointer"
                  >
                    <Compass size={14} className="text-slate-400 group-hover:text-[#0052FF] dark:group-hover:text-blue-400" />
                    <span>Docs &amp; MCP Agent</span>
                  </Link>

                  <Link
                    href="https://discord.gg/gsh2qpEXT4"
                    target="_blank"
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="flex items-center space-x-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#5865F2] transition-colors group cursor-pointer"
                  >
                    <LifeBuoy size={14} className="text-slate-400 group-hover:text-[#5865F2]" />
                    <span>Support &amp; Community</span>
                    <ExternalLink size={11} className="ml-auto text-slate-300 dark:text-slate-600" />
                  </Link>

                  <div className="pt-1.5 mt-1 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        void handleLogout();
                      }}
                      className="w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                    >
                      <LogOut size={14} className="text-rose-500" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div
            className={`pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center space-x-1.5 text-[10px] font-medium text-slate-400 ${
              !isSidebarOpen && 'md:hidden'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/csky-logo.png" alt="CSky" className="h-3 w-auto object-contain opacity-75" />
            <span>Infrastructure by CSky</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main
        className={`flex-1 w-full min-w-0 transition-all duration-200 ease-in-out flex flex-col pb-20 md:pb-0 ${
          isSidebarOpen ? 'md:ml-[240px]' : 'md:ml-[68px]'
        }`}
      >
        {/* Top Bar */}
        <header className="bg-white/85 dark:bg-[#0F1117]/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/90 sticky top-0 z-20 h-14 flex items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center space-x-2 sm:space-x-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              className="md:hidden p-1.5 -ml-1.5 text-slate-500 dark:text-slate-400 hover:text-[#0A0B0F] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              aria-label="Open mobile menu"
            >
              <Menu size={18} />
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed(isSidebarOpen)}
              className="hidden md:flex p-1.5 -ml-1.5 text-slate-400 hover:text-[#0A0B0F] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              aria-label="Toggle sidebar"
              title={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              <PanelLeft size={17} />
            </button>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5 shrink-0" />

            <div className="flex items-center space-x-1.5 text-xs truncate">
              <Link href="/dashboard" className="text-slate-400 hover:text-[#0052FF] dark:hover:text-blue-400 font-medium transition shrink-0">
                Console
              </Link>
              <ChevronRight size={12} className="text-slate-300 dark:text-slate-600 shrink-0" />
              <span className="text-[#0A0B0F] dark:text-white font-semibold tracking-tight truncate max-w-[160px] sm:max-w-none">
                {!projectName || projectName.toLowerCase() === 'console' ? 'Projects' : projectName}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-2.5 shrink-0">
            <ThemeToggle />

            {/* Split Credits Pill */}
            <div className="inline-flex items-center bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg overflow-hidden shadow-2xs">
              <div className="flex items-center space-x-1.5 px-2.5 py-1.5">
                <Coins size={13} className="text-amber-500 fill-amber-500 shrink-0" />
                {displayBalance !== null ? (
                  <>
                    <span className="text-xs font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {displayBalance}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 hidden sm:inline">cr</span>
                  </>
                ) : (
                  <span className="h-3.5 w-10 rounded bg-slate-200/80 dark:bg-slate-800 animate-pulse" aria-hidden="true" />
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsTopUpOpen(true)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-[#0052FF] text-slate-700 dark:text-slate-200 hover:text-white border-l border-slate-200/90 dark:border-slate-700 text-[11px] font-semibold transition-colors cursor-pointer inline-flex items-center space-x-1"
              >
                <Plus size={11} />
                <span>Buy</span>
              </button>
            </div>

            {effectiveUser?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0052FF] dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1.5 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors border border-blue-200/80 dark:border-blue-800/80 cursor-pointer"
              >
                Admin
              </Link>
            )}

            <Link
              href="/dashboard/profile"
              title="View Profile"
              className="hover:opacity-90 transition-opacity inline-flex items-center justify-center rounded-full"
            >
              {effectiveUser ? (
                <UserAvatar user={effectiveUser} size="sm" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-200/80 dark:bg-slate-800 animate-pulse border border-slate-200/80 dark:border-slate-700" aria-hidden="true" />
              )}
            </Link>
          </div>
        </header>

        <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-10 max-w-[1280px] w-full mx-auto flex-1">
          {isBetaMode() && (
            <div className="mb-5 rounded-xl border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/90 dark:bg-amber-950/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded-md bg-amber-500 text-white font-black uppercase tracking-wider text-[10px]">
                  Beta UI Mode
                </span>
                <span className="font-medium">
                  Running with local mocked database &amp; simulated payments. Production is unaffected.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetBetaState();
                  window.location.reload();
                }}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 font-bold text-[11px] hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors cursor-pointer"
              >
                Reset Demo Data
              </button>
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#0F1117]/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around pb-[max(0.6rem,env(safe-area-inset-bottom))]">
        {[
          { name: 'Projects', icon: Server, href: '/dashboard' },
          { name: 'New', icon: Plus, href: '/dashboard/new' },
          { name: 'Billing', icon: CreditCard, href: '/dashboard/billing' },
          { name: 'Refer', icon: Gift, href: '/dashboard/referrals', badge: '+50' },
        ].map((tab) => {
          const isActive = isNavActive(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.name}
              href={tab.href}
              className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-lg transition-colors relative ${
                isActive ? 'text-[#0052FF] font-semibold' : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <div className="relative">
                <Icon size={18} className={isActive ? 'text-[#0052FF]' : 'text-slate-400'} />
                {tab.badge && (
                  <span className="absolute -top-1.5 -right-3 text-[8px] font-mono font-bold bg-[#0052FF] text-white px-1 rounded-full leading-tight">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[70px]">{tab.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Global Credit Top-Up Modal */}
      <CreditTopUpModal
        isOpen={isTopUpOpen}
        onClose={() => setIsTopUpOpen(false)}
        onSuccess={handleTopUpSuccess}
      />

      {/* Once-per-user Bottom Corner Trustpilot Rating Prompt */}
      <TrustpilotReviewPrompt
        userKey={
          (effectiveUser as { id?: string } | null)?.id ||
          effectiveUser?.username ||
          effectiveUser?.email
        }
      />
    </div>
  );
}
