'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, ShieldAlert } from 'lucide-react';
import { fetchApi, getErrorMessage, getErrorStatus } from '@/lib/api';
import AdminShell from '@/components/admin/AdminShell';
import AdminOverviewTab from '@/components/admin/AdminOverviewTab';
import AdminFleetTab from '@/components/admin/AdminFleetTab';
import AdminRevenueTab from '@/components/admin/AdminRevenueTab';
import AdminUsersTab from '@/components/admin/AdminUsersTab';
import AdminHostTab from '@/components/admin/AdminHostTab';
import AdminModals from '@/components/admin/AdminModals';
import type {
  AdminAuthUser,
  AdminHealth,
  AdminProject,
  AdminStats,
  AdminTab,
  AdminUser,
  RevenueAnalytics,
  SystemMetrics,
  TransactionItem,
} from '@/components/admin/types';

export default function AdminPage() {
  const router = useRouter();

  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminUser, setAdminUser] = useState<AdminAuthUser | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [systemMetrics, setSystemMetrics] = useState<SystemMetrics | null>(null);
  const [revenueData, setRevenueData] = useState<RevenueAnalytics | null>(null);
  const [health, setHealth] = useState<AdminHealth | null>(null);
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Fleet filters & logs
  const [projectSearch, setProjectSearch] = useState('');
  const [projectStatusFilter, setProjectStatusFilter] = useState('all');
  const [projectTierFilter, setProjectTierFilter] = useState('all');
  const [logModalProject, setLogModalProject] = useState<AdminProject | null>(null);
  const [projectLogs, setProjectLogs] = useState('');
  const [logsLoading, setLogsLoading] = useState(false);
  const [logTail, setLogTail] = useState(100);

  // Users filters & modals
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userTierFilter, setUserTierFilter] = useState('all');
  const [userRiskFilter, setUserRiskFilter] = useState<'all' | 'flagged'>('all');
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUser, setNewUser] = useState({ email: '', username: '', password: '', serverLimit: 1, role: 'USER' });

  const [tierModalUser, setTierModalUser] = useState<AdminUser | null>(null);
  const [selectedUserTier, setSelectedUserTier] = useState('free');
  const [tierDurationDays, setTierDurationDays] = useState(30);

  const [creditModalUser, setCreditModalUser] = useState<AdminUser | null>(null);
  const [creditAmount, setCreditAmount] = useState(100);
  const [creditReason, setCreditReason] = useState('Admin bonus');

  // Email composer
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [smtpStatus, setSmtpStatus] = useState<{ configured: boolean; from?: string } | null>(null);
  const [emailTarget, setEmailTarget] = useState<'user' | 'all' | 'marketing'>('user');
  const [emailRecipient, setEmailRecipient] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailTitle, setEmailTitle] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [emailCtaLabel, setEmailCtaLabel] = useState('');
  const [emailCtaUrl, setEmailCtaUrl] = useState('');

  // Transactions
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [txSearch, setTxSearch] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('');
  const [txPage, setTxPage] = useState(1);
  const [txTotalPages, setTxTotalPages] = useState(1);
  const [txLoading, setTxLoading] = useState(false);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 4000);
  }, []);

  const fetchAllData = useCallback(
    async (isBackground = false) => {
      if (!isBackground) setRefreshing(true);
      try {
        const statsRes = await fetchApi('/admin/stats');
        const [healthRes, projectsRes, usersRes, metricsRes, revenueRes, smtpRes] = await Promise.all([
          fetchApi('/admin/health').catch(() => null),
          fetchApi('/admin/projects').catch(() => ({ projects: [] })),
          fetchApi('/admin/users').catch(() => ({ users: [] })),
          fetchApi('/admin/system/metrics').catch(() => null),
          fetchApi('/admin/revenue/analytics').catch(() => null),
          fetchApi('/admin/emails/status').catch(() => null),
        ]);

        if (statsRes) {
          setStats(statsRes);
          if (typeof statsRes.maintenanceMode === 'boolean') {
            setMaintenanceMode(statsRes.maintenanceMode);
          }
        }
        if (healthRes?.health) setHealth(healthRes.health);
        if (projectsRes?.projects) setProjects(projectsRes.projects);
        if (usersRes?.users) setUsers(usersRes.users);
        if (metricsRes) setSystemMetrics(metricsRes);
        if (revenueRes) setRevenueData(revenueRes);
        if (smtpRes) setSmtpStatus(smtpRes);
      } catch (err: unknown) {
        const status = getErrorStatus(err);
        if (status === 403 || status === 401) {
          setIsAuthorized(false);
          router.replace('/dashboard');
          return;
        }
        if (!isBackground) {
          showToast('error', 'Failed to refresh admin data');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router, showToast]
  );

  useEffect(() => {
    let isCancelled = false;
    const verifyAdminAccess = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        if (!token) {
          router.replace('/login');
          return;
        }
        const authData = await fetchApi('/auth/me');
        if (isCancelled) return;
        if (!authData?.user || authData.user.role !== 'ADMIN') {
          setIsAuthorized(false);
          setIsCheckingAuth(false);
          router.replace('/dashboard');
          return;
        }
        setAdminUser(authData.user);
        setIsAuthorized(true);
        setIsCheckingAuth(false);
        void fetchAllData();
      } catch {
        if (!isCancelled) {
          setIsAuthorized(false);
          setIsCheckingAuth(false);
          router.replace('/dashboard');
        }
      }
    };
    void verifyAdminAccess();
    return () => {
      isCancelled = true;
    };
  }, [fetchAllData, router]);

  const fetchTransactions = useCallback(
    async (page = 1) => {
      setTxLoading(true);
      try {
        const query = new URLSearchParams();
        query.set('page', page.toString());
        query.set('limit', '15');
        if (txSearch) query.set('search', txSearch);
        if (txTypeFilter) query.set('type', txTypeFilter);
        const res = await fetchApi(`/admin/revenue/transactions?${query.toString()}`);
        if (res?.transactions) {
          setTransactions(res.transactions);
          setTxPage(res.pagination?.page || 1);
          setTxTotalPages(res.pagination?.totalPages || 1);
        }
      } catch {
        showToast('error', 'Failed to load transactions');
      } finally {
        setTxLoading(false);
      }
    },
    [txSearch, txTypeFilter, showToast]
  );

  useEffect(() => {
    if (!autoRefresh || !isAuthorized) return;
    const interval = setInterval(() => {
      void fetchAllData(true);
      if (activeTab === 'revenue') {
        void fetchTransactions(txPage);
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [autoRefresh, activeTab, txPage, isAuthorized, fetchAllData, fetchTransactions]);

  useEffect(() => {
    if (activeTab === 'revenue' && isAuthorized) {
      const timer = setTimeout(() => {
        void fetchTransactions(1);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [activeTab, txTypeFilter, isAuthorized, fetchTransactions]);

  const handleOpenLogs = async (project: AdminProject) => {
    setLogModalProject(project);
    setLogsLoading(true);
    setProjectLogs('');
    try {
      const data = await fetchApi(`/admin/projects/${project.id}/logs?tail=${logTail}`);
      setProjectLogs(data.logs || 'No log output captured.');
    } catch (err: unknown) {
      setProjectLogs(`Failed to fetch container logs: ${getErrorMessage(err, 'Unknown error')}`);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleRefreshLogs = async () => {
    if (!logModalProject) return;
    setLogsLoading(true);
    try {
      const data = await fetchApi(`/admin/projects/${logModalProject.id}/logs?tail=${logTail}`);
      setProjectLogs(data.logs || 'No log output captured.');
    } catch (err: unknown) {
      setProjectLogs(`Error: ${getErrorMessage(err)}`);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleRestartProject = async (id: string, name: string) => {
    setActionLoading(`restart-${id}`);
    try {
      await fetchApi(`/admin/projects/${id}/restart`, { method: 'POST' });
      showToast('success', `Restarted container for ${name}`);
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to restart container'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleStartProject = async (id: string, name: string) => {
    setActionLoading(`start-${id}`);
    try {
      await fetchApi(`/admin/projects/${id}/start`, { method: 'POST' });
      showToast('success', `Started container for ${name}`);
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to start container'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleStartAllServers = async () => {
    if (!confirm('Start all eligible stopped/idle servers across the platform?')) return;
    setActionLoading('start-all');
    try {
      const res = await fetchApi('/admin/projects/start-all', {
        method: 'POST',
        body: JSON.stringify({ notifyUsers: false }),
      });
      showToast('success', res.message || `Started ${res.started ?? 0} server(s)`);
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to start all servers'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleSendTrustpilotCampaign = async () => {
    if (!confirm('Send the Trustpilot 1-minute review invitation email to all verified users on CodeHost?')) return;
    setActionLoading('trustpilot-campaign');
    try {
      const res = await fetchApi('/admin/emails/trustpilot-campaign', { method: 'POST' });
      const note =
        res.configured === false
          ? `Prepared Trustpilot email(s) (${res.total}) — SMTP not configured in env`
          : `Sent Trustpilot review email to ${res.sent}/${res.total} user(s)`;
      showToast('success', note);
    } catch (err: unknown) {
      showToast('error', getErrorMessage(err, 'Failed to send Trustpilot campaign'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleSendAdminEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading('send-email');
    try {
      const res = await fetchApi('/admin/emails/send', {
        method: 'POST',
        body: JSON.stringify({
          target: emailTarget,
          ...(emailTarget === 'user' ? { email: emailRecipient.trim() } : {}),
          subject: emailSubject.trim(),
          title: emailTitle.trim(),
          message: emailMessage.trim(),
          ...(emailCtaLabel.trim() && emailCtaUrl.trim()
            ? { ctaLabel: emailCtaLabel.trim(), ctaUrl: emailCtaUrl.trim() }
            : {}),
        }),
      });
      const note =
        res.configured === false
          ? `Prepared email(s) (${res.total}) — SMTP not configured in env`
          : `Sent ${res.sent}/${res.total} email(s)`;
      showToast('success', note);
      setIsEmailModalOpen(false);
      setEmailRecipient('');
      setEmailSubject('');
      setEmailTitle('');
      setEmailMessage('');
      setEmailCtaLabel('');
      setEmailCtaUrl('');
    } catch (err: unknown) {
      showToast('error', getErrorMessage(err, 'Failed to send email'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleKillProject = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to stop container ${name}?`)) return;
    setActionLoading(`kill-${id}`);
    try {
      await fetchApi(`/admin/projects/${id}/kill`, { method: 'POST' });
      showToast('success', `Stopped container for ${name}`);
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to stop container'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteProject = async (id: string, name: string) => {
    if (!confirm(`DANGER: Permanently delete project "${name}" and all associated files/deployments?`)) return;
    setActionLoading(`delete-proj-${id}`);
    try {
      await fetchApi(`/admin/projects/${id}`, { method: 'DELETE' });
      showToast('success', `Project ${name} deleted`);
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to delete project'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdateProjectTier = async (id: string, tier: string) => {
    setActionLoading(`tier-${id}`);
    try {
      await fetchApi(`/admin/projects/${id}/tier`, {
        method: 'PUT',
        body: JSON.stringify({ tier }),
      });
      showToast('success', `Project tier updated to ${tier.toUpperCase()}`);
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to update project tier'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading('create-user');
    try {
      await fetchApi('/admin/users', {
        method: 'POST',
        body: JSON.stringify(newUser),
      });
      showToast('success', `User ${newUser.email} created successfully`);
      setShowAddUserModal(false);
      setNewUser({ email: '', username: '', password: '', serverLimit: 1, role: 'USER' });
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to create user'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteUser = async (id: string, email: string) => {
    if (!confirm(`DANGER: Are you sure you want to delete user "${email}"? This will permanently remove all their projects and data.`)) return;
    setActionLoading(`delete-user-${id}`);
    try {
      await fetchApi(`/admin/users/${id}`, { method: 'DELETE' });
      showToast('success', `User ${email} removed`);
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to delete user'));
    } finally {
      setActionLoading(null);
    }
  };

  const handlePurgeFlaggedUsers = async () => {
    const targets = users.filter((u) => (u.riskFlags?.length ?? 0) > 0 && u.role !== 'ADMIN');
    if (targets.length === 0) return;
    if (!confirm(`Delete ${targets.length} flagged disposable/bot account(s) and all of their projects/containers? Admin accounts are never deleted.`)) {
      return;
    }
    setActionLoading('purge-flagged-users');
    try {
      const res = await fetchApi('/admin/users/bulk-delete', {
        method: 'POST',
        body: JSON.stringify({ userIds: targets.map((u) => u.id) }),
      });
      showToast('success', `Removed ${res.deletedCount ?? targets.length} flagged account(s)`);
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to purge flagged users'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleSaveUserTier = async () => {
    if (!tierModalUser) return;
    setActionLoading('save-tier');
    try {
      await fetchApi(`/admin/users/${tierModalUser.id}/tier`, {
        method: 'PUT',
        body: JSON.stringify({ tier: selectedUserTier, durationDays: tierDurationDays }),
      });
      showToast('success', `Updated ${tierModalUser.email} tier to ${selectedUserTier.toUpperCase()}`);
      setTierModalUser(null);
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to update tier'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleGrantCredits = async () => {
    if (!creditModalUser) return;
    setActionLoading('grant-credits');
    try {
      await fetchApi(`/admin/users/${creditModalUser.id}/credits`, {
        method: 'POST',
        body: JSON.stringify({ amount: creditAmount, description: creditReason }),
      });
      showToast('success', `Adjusted ${creditAmount > 0 ? '+' : ''}${creditAmount} credits for ${creditModalUser.email}`);
      setCreditModalUser(null);
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to adjust credits'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdateLimit = async (userId: string, currentLimit: number) => {
    const val = prompt('Enter new server/container quota limit:', currentLimit.toString());
    if (val === null) return;
    const num = parseInt(val, 10);
    if (isNaN(num) || num < 0) {
      alert('Please enter a valid positive number');
      return;
    }
    setActionLoading(`limit-${userId}`);
    try {
      await fetchApi(`/admin/users/${userId}/limit`, {
        method: 'PUT',
        body: JSON.stringify({ serverLimit: num }),
      });
      showToast('success', 'Server limit updated');
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to update limit'));
    } finally {
      setActionLoading(null);
    }
  };

  const handlePruneSystem = async () => {
    if (!confirm('Run Docker prune? This removes stopped containers older than 24h, dangling images, and unused networks.')) return;
    setActionLoading('prune');
    try {
      await fetchApi('/admin/system/prune', { method: 'POST' });
      showToast('success', 'Docker system prune executed successfully');
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'System prune failed'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleFlushRedis = async () => {
    if (!confirm('Are you sure you want to flush the Redis cache? Active sessions and temporary metrics will be reset.')) return;
    setActionLoading('flush-redis');
    try {
      await fetchApi('/admin/system/flush-redis', { method: 'POST' });
      showToast('success', 'Redis cache flushed successfully');
      void fetchAllData(true);
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to flush Redis'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleClearSessions = async () => {
    setActionLoading('clear-sessions');
    try {
      const res = await fetchApi('/admin/system/clear-sessions', { method: 'POST' });
      showToast('success', res.message || 'Expired sessions cleared');
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to clear sessions'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleMaintenance = async () => {
    const nextState = !maintenanceMode;
    if (nextState && !confirm('Enable Maintenance Mode? Non-admin API write operations and deployments will be temporarily paused.')) return;
    setActionLoading('maintenance');
    try {
      await fetchApi('/admin/system/maintenance', {
        method: 'POST',
        body: JSON.stringify({ enabled: nextState }),
      });
      setMaintenanceMode(nextState);
      showToast('success', nextState ? 'Maintenance mode enabled' : 'Maintenance mode disabled');
    } catch (e: unknown) {
      showToast('error', getErrorMessage(e, 'Failed to toggle maintenance mode'));
    } finally {
      setActionLoading(null);
    }
  };

  const filteredProjects = projects.filter((p) => {
    const q = projectSearch.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(q) ||
      p.user?.email.toLowerCase().includes(q) ||
      p.user?.username.toLowerCase().includes(q);
    const matchesStatus = projectStatusFilter === 'all' || p.status.toLowerCase() === projectStatusFilter;
    const matchesTier = projectTierFilter === 'all' || (p.tier || 'free').toLowerCase() === projectTierFilter;
    return matchesSearch && matchesStatus && matchesTier;
  });

  const flaggedUsers = users.filter((u) => (u.riskFlags?.length ?? 0) > 0 && u.role !== 'ADMIN');

  const filteredUsers = users.filter((u) => {
    const q = userSearch.toLowerCase();
    const matchesSearch = u.email.toLowerCase().includes(q) || u.username.toLowerCase().includes(q);
    const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    const matchesTier = userTierFilter === 'all' || (u.tier || 'free').toLowerCase() === userTierFilter;
    const matchesRisk = userRiskFilter === 'all' || (u.riskFlags?.length ?? 0) > 0;
    return matchesSearch && matchesRole && matchesTier && matchesRisk;
  });

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#090B10] flex flex-col items-center justify-center text-slate-800 dark:text-slate-200">
        <Loader2 className="w-8 h-8 text-[#0052FF] dark:text-[#5B94FF] animate-spin mb-3" />
        <p className="text-xs font-bold tracking-wider uppercase text-slate-400">
          Verifying administrative access...
        </p>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#090B10] flex flex-col items-center justify-center text-slate-800 dark:text-slate-200 p-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-4 shadow-sm">
          <ShieldAlert size={32} />
        </div>
        <h1 className="text-xl font-extrabold text-[#0A0B0F] dark:text-slate-100 mb-2">Access Denied</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm text-center mb-6">
          This control center is strictly restricted to platform administrators. Redirecting to user console...
        </p>
        <Link
          href="/dashboard"
          className="px-5 py-2.5 bg-[#0052FF] hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-colors shadow-xs"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <AdminShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      user={adminUser}
      projectCount={projects.length}
      userCount={users.length}
      flaggedCount={flaggedUsers.length}
      maintenanceMode={maintenanceMode}
      autoRefresh={autoRefresh}
      onToggleAutoRefresh={() => setAutoRefresh((v) => !v)}
      refreshing={refreshing}
      onRefresh={() => void fetchAllData()}
      notification={notification}
      onDismissNotification={() => setNotification(null)}
    >
      {loading ? (
        <div className="space-y-6 animate-pulse">
          <div className="space-y-2">
            <div className="h-3 w-36 bg-slate-200 dark:bg-[#1B2230] rounded" />
            <div className="h-8 w-64 bg-slate-200 dark:bg-[#1B2230] rounded-lg" />
          </div>
          <div className="h-28 bg-white dark:bg-[#11151E] border border-slate-200/80 dark:border-[#232A3A] rounded-2xl" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-72 bg-white dark:bg-[#11151E] border border-slate-200/80 dark:border-[#232A3A] rounded-2xl" />
            <div className="h-72 bg-white dark:bg-[#11151E] border border-slate-200/80 dark:border-[#232A3A] rounded-2xl" />
          </div>
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <AdminOverviewTab
              stats={stats}
              systemMetrics={systemMetrics}
              revenueData={revenueData}
              health={health}
              maintenanceMode={maintenanceMode}
              actionLoading={actionLoading}
              onStartAllServers={handleStartAllServers}
              onOpenEmailModal={() => setIsEmailModalOpen(true)}
              onSendTrustpilotCampaign={handleSendTrustpilotCampaign}
              onPruneSystem={handlePruneSystem}
              onFlushRedis={handleFlushRedis}
              onClearSessions={handleClearSessions}
              onToggleMaintenance={handleToggleMaintenance}
            />
          )}

          {activeTab === 'fleet' && (
            <AdminFleetTab
              projects={projects}
              filteredProjects={filteredProjects}
              search={projectSearch}
              onSearchChange={setProjectSearch}
              statusFilter={projectStatusFilter}
              onStatusFilterChange={setProjectStatusFilter}
              tierFilter={projectTierFilter}
              onTierFilterChange={setProjectTierFilter}
              actionLoading={actionLoading}
              onStartAllServers={handleStartAllServers}
              onUpdateProjectTier={handleUpdateProjectTier}
              onStartProject={handleStartProject}
              onRestartProject={handleRestartProject}
              onOpenLogs={handleOpenLogs}
              onKillProject={handleKillProject}
              onDeleteProject={handleDeleteProject}
            />
          )}

          {activeTab === 'revenue' && (
            <AdminRevenueTab
              revenueData={revenueData}
              transactions={transactions}
              txSearch={txSearch}
              onTxSearchChange={setTxSearch}
              txTypeFilter={txTypeFilter}
              onTxTypeFilterChange={setTxTypeFilter}
              txPage={txPage}
              txTotalPages={txTotalPages}
              txLoading={txLoading}
              onFetchTransactions={fetchTransactions}
            />
          )}

          {activeTab === 'users' && (
            <AdminUsersTab
              users={users}
              filteredUsers={filteredUsers}
              flaggedCount={flaggedUsers.length}
              search={userSearch}
              onSearchChange={setUserSearch}
              roleFilter={userRoleFilter}
              onRoleFilterChange={setUserRoleFilter}
              tierFilter={userTierFilter}
              onTierFilterChange={setUserTierFilter}
              riskFilter={userRiskFilter}
              onToggleRiskFilter={() => setUserRiskFilter((p) => (p === 'flagged' ? 'all' : 'flagged'))}
              actionLoading={actionLoading}
              onPurgeFlagged={handlePurgeFlaggedUsers}
              onOpenAddUser={() => setShowAddUserModal(true)}
              onOpenEmailModal={(recipient) => {
                if (recipient) {
                  setEmailTarget('user');
                  setEmailRecipient(recipient);
                }
                setIsEmailModalOpen(true);
              }}
              onOpenTierModal={(u) => {
                setTierModalUser(u);
                setSelectedUserTier(u.tier || 'free');
              }}
              onOpenCreditModal={(u) => {
                setCreditModalUser(u);
                setCreditAmount(100);
              }}
              onUpdateLimit={handleUpdateLimit}
              onDeleteUser={handleDeleteUser}
            />
          )}

          {activeTab === 'host' && (
            <AdminHostTab
              systemMetrics={systemMetrics}
              maintenanceMode={maintenanceMode}
              smtpStatus={smtpStatus}
              actionLoading={actionLoading}
              onFlushRedis={handleFlushRedis}
              onPruneSystem={handlePruneSystem}
              onClearSessions={handleClearSessions}
              onToggleMaintenance={handleToggleMaintenance}
              onSendTrustpilotCampaign={handleSendTrustpilotCampaign}
            />
          )}
        </>
      )}

      <AdminModals
        logModalProject={logModalProject}
        onCloseLogs={() => setLogModalProject(null)}
        projectLogs={projectLogs}
        logsLoading={logsLoading}
        logTail={logTail}
        onLogTailChange={setLogTail}
        onRefreshLogs={handleRefreshLogs}
        showAddUserModal={showAddUserModal}
        onCloseAddUser={() => setShowAddUserModal(false)}
        newUser={newUser}
        onNewUserChange={setNewUser}
        onCreateUser={handleCreateUser}
        tierModalUser={tierModalUser}
        onCloseTierModal={() => setTierModalUser(null)}
        selectedUserTier={selectedUserTier}
        onSelectedUserTierChange={setSelectedUserTier}
        tierDurationDays={tierDurationDays}
        onTierDurationDaysChange={setTierDurationDays}
        onSaveUserTier={handleSaveUserTier}
        isEmailModalOpen={isEmailModalOpen}
        onCloseEmailModal={() => setIsEmailModalOpen(false)}
        smtpStatus={smtpStatus}
        emailTarget={emailTarget}
        onEmailTargetChange={setEmailTarget}
        emailRecipient={emailRecipient}
        onEmailRecipientChange={setEmailRecipient}
        emailSubject={emailSubject}
        onEmailSubjectChange={setEmailSubject}
        emailTitle={emailTitle}
        onEmailTitleChange={setEmailTitle}
        emailMessage={emailMessage}
        onEmailMessageChange={setEmailMessage}
        emailCtaLabel={emailCtaLabel}
        onEmailCtaLabelChange={setEmailCtaLabel}
        emailCtaUrl={emailCtaUrl}
        onEmailCtaUrlChange={setEmailCtaUrl}
        onSendEmail={handleSendAdminEmail}
        creditModalUser={creditModalUser}
        onCloseCreditModal={() => setCreditModalUser(null)}
        creditAmount={creditAmount}
        onCreditAmountChange={setCreditAmount}
        creditReason={creditReason}
        onCreditReasonChange={setCreditReason}
        onGrantCredits={handleGrantCredits}
        actionLoading={actionLoading}
      />
    </AdminShell>
  );
}
