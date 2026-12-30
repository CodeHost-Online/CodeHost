import type { Metadata } from 'next';
import { DashboardThemeSync } from '@/components/DashboardThemeSync';

export const metadata: Metadata = {
  title: {
    default: 'Dashboard',
    template: '%s | CodeHost',
  },
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DashboardThemeSync />
      {children}
    </>
  );
}
