'use client';

import { useEffect } from 'react';
import { applyThemeToDocument, useTheme } from '@/lib/client-hooks';

export function DashboardThemeSync() {
  const theme = useTheme();

  useEffect(() => {
    applyThemeToDocument(theme);
    return () => {
      if (typeof document !== 'undefined') {
        document.documentElement.classList.remove('dark');
        document.documentElement.style.colorScheme = 'light';
      }
    };
  }, [theme]);

  return null;
}
