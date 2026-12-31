"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import PanelLayout from '@/components/PanelLayout';
import { fetchApi, getErrorStatus, clearClientAuth } from '@/lib/api';
import { 
  Gift, 
  Copy, 
  Check, 
  Share2, 
  Users, 
  Coins, 
  Sparkles, 
  CheckCircle2,
  MessageCircle,
  Send,
  Mail,
  Globe
} from 'lucide-react';

interface ReferralStats {
  referralCode: string;
  referralUrl: string;
  totalReferred: number;
  totalEarnedCredits: number;
  rewardPerReferral: number;
  bonusForReferee: number;
  referredBy: string | null;
  recentReferrals: Array<{
    id: string;
    refereeUsername: string;
    refereeName: string | null;
    refereeAvatarUrl: string | null;
    rewardCredits: number;
    status: string;
    createdAt: string;
  }>;
}

interface ReferralUser {
  email: string;
  username: string;
  name?: string | null;
  avatarUrl?: string | null;
  role: string;
  tier?: string;
}

export default function ReferralsPage() {
  const router = useRouter();
  const [user, setUser] = useState<ReferralUser | null>(null);
  const [stats, setStats] = useState<ReferralStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedPromo, setCopiedPromo] = useState(false);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      router.replace('/login');
      return;
    }
    async function loadData() {
      try {
        const [userData, statsData] = await Promise.all([
          fetchApi('/auth/me'),
          fetchApi('/referrals/stats'),
        ]);
        setUser(userData.user);
        setStats(statsData);
      } catch (err: unknown) {
        const status = getErrorStatus(err);
        if (status === 401 || status === 403) {
          clearClientAuth();
          router.replace('/login');
          return;
        }
        console.error('Failed to load referral details', err);
      } finally {
        setLoading(false);
      }
    }
    void loadData();
  }, [router]);

  const copyTextWithFallback = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fall through to execCommand fallback
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyLink = async () => {
    if (!stats?.referralUrl) return;
    if (await copyTextWithFallback(stats.referralUrl)) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleCopyCode = async () => {
    if (!stats?.referralCode) return;
    if (await copyTextWithFallback(stats.referralCode)) {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const promoMessage = `Join me on CodeHost! Get ${stats?.bonusForReferee || 25} free credits to deploy Node.js, Python, or Docker apps with automated HTTPS and free subdomains:\n${stats?.referralUrl || 'https://code-host.online/signup'}`;

  const handleCopyPromo = async () => {
    if (await copyTextWithFallback(promoMessage)) {
      setCopiedPromo(true);
      setTimeout(() => setCopiedPromo(false), 2000);
    }
  };

  const shareText = `Deploy fullstack apps in seconds with @CodeHost! Use my invite link to get ${stats?.bonusForReferee || 25} free credits:`;
  const encodedShareText = encodeURIComponent(shareText);
  const encodedUrl = encodeURIComponent(stats?.referralUrl || '');

  const shareLinks = {
    whatsapp: `https://api.whatsapp.com/send?text=${encodedShareText}%20${encodedUrl}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodedShareText}&url=${encodedUrl}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedShareText}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    reddit: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedShareText}`,
    email: `mailto:?subject=${encodeURIComponent(`Join CodeHost & get ${stats?.bonusForReferee || 25} free cloud credits`)}&body=${encodeURIComponent(promoMessage)}`,
  };

  if (loading) {
    return (
      <PanelLayout user={user} projectName="Refer & Earn">
        <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-pulse">
          <div className="h-16 bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800" />
          <div className="h-44 bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-32 bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800" />
            ))}
          </div>
        </div>
      </PanelLayout>
    );
  }

  return (
    <PanelLayout user={user} projectName="Refer & Earn">
      <div className="max-w-6xl mx-auto space-y-8 pb-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 bg-blue-100 text-[#0052FF] dark:text-blue-400 rounded-lg">
                <Gift size={20} />
              </span>
              <h1 className="text-2xl font-black tracking-tight text-[#0A0B0F] dark:text-slate-50">Refer & Earn</h1>
            </div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Invite friends to CodeHost. They get {stats?.bonusForReferee ?? 25} bonus credits when they sign up and verify their email, and you earn {stats?.rewardPerReferral ?? 50} credits.
            </p>
          </div>
          {stats?.referredBy && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 rounded-xl border border-emerald-100 text-xs font-semibold self-start sm:self-auto">
              <CheckCircle2 size={15} className="text-emerald-600" />
              <span>You were invited by @{stats.referredBy}</span>
            </div>
          )}
        </div>

        {/* Share Invite Link Card */}
        <div className="bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-8">
            <h2 className="text-lg font-bold text-[#0A0B0F] dark:text-slate-50 mb-1">Your Personal Invite Link</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Share this link directly or embed it in social posts, docs, or community channels.
            </p>

            <div className="flex flex-col gap-3 mb-6">
              <div className="relative w-full min-w-0">
                <div
                  role="textbox"
                  aria-readonly="true"
                  aria-label="Your personal invite link"
                  tabIndex={0}
                  className="w-full min-w-0 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-3 text-xs sm:text-sm font-mono text-slate-800 dark:text-slate-100 break-all select-all focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {stats?.referralUrl || ''}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#0052FF] hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition shadow-xs cursor-pointer active:scale-[0.98] shrink-0"
              >
                {copiedLink ? (
                  <>
                    <Check size={16} className="text-emerald-300" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={16} />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              <button
                onClick={handleCopyPromo}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 text-slate-800 dark:text-slate-100 text-sm font-bold rounded-xl transition cursor-pointer active:scale-[0.98] shrink-0 border border-slate-200 dark:border-slate-800"
                title="Copy ready-to-paste promo message"
              >
                {copiedPromo ? (
                  <>
                    <Check size={16} className="text-emerald-600" />
                    <span>Message Copied!</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} className="text-blue-600 dark:text-blue-400" />
                    <span>Copy Pitch</span>
                  </>
                )}
              </button>
              </div>
            </div>

            {/* Quick Share Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mr-2 flex items-center gap-1">
                <Share2 size={13} /> Share via:
              </span>
              <a
                href={shareLinks.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 bg-slate-50 dark:bg-slate-900/60 hover:bg-[#25D366]/10 hover:text-[#25D366] text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#25D366]/30 transition inline-flex items-center gap-1.5"
              >
                <MessageCircle size={13} />
                <span>WhatsApp</span>
              </a>
              <a
                href={shareLinks.twitter}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 bg-slate-50 dark:bg-slate-900/60 hover:bg-blue-50 hover:text-[#0052FF] text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-200 transition inline-flex items-center gap-1.5"
              >
                <Share2 size={13} />
                <span>X (Twitter)</span>
              </a>
              <a
                href={shareLinks.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 bg-slate-50 dark:bg-slate-900/60 hover:bg-[#0088cc]/10 hover:text-[#0088cc] text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#0088cc]/30 transition inline-flex items-center gap-1.5"
              >
                <Send size={13} />
                <span>Telegram</span>
              </a>
              <a
                href={shareLinks.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 bg-slate-50 dark:bg-slate-900/60 hover:bg-[#0077b5]/10 hover:text-[#0077b5] text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#0077b5]/30 transition inline-flex items-center gap-1.5"
              >
                <Globe size={13} />
                <span>LinkedIn</span>
              </a>
              <a
                href={shareLinks.reddit}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 bg-slate-50 dark:bg-slate-900/60 hover:bg-[#FF4500]/10 hover:text-[#FF4500] text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#FF4500]/30 transition inline-flex items-center gap-1.5"
              >
                <Sparkles size={13} />
                <span>Reddit</span>
              </a>
              <a
                href={shareLinks.email}
                className="px-3.5 py-1.5 bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 transition inline-flex items-center gap-1.5"
              >
                <Mail size={13} />
                <span>Email</span>
              </a>

              <div className="sm:ml-auto flex items-center gap-2 mt-2 sm:mt-0">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Code:</span>
                <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-slate-50 font-mono font-bold text-xs rounded-lg border border-slate-200 dark:border-slate-800">
                  {stats?.referralCode || '...'}
                </span>
                <button
                  onClick={handleCopyCode}
                  title="Copy Code Only"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition cursor-pointer"
                >
                  {copiedCode ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                </button>
              </div>
            </div>

          </div>
          <div className="lg:col-span-4 flex items-center justify-center bg-slate-50/70 dark:bg-[#161A23] rounded-2xl border border-slate-200/70 dark:border-[#1E2330] p-4 overflow-hidden">
            <Image
              src="/illustrations/refer-friends.png"
              alt="Refer friends and earn CodeHost credits"
              width={400}
              height={300}
              className="block dark:hidden w-full max-w-[260px] h-auto object-contain mix-blend-multiply rounded-xl"
            />
            <Image
              src="/illustrations/refer-friends-dark-v2.jpg"
              alt="Refer friends and earn CodeHost credits"
              width={400}
              height={300}
              unoptimized
              className="hidden dark:block w-full max-w-[260px] h-auto object-contain rounded-xl"
            />
          </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Friends Referred</span>
              <div className="p-2 bg-blue-50 dark:bg-blue-950/50 text-[#0052FF] dark:text-blue-400 rounded-xl">
                <Users size={18} />
              </div>
            </div>
            <div>
              <div className="text-3xl font-black text-[#0A0B0F] dark:text-slate-50 tracking-tight">
                {stats?.totalReferred ?? 0}
              </div>
              <p className="text-xs text-slate-400 mt-1 font-medium">Verified signups</p>
            </div>
          </div>

          <div className="bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Credits Earned</span>
              <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
                <Coins size={18} />
              </div>
            </div>
            <div>
              <div className="text-3xl font-black text-[#0A0B0F] dark:text-slate-50 tracking-tight">
                {stats?.totalEarnedCredits ?? 0}
              </div>
              <p className="text-xs text-emerald-600 mt-1 font-medium">Added to wallet balance</p>
            </div>
          </div>

          <div className="bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Reward / Friend</span>
              <div className="p-2 bg-blue-50 dark:bg-blue-950/50 text-[#0052FF] dark:text-blue-400 rounded-xl">
                <Sparkles size={18} />
              </div>
            </div>
            <div>
              <div className="text-3xl font-black text-[#0A0B0F] dark:text-slate-50 tracking-tight">
                +{stats?.rewardPerReferral ?? 50}
              </div>
              <p className="text-xs text-slate-400 mt-1 font-medium">Credited upon verification</p>
            </div>
          </div>

          <div className="bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Friend Bonus</span>
              <div className="p-2 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
                <Gift size={18} />
              </div>
            </div>
            <div>
              <div className="text-3xl font-black text-[#0A0B0F] dark:text-slate-50 tracking-tight">
                +{stats?.bonusForReferee ?? 25}
              </div>
              <p className="text-xs text-slate-400 mt-1 font-medium">Credits for your friend</p>
            </div>
          </div>
        </div>

        {/* 3 Step Visual Explainer */}
        <div className="bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs">
          <h2 className="text-lg font-bold text-[#0A0B0F] dark:text-slate-50 mb-6">How the Referral Program Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            <div className="flex flex-col space-y-2 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80">
              <div className="w-8 h-8 rounded-lg bg-[#0052FF] text-white flex items-center justify-center font-black text-sm">
                1
              </div>
              <h3 className="font-bold text-sm text-[#0A0B0F] dark:text-slate-50 pt-1">Send Your Invite</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Copy your referral link or share via WhatsApp, Twitter, or LinkedIn with classmates, teammates, and hackathon groups.
              </p>
            </div>

            <div className="flex flex-col space-y-2 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80">
              <div className="w-8 h-8 rounded-lg bg-[#0052FF] text-white flex items-center justify-center font-black text-sm">
                2
              </div>
              <h3 className="font-bold text-sm text-[#0A0B0F] dark:text-slate-50 pt-1">They Get {stats?.bonusForReferee ?? 25} Credits</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                When your friend signs up and verifies their email (or joins via Google/GitHub), {stats?.bonusForReferee ?? 25} free credits unlock in their wallet.
              </p>
            </div>

            <div className="flex flex-col space-y-2 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-sm">
                3
              </div>
              <h3 className="font-bold text-sm text-[#0A0B0F] dark:text-slate-50 pt-1">You Earn {stats?.rewardPerReferral ?? 50} Credits</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                You automatically receive {stats?.rewardPerReferral ?? 50} credits in your wallet upon their verification—ready for projects or Pro upgrades.
              </p>
            </div>
          </div>
        </div>

        {/* Referrals History Table */}
        <div className="bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#0A0B0F] dark:text-slate-50">Referral Activity</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">History of users who registered using your referral link</p>
            </div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-3 py-1 rounded-full whitespace-nowrap shrink-0">
              {stats?.totalReferred ?? stats?.recentReferrals?.length ?? 0} total
            </span>
          </div>

          {!stats?.recentReferrals || stats.recentReferrals.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-14 h-14 bg-blue-50 dark:bg-blue-950/50 text-[#0052FF] dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <Gift size={28} />
              </div>
              <h3 className="text-sm font-bold text-[#0A0B0F] dark:text-slate-50">No referrals yet</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-5">
                Share your unique link with fellow developers to earn {stats?.rewardPerReferral ?? 50} credits for every friend who signs up and verifies their email!
              </p>
              <button
                onClick={handleCopyLink}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#0052FF] hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
              >
                <Copy size={14} />
                <span>Copy Your Referral Link</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/80">
                  <tr>
                    <th className="px-6 py-3.5">User</th>
                    <th className="px-6 py-3.5">Date Joined</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Credits Earned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.recentReferrals.map((ref) => (
                    <tr key={ref.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-200">
                          {ref.refereeAvatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={ref.refereeAvatarUrl}
                              alt={ref.refereeUsername}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            ref.refereeUsername.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-slate-50 text-xs">
                            @{ref.refereeUsername}
                          </div>
                          {ref.refereeName && (
                            <div className="text-[11px] text-slate-400">{ref.refereeName}</div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                        {new Date(ref.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-4">
                        {ref.status === 'pending' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/70">
                            Pending Verification
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/70">
                            <CheckCircle2 size={12} />
                            Completed
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-black text-emerald-600 text-sm">
                          +{ref.rewardCredits} Credits
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PanelLayout>
  );
}
