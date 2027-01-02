import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Globe,
  HelpCircle,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { SiteFooter } from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'CodeHost Domains: Free Subdomains, Custom Domains & Free SSL',
  description:
    "Every CodeHost project includes a free your-app.code-host.online domain with automatic Let's Encrypt HTTPS. Connect custom apex or subdomains via DNS A record (51.79.249.143).",
  alternates: {
    canonical: 'https://code-host.online/domains',
  },
  openGraph: {
    title: 'CodeHost Domains: Free Subdomains, Custom Domains & Free SSL | CodeHost',
    description:
      "Get an instant *.code-host.online HTTPS domain for free, or point your own apex/subdomain to 51.79.249.143 with automatic Let's Encrypt TLS 1.3.",
    url: 'https://code-host.online/domains',
    siteName: 'CodeHost',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'CodeHost Free Subdomains and Custom Domains with SSL',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CodeHost Domains: Free Subdomains & Custom Domains + SSL',
    description:
      "Free *.code-host.online subdomains on every project plus zero-config custom domain HTTPS via A record 51.79.249.143.",
    images: ['/og-image.png'],
  },
};

const DOMAINS_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://code-host.online' },
        { '@type': 'ListItem', position: 2, name: 'Domains & SSL', item: 'https://code-host.online/domains' },
      ],
    },
    {
      '@type': 'HowTo',
      name: 'How to connect a custom domain on CodeHost',
      description:
        "Point your apex domain or subdomain to CodeHost using a DNS A record and enable automatic Let's Encrypt TLS 1.3.",
      step: [
        {
          '@type': 'HowToStep',
          position: 1,
          name: 'Add a DNS A record',
          text: 'In Cloudflare, GoDaddy, Namecheap, or your DNS registrar, create an A record with host @ (or a subdomain like app) pointing to 51.79.249.143.',
        },
        {
          '@type': 'HowToStep',
          position: 2,
          name: 'Save your domain in Project Settings',
          text: 'Open your CodeHost project Settings tab, enter your domain under Custom Domain, and click Save Domain (Basic, Pro, or Business tier required).',
        },
        {
          '@type': 'HowToStep',
          position: 3,
          name: 'Automatic SSL certificate provisioning',
          text: "CodeHost verifies DNS propagation and issues a free Let's Encrypt TLS 1.3 certificate automatically, renewing it before expiration.",
        },
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Is a .code-host.online domain completely free?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: "Yes. Every project—including on the ₹0 Free tier—automatically receives a free https://<project>.code-host.online subdomain with Let's Encrypt TLS 1.3 and zero DNS setup.",
          },
        },
        {
          '@type': 'Question',
          name: 'Which plans support custom domains?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Connecting your own apex domain (example.com) or subdomain (app.example.com) is available on Basic (₹80/mo), Pro (₹240/mo), and Business (₹640/mo) plans.',
          },
        },
        {
          '@type': 'Question',
          name: 'How long does DNS propagation take?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Most DNS providers propagate A records within 1 to 10 minutes, though global propagation can occasionally take up to 24 hours.',
          },
        },
        {
          '@type': 'Question',
          name: 'Should Cloudflare proxy (Orange Cloud) be enabled during setup?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: "Keep the A record set to DNS only (Gray Cloud) during initial verification and SSL issuance to prevent redirect loops. Once verified, you can enable Cloudflare Full (strict) mode if desired.",
          },
        },
      ],
    },
  ],
};

export default function DomainsPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(DOMAINS_JSON_LD) }}
      />

      <main className="pt-28 sm:pt-32 pb-20 px-4 sm:px-6 max-w-5xl mx-auto space-y-16">
        {/* Hero */}
        <section className="space-y-6 text-center max-w-3xl mx-auto">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0052FF] text-[11px] font-bold uppercase tracking-wider">
              <Globe size={13} />
              <span>Instant Free Subdomains</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold uppercase tracking-wider">
              <Lock size={13} />
              <span>Auto Let&apos;s Encrypt TLS 1.3</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold uppercase tracking-wider">
              <Sparkles size={13} />
              <span>Custom Apex &amp; Subdomains</span>
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-[#0A0B0F] leading-[1.08]">
            CodeHost Domains &amp; Automatic Free SSL
          </h1>

          <p className="text-base sm:text-lg text-slate-600 font-medium leading-relaxed">
            Every app you host on CodeHost ships immediately on a free{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 text-[#0052FF] rounded-md text-sm font-mono font-semibold">
              your-app.code-host.online
            </code>{' '}
            domain with HTTPS enabled. Ready for your own brand? Point a single DNS A record to connect any custom domain in minutes.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0052FF] hover:bg-blue-700 text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-xs"
            >
              <span>Claim Your Free Subdomain</span>
              <ArrowRight size={14} />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <span>Open Dashboard Settings</span>
            </Link>
          </div>
        </section>

        {/* Free Subdomain Section */}
        <section className="rounded-3xl border border-slate-200 bg-slate-50/70 p-6 sm:p-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#0052FF]">
                Included on Every Tier
              </p>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0A0B0F] tracking-tight mt-1">
                Free <span className="font-mono text-[#0052FF]">*.code-host.online</span> Subdomains
              </h2>
            </div>
            <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-black uppercase tracking-wider">
              ₹0 Forever
            </span>
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
            No registrar or DNS configuration needed. As soon as your container builds, CodeHost assigns a live HTTPS URL matching your project name and keeps TLS certificates valid automatically.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
              <CheckCircle2 size={18} className="text-emerald-600" />
              <h3 className="font-black text-slate-900 text-sm">Included on Free Tier</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Launch portfolios, college projects, and APIs on <code className="font-mono text-[#0052FF]">app.code-host.online</code> at ₹0 (7-day renewable cycle).
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
              <RefreshCw size={18} className="text-[#0052FF]" />
              <h3 className="font-black text-slate-900 text-sm">Instant Subdomain Rename</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Update your project slug anytime from <strong>Project Settings &rarr; Subdomain</strong> with automatic routing cutover.
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
              <ShieldCheck size={18} className="text-indigo-600" />
              <h3 className="font-black text-slate-900 text-sm">Zero-Config HTTPS</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Wildcard TLS 1.3 encryption protects every request out of the box with HTTP &rarr; HTTPS redirection.
              </p>
            </div>
          </div>
        </section>

        {/* Custom Domain DNS Setup */}
        <section id="dns-setup" className="space-y-8 scroll-mt-24">
          <div className="space-y-2">
            <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#0052FF]">
              Basic · Pro · Business Plans
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-[#0A0B0F] tracking-tight">
              Connect a Custom Domain in 3 Steps
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              Attach your own apex domain (<code className="font-mono text-[#0052FF]">example.com</code>) or subdomain (<code className="font-mono text-[#0052FF]">api.example.com</code>) using a single DNS A record.
            </p>
          </div>

          <div className="space-y-5">
            {/* Step 1 */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-start gap-4">
                <span className="shrink-0 w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-[#0052FF] flex items-center justify-center text-sm font-black">
                  1
                </span>
                <div className="min-w-0 flex-1 space-y-3">
                  <h3 className="text-lg font-black text-[#0A0B0F]">Add a DNS A Record at your registrar</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Open DNS management in <strong>Cloudflare</strong>, <strong>GoDaddy</strong>, <strong>Namecheap</strong>, <strong>Hostinger</strong>, or any registrar and add this record:
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm font-mono border-collapse bg-slate-50 rounded-xl border border-slate-200 overflow-hidden">
                      <thead>
                        <tr className="text-left border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                          <th className="p-3">Type</th>
                          <th className="p-3">Name / Host</th>
                          <th className="p-3">Value / IPv4</th>
                          <th className="p-3">TTL</th>
                        </tr>
                      </thead>
                      <tbody className="text-slate-900 font-bold">
                        <tr>
                          <td className="p-3 text-[#0052FF]">A</td>
                          <td className="p-3">@ (or app / api)</td>
                          <td className="p-3 text-emerald-700">51.79.249.143</td>
                          <td className="p-3">Auto (300s)</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Cloudflare Tip */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 flex items-start gap-3.5">
              <Cloud size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs sm:text-sm text-amber-950">
                <p className="font-black">Cloudflare DNS Tip (Avoid Redirect Loops)</p>
                <p className="leading-relaxed text-amber-900">
                  Set the A record proxy status to <strong>DNS only (Gray Cloud)</strong> while CodeHost verifies DNS and issues your initial Let&apos;s Encrypt certificate. Once HTTPS is active, you can optionally switch proxy on using <strong>Full (strict)</strong> SSL mode.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 flex items-start gap-4">
              <span className="shrink-0 w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-[#0052FF] flex items-center justify-center text-sm font-black">
                2
              </span>
              <div className="space-y-1.5">
                <h3 className="text-lg font-black text-[#0A0B0F]">Save your domain in Project Settings</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Upgrade the project to <strong>Basic (₹80/mo)</strong>, <strong>Pro (₹240/mo)</strong>, or <strong>Business (₹640/mo)</strong>, open <strong>Settings &rarr; Custom Domain</strong>, paste your domain (without <code className="font-mono text-[#0052FF]">https://</code>), and click <strong>Save Domain</strong>.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 flex items-start gap-4">
              <span className="shrink-0 w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-[#0052FF] flex items-center justify-center text-sm font-black">
                3
              </span>
              <div className="space-y-1.5">
                <h3 className="text-lg font-black text-[#0A0B0F]">Automatic TLS 1.3 verification &amp; renewal</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  CodeHost verifies that DNS resolves to <code className="font-mono text-[#0052FF]">51.79.249.143</code>, provisions a free Let&apos;s Encrypt TLS 1.3 certificate automatically, and renews it before expiry with zero manual work.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Registrar Notes */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
            <h3 className="font-black text-slate-900 text-base">GoDaddy Setup</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              In GoDaddy DNS Records, remove any conflicting parked A record for <code className="font-mono">@</code>, then add Type <code className="font-mono">A</code>, Name <code className="font-mono">@</code> (or your subdomain), Value <code className="font-mono">51.79.249.143</code>, TTL <code className="font-mono">600 seconds</code>.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
            <h3 className="font-black text-slate-900 text-base">Namecheap Setup</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Under <strong>Advanced DNS</strong>, remove any URL Redirect Record on <code className="font-mono">@</code>, then add an <strong>A Record</strong> with Host <code className="font-mono">@</code> (or <code className="font-mono">app</code>), Value <code className="font-mono">51.79.249.143</code>, TTL <code className="font-mono">Automatic</code>.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="space-y-6">
          <div className="flex items-center gap-2.5">
            <HelpCircle size={20} className="text-[#0052FF]" />
            <h2 className="text-2xl font-black text-[#0A0B0F] tracking-tight">
              Domains &amp; SSL FAQ
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                q: 'Is a .code-host.online domain completely free?',
                a: "Yes. Every project—including on the ₹0 Free tier—automatically receives a free https://<project>.code-host.online subdomain with Let's Encrypt TLS 1.3 and zero DNS setup.",
              },
              {
                q: 'Which plans support custom domains?',
                a: 'Attaching custom apex domains (example.com) or subdomains (app.example.com) requires an active Basic (₹80/mo), Pro (₹240/mo), or Business (₹640/mo) tier.',
              },
              {
                q: 'How long does DNS propagation take?',
                a: 'A records usually propagate in 1–10 minutes on Cloudflare and modern registrars. Occasionally global DNS propagation takes up to 24 hours.',
              },
              {
                q: 'Why am I seeing a redirect loop with Cloudflare?',
                a: 'Flexible SSL on Cloudflare conflicts with HTTPS origin routing. Switch to DNS only (Gray Cloud) during initial issuance, or set Cloudflare SSL mode to Full (strict).',
              },
            ].map((item) => (
              <div key={item.q} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
                <h3 className="font-black text-slate-900 text-sm">{item.q}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="rounded-3xl bg-[#0A0B0F] p-8 sm:p-12 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Go live with automatic HTTPS today
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
            Start on a free <code className="font-mono text-blue-300">.code-host.online</code> subdomain in seconds and connect your own domain whenever you&apos;re ready.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0052FF] hover:bg-blue-500 text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <span>Start Hosting Free</span>
              <ArrowRight size={14} />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <span>Dashboard</span>
            </Link>
            <Link
              href="/docs#custom-domains"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <span>Docs Reference</span>
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
