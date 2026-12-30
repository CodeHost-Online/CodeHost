'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { toggleTheme, useIsMounted, useTheme } from '@/lib/client-hooks';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export function ThemeToggle({ className = '', showLabel = false }: ThemeToggleProps) {
  const mounted = useIsMounted();
  const theme = useTheme();
  const isDark = mounted && theme === 'dark';

  return (
    <button
      type="button"
      onClick={() => toggleTheme()}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer ${
        showLabel ? 'px-3 py-2 text-xs font-semibold' : 'w-9 h-9 p-2'
      } ${className}`}
    >
      {isDark ? <Sun size={16} className="text-amber-400 shrink-0" /> : <Moon size={16} className="text-slate-600 dark:text-slate-300 shrink-0" />}
      {showLabel && <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>}
    </button>
  );
}
