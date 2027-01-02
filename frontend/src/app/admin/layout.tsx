import type { Metadata } from 'next';
import DashboardThemeProvider from '@/components/DashboardThemeProvider';

export const metadata: Metadata = {
  title: {
    default: 'Admin Console',
    template: '%s | CodeHost Admin',
  },
  robots: { index: false, follow: false },
};

const DASHBOARD_THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('codehost_dashboard_theme');var d=t==='dark'||(t!=='light'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.dataset.dashboardDark='1';}else{delete document.documentElement.dataset.dashboardDark;}}catch(e){}})();`;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: DASHBOARD_THEME_INIT_SCRIPT }}
      />
      <DashboardThemeProvider>{children}</DashboardThemeProvider>
    </>
  );
}
