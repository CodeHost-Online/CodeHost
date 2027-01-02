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
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Layers,
  Loader2,
  Search,
  TrendingUp,
} from 'lucide-react';
import DropdownSelect from '@/components/DropdownSelect';
import { useIsMounted, useResolvedDashboardTheme } from '@/lib/client-hooks';
import type { RevenueAnalytics, TransactionItem } from './types';

interface AdminRevenueTabProps {
  revenueData: RevenueAnalytics | null;
  transactions: TransactionItem[];
  txSearch: string;
  onTxSearchChange: (v: string) => void;
  txTypeFilter: string;
  onTxTypeFilterChange: (v: string) => void;
  txPage: number;
  txTotalPages: number;
  txLoading: boolean;
  onFetchTransactions: (page: number) => void;
}

export default function AdminRevenueTab({
  revenueData,
  transactions,
  txSearch,
  onTxSearchChange,
  txTypeFilter,
  onTxTypeFilterChange,
  txPage,
  txTotalPages,
  txLoading,
  onFetchTransactions,
}: AdminRevenueTabProps) {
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

  const kpis = [
    {
      label: 'Gross Collections',
      value: `₹${(revenueData?.summary?.totalRevenueInr || 0).toLocaleString()}`,
      sub: `${(revenueData?.summary?.totalRevenueCredits || 0).toLocaleString()} credits`,
      valueClass: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Estimated MRR',
      value: `₹${(revenueData?.summary?.estimatedMrr || 0).toLocaleString()}`,
      sub: 'Monthly run-rate',
      valueClass: 'text-[#0052FF] dark:text-[#5B94FF]',
    },
    {
      label: 'ARPU (Per User)',
      value: `₹${(revenueData?.summary?.arpu || 0).toLocaleString()}`,
      sub: 'Average revenue / user',
      valueClass: 'text-purple-600 dark:text-purple-400',
    },
    {
      label: 'Paid Conversion',
      value: `${revenueData?.summary?.conversionRate ?? 0}%`,
      sub: `${revenueData?.summary?.paidUsers || 0} of ${revenueData?.summary?.totalUsers || 1} users`,
      valueClass: 'text-indigo-600 dark:text-indigo-400',
    },
    {
      label: 'Wallet Float',
      value: `₹${(revenueData?.summary?.totalWalletFloatInr || 0).toLocaleString()}`,
      sub: `${(revenueData?.summary?.totalWalletFloatCredits || 0).toLocaleString()} credits held`,
      valueClass: 'text-amber-600 dark:text-amber-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-400">
          Financials &amp; Razorpay
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A0B0F] dark:text-slate-100 tracking-tight mt-0.5">
          Revenue &amp; Ledger
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Track collections, MRR, tier distribution, and every credit transaction.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-4 shadow-2xs dark:shadow-none"
          >
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              {k.label}
            </div>
            <div className={`text-2xl font-black font-mono tabular-nums ${k.valueClass}`}>
              {k.value}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 truncate">
              {k.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Trend Chart + Tier Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-6 shadow-2xs dark:shadow-none overflow-hidden min-w-0">
          <div className="mb-4">
            <h3 className="text-sm font-extrabold text-[#0A0B0F] dark:text-slate-100 flex items-center space-x-2">
              <TrendingUp size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>30-Day Revenue Trajectory (₹ INR)</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Aggregated daily purchase and subscription volume
            </p>
          </div>

          <div className="h-64 w-full">
            {isMounted && revenueData?.revenueTrend && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData.revenueTrend} margin={{ top: 8, right: 16, left: -4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="date" stroke={axisStroke} tick={{ fontSize: 10, fill: axisStroke }} interval="preserveStartEnd" minTickGap={28} />
                  <YAxis stroke={axisStroke} tick={{ fontSize: 10, fill: axisStroke }} tickFormatter={(v) => `₹${v}`} width={48} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    labelStyle={{ color: isDark ? '#94A3B8' : '#5E677D', fontWeight: 600 }}
                    formatter={(val) => [`₹${val ?? 0}`, 'Revenue']}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke={isDark ? '#34D399' : '#059669'}
                    strokeWidth={2}
                    fill={isDark ? '#059669' : '#D1FAE5'}
                    fillOpacity={isDark ? 0.22 : 0.45}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl p-6 shadow-2xs dark:shadow-none">
          <h3 className="text-sm font-extrabold text-[#0A0B0F] dark:text-slate-100 flex items-center space-x-2 mb-4">
            <Layers size={16} className="text-purple-600 dark:text-purple-400 shrink-0" />
            <span>Tier Distribution</span>
          </h3>

          <div className="space-y-3">
            {[
              { key: 'free', label: 'Free Tier (128MB)', price: '₹0' },
              { key: 'basic', label: 'Basic Plan (256MB)', price: '₹80/mo' },
              { key: 'pro', label: 'Pro Plan (512MB)', price: '₹240/mo' },
              { key: 'business', label: 'Business Plan (1GB)', price: '₹640/mo' },
            ].map((t) => {
              const data = revenueData?.tierBreakdown?.[t.key] || { users: 0, projects: 0, revenueInr: 0 };
              return (
                <div
                  key={t.key}
                  className="p-3 bg-slate-50 dark:bg-[#161B26] border border-slate-200/70 dark:border-[#232A3A] rounded-xl"
                >
                  <div className="flex items-center justify-between text-xs font-bold mb-1">
                    <span className="font-extrabold text-[#0A0B0F] dark:text-slate-100">{t.label}</span>
                    <span className="text-slate-500 dark:text-slate-400 font-semibold font-mono">{t.price}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{data.users} {data.users === 1 ? 'user' : 'users'} · {data.projects} {data.projects === 1 ? 'project' : 'projects'}</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      ₹{data.revenueInr.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Transactions Ledger */}
      <div className="bg-white dark:bg-[#11151E] border border-slate-200/85 dark:border-[#232A3A] rounded-2xl shadow-2xs dark:shadow-none overflow-hidden">
        <div className="p-4 bg-slate-50/80 dark:bg-[#161B26] border-b border-slate-200 dark:border-[#1B2230] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-extrabold text-[#0A0B0F] dark:text-slate-100 flex items-center space-x-2">
              <CreditCard size={16} className="text-[#0052FF] dark:text-[#5B94FF] shrink-0" />
              <span>Transactions Ledger</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Search customer orders, credits, and Razorpay payment records
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-none sm:w-64 min-w-[180px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search email, ID, razorpay..."
                value={txSearch}
                onChange={(e) => onTxSearchChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onFetchTransactions(1)}
                className="w-full h-9 pl-9 pr-3 bg-white dark:bg-[#11151E] border border-slate-200 dark:border-[#232A3A] rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0052FF] dark:focus:border-[#3B82F6]"
              />
            </div>

            <DropdownSelect
              value={txTypeFilter}
              onChange={onTxTypeFilterChange}
              ariaLabel="Filter transactions by type"
              className="min-w-[144px] rounded-xl"
              options={[
                { value: '', label: 'All Types' },
                { value: 'purchase', label: 'Purchase' },
                { value: 'tier_charge', label: 'Tier Charge' },
                { value: 'slot_unlock', label: 'Slot Unlock' },
                { value: 'referral_bonus', label: 'Referral Bonus' },
                { value: 'admin_grant', label: 'Admin Grant' },
              ]}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#161B26]/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200 dark:border-[#1B2230]">
              <tr>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Payment Reference</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1B2230]">
              {txLoading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400 font-semibold">
                    <Loader2 size={16} className="animate-spin inline mr-2 text-[#0052FF] dark:text-[#5B94FF]" />
                    Loading ledger...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400 font-semibold">
                    No transactions found.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-[#161B26] transition-colors">
                    <td className="px-5 py-3 font-semibold text-slate-800 dark:text-slate-200">
                      <div>{tx.wallet?.user?.username || 'Unknown'}</div>
                      <div className="text-[10px] text-slate-400">{tx.wallet?.user?.email || 'N/A'}</div>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold text-[10px] uppercase border ${
                          tx.type === 'purchase'
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                            : tx.type === 'referral_bonus'
                            ? 'bg-blue-50 dark:bg-blue-500/15 text-[#0052FF] dark:text-[#8AB4FF] border-blue-200 dark:border-blue-500/30'
                            : tx.type === 'admin_grant'
                            ? 'bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-500/30'
                            : 'bg-slate-100 dark:bg-[#1C2230] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#2B354B]'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td
                      className={`px-5 py-3 font-mono font-bold whitespace-nowrap ${
                        tx.amount > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {tx.amount > 0 ? `+${tx.amount}` : tx.amount} credits
                    </td>
                    <td className="px-5 py-3 font-mono text-[10px] text-slate-500 dark:text-slate-400 max-w-[260px] truncate">
                      {tx.razorpayPaymentId || tx.razorpayOrderId || tx.description || 'System auto'}
                    </td>
                    <td className="px-5 py-3 text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-3 bg-slate-50/80 dark:bg-[#161B26] border-t border-slate-200 dark:border-[#1B2230] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono">Page {txPage} of {txTotalPages}</span>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              disabled={txPage <= 1 || txLoading}
              onClick={() => onFetchTransactions(txPage - 1)}
              aria-label="Previous page"
              className="p-1.5 rounded-lg bg-white dark:bg-[#11151E] border border-slate-200 dark:border-[#232A3A] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1C2230] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              disabled={txPage >= txTotalPages || txLoading}
              onClick={() => onFetchTransactions(txPage + 1)}
              aria-label="Next page"
              className="p-1.5 rounded-lg bg-white dark:bg-[#11151E] border border-slate-200 dark:border-[#232A3A] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1C2230] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
