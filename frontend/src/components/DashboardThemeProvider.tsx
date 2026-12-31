'use client';

import React, { useEffect } from 'react';
import { useIsMounted, useResolvedDashboardTheme } from '@/lib/client-hooks';

export default function DashboardThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const resolvedTheme = useResolvedDashboardTheme();
  const mounted = useIsMounted();
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.dataset.dashboardDark = '1';
    } else {
      delete root.dataset.dashboardDark;
    }
    return () => {
      delete root.dataset.dashboardDark;
    };
  }, [isDark]);

  return (
    <div
      className="dashboard-theme-root min-h-screen"
      data-dashboard-theme={mounted ? resolvedTheme : undefined}
      suppressHydrationWarning
    >
      {children}
    </div>
  );
}
