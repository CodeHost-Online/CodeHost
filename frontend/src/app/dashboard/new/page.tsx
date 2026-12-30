"use client";

import { Suspense, useState, useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { fetchApi, getErrorMessage, getErrorStatus, clearClientAuth } from '@/lib/api';
import { useCachedWalletBalance } from '@/lib/client-hooks';
import { STARTER_TEMPLATES_MAP } from '@/lib/starter-templates';
import PanelLayout from '@/components/PanelLayout';
import CreditTopUpModal from '@/components/CreditTopUpModal';
import {
  Check,
  Code,
  Settings,
  Loader2,
  Cpu,
  HardDrive,
  Database,
  Layers,
  Zap,
  ArrowRight,
  Plus,
  AlertTriangle,
  Globe
} from 'lucide-react';

interface TierInfo {
  id: string;
  label: string;
  memory: number;
  cpus: number;
  storage: number;
  creditsPerMonth: number;
  maxProjects: number;
  priceInr: number;
}

interface WizardUser {
  email: string;
  username: string;
  role: string;
  emailVerified?: boolean;
  serverLimit?: number;
  name?: string | null;
  avatarUrl?: string | null;
  provider?: string | null;
  tier?: string;
}

const RESERVED_SUBDOMAINS = new Set([
  'api', 'app', 'www', 'admin', 'dev', 'test', 'docs', 'mail', 'smtp', 'cdn',
  'static', 'assets', 'status', 'billing', 'dashboard', 'console', 'auth', 'login', 'signup'
]);

const PROJECT_NAME_REGEX = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

function getNameValidationError(raw: string): string | null {
  if (!raw) return null;
  if (raw.length < 3) return 'Must be at least 3 characters.';
  if (raw.length > 50) return 'Must be 50 characters or fewer.';
  if (!PROJECT_NAME_REGEX.test(raw)) {
    return 'Use lowercase letters, numbers, and hyphens (cannot start or end with "-").';
  }
  if (RESERVED_SUBDOMAINS.has(raw)) {
    return `"${raw}" is a reserved platform subdomain.`;
  }
  return null;
}

function NewProjectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateParam = (searchParams.get('template') || '').toLowerCase();
  const initialTemplateId = templateParam && STARTER_TEMPLATES_MAP[templateParam] ? templateParam : 'blank';

  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [tier, setTier] = useState('free');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(initialTemplateId);
  const [loading, setLoading] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState('');
  const [user, setUser] = useState<WizardUser | null>(null);
  const [tiers, setTiers] = useState<TierInfo[]>([]);
  const [tiersLoading, setTiersLoading] = useState(true);
  const [projectCount, setProjectCount] = useState<number>(0);
  const [walletBalance, setWalletBalance] = useState<number | undefined>(undefined);
  const cachedWalletBalance = useCachedWalletBalance();
  const resolvedWalletBalance = walletBalance ?? cachedWalletBalance ?? 0;
  const [unlockingSlot, setUnlockingSlot] = useState(false);
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);
  const [topUpCredits, setTopUpCredits] = useState<number | undefined>(undefined);

  useEffect(() => {
    Promise.all([
      fetchApi('/auth/me'),
      fetchApi('/billing/tiers'),
      fetchApi('/billing/wallet'),
      fetchApi('/projects').catch(() => ({ projects: [] })),
    ])
      .then(([authRes, tierRes, walletRes, projRes]) => {
        setUser(authRes.user);
        setTiers(tierRes.tiers || []);
        setWalletBalance(walletRes.wallet?.balance ?? 0);
        setProjectCount(Array.isArray(projRes?.projects) ? projRes.projects.length : 0);
      })
      .catch((err: unknown) => {
        const status = getErrorStatus(err);
        if (status === 401 || status === 403 || status === 404) {
          clearClientAuth();
          router.replace('/login');
        }
      })
      .finally(() => {
        setTiersLoading(false);
      });
  }, [router]);

  const formatBytes = (bytes: number) => {
    if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(0)}GB`;
    return `${(bytes / (1024 * 1024)).toFixed(0)}MB`;
  };

  const nameError = useMemo(() => getNameValidationError(name), [name]);
  const isNameValid = name.length >= 3 && nameError === null;
  const serverLimit = user?.serverLimit || 1;
  const isLimitReached = Boolean(user && projectCount >= serverLimit);
  const selectedTier = tiers.find(t => t.id === tier);

  const handleUnlockSlot = async () => {
    setError('');
    if (resolvedWalletBalance < 25) {
      setTopUpCredits(50);
      setIsTopUpOpen(true);
      return;
    }
    setUnlockingSlot(true);
    try {
      const data = await fetchApi('/billing/unlock-slot', { method: 'POST' });
      if (typeof data?.balance === 'number') setWalletBalance(data.balance);
      if (typeof data?.serverLimit === 'number' && user) {
        setUser({ ...user, serverLimit: data.serverLimit });
      }
    } catch (err: unknown) {
      if (getErrorStatus(err) === 402) {
        setTopUpCredits(50);
        setIsTopUpOpen(true);
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setUnlockingSlot(false);
    }
  };

  const handleCreate = async (overrideTier?: string | React.MouseEvent) => {
    if (user && user.emailVerified === false) {
      setError('Please verify your email address before creating and deploying a project.');
      return;
    }
    if (!isNameValid || isLimitReached) {
      setError(nameError || 'Please resolve the project name or server limit first.');
      return;
    }

    setLoading(true);
    setProgressLabel('Creating project...');
    setError('');

    const targetTier = typeof overrideTier === 'string' ? overrideTier : (tier || 'free');
    const chosenTemplate = selectedTemplateId !== 'blank' ? STARTER_TEMPLATES_MAP[selectedTemplateId] : undefined;

    try {
      const data = await fetchApi('/projects', {
        method: 'POST',
        body: JSON.stringify({ name: name.toLowerCase(), tier: targetTier }),
      });

      const projectId = data.project.id as string;
      if (chosenTemplate && chosenTemplate.files.length > 0) {
        try {
          setProgressLabel(`Writing ${chosenTemplate.name} files...`);
          for (const file of chosenTemplate.files) {
            await fetchApi(`/files/${projectId}`, {
              method: 'POST',
              body: JSON.stringify({ filePath: file.path, content: file.content }),
            });
          }
          setProgressLabel('Starting deployment...');
          await fetchApi(`/files/${projectId}/deploy`, { method: 'POST' });
          router.push(`/dashboard/project/${projectId}`);
          return;
        } catch {
          router.push(`/dashboard/project/${projectId}?deployWarning=1`);
          return;
        }
      }
      router.push(`/dashboard/project/${projectId}`);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
      setLoading(false);
      setProgressLabel('');
    }
  };

  return (
    <PanelLayout
      user={user}
      projectName="New Project"
      walletBalance={walletBalance}
      onBalanceUpdate={(newBal) => setWalletBalance(newBal)}
    >
      <div className="max-w-4xl mx-auto py-4 sm:py-6 space-y-6">
        {user && user.emailVerified === false && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-amber-900">Email verification required</p>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                Please verify your email address before deploying your server. Check your inbox or return to the dashboard to resend the link.
              </p>
            </div>
          </div>
        )}

        {tiersLoading && (
          <div className="space-y-6 animate-pulse">
            <div className="flex items-center justify-center gap-6 pb-2">
              <div className="h-9 w-36 bg-slate-200/70 rounded-xl" />
              <div className="w-12 h-px bg-slate-200 dark:bg-slate-800" />
              <div className="h-9 w-40 bg-slate-200/70 rounded-xl" />
            </div>
            <div className="bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200/90 dark:border-slate-800 p-8 sm:p-10 space-y-6">
              <div className="h-8 w-64 bg-slate-100 dark:bg-slate-800/80 rounded-xl mx-auto" />
              <div className="h-14 max-w-2xl bg-slate-100 dark:bg-slate-800/80 rounded-2xl mx-auto" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-3xl mx-auto">
                {[1, 2, 3].map((n) => <div key={n} className="h-24 bg-slate-100 dark:bg-slate-800/80 rounded-2xl" />)}
              </div>
            </div>
          </div>
        )}

        {!tiersLoading && (
          <>
            {isLimitReached && (
              <div className="rounded-2xl bg-white dark:bg-[#11131A] border border-amber-300 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-amber-600 flex items-center justify-center shrink-0">
                    <AlertTriangle size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-900 dark:text-slate-50">
                      Project slot limit reached ({projectCount} / {serverLimit})
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Unlock an extra permanent project slot for 25 credits, or delete an unused app from your dashboard.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleUnlockSlot}
                    disabled={unlockingSlot}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50 transition-colors ${
                      resolvedWalletBalance >= 25
                        ? 'bg-[#0052FF] hover:bg-blue-700 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {unlockingSlot ? 'Unlocking...' : 'Unlock +1 Slot (25 cr)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTopUpCredits(50); setIsTopUpOpen(true); }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      resolvedWalletBalance < 25
                        ? 'bg-[#0052FF] hover:bg-blue-700 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    }`}
                  >
                    Buy Credits
                  </button>
                </div>
              </div>
            )}

            {/* Honest 2-Step Stepper */}
            <nav aria-label="Progress" className="pb-2">
              <ol role="list" className="flex items-center justify-center gap-4 sm:gap-8">
                {[
                  { id: 1, label: 'Project Name', icon: Settings },
                  { id: 2, label: 'Plan & Resources', icon: Layers },
                ].map((s, idx) => {
                  const clickable = s.id === 1 && step === 2 && !loading;
                  return (
                    <li key={s.id} className="flex items-center">
                      <button
                        type="button"
                        disabled={!clickable}
                        onClick={() => clickable && setStep(1)}
                        className={`flex items-center space-x-2.5 transition-all ${
                          step >= s.id ? 'opacity-100' : 'opacity-45'
                        } ${clickable ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
                      >
                        <span className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-xs transition-all ${
                          step === s.id ? 'bg-[#0052FF] text-white' :
                          step > s.id ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
                        }`}>
                          {step > s.id ? <Check size={18} /> : <s.icon size={17} />}
                        </span>
                        <span className={`text-xs sm:text-sm font-black tracking-tight ${step >= s.id ? 'text-slate-900 dark:text-slate-50' : 'text-slate-400 dark:text-slate-500'}`}>
                          {s.label}
                        </span>
                      </button>
                      {idx === 0 && <div className="ml-4 sm:ml-8 w-8 sm:w-16 h-px bg-slate-200 dark:bg-slate-800" />}
                    </li>
                  );
                })}
              </ol>
            </nav>
          </>
        )}

        {/* Step 1: Name & Starter */}
        {!tiersLoading && step === 1 && (
          <div className="bg-white dark:bg-[#11131A] rounded-3xl shadow-xs border border-slate-200/90 dark:border-slate-800 p-5 sm:p-8 lg:p-10 space-y-8">
            <div className="text-center max-w-lg mx-auto">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 tracking-tight">Create a New Project</h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 font-medium">
                Pick a subdomain to create your server. Upload a ZIP, connect GitHub, or push via MCP right after.
              </p>
            </div>

            {error && (
              <div className="p-4 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 rounded-2xl text-xs font-bold border border-rose-200 dark:border-rose-800/70 max-w-2xl mx-auto">
                {error}
              </div>
            )}

            {/* Project Name Input */}
            <div className="max-w-2xl mx-auto space-y-2.5">
              <label htmlFor="project-name-input" className="block text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 px-1">
                Project Name / Subdomain
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#0052FF] transition-colors">
                  <Code size={18} />
                </div>
                <input
                  id="project-name-input"
                  type="text"
                  maxLength={50}
                  value={name}
                  onChange={(e) => setName(e.target.value.replace(/[^a-zA-Z0-9-]/g, '').toLowerCase())}
                  className={`block w-full rounded-2xl border-2 py-3.5 pl-11 pr-4 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 font-bold focus:ring-0 transition-all outline-none bg-slate-50/70 dark:bg-[#0A0B0F] focus:bg-white dark:focus:bg-[#0A0B0F] text-base sm:text-lg ${
                    nameError
                      ? 'border-rose-300 dark:border-rose-700 focus:border-rose-500'
                      : isNameValid
                        ? 'border-emerald-300 dark:border-emerald-600 focus:border-[#0052FF]'
                        : 'border-slate-200 dark:border-[#2D3445] focus:border-[#0052FF]'
                  }`}
                  placeholder="my-cool-app"
                />
              </div>
              {nameError ? (
                <p className="text-xs font-semibold text-rose-600 px-1">{nameError}</p>
              ) : isNameValid ? (
                <div className="px-3.5 py-2.5 bg-blue-50/60 dark:bg-[#0D1526] rounded-xl border border-blue-100 dark:border-blue-900/70 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center space-x-1.5 text-slate-600 dark:text-slate-300 font-medium truncate">
                    <Globe size={13} className="text-[#0052FF] dark:text-blue-400 shrink-0" />
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-50 truncate">https://{name}.code-host.online</span>
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 px-2 py-0.5 rounded-full shrink-0">
                    Valid
                  </span>
                </div>
              ) : (
                <p className="text-xs text-slate-400 px-1">
                  3–50 lowercase letters, numbers, or hyphens. Free automatic HTTPS included.
                </p>
              )}
            </div>

            {selectedTemplateId !== 'blank' && STARTER_TEMPLATES_MAP[selectedTemplateId] && (
              <div className="max-w-2xl mx-auto px-3.5 py-2 rounded-xl bg-blue-50/70 dark:bg-[#0D1526] border border-blue-200/80 dark:border-blue-900/70 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                  Selected template: <strong className="text-[#0052FF] dark:text-blue-400">{STARTER_TEMPLATES_MAP[selectedTemplateId].name}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTemplateId('blank')}
                  className="text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 shrink-0 cursor-pointer"
                >
                  Change
                </button>
              </div>
            )}

            {/* Starter Templates Picker */}
            <div className="max-w-3xl mx-auto space-y-3 pt-1">
              <div className="flex items-center justify-between px-1">
                <label className="block text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  Start From
                </label>
                <span className="text-[11px] font-medium text-slate-400">
                  Templates deploy working code automatically
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedTemplateId('blank')}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedTemplateId === 'blank'
                      ? 'border-[#0052FF] bg-blue-50/50 dark:bg-[#0E1930] ring-1 ring-[#0052FF]/30'
                      : 'border-slate-200 dark:border-[#1E2330] bg-slate-50/40 dark:bg-[#161A23] hover:bg-white dark:hover:bg-[#1C212E] hover:border-slate-300 dark:hover:border-[#2D3445]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-mono font-bold uppercase text-slate-500 dark:text-slate-400">Custom Code</span>
                    {selectedTemplateId === 'blank' && <Check size={14} className="text-[#0052FF] dark:text-blue-400" />}
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-50">Blank Project</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">Upload a ZIP, import GitHub, or push via AI / MCP.</p>
                </button>
                {Object.values(STARTER_TEMPLATES_MAP).map((tpl) => {
                  const active = selectedTemplateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setSelectedTemplateId(tpl.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#0052FF] bg-blue-50/50 dark:bg-[#0E1930] ring-1 ring-[#0052FF]/30'
                          : 'border-slate-200 dark:border-[#1E2330] bg-slate-50/40 dark:bg-[#161A23] hover:bg-white dark:hover:bg-[#1C212E] hover:border-slate-300 dark:hover:border-[#2D3445]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-mono font-bold uppercase text-slate-500 dark:text-slate-400 truncate">{tpl.tag}</span>
                        {active && <Check size={14} className="text-[#0052FF] dark:text-blue-400 shrink-0" />}
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-50 truncate">{tpl.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{tpl.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="max-w-md mx-auto space-y-3 pt-2">
              {isLimitReached && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 font-medium text-center">
                  You&apos;ve used <strong>{projectCount} / {serverLimit}</strong> project slots. Delete an existing project or{' '}
                  <Link href="/dashboard/billing" className="font-bold underline hover:no-underline">upgrade / unlock a slot</Link> to create another.
                </div>
              )}

              <button
                type="button"
                onClick={() => handleCreate('free')}
                disabled={loading || !isNameValid || isLimitReached}
                className="w-full rounded-2xl bg-[#0052FF] hover:bg-blue-700 text-white px-6 py-4 text-sm font-bold shadow-sm disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    <span>{progressLabel || 'Creating Project...'}</span>
                  </>
                ) : (
                  <>
                    <Zap size={17} className="fill-current text-white" />
                    <span>{selectedTemplateId === 'blank' ? 'Create Free Project' : 'Create & Deploy Template'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isLimitReached) {
                    void handleUnlockSlot();
                  } else {
                    setError('');
                    setStep(2);
                  }
                }}
                disabled={loading || unlockingSlot || (!isLimitReached && !isNameValid)}
                className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 px-6 py-3.5 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <span>{isLimitReached ? (unlockingSlot ? 'Unlocking Slot...' : 'Unlock +1 Slot (25 cr)') : 'Customize Plan & 24/7 Uptime'}</span>
                <ArrowRight size={14} />
              </button>

              <p className="text-[11px] text-center text-slate-400 font-medium">
                Free tier includes 128MB RAM, 0.5 vCPU, free HTTPS &amp; a 7-day renewable active cycle (24h email reminder before pausing).
              </p>
            </div>
          </div>
        )}

        {/* Step 2: Tier Selection */}
        {step === 2 && (
          <div className="bg-white dark:bg-[#11131A] rounded-3xl shadow-xs border border-slate-200/90 dark:border-slate-800 p-5 sm:p-8 lg:p-10">
            <div className="text-center mb-6">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 tracking-tight">Choose a Plan</h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 font-medium">
                Wallet balance: <span className="font-black text-slate-900 dark:text-slate-50">{resolvedWalletBalance} credits</span>
              </p>
            </div>

            {/* Project Summary Bar */}
            <div className="max-w-2xl mx-auto mb-8 px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center space-x-2 font-mono font-bold text-slate-800 dark:text-slate-100">
                <Globe size={14} className="text-[#0052FF] dark:text-blue-400" />
                <span>{name}.code-host.online</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-[#11131A] border border-slate-200 dark:border-slate-800 font-bold text-slate-600 dark:text-slate-300">
                Free Auto-HTTPS
              </span>
            </div>

            {error && (
              <div className="p-4 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 rounded-2xl text-xs font-bold border border-rose-200 dark:border-rose-800/70 mb-6">
                {error}
              </div>
            )}

            {tiersLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 animate-pulse">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-56 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {tiers.map((t) => {
                  const isSelected = tier === t.id;
                  const canAfford = t.creditsPerMonth === 0 || resolvedWalletBalance >= t.creditsPerMonth;
                  return (
                    <div
                      key={t.id}
                      className={`relative rounded-2xl border-2 text-left transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-[#0052FF] bg-blue-50/40 dark:bg-[#0E1930] shadow-md shadow-blue-500/10'
                          : 'border-slate-200/80 dark:border-[#1E2330] hover:border-slate-300 dark:hover:border-[#2D3445] bg-white dark:bg-[#161A23]'
                      } ${!canAfford ? 'opacity-80' : ''}`}
                    >
                      <button
                        type="button"
                        onClick={() => setTier(t.id)}
                        className="w-full p-5 text-left cursor-pointer rounded-2xl focus:outline-none"
                      >
                        {isSelected && (
                          <div className="absolute top-3 right-3 w-6 h-6 bg-[#0052FF] rounded-full flex items-center justify-center">
                            <Check size={14} className="text-white" />
                          </div>
                        )}
                        <h3 className="text-lg font-black text-slate-900 dark:text-slate-50 mb-0.5">{t.label}</h3>
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-3">
                          {t.creditsPerMonth === 0 ? '7-day renewable cycle' : '24/7 always-on + custom domain'}
                        </p>
                        <div className="text-2xl font-black text-slate-900 dark:text-slate-50 mb-4">
                          {t.creditsPerMonth === 0 ? (
                            <span className="text-emerald-600">Free</span>
                          ) : (
                            <>
                              {t.creditsPerMonth} <span className="text-xs font-bold text-slate-400">cr/mo</span>
                            </>
                          )}
                        </div>
                        <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                          <div className="flex items-center space-x-2">
                            <HardDrive size={12} className="text-blue-500 shrink-0" />
                            <span>{formatBytes(t.memory)} RAM</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Cpu size={12} className="text-indigo-500 shrink-0" />
                            <span>{t.cpus} {t.cpus === 1 ? 'vCPU' : 'vCPUs'}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Database size={12} className="text-emerald-500 shrink-0" />
                            <span>{formatBytes(t.storage)} NVMe</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Layers size={12} className="text-amber-500 shrink-0" />
                            <span>Up to {t.maxProjects} project{t.maxProjects > 1 ? 's' : ''}</span>
                          </div>
                        </div>
                        {t.priceInr > 0 && (
                          <p className="mt-3 text-[10px] font-bold text-slate-400">≈ ₹{t.priceInr}/month</p>
                        )}
                      </button>
                      {!canAfford && t.creditsPerMonth > 0 && (
                        <div className="mx-5 mb-4 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                          <span className="text-[10px] font-bold text-rose-600">Low balance</span>
                          <button
                            type="button"
                            onClick={() => {
                              setTopUpCredits(t.creditsPerMonth - resolvedWalletBalance);
                              setIsTopUpOpen(true);
                            }}
                            className="inline-flex items-center space-x-1 text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
                          >
                            <Plus size={10} />
                            <span>Top Up</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {selectedTier && selectedTier.creditsPerMonth > 0 && resolvedWalletBalance < selectedTier.creditsPerMonth && (
              <div className="max-w-lg mx-auto mb-6 p-4 bg-amber-50 dark:bg-amber-950/50 rounded-2xl border border-amber-200 dark:border-amber-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-amber-900">Insufficient credits for {selectedTier.label} tier</p>
                  <p className="text-amber-700 dark:text-amber-400 font-medium mt-0.5">
                    Requires {selectedTier.creditsPerMonth} credits/mo. You need {selectedTier.creditsPerMonth - resolvedWalletBalance} more credits.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTopUpCredits(selectedTier.creditsPerMonth - resolvedWalletBalance);
                    setIsTopUpOpen(true);
                  }}
                  className="px-3.5 py-2 bg-[#0052FF] hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  Top Up Credits
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] px-6 py-3.5 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-all cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => handleCreate()}
                disabled={loading || isLimitReached || (selectedTier && selectedTier.creditsPerMonth > 0 && resolvedWalletBalance < selectedTier.creditsPerMonth)}
                className="flex-1 rounded-2xl bg-[#0052FF] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-sm hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                {loading ? <Loader2 className="animate-spin" size={18} /> : <span>Create Project</span>}
              </button>
            </div>
          </div>
        )}
      </div>

      <CreditTopUpModal
        isOpen={isTopUpOpen}
        onClose={() => setIsTopUpOpen(false)}
        onSuccess={(newBal) => setWalletBalance(newBal)}
        initialCredits={topUpCredits}
      />
    </PanelLayout>
  );
}

export default function NewProject() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0B0F] flex items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0052FF] dark:text-blue-400" />
      </div>
    }>
      <NewProjectContent />
    </Suspense>
  );
}
