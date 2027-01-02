'use client';

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Mail,
  Plus,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import DropdownSelect from '@/components/DropdownSelect';
import UserAvatar from '@/components/UserAvatar';
import type { AdminUser } from './types';

interface AdminUsersTabProps {
  users: AdminUser[];
  filteredUsers: AdminUser[];
  flaggedCount: number;
  search: string;
  onSearchChange: (v: string) => void;
  roleFilter: string;
  onRoleFilterChange: (v: string) => void;
  tierFilter: string;
  onTierFilterChange: (v: string) => void;
  riskFilter: 'all' | 'flagged';
  onToggleRiskFilter: () => void;
  actionLoading: string | null;
  onPurgeFlagged: () => void;
  onOpenAddUser: () => void;
  onOpenEmailModal: (recipient?: string) => void;
  onOpenTierModal: (user: AdminUser) => void;
  onOpenCreditModal: (user: AdminUser) => void;
  onUpdateLimit: (userId: string, currentLimit: number) => void;
  onDeleteUser: (userId: string, email: string) => void;
}

export default function AdminUsersTab({
  users,
  filteredUsers,
  flaggedCount,
  search,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  tierFilter,
  onTierFilterChange,
  riskFilter,
  onToggleRiskFilter,
  actionLoading,
  onPurgeFlagged,
  onOpenAddUser,
  onOpenEmailModal,
  onOpenTierModal,
  onOpenCreditModal,
  onUpdateLimit,
  onDeleteUser,
}: AdminUsersTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-400">
            Accounts · {users.length} total
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A0B0F] dark:text-slate-100 tracking-tight mt-0.5">
            Users &amp; IAM
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage roles, tiers, server quotas, wallet balances, and flagged accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onOpenEmailModal()}
            className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#161B26] hover:bg-slate-50 dark:hover:bg-[#1C2230] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#232A3A] text-xs font-semibold inline-flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Mail size={14} className="text-[#0052FF] dark:text-[#5B94FF]" />
            <span>Send Email</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddUser}
            className="h-9 px-4 bg-[#0052FF] hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 transition-colors shadow-xs cursor-pointer"
          >
            <Plus size={14} />
            <span>Add User</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-[#11151E] p-4 rounded-2xl border border-slate-200/85 dark:border-[#232A3A] shadow-2xs dark:shadow-none">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by email or username..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-9 pl-10 pr-4 bg-slate-50 dark:bg-[#161B26] border border-slate-200 dark:border-[#232A3A] rounded-xl text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0052FF] dark:focus:border-[#3B82F6]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DropdownSelect
            value={roleFilter}
            onChange={onRoleFilterChange}
            ariaLabel="Filter users by role"
            className="min-w-[118px] rounded-xl"
            options={[
              { value: 'all', label: 'All Roles' },
              { value: 'USER', label: 'User' },
              { value: 'ADMIN', label: 'Admin' },
            ]}
          />

          <DropdownSelect
            value={tierFilter}
            onChange={onTierFilterChange}
            ariaLabel="Filter users by tier"
            className="min-w-[118px] rounded-xl"
            options={[
              { value: 'all', label: 'All Tiers' },
              { value: 'free', label: 'Free' },
              { value: 'basic', label: 'Basic' },
              { value: 'pro', label: 'Pro' },
              { value: 'business', label: 'Business' },
            ]}
          />

          {flaggedCount > 0 && (
            <>
              <button
                type="button"
                onClick={onToggleRiskFilter}
                className={`h-9 inline-flex items-center space-x-1.5 px-3 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                  riskFilter === 'flagged'
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30 hover:bg-amber-100 dark:hover:bg-amber-500/25'
                }`}
              >
                <AlertTriangle size={13} />
                <span>Suspect ({flaggedCount})</span>
              </button>

              <button
                type="button"
                onClick={onPurgeFlagged}
                disabled={actionLoading === 'purge-flagged-users'}
                className="h-9 inline-flex items-center space-x-1.5 px-3 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
                title="Delete all accounts flagged with disposable emails or bot username patterns"
              >
                {actionLoading === 'purge-flagged-users' ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Trash2 size={13} />
                )}
                <span>Purge Flagged</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl shadow-2xs dark:shadow-none overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 dark:bg-[#161B26] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200 dark:border-[#1B2230]">
              <tr>
                <th className="px-5 py-3.5">User Profile</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Tier</th>
                <th className="px-5 py-3.5">Quota</th>
                <th className="px-5 py-3.5">Wallet</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1B2230]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center text-slate-400 font-semibold">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const tierKey = (u.tier || 'free').toLowerCase();
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-[#161B26] transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center space-x-3">
                          <UserAvatar user={u} size="sm" />
                          <div className="min-w-0">
                            <div className="font-bold text-[#0A0B0F] dark:text-slate-100 flex flex-wrap items-center gap-1.5">
                              <span>{u.username}</span>
                              {u.emailVerified && (
                                <CheckCircle2 size={12} className="text-[#0052FF] dark:text-[#5B94FF]" />
                              )}
                              {u.riskFlags?.includes('disposable-email') && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 text-[9px] font-extrabold uppercase tracking-wider">
                                  Temp Email
                                </span>
                              )}
                              {u.riskFlags?.includes('bot-username') && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-[9px] font-extrabold uppercase tracking-wider">
                                  Bot Pattern
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">{u.email}</div>
                            {u.referralCode && (
                              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                                <span className="text-slate-400">Ref:</span>
                                <span className="font-bold text-[#0052FF] dark:text-[#5B94FF]">{u.referralCode}</span>
                                {(u._count?.referralsMade ?? 0) > 0 && (
                                  <span className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-1 rounded font-sans font-bold text-[9px]">
                                    {u._count?.referralsMade} invited
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase border ${
                            u.role === 'ADMIN'
                              ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                              : 'bg-slate-100 dark:bg-[#1C2230] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#2B354B]'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase border ${
                              tierKey === 'business'
                                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                : tierKey === 'pro'
                                ? 'bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-500/30'
                                : tierKey === 'basic'
                                ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/30'
                                : 'bg-slate-100 dark:bg-[#1C2230] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#2B354B]'
                            }`}
                          >
                            {u.tier || 'FREE'}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenTierModal(u)}
                            className="text-[10px] text-[#0052FF] dark:text-[#5B94FF] hover:underline font-semibold cursor-pointer"
                          >
                            Change
                          </button>
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                            {u._count?.projects || 0} / {u.serverLimit}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateLimit(u.id, u.serverLimit)}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#1C2230] text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 cursor-pointer"
                            title="Edit quota"
                          >
                            <Settings size={12} />
                          </button>
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                            {u.wallet?.balance ?? 0} cr
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenCreditModal(u)}
                            className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-[10px] font-bold border border-emerald-200 dark:border-emerald-500/30 cursor-pointer"
                          >
                            + Credits
                          </button>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end space-x-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenEmailModal(u.email)}
                            className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-[#0052FF] dark:text-[#5B94FF] border border-blue-200 dark:border-blue-500/30 transition-colors cursor-pointer"
                            title={`Email ${u.email}`}
                          >
                            <Mail size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteUser(u.id, u.email)}
                            disabled={actionLoading === `delete-user-${u.id}`}
                            className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 transition-colors disabled:opacity-50 cursor-pointer"
                            title="Delete user"
                          >
                            {actionLoading === `delete-user-${u.id}` ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Trash2 size={13} />
                            )}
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
