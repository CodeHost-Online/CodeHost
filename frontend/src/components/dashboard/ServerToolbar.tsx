'use client';

import React from 'react';
import { LayoutGrid, LayoutList, RefreshCw, Search, X } from 'lucide-react';
import { DashboardViewMode } from '@/lib/client-hooks';
import { SortOption, StatusFilter } from './types';

interface ServerToolbarProps {
  statusFilter: StatusFilter;
  onStatusFilterChange: (filter: StatusFilter) => void;
  statusCounts: {
    all: number;
    running: number;
    sleeping: number;
    building: number;
    failed: number;
  };
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  searchPlaceholder?: string;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  viewMode: DashboardViewMode;
  onViewModeChange: (mode: DashboardViewMode) => void;
  refreshing: boolean;
  onRefresh: () => void;
  hasBuildingProject: boolean;
}

export default function ServerToolbar({
  statusFilter,
  onStatusFilterChange,
  statusCounts,
  searchQuery,
  onSearchChange,
  searchInputRef,
  searchPlaceholder = 'Search servers or URLs...',
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  refreshing,
  onRefresh,
  hasBuildingProject,
}: ServerToolbarProps) {
  const filterTabs: Array<{ id: StatusFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: statusCounts.all },
    { id: 'running', label: 'Online', count: statusCounts.running },
    { id: 'sleeping', label: 'Sleeping', count: statusCounts.sleeping },
    ...(statusCounts.building > 0
      ? [{ id: 'building' as const, label: 'Building', count: statusCounts.building }]
      : []),
    ...(statusCounts.failed > 0
      ? [{ id: 'failed' as const, label: 'Failed', count: statusCounts.failed }]
      : []),
  ];

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      {/* Status Segmented Track */}
      <div className="bg-slate-100/90 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200/70 dark:border-slate-800 inline-flex flex-wrap items-center gap-0.5 self-start">
        {filterTabs.map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onStatusFilterChange(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center space-x-1.5 ${
                active
                  ? 'bg-white dark:bg-slate-800 text-[#0A0B0F] dark:text-white shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] font-mono tabular-nums px-1.5 py-0.2 rounded ${
                  active ? 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Right Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {hasBuildingProject && (
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50/90 border border-blue-200/80 dark:border-blue-800/70 text-[11px] font-semibold text-[#0052FF] dark:text-blue-400">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0052FF] animate-pulse" />
            <span>Live sync</span>
          </div>
        )}

        {/* Search Input with '/' shortcut hint */}
        <div className="relative flex-1 sm:flex-none sm:w-56 min-w-[180px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full h-9 pl-8.5 pr-8 bg-white dark:bg-[#11131A] border border-slate-200/90 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:border-[#0052FF] focus:ring-2 focus:ring-blue-500/10 transition-all"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X size={13} />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="hidden sm:inline-flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 h-5 min-w-5 px-1 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-mono text-slate-400 pointer-events-none"
            >
              /
            </kbd>
          )}
        </div>

        {/* Sort Selector */}
        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          aria-label="Sort servers"
          className="h-9 px-3 bg-white dark:bg-[#11131A] border border-slate-200/90 dark:border-slate-800 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0052FF] cursor-pointer"
        >
          <option value="updated">Recently Updated</option>
          <option value="newest">Newest</option>
          <option value="name">Name (A-Z)</option>
        </select>

        {/* Segmented View Switcher */}
        <div
          role="group"
          aria-label="View mode"
          className="inline-flex items-center bg-slate-100/90 dark:bg-slate-900/90 p-0.5 rounded-lg border border-slate-200/80 dark:border-slate-800 h-9"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('list')}
            aria-pressed={viewMode === 'list'}
            title="List view"
            className={`h-full px-2 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer ${
              viewMode === 'list'
                ? 'bg-white dark:bg-slate-800 text-[#0A0B0F] dark:text-white shadow-2xs'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <LayoutList size={15} />
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('grid')}
            aria-pressed={viewMode === 'grid'}
            title="Grid view"
            className={`h-full px-2 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-slate-800 text-[#0A0B0F] dark:text-white shadow-2xs'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <LayoutGrid size={15} />
          </button>
        </div>

        {/* Refresh Button */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          title="Refresh servers"
          aria-label="Refresh servers"
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-white dark:bg-[#11131A] border border-slate-200/90 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-[#0A0B0F] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={14} className={refreshing ? 'animate-spin text-[#0052FF]' : ''} />
        </button>
      </div>
    </div>
  );
}
