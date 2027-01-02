"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { fetchApi, getErrorMessage, getErrorStatus, clearClientAuth } from '@/lib/api';
import PanelLayout from '@/components/PanelLayout';
import { setDashboardTheme, useDashboardTheme, useIsMounted, useSystemColorScheme, type DashboardTheme } from '@/lib/client-hooks';
import { 
  User, 
  Mail, 
  Server, 
  Shield, 
  Key, 
  Github, 
  Award,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  Calendar,
  Eye,
  EyeOff,
  AlertCircle,
  Monitor,
  Moon,
  Sun,
  X
} from 'lucide-react';
import UserAvatar, { GoogleIcon } from '@/components/UserAvatar';
import McpSetupCard from '@/components/McpSetupCard';

interface ProfileUser {
  id: string;
  email: string;
  username: string;
  name?: string | null;
  avatarUrl?: string | null;
  provider?: string | null;
  role: string;
  tier?: string;
  serverLimit?: number;
  emailVerified?: boolean;
  createdAt?: string;
}

interface CertificateSummary {
  id: string;
  certNumber?: string;
  certUrl?: string;
  issuedAt?: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const themePref = useDashboardTheme();
  const systemScheme = useSystemColorScheme();
  const mounted = useIsMounted();
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [certStatus, setCertStatus] = useState<{
    claimed: boolean;
    eligible: boolean;
    certificate: CertificateSummary | null;
    qualifyingProject?: string | null;
  } | null>(null);
  const [claimingCert, setClaimingCert] = useState(false);
  const [certError, setCertError] = useState<string | null>(null);
  const [copiedCertLink, setCopiedCertLink] = useState(false);
  const [resendingVerify, setResendingVerify] = useState(false);
  const [verifySent, setVerifySent] = useState(false);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    Promise.all([
      fetchApi('/auth/me'),
      fetchApi('/certificates/my-status').catch(() => null),
    ])
      .then(([authRes, certRes]) => {
        setUser(authRes.user);
        if (certRes) {
          setCertStatus(certRes);
        }
      })
      .catch((err: unknown) => {
        const status = getErrorStatus(err);
        if (status === 401 || status === 403 || status === 404) {
          clearClientAuth();
          router.replace('/login');
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);
    if (newPassword.length < 6) {
      setPasswordMessage({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setPasswordLoading(true);
    try {
      const res = await fetchApi('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (res.accessToken && res.refreshToken) {
        localStorage.setItem('token', res.accessToken);
        localStorage.setItem('refreshToken', res.refreshToken);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMessage({ type: 'success', text: res.message || 'Password updated successfully.' });
    } catch (err: unknown) {
      setPasswordMessage({ type: 'error', text: getErrorMessage(err, 'Failed to change password.') });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleClaimCertificate = async () => {
    setClaimingCert(true);
    setCertError(null);
    try {
      const res = await fetchApi('/certificates/claim', { method: 'POST' });
      if (res.success && res.certificate) {
        setCertStatus({
          claimed: true,
          eligible: true,
          certificate: res.certificate,
        });
        window.open(res.certificate.certUrl || `/certificate/${res.certificate.id}`, '_blank');
      }
    } catch (err: unknown) {
      setCertError(getErrorMessage(err, 'Failed to claim certificate'));
    } finally {
      setClaimingCert(false);
    }
  };

  const handleResendVerify = async () => {
    setResendingVerify(true);
    setCertError(null);
    try {
      await fetchApi('/auth/resend-verification', { method: 'POST' });
      setVerifySent(true);
    } catch (err: unknown) {
      setCertError(getErrorMessage(err, 'Failed to resend verification email.'));
    } finally {
      setResendingVerify(false);
    }
  };

  const handleCopyCertLink = () => {
    if (!certStatus?.certificate) return;
    const url = certStatus.certificate.certUrl || `https://code-host.online/certificate/${certStatus.certificate.id}`;
    navigator.clipboard.writeText(url);
    setCopiedCertLink(true);
    setTimeout(() => setCopiedCertLink(false), 2000);
  };

  if (loading) {
    return (
      <PanelLayout user={user} projectName="Profile">
        <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
          <div className="h-40 bg-white dark:bg-[#11151E] rounded-3xl border border-slate-200 dark:border-[#232A3A]" />
          <div className="h-44 bg-white dark:bg-[#11151E] rounded-3xl border border-slate-200 dark:border-[#232A3A]" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-72 bg-white dark:bg-[#11151E] rounded-3xl border border-slate-200 dark:border-[#232A3A]" />
            <div className="h-72 bg-white dark:bg-[#11151E] rounded-3xl border border-slate-200 dark:border-[#232A3A]" />
          </div>
        </div>
      </PanelLayout>
    );
  }

  const isGoogleConnected = user?.provider === 'google' || user?.avatarUrl?.includes('googleusercontent.com');
  const isGithubConnected = user?.provider === 'github';

  return (
    <PanelLayout user={user} projectName="Profile">
      <div className="max-w-4xl mx-auto space-y-8">
        {certError && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-bold flex items-center justify-between gap-3">
            <span className="flex items-center space-x-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{certError}</span>
            </span>
            <button type="button" onClick={() => setCertError(null)} className="text-rose-400 hover:text-rose-700 cursor-pointer">
              <X size={16} />
            </button>
          </div>
        )}
        
        {/* Profile Header & Avatar */}
        <div className="bg-white dark:bg-[#11151E] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#232A3A] shadow-xs dark:shadow-none flex flex-col md:flex-row items-center md:items-start gap-6 sm:gap-8 relative overflow-hidden">
          {/* Avatar Display Frame */}
          <div className="flex flex-col items-center shrink-0">
            <UserAvatar user={user} size="xl" />
          </div>

          <div className="flex-1 text-center md:text-left space-y-2 w-full">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">{user?.name || user?.username}</h1>
            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">@{user?.username}</p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
              {user?.role === 'ADMIN' && (
                <span className="px-3 py-1 bg-slate-100 dark:bg-[#1C2230] text-slate-700 dark:text-slate-200 text-[10px] font-bold uppercase tracking-widest rounded-full flex items-center">
                  <Shield size={12} className="mr-1.5" />
                  Admin
                </span>
              )}
              {user?.emailVerified ? (
                <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[10px] font-black uppercase tracking-widest rounded-full flex items-center">
                  Email Verified
                </span>
              ) : (
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-[10px] font-black uppercase tracking-widest rounded-full">
                  <span>Email Unverified</span>
                  <button
                    type="button"
                    onClick={handleResendVerify}
                    disabled={resendingVerify || verifySent}
                    className="underline hover:no-underline text-blue-700 dark:text-[#8AB4FF] cursor-pointer disabled:opacity-60"
                  >
                    {verifySent ? 'Sent!' : resendingVerify ? 'Sending...' : 'Resend'}
                  </button>
                </div>
              )}
              {user?.tier && (
                <span className="px-3 py-1 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-bold tracking-wide rounded-full border border-blue-100 dark:border-blue-500/30">
                  {user.tier.charAt(0).toUpperCase() + user.tier.slice(1).toLowerCase()} Tier
                </span>
              )}
              {isGoogleConnected && (
                <span className="px-3 py-1 bg-white dark:bg-[#161B26] border border-slate-200 dark:border-[#2B354B] text-slate-700 dark:text-slate-200 text-[10px] font-black uppercase tracking-widest rounded-full flex items-center gap-1.5 shadow-2xs">
                  <GoogleIcon className="w-3 h-3" />
                  <span>Google Account</span>
                </span>
              )}
              {isGithubConnected && (
                <span className="px-3 py-1 bg-white dark:bg-[#161B26] border border-slate-200 dark:border-[#2B354B] text-slate-700 dark:text-slate-200 text-[10px] font-black uppercase tracking-widest rounded-full flex items-center gap-1.5 shadow-2xs">
                  <Github size={12} />
                  <span>GitHub Account</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Official Student Cloud Deployment Certificate Card */}
        <div className="bg-white dark:bg-[#11151E] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#232A3A] shadow-sm dark:shadow-none relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-100 dark:border-[#1B2230]">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                <Award size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-slate-900 dark:text-slate-100">Student Cloud Deployment Certificate</h2>
                  {certStatus?.claimed && (
                    <span className="px-2.5 py-0.5 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[10px] font-black uppercase tracking-wider rounded-full">
                      Issued &amp; Verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 dark:text-slate-400 font-medium mt-0.5">
                  Official tamper-proof credential for your student developer portfolio &amp; LinkedIn.
                </p>
              </div>
            </div>

            {certStatus?.claimed && certStatus?.certificate?.certNumber && (
              <span className="font-mono text-xs font-black px-3 py-1 bg-slate-100 dark:bg-[#1C2230] text-slate-800 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-[#2B354B] self-start sm:self-auto">
                {certStatus.certificate.certNumber}
              </span>
            )}
          </div>

          <div className="pt-6">
            {certStatus?.claimed ? (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-slate-50 dark:bg-[#161B26] p-5 rounded-2xl border border-slate-200 dark:border-[#232A3A]">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Credential: <span className="text-[#0052FF]">Certified Cloud Deployer</span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Issued to <strong>{user?.name || user?.username}</strong> • Verified on CodeHost Cloud Infrastructure.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleCopyCertLink}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white dark:bg-[#1C2230] hover:bg-slate-100 dark:hover:bg-[#242C3D] text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-[#2B354B] transition cursor-pointer"
                  >
                    {copiedCertLink ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                    <span>{copiedCertLink ? 'Copied Link' : 'Copy Link'}</span>
                  </button>

                  <Link
                    href={`/certificate/${certStatus.certificate?.id || ''}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#0052FF] hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer active:scale-[0.98]"
                  >
                    <span>View Certificate</span>
                    <ExternalLink size={14} />
                  </Link>
                </div>
              </div>
            ) : certStatus?.eligible ? (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-emerald-50/60 dark:bg-emerald-500/15 p-5 rounded-2xl border border-emerald-200 dark:border-emerald-500/30">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                    <Sparkles size={14} className="text-emerald-600" />
                    <span>Certificate Unlocked &amp; Ready to Claim!</span>
                  </div>
                  <p className="text-xs text-emerald-800/80 dark:text-emerald-200/80">
                    You deployed on CodeHost! Claim your official verified certificate with a scannable QR code and add it to your LinkedIn profile.
                  </p>
                </div>

                <button
                  onClick={handleClaimCertificate}
                  disabled={claimingCert}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#0052FF] hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider rounded-xl transition shadow-xs cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <Award size={16} />
                  <span>{claimingCert ? 'Generating...' : 'Claim My Certificate'}</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-slate-50 dark:bg-[#161B26] p-5 rounded-2xl border border-slate-200 dark:border-[#232A3A]">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">How to earn your certificate</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Deploy any project on CodeHost (Node.js, Python, or Docker) to unlock your verified credential with an immutable serial number and QR verification.
                  </p>
                </div>

                <Link
                  href="/dashboard/new"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-[#0052FF] hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shrink-0"
                >
                  <span>Deploy a Project →</span>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Account Details & Authentication */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#11151E] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#232A3A] shadow-xs dark:shadow-none">
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-slate-100 mb-6 flex items-center">
              <User size={16} className="mr-2 text-blue-600 dark:text-[#5B94FF]" />
              Account Details
            </h2>
            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Email Address</label>
                <div className="p-4 bg-slate-50 dark:bg-[#161B26] rounded-2xl border border-slate-100 dark:border-[#232A3A] flex items-center space-x-3">
                  <Mail size={16} className="text-slate-400 shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 dark:text-slate-100 break-all">{user?.email}</span>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Project Limit</label>
                <div className="p-4 bg-slate-50 dark:bg-[#161B26] rounded-2xl border border-slate-100 dark:border-[#232A3A] flex items-center space-x-3">
                  <Server size={16} className="text-slate-400 shrink-0" />
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {user?.serverLimit || 1} {(user?.serverLimit || 1) === 1 ? 'Project' : 'Projects'} Max
                  </span>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Member Since</label>
                <div className="p-4 bg-slate-50 dark:bg-[#161B26] rounded-2xl border border-slate-100 dark:border-[#232A3A] flex items-center space-x-3">
                  <Calendar size={16} className="text-slate-400 shrink-0" />
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#11151E] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#232A3A] shadow-xs dark:shadow-none flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-slate-100 mb-6 flex items-center">
                <Key size={16} className="mr-2 text-blue-600 dark:text-[#5B94FF]" />
                Authentication
              </h2>
              <div className="space-y-4">
                {/* Google Account Card */}
                <div className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
                  isGoogleConnected ? 'bg-slate-50 dark:bg-[#161B26] border-slate-200 dark:border-[#2B354B]' : 'bg-slate-50/50 dark:bg-[#161B26]/60 border-slate-100 dark:border-[#1B2230] opacity-75'
                }`}>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white dark:bg-[#1C2230] rounded-xl flex items-center justify-center border border-slate-200 dark:border-[#2B354B] shadow-xs dark:shadow-none shrink-0">
                      <GoogleIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 block">Google Account</span>
                      <span className="text-xs font-medium text-slate-500">
                        {isGoogleConnected ? 'Connected sign-in method' : 'Not linked'}
                      </span>
                    </div>
                  </div>
                  {isGoogleConnected && (
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50"></span>
                  )}
                </div>

                {/* GitHub Account Card */}
                <div className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
                  isGithubConnected ? 'bg-slate-50 dark:bg-[#161B26] border-slate-200 dark:border-[#2B354B]' : 'bg-slate-50/50 dark:bg-[#161B26]/60 border-slate-100 dark:border-[#1B2230] opacity-75'
                }`}>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white dark:bg-[#1C2230] rounded-xl flex items-center justify-center border border-slate-200 dark:border-[#2B354B] shadow-xs dark:shadow-none shrink-0">
                      <Github size={20} className="text-slate-900 dark:text-slate-100" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 block">GitHub Account</span>
                      <span className="text-xs font-medium text-slate-500">
                        {isGithubConnected ? 'Connected sign-in method' : 'Not linked'}
                      </span>
                    </div>
                  </div>
                  {isGithubConnected && (
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50"></span>
                  )}
                </div>
              </div>
            </div>

            {showPasswordModal ? (
              <form onSubmit={handleChangePassword} className="mt-6 space-y-3 pt-5 border-t border-slate-100 dark:border-[#1B2230]">
                {passwordMessage && (
                  <div
                    className={`p-3 rounded-xl text-xs font-bold border ${
                      passwordMessage.type === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                        : 'bg-red-50 dark:bg-rose-500/15 text-red-600 dark:text-rose-300 border-red-200 dark:border-rose-500/30'
                    }`}
                  >
                    {passwordMessage.text}
                  </div>
                )}
                {!user?.provider && (
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Current Password</label>
                    <div className="relative">
                      <input
                        type={showCurrentPw ? 'text' : 'password'}
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full px-3.5 py-2.5 pr-10 bg-slate-50 dark:bg-[#161B26] border border-slate-200 dark:border-[#2B354B] rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPw((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                      >
                        {showCurrentPw ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>
                )}
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">New Password</label>
                  <div className="relative">
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full px-3.5 py-2.5 pr-10 bg-slate-50 dark:bg-[#161B26] border border-slate-200 dark:border-[#2B354B] rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                    >
                      {showNewPw ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full px-3.5 py-2.5 pr-10 bg-slate-50 dark:bg-[#161B26] border border-slate-200 dark:border-[#2B354B] rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showConfirmPw ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasswordModal(false);
                      setPasswordMessage(null);
                    }}
                    className="flex-1 py-2.5 bg-slate-100 dark:bg-[#1C2230] hover:bg-slate-200 dark:hover:bg-[#242C3D] text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={passwordLoading}
                    className="flex-1 py-2.5 px-3 bg-[#0052FF] hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    {passwordLoading ? 'Saving...' : 'Save Password'}
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPasswordMessage(null);
                  setShowPasswordModal(true);
                }}
                className="mt-8 w-full py-3.5 bg-white dark:bg-[#161B26] border border-slate-200 dark:border-[#2B354B] hover:bg-slate-50 dark:hover:bg-[#1C2230] text-slate-900 dark:text-slate-100 rounded-2xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-2xs"
              >
                {user?.provider ? 'Set / Change Password' : 'Change Password'}
              </button>
            )}
          </div>
        </div>

        {/* Dashboard Appearance (3-state: System / Light / Dark) */}
        <div className="bg-white dark:bg-[#11151E] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#232A3A] shadow-xs dark:shadow-none">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-slate-100 dark:text-slate-100">
                Appearance
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 dark:text-slate-400 mt-1">
                Applies only to your CodeHost dashboard. Public pages remain in light mode.
              </p>
            </div>
            <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-[#1C2230] border border-slate-200/80 dark:border-[#2B354B] px-2.5 py-1 rounded-lg self-start sm:self-auto whitespace-nowrap">
              Active: {mounted ? (themePref === 'system' ? `System (${systemScheme})` : themePref.charAt(0).toUpperCase() + themePref.slice(1)) : 'System'}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Dashboard theme preference"
            className="grid grid-cols-1 sm:grid-cols-3 gap-3"
          >
            {([
              {
                id: 'system' as DashboardTheme,
                label: 'System',
                subtitle: mounted ? `Currently ${systemScheme}` : 'Matches device setting',
                icon: Monitor,
              },
              {
                id: 'light' as DashboardTheme,
                label: 'Light',
                subtitle: 'Classic crisp light UI',
                icon: Sun,
              },
              {
                id: 'dark' as DashboardTheme,
                label: 'Dark',
                subtitle: 'Obsidian Slate palette',
                icon: Moon,
              },
            ]).map((opt) => {
              const active = mounted && themePref === opt.id;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={(e) => setDashboardTheme(opt.id, { x: e.clientX, y: e.clientY })}
                  className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center space-x-3.5 ${
                    active
                      ? 'border-[#0052FF] dark:border-[#3B82F6] bg-blue-50/50 dark:bg-blue-500/15'
                      : 'border-slate-200/80 dark:border-[#232A3A] bg-slate-50/50 dark:bg-[#161B26] hover:border-slate-300 dark:hover:border-[#33405A]'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-[#0052FF] border-[#0052FF] text-white'
                        : 'bg-white dark:bg-[#1C2230] border-slate-200 dark:border-[#2B354B] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 dark:text-slate-100">{opt.label}</span>
                      {active && <Check size={14} className="text-[#0052FF] dark:text-[#5B94FF] shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {opt.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* AI Coding Agent & MCP Setup */}
        <McpSetupCard />

      </div>
    </PanelLayout>
  );
}
