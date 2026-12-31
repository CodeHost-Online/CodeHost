"use client";

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { fetchApi, getErrorMessage, getErrorStatus, clearClientAuth } from '@/lib/api';
import { isBetaMode, simulateBetaPayment } from '@/lib/beta-mock';
import {
  loadRazorpayScript,
  type RazorpayFailureResponse,
  type RazorpaySuccessResponse,
  type RazorpayWindow,
} from '@/lib/razorpay';
import PanelLayout from '@/components/PanelLayout';
import { 
  CreditCard, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownRight, 
  Loader2, 
  Zap, 
  Package, 
  Sliders, 
  Flame,
  ShieldCheck,
  Clock,
  Sparkles,
  FileText,
  CheckCircle2,
  AlertCircle,
  ChevronRight
} from 'lucide-react';

interface WalletData {
  id: string;
  balance: number;
}

interface Transaction {
  id: string;
  amount: number;
  type: string;
  description: string | null;
  createdAt: string;
}

interface CreditPackage {
  credits: number;
  priceUsd: number;
  priceInr?: number;
  label: string;
  savings: string | null;
}

function BillingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCredits = searchParams?.get('credits');
  const isHackathonParam = searchParams?.get('hackathon') === 'true';

  const [user, setUser] = useState<{ email: string; username: string; name?: string | null; role: string } | null>(null);
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState<number | string>(() => {
    const parsed = initialCredits ? parseInt(initialCredits, 10) : NaN;
    return !isNaN(parsed) && parsed >= 10 ? parsed : 100;
  });
  const [razorpayKeyId, setRazorpayKeyId] = useState<string>('');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState<string | null>(null);
  const [selectedTxFilter, setSelectedTxFilter] = useState<'all' | 'purchase' | 'tier_charge' | 'other'>('all');

  const parsedInitialCredits = initialCredits ? parseInt(initialCredits, 10) : NaN;
  const validInitialCredits = !isNaN(parsedInitialCredits) && parsedInitialCredits >= 10 ? parsedInitialCredits : null;

  const parsedCustomCredits = typeof customAmount === 'string' ? parseInt(customAmount, 10) : customAmount;
  const customPriceInr = (!isNaN(parsedCustomCredits) && parsedCustomCredits > 0) ? Math.round(parsedCustomCredits * 1.60) : 0;
  const customPriceUsd = (!isNaN(parsedCustomCredits) && parsedCustomCredits > 0) ? (parsedCustomCredits * 0.02).toFixed(2) : '0.00';

  useEffect(() => {
    void loadRazorpayScript();
  }, []);

  useEffect(() => {
    Promise.all([
      fetchApi('/auth/me'),
      fetchApi('/billing/wallet'),
      fetchApi('/billing/transactions'),
      fetchApi('/billing/tiers'),
    ])
      .then(([authRes, walletRes, txRes, tierRes]) => {
        setUser(authRes.user);
        setWallet(walletRes.wallet);
        setTransactions(txRes.transactions || []);
        setPackages(tierRes.creditPackages || []);
        if (tierRes.razorpayKeyId) {
          setRazorpayKeyId(tierRes.razorpayKeyId);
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

  const handlePurchaseHackathon = async () => {
    setPaymentError(null);
    setPaymentSuccess(null);
    setPurchasing(-1);

    if (isBetaMode()) {
      try {
        simulateBetaPayment({ planType: 'hackathon' });
        setPaymentSuccess('Beta Test: Weekend Hackathon Pass activated! Pro features unlocked for 72 hours (+100 bonus credits).');
        const [walletRes, txRes] = await Promise.all([
          fetchApi('/billing/wallet'),
          fetchApi('/billing/transactions'),
        ]);
        setWallet(walletRes.wallet);
        setTransactions(txRes.transactions || []);
      } catch (err: unknown) {
        setPaymentError(getErrorMessage(err, 'Failed to simulate beta payment'));
      } finally {
        setPurchasing(null);
      }
      return;
    }

    try {
      const isScriptLoaded = await loadRazorpayScript();
      const RazorpayCtor = (window as RazorpayWindow).Razorpay;
      if (!isScriptLoaded || !RazorpayCtor) {
        throw new Error('Failed to load secure payment gateway. Please check your internet connection.');
      }

      const orderData = await fetchApi('/billing/razorpay/create-order', {
        method: 'POST',
        body: JSON.stringify({ planType: 'hackathon', currency: 'INR' }),
      });

      const key = orderData.key_id || orderData.keyId || razorpayKeyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

      const options = {
        key,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'CodeHost',
        description: 'Weekend Hackathon Pass (72h Pro Access)',
        order_id: orderData.order_id || orderData.orderId,
        prefill: {
          name: user?.name || user?.username || '',
          email: user?.email || '',
        },
        theme: {
          color: '#0052FF',
        },
        modal: {
          ondismiss: function () {
            setPurchasing(null);
          },
        },
        handler: async function (response: RazorpaySuccessResponse) {
          try {
            const verifyRes = await fetchApi('/billing/razorpay/verify', {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                planType: 'hackathon',
              }),
            });

            if (verifyRes.success) {
              setPaymentSuccess('Weekend Hackathon Pass activated! Pro features unlocked for 72 hours.');
              const [walletRes, txRes] = await Promise.all([
                fetchApi('/billing/wallet'),
                fetchApi('/billing/transactions'),
              ]);
              setWallet(walletRes.wallet);
              setTransactions(txRes.transactions || []);
            } else {
              setPaymentError(verifyRes.error || 'Payment verification failed');
            }
          } catch (verifyErr: unknown) {
            setPaymentError(getErrorMessage(verifyErr, 'Payment verification failed'));
          } finally {
            setPurchasing(null);
          }
        },
      };

      const rzp = new RazorpayCtor(options);
      rzp.on('payment.failed', function (response: RazorpayFailureResponse) {
        setPaymentError(`Payment failed: ${response.error?.description || 'Transaction declined'}`);
        setPurchasing(null);
      });
      rzp.open();
    } catch (err: unknown) {
      setPaymentError(getErrorMessage(err, 'Failed to initiate payment'));
      setPurchasing(null);
    }
  };

  const handlePurchase = async (creditsToBuy: number, label?: string) => {
    if (!creditsToBuy || isNaN(creditsToBuy) || creditsToBuy < 10) {
      setPaymentError('Minimum purchase is 10 credits');
      return;
    }

    setPaymentError(null);
    setPaymentSuccess(null);
    setPurchasing(creditsToBuy);

    if (isBetaMode()) {
      try {
        simulateBetaPayment({ credits: creditsToBuy, label: label || `${creditsToBuy} Credits (Beta Test)` });
        setPaymentSuccess(`Beta Test: Payment simulated! ${creditsToBuy} credits added to your wallet.`);
        const [walletRes, txRes] = await Promise.all([
          fetchApi('/billing/wallet'),
          fetchApi('/billing/transactions'),
        ]);
        setWallet(walletRes.wallet);
        setTransactions(txRes.transactions || []);
      } catch (err: unknown) {
        setPaymentError(getErrorMessage(err, 'Failed to simulate beta payment'));
      } finally {
        setPurchasing(null);
      }
      return;
    }

    try {
      const isScriptLoaded = await loadRazorpayScript();
      const RazorpayCtor = (window as RazorpayWindow).Razorpay;
      if (!isScriptLoaded || !RazorpayCtor) {
        throw new Error('Failed to load secure payment gateway. Please check your internet connection.');
      }

      // Step 1: Create order on backend
      const orderData = await fetchApi('/billing/razorpay/create-order', {
        method: 'POST',
        body: JSON.stringify({ credits: creditsToBuy, currency: 'INR' }),
      });

      const key = orderData.key_id || orderData.keyId || razorpayKeyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

      // Step 2: Open checkout modal
      const options = {
        key,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'CodeHost',
        description: label || `${creditsToBuy} Credits`,
        order_id: orderData.order_id || orderData.orderId,
        prefill: {
          name: user?.name || user?.username || '',
          email: user?.email || '',
        },
        theme: {
          color: '#0052FF',
        },
        modal: {
          ondismiss: function () {
            setPurchasing(null);
          },
        },
        handler: async function (response: RazorpaySuccessResponse) {
          // Step 3: Verify payment signature on backend
          try {
            const verifyRes = await fetchApi('/billing/razorpay/verify', {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                credits: creditsToBuy,
              }),
            });

            if (verifyRes.success) {
              setPaymentSuccess(`Payment successful! ${creditsToBuy} credits have been added to your wallet.`);
              // Refresh wallet & transactions
              const [walletRes, txRes] = await Promise.all([
                fetchApi('/billing/wallet'),
                fetchApi('/billing/transactions'),
              ]);
              setWallet(walletRes.wallet);
              setTransactions(txRes.transactions || []);
            } else {
              setPaymentError(verifyRes.error || 'Payment verification failed');
            }
          } catch (verifyErr: unknown) {
            setPaymentError(getErrorMessage(verifyErr, 'Payment verification failed'));
          } finally {
            setPurchasing(null);
          }
        },
      };

      const rzp = new RazorpayCtor(options);
      rzp.on('payment.failed', function (response: RazorpayFailureResponse) {
        setPaymentError(`Payment failed: ${response.error?.description || 'Transaction declined'}`);
        setPurchasing(null);
      });
      rzp.open();
    } catch (err: unknown) {
      setPaymentError(getErrorMessage(err, 'Failed to initiate payment'));
      setPurchasing(null);
    }
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (selectedTxFilter === 'all') return true;
    if (selectedTxFilter === 'purchase') return tx.type === 'purchase' || tx.type === 'admin_grant';
    if (selectedTxFilter === 'tier_charge') return tx.type === 'tier_charge' || tx.type === 'compute_usage';
    if (selectedTxFilter === 'other') return tx.type !== 'purchase' && tx.type !== 'admin_grant' && tx.type !== 'tier_charge' && tx.type !== 'compute_usage';
    return true;
  });

  const walletBalance = wallet?.balance || 0;
  const inrEquivalent = Math.round(walletBalance * 1.60);
  const usdEquivalent = (walletBalance * 0.02).toFixed(2);

  if (loading) {
    return (
      <PanelLayout user={user} projectName="Billing">
        <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-pulse">
          <div className="space-y-2">
            <div className="h-7 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg" />
            <div className="h-4 w-72 bg-slate-100 dark:bg-slate-800/80 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-64 bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800" />
            <div className="h-64 bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800" />
          </div>
          <div className="h-44 bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800" />
        </div>
      </PanelLayout>
    );
  }

  const basicMonthsEstimate = Math.floor(walletBalance / 50);

  return (
    <PanelLayout
      user={user}
      projectName="Billing"
      walletBalance={wallet?.balance}
      onBalanceUpdate={(newBal) => setWallet((prev) => (prev ? { ...prev, balance: newBal } : { id: '', balance: newBal }))}
    >
      <div className="max-w-6xl mx-auto space-y-8 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 tracking-tight">Billing &amp; Credits</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mt-1">
              Prepaid credits with zero surprise bills &middot; 1 credit = ₹1.60 ($0.02).
            </p>
          </div>
        </div>
        
        {/* Toast Alerts */}
        {paymentSuccess && (
          <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 px-6 py-4 rounded-2xl flex items-center justify-between text-xs sm:text-sm font-bold shadow-sm animate-fadeIn">
            <div className="flex items-center space-x-2.5">
              <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
              <span>{paymentSuccess}</span>
            </div>
            <button onClick={() => setPaymentSuccess(null)} className="text-emerald-600 hover:text-emerald-900 ml-4 font-black text-sm cursor-pointer">✕</button>
          </div>
        )}
        {paymentError && (
          <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-rose-800 px-6 py-4 rounded-2xl flex items-center justify-between text-xs sm:text-sm font-bold shadow-sm animate-fadeIn">
            <div className="flex items-center space-x-2.5">
              <AlertCircle size={18} className="text-rose-600 shrink-0" />
              <span>{paymentError}</span>
            </div>
            <button onClick={() => setPaymentError(null)} className="text-rose-600 hover:text-rose-900 ml-4 font-black text-sm cursor-pointer">✕</button>
          </div>
        )}

        {/* Preselected Credits Banner (from external query link) */}
        {validInitialCredits !== null && (
          <div className="bg-[#EEF4FF] border-2 border-[#C2D6FF] text-slate-900 dark:text-slate-50 p-6 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-100/80 px-2.5 py-1 rounded-full">
                Pre-Configured Plan
              </span>
              <p className="text-base font-black text-slate-900 dark:text-slate-50 mt-2">
                {validInitialCredits === 50 ? 'Starter Tier' : validInitialCredits === 150 ? 'Pro Tier' : validInitialCredits === 400 ? 'Team Tier' : 'Custom Top-Up'} ({validInitialCredits} Credits &middot; ₹{Math.round(validInitialCredits * 1.60)})
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Instant activation via UPI, Cards, or NetBanking.</p>
            </div>
            <button
              onClick={() => handlePurchase(validInitialCredits, `Top-Up (${validInitialCredits} Credits)`)}
              disabled={purchasing !== null}
              className="px-6 py-3.5 bg-[#0052FF] hover:bg-blue-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-sm disabled:opacity-50 flex items-center justify-center space-x-2 shrink-0 cursor-pointer active:scale-95"
            >
              {purchasing === validInitialCredits ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  <span>Checkout Now</span>
                  <ArrowUpRight size={14} />
                </>
              )}
            </button>
          </div>
        )}

        {/* HERO COMMAND CENTER: WALLET + RUNWAY METRICS (Clean White Aesthetic) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Wallet Clean White Card (2 Cols) */}
          <div className="lg:col-span-2 bg-white dark:bg-[#11131A] rounded-3xl p-7 sm:p-8 text-slate-900 dark:text-slate-50 shadow-xs border border-slate-200/90 dark:border-slate-800 relative overflow-hidden flex flex-col justify-between">
            {/* Soft top-right blue accent tint */}
            <div className="absolute -top-16 -right-16 w-64 h-64 bg-blue-50 dark:bg-blue-950/50 rounded-full blur-2xl pointer-events-none" />

            {/* Card Header */}
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900/60 flex items-center justify-center text-[#0052FF] dark:text-blue-400">
                  <Wallet size={19} />
                </div>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-slate-50">Compute Credits Wallet</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Prepaid balance &middot; Credits never expire</p>
                </div>
              </div>
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold whitespace-nowrap shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Live Balance</span>
              </div>
            </div>

            {/* Big Balance Number */}
            <div className="my-6 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="flex items-baseline space-x-2.5">
                  <span className="text-5xl sm:text-6xl font-black tracking-tight text-slate-900 dark:text-slate-50 font-mono tabular-nums">
                    {walletBalance.toLocaleString()}
                  </span>
                  <span className="text-[#0052FF] dark:text-blue-400 font-black text-sm uppercase tracking-wider">Credits</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-slate-600 dark:text-slate-300 font-semibold">
                  <span className="bg-slate-50 dark:bg-slate-900/60 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200">
                    &asymp; ₹{inrEquivalent.toLocaleString()} INR
                  </span>
                  <span className="bg-slate-50 dark:bg-slate-900/60 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200">
                    &asymp; ${usdEquivalent} USD
                  </span>
                  {basicMonthsEstimate >= 1 && (
                    <span className="bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 rounded-lg border border-blue-100 dark:border-blue-900/60 text-blue-700 dark:text-blue-400">
                      ~{basicMonthsEstimate} mo on Basic tier
                    </span>
                  )}
                </div>
              </div>

              <a
                href="#top-up-packages"
                className="inline-flex items-center justify-center space-x-2 px-5 py-3 rounded-2xl bg-[#0052FF] hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider shadow-xs transition-all shrink-0"
              >
                <CreditCard size={14} />
                <span>Top Up Credits</span>
              </a>
            </div>

            {/* Card Bottom Features Bar */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs relative z-10">
              <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-300">
                <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                <span className="text-[11px] font-medium">Zero-Overage Guarantee: Paid containers pause cleanly if balance hits 0</span>
              </div>
              <a
                href="#top-up-packages"
                className="inline-flex items-center space-x-1 text-xs font-bold text-[#0052FF] dark:text-blue-400 hover:text-blue-700 transition-colors"
              >
                <span>View Packs</span>
                <ChevronRight size={14} />
              </a>
            </div>
          </div>

          {/* Side Mini Metric Cards (1 Col) */}
          <div className="space-y-4 flex flex-col justify-between">
            {/* Scale-to-Zero Savings Card */}
            <div className="bg-white dark:bg-[#11131A] rounded-3xl p-6 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between flex-1">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Plan Burn Rates</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 font-bold text-[10px] border border-emerald-100 whitespace-nowrap">
                  7-Day Free Cycle
                </span>
              </div>
              <div>
                <div className="text-xl font-black text-slate-900 dark:text-slate-50">
                  <span>Free ₹0 · Paid from 50 cr/mo</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Basic 50 cr/mo · Pro 150 cr/mo · Business 400 cr/mo. Free projects renew weekly via email in 1 click; paid plans run 24/7.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center text-[11px] text-emerald-600 font-bold space-x-1">
                <CheckCircle2 size={13} />
                <span>Permanent Free Tier Protected</span>
              </div>
            </div>

            {/* Security & Payment Badges Card */}
            <div className="bg-slate-50 dark:bg-slate-900/60 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex flex-col justify-between">
              <div className="flex items-center space-x-2 text-slate-900 dark:text-slate-50 font-bold text-xs mb-2">
                <ShieldCheck size={16} className="text-blue-600 dark:text-blue-400" />
                <span>Instant Verified Payments</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Protected by 256-bit encryption. UPI (GPay, PhonePe, Paytm), Cards, and NetBanking supported via Razorpay.
              </p>
              <div className="mt-3 flex items-center space-x-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <span>Instant Activation</span>
                <span>&bull;</span>
                <span>Payment Receipts</span>
              </div>
            </div>

          </div>
        </div>

        {/* WEEKEND HACKATHON PASS SPECIAL CARD */}
        <div className={`rounded-3xl p-7 sm:p-8 bg-white dark:bg-[#11131A] transition-all text-slate-900 dark:text-slate-50 ${isHackathonParam ? 'border-2 border-blue-600 ring-4 ring-blue-500/10 shadow-md' : 'border border-slate-200 dark:border-slate-800 shadow-sm'}`}>
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-400 text-[10px] font-black uppercase tracking-widest">
                <Flame size={13} className="text-amber-500" />
                <span>High-Velocity Hackathon Pass</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50">Weekend Hackathon Pass &mdash; ₹49 for 72 Hours</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                Building at a hackathon this weekend? Unlock instant Pro compute: 2 vCPUs, 512MB RAM, up to 5 projects, +50 bonus credits, and free SSL subdomains with zero recurring commitment.
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 dark:text-slate-200 pt-1">
                <span className="flex items-center space-x-1"><CheckCircle2 size={13} className="text-emerald-600" /><span>2 vCPUs Turbo</span></span>
                <span className="flex items-center space-x-1"><CheckCircle2 size={13} className="text-emerald-600" /><span>512MB RAM &amp; Up to 5 Projects</span></span>
                <span className="flex items-center space-x-1"><CheckCircle2 size={13} className="text-emerald-600" /><span>+50 Bonus Credits Included</span></span>
                <span className="flex items-center space-x-1"><CheckCircle2 size={13} className="text-emerald-600" /><span>Expires Cleanly (₹0 Surprise)</span></span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between w-full lg:w-auto gap-3 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-200 dark:border-slate-800">
              <div className="text-left lg:text-right">
                <div className="flex items-baseline gap-1 whitespace-nowrap">
                  <span className="text-4xl font-black text-slate-900 dark:text-slate-50 font-mono">₹49</span>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase whitespace-nowrap">/ 72h</span>
                </div>
                <span className="block text-[10px] font-bold text-amber-600 uppercase tracking-wider whitespace-nowrap">One-time payment</span>
              </div>
              <button
                onClick={handlePurchaseHackathon}
                disabled={purchasing !== null}
                className="px-6 py-3.5 bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-colors disabled:opacity-50 flex items-center justify-center space-x-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                {purchasing === -1 ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    <span>Activate ₹49 Pass</span>
                    <ArrowUpRight size={14} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* TOP-UP CREDIT PACKAGES */}
        <div id="top-up-packages" className="space-y-6 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight flex items-center">
                <Package size={20} className="mr-2 text-blue-600 dark:text-blue-400" />
                <span>Credit Top-Up Packages</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Select a curated package or customize your exact credit amount.</p>
            </div>
            <div className="text-xs font-bold text-slate-400">
              <span>Standard Rate: ₹1.60 / Credit</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
            {packages.map((pkg, idx) => {
              const has100 = packages.some((p) => p.credits === 100);
              const isPopular = has100 ? pkg.credits === 100 : idx === 1;
              return (
                <div
                  key={pkg.credits}
                  className={`bg-white dark:bg-[#11131A] rounded-3xl p-6 sm:p-7 shadow-xs transition-all flex flex-col justify-between relative group ${
                    isPopular 
                      ? 'border-2 border-blue-600 shadow-lg shadow-blue-500/10 ring-4 ring-blue-500/10' 
                      : 'border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md'
                  }`}
                >
                  {isPopular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-md flex items-center space-x-1 whitespace-nowrap">
                      <Sparkles size={11} />
                      <span>Most Popular</span>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                        {pkg.credits === 50
                          ? 'Starter Pack'
                          : pkg.credits === 100
                            ? 'Developer Pack'
                            : pkg.credits === 300
                              ? 'Team Pack'
                              : pkg.credits === 600
                                ? 'Pro Scale Pack'
                                : pkg.label || 'Compute Pack'}
                      </span>
                      <Zap size={18} className={isPopular ? "text-amber-500" : "text-slate-400"} />
                    </div>

                    <div className="flex items-baseline space-x-1.5 mb-2">
                      <span className="text-4xl font-black text-slate-900 dark:text-slate-50 font-mono">{pkg.credits}</span>
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Credits</span>
                    </div>

                    <div className="flex items-baseline space-x-2 mb-3">
                      <span className="text-2xl font-black text-slate-900 dark:text-slate-50 font-mono">
                        {pkg.priceInr ? `₹${pkg.priceInr}` : `$${pkg.priceUsd.toFixed(2)}`}
                      </span>
                      {pkg.priceInr && (
                        <span className="text-xs font-bold text-slate-400">
                          (${pkg.priceUsd.toFixed(2)})
                        </span>
                      )}
                    </div>

                    <div className="h-6 mb-4">
                      {pkg.savings ? (
                        <span className="inline-block px-2.5 py-0.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/60 text-[10px] font-black uppercase tracking-wider rounded-full">
                          {pkg.savings}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">Standard ₹1.60/cr rate</span>
                      )}
                    </div>

                    <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400 mb-6 border-t border-slate-100 dark:border-slate-800/80 pt-3">
                      <li className="flex items-center space-x-1.5">
                        <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                        <span>Instant balance credit</span>
                      </li>
                      <li className="flex items-center space-x-1.5">
                        <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                        <span>Never expires</span>
                      </li>
                    </ul>
                  </div>

                  <button
                    onClick={() => handlePurchase(pkg.credits, `${pkg.label || 'Credit Pack'} (${pkg.credits} Credits)`)}
                    disabled={purchasing !== null}
                    className={`w-full py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center space-x-2 cursor-pointer active:scale-95 ${
                      isPopular
                        ? 'bg-[#0052FF] hover:bg-blue-700 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-900 dark:hover:bg-slate-700 hover:text-white text-slate-900 dark:text-slate-100'
                    } disabled:opacity-50`}
                  >
                    {purchasing === pkg.credits ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <>
                        <CreditCard size={14} />
                        <span>Buy {pkg.credits} Credits</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* CUSTOM AMOUNT TOP-UP CARD (ENHANCED SLIDER & CALCULATOR) */}
          <div className="bg-[#F8F9FB] dark:bg-[#0A0B0F] rounded-3xl border border-[#E3E7EF] dark:border-slate-800 p-7 sm:p-8 shadow-sm">
            <div className="max-w-3xl">
              <div className="flex items-center space-x-2 text-blue-600 dark:text-blue-400 text-xs font-black uppercase tracking-wider mb-2">
                <Sliders size={16} />
                <span>Custom Micro-Top-Up</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50">Need a Specific Amount?</h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-1">
                Enter any amount from 10 credits upwards. Pay only for what your containers use.
              </p>

              {/* Slider & Quick Chips */}
              <div className="mt-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-400 mr-2">Quick Presets:</span>
                  {[50, 100, 150, 200].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCustomAmount(preset)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        parsedCustomCredits === preset
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-white dark:bg-[#11131A] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                      }`}
                    >
                      +{preset} cr
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <input
                    type="range"
                    min={10}
                    max={500}
                    step={10}
                    value={Math.min(500, Math.max(10, isNaN(parsedCustomCredits) ? 10 : parsedCustomCredits))}
                    onChange={(e) => setCustomAmount(parseInt(e.target.value, 10))}
                    aria-label="Credit amount slider"
                    className="w-full accent-[#0052FF] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span>10 cr</span>
                    <span>250 cr</span>
                    <span>500+ cr</span>
                  </div>
                </div>

                {!isNaN(parsedCustomCredits) && parsedCustomCredits >= 250 && (
                  <div className="rounded-2xl border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/50 px-4 py-3 text-xs text-blue-900 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>Better value available:</strong>{' '}
                      {parsedCustomCredits >= 450
                        ? 'The Pro Scale pack gives 600 credits for ₹720 (25% off).'
                        : 'The Team pack gives 300 credits for ₹400 (17% off) — same or lower cost than custom.'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        parsedCustomCredits >= 450
                          ? handlePurchase(600, 'Pro Scale (600 Credits)')
                          : handlePurchase(300, 'Team (300 Credits)')
                      }
                      disabled={purchasing !== null}
                      className="px-3 py-1.5 rounded-xl bg-[#0052FF] hover:bg-blue-700 text-white font-bold text-[11px] whitespace-nowrap cursor-pointer"
                    >
                      {parsedCustomCredits >= 450 ? 'Buy 600 cr (₹720)' : 'Buy 300 cr (₹400)'}
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <div className="relative w-full sm:w-52 shrink-0">
                    <input
                      type="number"
                      min="10"
                      step="10"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      placeholder="Credits"
                      className="w-full pl-4 pr-20 py-3 bg-white dark:bg-[#11131A] border border-slate-200 dark:border-slate-800 rounded-2xl text-xl font-black text-slate-900 dark:text-slate-50 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-xs"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 uppercase pointer-events-none">credits</span>
                  </div>

                  <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                    <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 font-mono">
                      ₹{customPriceInr}
                    </span>
                    <span className="text-xs font-bold text-slate-400 whitespace-nowrap">
                      (${customPriceUsd} USD)
                    </span>
                  </div>

                  <button
                    onClick={() => handlePurchase(parsedCustomCredits, `Custom (${parsedCustomCredits} Credits)`)}
                    disabled={purchasing !== null || isNaN(parsedCustomCredits) || parsedCustomCredits < 10}
                    className="w-full sm:w-auto sm:ml-auto px-6 py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-blue-600/25 disabled:opacity-50 flex items-center justify-center space-x-2 shrink-0 whitespace-nowrap cursor-pointer active:scale-95"
                  >
                    {purchasing === parsedCustomCredits ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <>
                        <CreditCard size={14} />
                        <span>Pay ₹{customPriceInr} &amp; Top Up</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BILLING HISTORY & TRANSACTIONS */}
        <div className="space-y-4 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight flex items-center">
                <Clock size={20} className="mr-2 text-blue-600 dark:text-blue-400" />
                <span>Transaction History &amp; Receipts</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">View and print payment receipts and invoices for your records.</p>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1 bg-slate-100/80 dark:bg-slate-800/80 p-1 rounded-2xl border border-slate-200/80 dark:border-slate-800">
              <button
                onClick={() => setSelectedTxFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedTxFilter === 'all' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setSelectedTxFilter('purchase')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedTxFilter === 'purchase' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Purchases
              </button>
              <button
                onClick={() => setSelectedTxFilter('tier_charge')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedTxFilter === 'tier_charge' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Usage Charges
              </button>
              <button
                onClick={() => setSelectedTxFilter('other')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedTxFilter === 'other' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Bonuses &amp; Refunds
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-[#11131A] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            {filteredTransactions.length === 0 ? (
              <div className="p-12 text-center text-slate-400 space-y-2">
                <FileText size={32} className="mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-bold text-slate-600 dark:text-slate-300">No transactions recorded</p>
                <p className="text-xs text-slate-400">Transactions and receipt downloads will appear here as you deploy apps.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/60 text-[10px] font-black uppercase tracking-wider text-slate-400">
                      <th className="text-left p-4 pl-6">Date</th>
                      <th className="text-left p-4">Type</th>
                      <th className="text-left p-4">Description</th>
                      <th className="text-right p-4">Credits</th>
                      <th className="text-right p-4 pr-6">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredTransactions.map((tx) => {
                      const isCredit = tx.amount > 0;
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="p-4 pl-6 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {new Date(tx.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              tx.type === 'purchase' ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-800/60' :
                              tx.type === 'tier_charge' ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-100 dark:border-amber-800/60' :
                              tx.type === 'refund' ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800/60' :
                              'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}>
                              <span>{tx.type.replace('_', ' ')}</span>
                            </span>
                          </td>
                          <td className="p-4 text-xs font-medium text-slate-700 dark:text-slate-200">{tx.description || '-'}</td>
                          <td className="p-4 text-right whitespace-nowrap">
                            <span className={`inline-flex items-center space-x-0.5 text-xs font-black font-mono ${isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'}`}>
                              {isCredit ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} className="text-slate-400" />}
                              <span>{isCredit ? '+' : ''}{tx.amount} cr</span>
                            </span>
                          </td>
                          <td className="p-4 pr-6 text-right whitespace-nowrap">
                            {(tx.type === 'purchase' || tx.type === 'admin_grant') && tx.amount > 0 ? (
                              <Link
                                href={`/dashboard/billing/invoice/${tx.id}`}
                                className="inline-flex items-center space-x-1 text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 transition-colors bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100/80 px-2.5 py-1 rounded-lg"
                              >
                                <FileText size={12} />
                                <span>Receipt</span>
                              </Link>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-medium">&mdash;</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

      </div>
    </PanelLayout>
  );
}

export default function BillingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-900/60">
          <Loader2 className="animate-spin text-blue-600 dark:text-blue-400" size={36} />
        </div>
      }
    >
      <BillingContent />
    </Suspense>
  );
}
