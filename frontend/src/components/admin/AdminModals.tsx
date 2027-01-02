'use client';

import React, { useEffect } from 'react';
import { Loader2, Mail, RefreshCw, Send, Terminal, X } from 'lucide-react';
import DropdownSelect from '@/components/DropdownSelect';
import type { AdminProject, AdminUser } from './types';

interface AdminModalsProps {
  // Log Inspector
  logModalProject: AdminProject | null;
  onCloseLogs: () => void;
  projectLogs: string;
  logsLoading: boolean;
  logTail: number;
  onLogTailChange: (tail: number) => void;
  onRefreshLogs: () => void;

  // Add User
  showAddUserModal: boolean;
  onCloseAddUser: () => void;
  newUser: { email: string; username: string; password: string; serverLimit: number; role: string };
  onNewUserChange: (u: { email: string; username: string; password: string; serverLimit: number; role: string }) => void;
  onCreateUser: (e: React.FormEvent) => void;

  // Tier Override
  tierModalUser: AdminUser | null;
  onCloseTierModal: () => void;
  selectedUserTier: string;
  onSelectedUserTierChange: (t: string) => void;
  tierDurationDays: number;
  onTierDurationDaysChange: (d: number) => void;
  onSaveUserTier: () => void;

  // Send Email
  isEmailModalOpen: boolean;
  onCloseEmailModal: () => void;
  smtpStatus: { configured: boolean; from?: string } | null;
  emailTarget: 'user' | 'all' | 'marketing';
  onEmailTargetChange: (t: 'user' | 'all' | 'marketing') => void;
  emailRecipient: string;
  onEmailRecipientChange: (v: string) => void;
  emailSubject: string;
  onEmailSubjectChange: (v: string) => void;
  emailTitle: string;
  onEmailTitleChange: (v: string) => void;
  emailMessage: string;
  onEmailMessageChange: (v: string) => void;
  emailCtaLabel: string;
  onEmailCtaLabelChange: (v: string) => void;
  emailCtaUrl: string;
  onEmailCtaUrlChange: (v: string) => void;
  onSendEmail: (e: React.FormEvent) => void;

  // Credits
  creditModalUser: AdminUser | null;
  onCloseCreditModal: () => void;
  creditAmount: number;
  onCreditAmountChange: (n: number) => void;
  creditReason: string;
  onCreditReasonChange: (v: string) => void;
  onGrantCredits: () => void;

  actionLoading: string | null;
}

const INPUT_CLASS =
  'w-full px-3 py-2 bg-slate-50 dark:bg-[#161B26] border border-slate-200 dark:border-[#232A3A] rounded-xl text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0052FF] dark:focus:border-[#3B82F6] focus:ring-2 focus:ring-blue-500/15';

export default function AdminModals({
  logModalProject,
  onCloseLogs,
  projectLogs,
  logsLoading,
  logTail,
  onLogTailChange,
  onRefreshLogs,
  showAddUserModal,
  onCloseAddUser,
  newUser,
  onNewUserChange,
  onCreateUser,
  tierModalUser,
  onCloseTierModal,
  selectedUserTier,
  onSelectedUserTierChange,
  tierDurationDays,
  onTierDurationDaysChange,
  onSaveUserTier,
  isEmailModalOpen,
  onCloseEmailModal,
  smtpStatus,
  emailTarget,
  onEmailTargetChange,
  emailRecipient,
  onEmailRecipientChange,
  emailSubject,
  onEmailSubjectChange,
  emailTitle,
  onEmailTitleChange,
  emailMessage,
  onEmailMessageChange,
  emailCtaLabel,
  onEmailCtaLabelChange,
  emailCtaUrl,
  onEmailCtaUrlChange,
  onSendEmail,
  creditModalUser,
  onCloseCreditModal,
  creditAmount,
  onCreditAmountChange,
  creditReason,
  onCreditReasonChange,
  onGrantCredits,
  actionLoading,
}: AdminModalsProps) {
  const anyOpen = Boolean(
    logModalProject || showAddUserModal || tierModalUser || isEmailModalOpen || creditModalUser
  );

  useEffect(() => {
    if (!anyOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (logModalProject) onCloseLogs();
      else if (showAddUserModal) onCloseAddUser();
      else if (tierModalUser) onCloseTierModal();
      else if (isEmailModalOpen) onCloseEmailModal();
      else if (creditModalUser) onCloseCreditModal();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [
    anyOpen,
    logModalProject,
    showAddUserModal,
    tierModalUser,
    isEmailModalOpen,
    creditModalUser,
    onCloseLogs,
    onCloseAddUser,
    onCloseTierModal,
    onCloseEmailModal,
    onCloseCreditModal,
  ]);

  return (
    <>
      {/* Live Log Inspector */}
      {logModalProject && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onCloseLogs}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Logs for ${logModalProject.name}`}
            className="bg-white dark:bg-[#11151E] border border-slate-200 dark:border-[#232A3A] rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl dark:shadow-black/60 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-[#1B2230] flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-[#0D1017]">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="p-2 rounded-xl bg-slate-900 dark:bg-[#161B26] border border-transparent dark:border-[#232A3A] text-emerald-400 shrink-0">
                  <Terminal size={16} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-[#0A0B0F] dark:text-slate-100 flex items-center space-x-2">
                    <span className="truncate">Logs: {logModalProject.name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 dark:bg-[#1C2230] text-slate-700 dark:text-slate-300 font-mono shrink-0">
                      {logModalProject.id.slice(0, 8)}
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Raw container stdout / stderr output
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <DropdownSelect
                  value={String(logTail)}
                  onChange={(v) => onLogTailChange(parseInt(v, 10))}
                  ariaLabel="Select log tail lines"
                  size="sm"
                  className="min-w-[100px] font-mono"
                  options={[
                    { value: '50', label: 'Tail 50' },
                    { value: '100', label: 'Tail 100' },
                    { value: '250', label: 'Tail 250' },
                    { value: '500', label: 'Tail 500' },
                  ]}
                />

                <button
                  type="button"
                  onClick={onRefreshLogs}
                  disabled={logsLoading}
                  className="p-1.5 rounded-lg bg-white dark:bg-[#161B26] border border-slate-200 dark:border-[#232A3A] hover:bg-slate-50 dark:hover:bg-[#1C2230] text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50 cursor-pointer"
                  title="Refresh logs"
                >
                  <RefreshCw size={14} className={logsLoading ? 'animate-spin text-[#0052FF]' : ''} />
                </button>

                <button
                  type="button"
                  onClick={onCloseLogs}
                  aria-label="Close log inspector"
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-[#1C2230] text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="p-4 bg-black dark:bg-[#06080D] flex-1 overflow-y-auto font-mono text-xs text-emerald-400 leading-relaxed whitespace-pre-wrap select-all">
              {logsLoading ? (
                <div className="flex items-center justify-center py-16 text-slate-400 font-sans">
                  <Loader2 size={18} className="animate-spin mr-2 text-[#5B94FF]" />
                  Streaming logs from Docker...
                </div>
              ) : projectLogs ? (
                projectLogs
              ) : (
                <span className="text-slate-500">No output lines recorded yet.</span>
              )}
            </div>

            <div className="px-6 py-3 border-t border-slate-200 dark:border-[#1B2230] bg-slate-50 dark:bg-[#0D1017] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono text-[11px]">Status: {logModalProject.status}</span>
              <button
                type="button"
                onClick={onCloseLogs}
                className="px-4 py-1.5 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-[#0052FF] text-white dark:text-[#0A0B0F] dark:hover:text-white rounded-xl font-bold transition-colors cursor-pointer"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddUserModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onCloseAddUser}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create New User"
            className="bg-white dark:bg-[#11151E] border border-slate-200 dark:border-[#232A3A] rounded-2xl w-full max-w-md p-6 shadow-2xl dark:shadow-black/60"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-[#0A0B0F] dark:text-slate-100">Create New User</h3>
              <button
                type="button"
                onClick={onCloseAddUser}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={onCreateUser} className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={newUser.email}
                  onChange={(e) => onNewUserChange({ ...newUser, email: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Username</label>
                <input
                  type="text"
                  required
                  value={newUser.username}
                  onChange={(e) => onNewUserChange({ ...newUser, username: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newUser.password}
                  onChange={(e) => onNewUserChange({ ...newUser, password: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Role</label>
                  <DropdownSelect
                    value={newUser.role}
                    onChange={(v) => onNewUserChange({ ...newUser, role: v })}
                    ariaLabel="New user role"
                    wrapperClassName="w-full"
                    className="w-full rounded-xl"
                    options={[
                      { value: 'USER', label: 'User' },
                      { value: 'ADMIN', label: 'Admin' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Container Quota</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newUser.serverLimit}
                    onChange={(e) => onNewUserChange({ ...newUser, serverLimit: parseInt(e.target.value, 10) || 1 })}
                    className={`${INPUT_CLASS} font-bold`}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-[#1B2230]">
                <button
                  type="button"
                  onClick={onCloseAddUser}
                  className="px-4 py-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading === 'create-user'}
                  className="px-4 py-2 bg-[#0052FF] hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {actionLoading === 'create-user' ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tier Override Modal */}
      {tierModalUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onCloseTierModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Override Subscription Tier"
            className="bg-white dark:bg-[#11151E] border border-slate-200 dark:border-[#232A3A] rounded-2xl w-full max-w-md p-6 shadow-2xl dark:shadow-black/60"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-extrabold text-[#0A0B0F] dark:text-slate-100">Override Subscription Tier</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{tierModalUser.email}</p>
              </div>
              <button
                type="button"
                onClick={onCloseTierModal}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Target Tier</label>
                <DropdownSelect
                  value={selectedUserTier}
                  onChange={onSelectedUserTierChange}
                  ariaLabel="Target user tier"
                  wrapperClassName="w-full"
                  className="w-full rounded-xl"
                  options={[
                    { value: 'free', label: 'Free Tier' },
                    { value: 'basic', label: 'Basic (₹80/mo)' },
                    { value: 'pro', label: 'Pro (₹240/mo)' },
                    { value: 'business', label: 'Business (₹640/mo)' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Duration (Days)</label>
                <input
                  type="number"
                  min={1}
                  value={tierDurationDays}
                  onChange={(e) => onTierDurationDaysChange(parseInt(e.target.value, 10) || 30)}
                  className={`${INPUT_CLASS} font-bold`}
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-[#1B2230]">
                <button
                  type="button"
                  onClick={onCloseTierModal}
                  className="px-4 py-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onSaveUserTier}
                  disabled={actionLoading === 'save-tier'}
                  className="px-4 py-2 bg-[#0052FF] hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {actionLoading === 'save-tier' ? 'Updating...' : 'Save Tier'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Email Composer Modal */}
      {isEmailModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onCloseEmailModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Send Platform Email"
            className="bg-white dark:bg-[#11151E] border border-slate-200 dark:border-[#232A3A] rounded-2xl w-full max-w-lg p-6 shadow-2xl dark:shadow-black/60 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-[#0052FF] dark:text-[#5B94FF] flex items-center justify-center shrink-0">
                  <Mail size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-[#0A0B0F] dark:text-slate-100">Send Platform Email</h3>
                    {smtpStatus && (
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border ${
                          smtpStatus.configured
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                            : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                        }`}
                      >
                        {smtpStatus.configured ? 'SMTP Active' : 'SMTP Not Configured'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    CodeHost branded HTML email service{smtpStatus?.from ? ` (${smtpStatus.from})` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseEmailModal}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 cursor-pointer shrink-0 ml-2"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={onSendEmail} className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Audience</label>
                <DropdownSelect
                  value={emailTarget}
                  onChange={(v) => onEmailTargetChange(v as 'user' | 'all' | 'marketing')}
                  ariaLabel="Email audience"
                  wrapperClassName="w-full"
                  className="w-full rounded-xl"
                  options={[
                    { value: 'user', label: 'Specific User Email' },
                    { value: 'all', label: 'All Verified Users' },
                    { value: 'marketing', label: 'Marketing Opt-in Users Only' },
                  ]}
                />
              </div>

              {emailTarget === 'user' && (
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Recipient Email</label>
                  <input
                    type="email"
                    required
                    value={emailRecipient}
                    onChange={(e) => onEmailRecipientChange(e.target.value)}
                    placeholder="student@example.com"
                    className={INPUT_CLASS}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Email Subject</label>
                  <input
                    type="text"
                    required
                    value={emailSubject}
                    onChange={(e) => onEmailSubjectChange(e.target.value)}
                    placeholder="Important CodeHost Update"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Card Heading</label>
                  <input
                    type="text"
                    required
                    value={emailTitle}
                    onChange={(e) => onEmailTitleChange(e.target.value)}
                    placeholder="Platform Update"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Message Body</label>
                <textarea
                  required
                  rows={4}
                  value={emailMessage}
                  onChange={(e) => onEmailMessageChange(e.target.value)}
                  placeholder="Write your announcement or notice..."
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Optional Button Label</label>
                  <input
                    type="text"
                    value={emailCtaLabel}
                    onChange={(e) => onEmailCtaLabelChange(e.target.value)}
                    placeholder="Open Dashboard"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Optional Button URL</label>
                  <input
                    type="url"
                    value={emailCtaUrl}
                    onChange={(e) => onEmailCtaUrlChange(e.target.value)}
                    placeholder="https://code-host.online/dashboard"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-[#1B2230]">
                <button
                  type="button"
                  onClick={onCloseEmailModal}
                  className="px-4 py-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading === 'send-email'}
                  className="px-4 py-2 bg-[#0052FF] hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {actionLoading === 'send-email' ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                  <span>{actionLoading === 'send-email' ? 'Sending...' : 'Send Email'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Credits Modal */}
      {creditModalUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onCloseCreditModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Adjust Wallet Credits"
            className="bg-white dark:bg-[#11151E] border border-slate-200 dark:border-[#232A3A] rounded-2xl w-full max-w-md p-6 shadow-2xl dark:shadow-black/60"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-extrabold text-[#0A0B0F] dark:text-slate-100">Adjust Wallet Credits</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {creditModalUser.email} (Current: {creditModalUser.wallet?.balance ?? 0} cr)
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseCreditModal}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                  Credits Amount (Use negative to deduct)
                </label>
                <input
                  type="number"
                  value={creditAmount}
                  onChange={(e) => onCreditAmountChange(parseInt(e.target.value, 10) || 0)}
                  className={`${INPUT_CLASS} font-bold font-mono`}
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Reason / Description</label>
                <input
                  type="text"
                  value={creditReason}
                  onChange={(e) => onCreditReasonChange(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-[#1B2230]">
                <button
                  type="button"
                  onClick={onCloseCreditModal}
                  className="px-4 py-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onGrantCredits}
                  disabled={actionLoading === 'grant-credits'}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {actionLoading === 'grant-credits' ? 'Adjusting...' : 'Apply Credits'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
