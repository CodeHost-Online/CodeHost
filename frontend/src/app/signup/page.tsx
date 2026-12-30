"use client";

import { useState, useEffect, useRef, Suspense } from 'react';
import Script from 'next/script';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ApiError, fetchApi, getErrorMessage, notifyAuthStateChanged } from '@/lib/api';
import { sanitizeRedirectPath } from '@/lib/utils';
import OAuthButtons from '@/components/oauth-buttons';
import { Gift, CheckCircle2, Tag, ChevronDown, Eye, EyeOff, Loader2 } from 'lucide-react';

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRef = searchParams.get('ref') || '';
  const templateParam = searchParams.get('template') || '';
  const safeRedirectParam = sanitizeRedirectPath(searchParams.get('redirect'));

  const nextDestination = templateParam
    ? `/dashboard/new?template=${encodeURIComponent(templateParam)}`
    : safeRedirectParam || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [referralCode, setReferralCode] = useState(initialRef);
  const [showReferralInput, setShowReferralInput] = useState(Boolean(initialRef));
  const [acceptedTos, setAcceptedTos] = useState(false);
  const [marketingEmails, setMarketingEmails] = useState(false);
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileScriptReady, setTurnstileScriptReady] = useState(false);
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
  const [referrerDetails, setReferrerDetails] = useState<{
    valid: boolean;
    referrerName?: string;
    referrerUsername?: string;
    bonusCredits?: number;
  } | null>(null);

  const [error, setError] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);
  const [loading, setLoading] = useState(false);

  const trimmedUsername = username.trim();
  const usernameError =
    trimmedUsername.length > 0 || hasSubmitted
      ? trimmedUsername.length < 3 || trimmedUsername.length > 30
        ? 'Username must be between 3 and 30 characters.'
        : !/^[a-zA-Z0-9_-]+$/.test(trimmedUsername)
          ? 'Username can only contain letters, numbers, underscores and hyphens.'
          : ''
      : '';

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const t = setTimeout(() => setRetryCountdown((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [retryCountdown]);

  useEffect(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('token')) {
      router.push(nextDestination);
    }
  }, [router, nextDestination]);

  // Validate referral code whenever it is populated or altered
  useEffect(() => {
    if (!referralCode.trim()) {
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetchApi(`/referrals/validate/${encodeURIComponent(referralCode.trim())}`);
        if (res.valid) {
          setReferrerDetails(res);
        } else {
          setReferrerDetails({ valid: false });
        }
      } catch {
        setReferrerDetails(null);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [referralCode]);

  useEffect(() => {
    if (!turnstileSiteKey || !turnstileScriptReady || !turnstileContainerRef.current) return;
    const w = window as unknown as {
      turnstile?: {
        render: (
          el: HTMLElement,
          opts: {
            sitekey: string;
            callback: (token: string) => void;
            'expired-callback'?: () => void;
            'error-callback'?: () => void;
          }
        ) => string;
        remove?: (widgetId: string) => void;
      };
    };
    if (!w.turnstile) return;
    const widgetId = w.turnstile.render(turnstileContainerRef.current, {
      sitekey: turnstileSiteKey,
      callback: (token: string) => setTurnstileToken(token),
      'expired-callback': () => setTurnstileToken(''),
      'error-callback': () => setTurnstileToken(''),
    });
    return () => {
      if (widgetId && w.turnstile?.remove) {
        w.turnstile.remove(widgetId);
      }
    };
  }, [turnstileSiteKey, turnstileScriptReady]);

  const activeReferrerDetails = referralCode.trim() ? referrerDetails : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (turnstileSiteKey && !turnstileToken) {
      setError('Please complete the human verification check before continuing.');
      setLoading(false);
      return;
    }

    setHasSubmitted(true);

    // Pre-validation (check username & ToS cleanly without masking)
    const currentTrimmed = username.trim();
    const currentUsernameError =
      currentTrimmed.length < 3 || currentTrimmed.length > 30
        ? 'Username must be between 3 and 30 characters.'
        : !/^[a-zA-Z0-9_-]+$/.test(currentTrimmed)
          ? 'Username can only contain letters, numbers, underscores and hyphens.'
          : '';

    if (currentUsernameError || !acceptedTos) {
      if (currentUsernameError && !acceptedTos) {
        setError('Please fix your username above and agree to the Terms of Service and Privacy Policy.');
      } else if (currentUsernameError) {
        setError(currentUsernameError);
      } else {
        setError('Please agree to the Terms of Service and Privacy Policy to continue.');
      }
      setLoading(false);
      return;
    }

    try {
      const data = await fetchApi('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ 
          email, 
          password, 
          username, 
          name, 
          referralCode: referralCode.trim() || undefined,
          acceptedTos,
          marketingEmails,
          companyWebsite,
          turnstileToken: turnstileToken || undefined,
        }),
      });

      localStorage.setItem('token', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      notifyAuthStateChanged();
      router.replace(nextDestination);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 429 && err.retryAfterSeconds) {
        setRetryCountdown(err.retryAfterSeconds);
      }
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const loginQuery = new URLSearchParams();
  if (templateParam) loginQuery.set('template', templateParam);
  if (safeRedirectParam) loginQuery.set('redirect', safeRedirectParam);
  if (initialRef) loginQuery.set('ref', initialRef);
  const loginHref = loginQuery.toString() ? `/login?${loginQuery.toString()}` : '/login';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] dark:bg-[#0A0B0F] px-4 pt-16 pb-6 sm:px-6 lg:px-8">
      <div className="w-full max-w-4xl bg-white dark:bg-[#11131A] rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="hidden lg:flex lg:col-span-5 bg-slate-50/80 dark:bg-slate-900/60 border-r border-slate-200/80 dark:border-slate-800 p-7 flex-col justify-center gap-6">
          <div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white dark:bg-[#11131A] border border-slate-200 dark:border-slate-800 text-[10px] font-mono font-bold uppercase tracking-wider text-[#0052FF] dark:text-blue-400">
              Free Tier · 7-Day Renewable
            </span>
            <h3 className="text-xl font-black text-[#0A0B0F] dark:text-slate-50 tracking-tight mt-3">
              Your project live in under 30 seconds.
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              Create an account to get instant cloud containers, HTTPS subdomains, and AI agent deployment support.
            </p>
          </div>

          <div className="flex items-center justify-center">
            <Image
              src="/illustrations/launch-first-server.png"
              alt="Launch applications in seconds on CodeHost"
              width={420}
              height={315}
              className="w-full max-w-[230px] h-auto object-contain mix-blend-multiply"
            />
          </div>

          <ul className="space-y-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <li className="flex items-center space-x-2">
              <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
              <span>Zero credit card required to start</span>
            </li>
            <li className="flex items-center space-x-2">
              <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
              <span>Free *.code-host.online subdomain</span>
            </li>
            <li className="flex items-center space-x-2">
              <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
              <span>Live terminal logs &amp; file manager</span>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-7 p-5 sm:p-6 space-y-3">
        <div>
          <h2 className="text-center text-2xl font-black tracking-tight text-slate-900 dark:text-slate-50 leading-tight">
            Create your account
          </h2>
          <p className="mt-1.5 text-center text-sm text-slate-500 dark:text-slate-400 font-medium">
            Already have an account?{' '}
            <Link
              href={loginHref}
              className="font-bold text-[#0052FF] dark:text-blue-400 hover:text-blue-500"
            >
              Sign in
            </Link>
          </p>
        </div>

        {safeRedirectParam?.includes('mcpPrompt=1') && (
          <div className="p-3.5 bg-blue-50 dark:bg-blue-950/50 text-blue-800 rounded-xl text-xs text-center border border-blue-200 dark:border-blue-800/70 font-semibold">
            Create your free account &mdash; your configured AI prompt and MCP setup will open automatically after signup.
          </div>
        )}

        {/* Referral Welcome Notification Banner */}
        {activeReferrerDetails?.valid && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 rounded-xl flex items-start gap-3">
            <div className="p-1.5 bg-emerald-100 text-emerald-700 dark:text-emerald-400 rounded-lg shrink-0 mt-0.5">
              <Gift size={18} />
            </div>
            <div className="text-xs text-emerald-900">
              <p className="font-bold text-sm text-emerald-950">
                You were invited by @{activeReferrerDetails.referrerUsername || activeReferrerDetails.referrerName}!
              </p>
              <p className="mt-0.5 text-emerald-700 dark:text-emerald-400 font-medium">
                <span className="font-bold text-emerald-900">+{activeReferrerDetails.bonusCredits || 25} free credits</span> will be added to your wallet once your email is verified.
              </p>
            </div>
          </div>
        )}

        <OAuthButtons referralCode={referralCode.trim()} />

        {turnstileSiteKey && (
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            strategy="afterInteractive"
            onLoad={() => setTurnstileScriptReady(true)}
          />
        )}

        <form className="space-y-2.5 relative" onSubmit={handleSubmit} noValidate>
          {/* Off-screen honeypot trap for automated signup scripts */}
          <div
            aria-hidden="true"
            className="absolute -left-[9999px] h-px w-px overflow-hidden opacity-0 pointer-events-none"
          >
            <label htmlFor="companyWebsite">Company Website</label>
            <input
              id="companyWebsite"
              name="companyWebsite"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={companyWebsite}
              onChange={(e) => setCompanyWebsite(e.target.value)}
            />
          </div>
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 text-red-600 rounded-xl text-xs text-center border border-red-200 dark:border-red-800/70 font-medium">
              {error}
              {retryCountdown > 0 && (
                <span className="block mt-1 font-mono text-[11px] text-red-700 dark:text-red-400">
                  Try again in {Math.floor(retryCountdown / 60)}m {String(retryCountdown % 60).padStart(2, '0')}s
                </span>
              )}
            </div>
          )}

          <div className="space-y-2">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">Username *</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={30}
                aria-invalid={Boolean(usernameError)}
                className={`block w-full rounded-xl border py-1.5 px-3.5 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 sm:text-sm ${
                  usernameError
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500/15'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/15'
                }`}
                placeholder="alexdev"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
              />
              {usernameError && (
                <p className="text-[11px] font-semibold text-red-600 mt-1">{usernameError}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">Full Name (Optional)</label>
              <input
                type="text"
                className="block w-full rounded-xl border border-slate-200 dark:border-slate-800 py-1.5 px-3.5 text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 sm:text-sm"
                placeholder="Alex Rivera"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">Email address *</label>
              <input
                type="email"
                required
                className="block w-full rounded-xl border border-slate-200 dark:border-slate-800 py-1.5 px-3.5 text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 sm:text-sm"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  className="block w-full rounded-xl border border-slate-200 dark:border-slate-800 py-1.5 pl-3.5 pr-10 text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 sm:text-sm"
                  placeholder="Min. 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          {/* Referral Code Field / Toggle */}
          <div className="pt-1">
            {!showReferralInput ? (
              <button
                type="button"
                onClick={() => setShowReferralInput(true)}
                className="flex items-center gap-1.5 text-xs font-bold text-[#0052FF] dark:text-blue-400 hover:text-blue-700 transition cursor-pointer"
              >
                <Tag size={13} />
                <span>Have a referral code?</span>
                <ChevronDown size={14} />
              </button>
            ) : (
              <div className="space-y-1.5 bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Tag size={13} className="text-[#0052FF] dark:text-blue-400" />
                    <span>Referral Code (Optional)</span>
                  </label>
                  {!initialRef && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowReferralInput(false);
                        setReferralCode('');
                        setReferrerDetails(null);
                      }}
                      className="text-[11px] font-bold text-slate-400 hover:text-slate-600"
                    >
                      Hide
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type="text"
                    className="block w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] py-2 px-3 text-slate-900 dark:text-slate-50 uppercase font-mono text-sm placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    placeholder="e.g. ALEX-9K2M"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  />
                  {activeReferrerDetails?.valid && (
                    <div className="absolute right-2.5 top-2.5 text-emerald-600">
                      <CheckCircle2 size={16} />
                    </div>
                  )}
                </div>
                {activeReferrerDetails?.valid === false && referralCode.trim() !== '' && (
                  <p className="text-[11px] font-medium text-red-500">
                    Invalid or inactive referral code
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Terms of Service & Privacy Policy Consent */}
          <div className="space-y-2 pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                required
                checked={acceptedTos}
                onChange={(e) => setAcceptedTos(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-[#0052FF] dark:text-blue-400 focus:ring-blue-500 cursor-pointer"
              />
              <span className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                I agree to CodeHost&apos;s{' '}
                <Link href="/terms" target="_blank" className="font-semibold text-[#0052FF] dark:text-blue-400 hover:underline">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link href="/privacy" target="_blank" className="font-semibold text-[#0052FF] dark:text-blue-400 hover:underline">
                  Privacy Policy
                </Link>
                . <span className="text-red-500">*</span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={marketingEmails}
                onChange={(e) => setMarketingEmails(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-[#0052FF] dark:text-blue-400 focus:ring-blue-500 cursor-pointer"
              />
              <span className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                Send me deployment notifications, security updates, and free credit giveaways. (Unsubscribe anytime).
              </span>
            </label>
          </div>

          {turnstileSiteKey && (
            <div className="pt-1 flex justify-center">
              <div ref={turnstileContainerRef} />
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={loading || retryCountdown > 0}
              className="group relative flex w-full items-center justify-center gap-2 rounded-xl bg-[#0052FF] hover:bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs disabled:opacity-50 transition-all cursor-pointer"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              <span>{loading ? 'Creating account...' : 'Create my account'}</span>
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
}

export default function Signup() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900/60">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600 dark:text-blue-400" />
      </div>
    }>
      <SignupForm />
    </Suspense>
  );
}
