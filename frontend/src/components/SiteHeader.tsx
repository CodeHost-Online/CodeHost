"use client";

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Menu, MessageSquare, X } from 'lucide-react';
import { LogoWithText } from '@/components/Logo';
import { useHasAuthToken } from '@/lib/client-hooks';

export function SiteHeader() {
  const pathname = usePathname();
  const isLoggedIn = useHasAuthToken();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHiddenRoute =
    pathname?.startsWith('/dashboard') ||
    pathname?.startsWith('/admin') ||
    pathname?.startsWith('/auth/callback');

  if (isHiddenRoute) return null;

  return (
    <div className="fixed top-0 w-full z-50 print:hidden">
      <nav className="w-full bg-white/85 dark:bg-[#0A0B0F]/85 backdrop-blur-2xl px-3.5 sm:px-8 py-3 sm:py-3.5 flex items-center justify-between gap-2 border-b border-slate-100/80 dark:border-slate-800/80 transition-all">
        <div className="shrink-0">
          <LogoWithText href="/" />
        </div>

        <div className="hidden lg:flex items-center space-x-7 xl:space-x-9">
          <Link
            href={pathname === '/' ? '#features' : '/#features'}
            className="text-xs xl:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Features
          </Link>
          <Link
            href={pathname === '/' ? '#pricing' : '/#pricing'}
            className="text-xs xl:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Pricing
          </Link>
          <Link
            href="/docs"
            className={`text-xs xl:text-sm font-semibold transition-colors ${
              pathname === '/docs' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Docs
          </Link>
          <Link
            href="/terms"
            className={`text-xs xl:text-sm font-semibold transition-colors ${
              pathname === '/terms' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Terms
          </Link>
          <Link
            href={pathname === '/' ? '#contact' : '/#contact'}
            className="text-xs xl:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Contact
          </Link>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
          <Link
            href="https://discord.gg/gsh2qpEXT4"
            target="_blank"
            className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-[#5865F2]/10 text-[#5865F2] hover:bg-[#5865F2]/20 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquare size={13} />
            <span>Discord</span>
          </Link>

          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className="px-4 sm:px-5 py-2 bg-[#000000] dark:bg-blue-600 text-white text-xs font-bold rounded-full hover:bg-slate-800 dark:hover:bg-blue-500 transition-all shadow-sm active:scale-95 flex items-center space-x-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Dashboard</span>
              <ArrowRight size={13} />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden sm:inline-flex text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-2.5 sm:px-3 py-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="px-3.5 sm:px-5 py-2 bg-[#000000] dark:bg-blue-600 text-white text-xs font-bold rounded-full hover:bg-slate-800 dark:hover:bg-blue-500 transition-all shadow-sm active:scale-95 flex items-center space-x-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Get Started</span>
                <ArrowRight size={13} />
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center min-w-[40px] min-h-[40px] p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="lg:hidden bg-white/98 dark:bg-[#0A0B0F]/98 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 shadow-lg px-4 py-4 space-y-1">
          {[
            { label: 'Features', href: pathname === '/' ? '#features' : '/#features' },
            { label: 'Pricing', href: pathname === '/' ? '#pricing' : '/#pricing' },
            { label: 'Docs', href: '/docs' },
            { label: 'Status', href: '/status' },
            { label: 'Terms', href: '/terms' },
            { label: 'Contact', href: pathname === '/' ? '#contact' : '/#contact' },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#0052FF] dark:hover:text-blue-400 transition-colors"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
            {!isLoggedIn && (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Login
              </Link>
            )}
            <Link
              href="https://discord.gg/gsh2qpEXT4"
              target="_blank"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center justify-center space-x-2 px-3 py-2.5 rounded-xl bg-[#5865F2]/10 text-[#5865F2] text-sm font-bold"
            >
              <MessageSquare size={15} />
              <span>Join Discord</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
