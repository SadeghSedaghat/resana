'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Package,
  CheckCircle2,
  ShoppingCart,
  Clock,
  Store,
  AlertTriangle,
  PlusCircle,
  FileSpreadsheet,
  Sparkles,
  TrendingUp,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Wrench,
  X,
  RotateCcw,
} from 'lucide-react';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { GettingStartedCard } from '@/components/onboarding/GettingStartedCard';
import { RevenueAreaChart } from '@/components/ui/Charts';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { formatToman, toPersianDigits } from '@resana/shared';

function formatUploadedProductsCount(count: number): string {
  if (count === 1) return 'یک کالا';
  return `${toPersianDigits(count)} کالا`;
}

export default function OverviewPage() {
  const { data: session } = useSession();
  const { showToast } = useToast();
  const seller = session?.user as any;

  const [days, setDays] = useState<number>(30);
  const [analytics, setAnalytics] = useState<any>(null);
  const [boothData, setBoothData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showSecurityGuide, setShowSecurityGuide] = useState(false);
  const [fixingSecurity, setFixingSecurity] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [anaRes, boothRes] = await Promise.all([
        fetch(`/api/analytics/overview?days=${days}`).then((r) => r.json()),
        fetch('/api/basalam/booth', { cache: 'no-store' }).then((r) => r.json()),
      ]);
      if (anaRes?.kpis) setAnalytics(anaRes);
      if (boothRes?.connection) setBoothData(boothRes);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get('oauth') === 'connected') {
        showToast('success', 'اتصال باسلام با موفقیت تایید و رمزنگاری شد. اکنون محصول خود را ثبت کنید.');
      } else if (qs.get('oauth_error')) {
        showToast('warning', 'فرآیند تایید مجوز باسلام کامل نشد.');
      }
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const kpis = analytics?.kpis || {
    totalProducts: 0,
    activeProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    connectedMarketplaces: 0,
    failedSyncJobs: 0,
    totalRevenue: 0,
    averageOrderValue: 0,
  };

  const basalamConn = boothData?.connection;
  const uploadedCount = basalamConn?.syncedProducts ?? 0;
  const isSecurityHigh = basalamConn ? basalamConn.encryptionLevel === 'HIGH' : false;
  const securityLabel = basalamConn?.encryptionLevelLabel || (isSecurityHigh ? 'بالا' : 'پایین');
  const securityReason =
    basalamConn?.encryptionIssueReason ||
    'اتصال امن غرفه باسلام برقرار نیست یا کلید محافظت از اطلاعات نیاز به بازسازی دارد.';

  const handleFixEncryptionSecurity = async () => {
    setFixingSecurity(true);
    try {
      await fetch('/api/integrations/BASALAM/simulate-failure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'NONE' }),
      });

      const res = await fetch('/api/integrations/BASALAM/connect-demo', {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'تعمیر اتصال انجام نشد');

      showToast('success', 'قفل امنیتی اتصال باسلام با موفقیت بازسازی و تایید شد.');
      setShowSecurityGuide(false);
      await loadData();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در تعمیر اتصال امنیتی');
    } finally {
      setFixingSecurity(false);
    }
  };

  const handleResetAll = async () => {
    setResetting(true);
    try {
      const res = await fetch('/api/demo/reset', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'بازنشانی انجام نشد');

      showToast('success', json.message);
      setShowResetConfirm(false);
      await loadData();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در شروع مجدد از صفر');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6 pb-10 text-start">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-card border border-border p-5 rounded-2xl shadow-sm">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-black text-foreground">
            خوش آمدید، <span className="text-primary">{seller?.name || 'فروشنده گرامی'}</span>
          </h1>
          <p className="text-xs text-muted-foreground">
            خلاصه وضعیت فروشگاه{' '}
            <span className="font-bold text-foreground">{seller?.organizationName || seller?.storeName}</span>{' '}
            در یک نگاه ساده
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="h-10 px-3 rounded-xl border border-border bg-secondary text-xs font-bold text-foreground focus:outline-none"
          >
            <option value={7}>۷ روز اخیر</option>
            <option value={30}>۳۰ روز اخیر</option>
            <option value={90}>۹۰ روز اخیر</option>
          </select>

          <Link
            href="/products/new"
            className="h-10 inline-flex items-center gap-1.5 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>افزودن محصول</span>
          </Link>

          <Link
            href="/products/import"
            className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-border bg-secondary text-foreground text-xs font-bold hover:border-primary/40"
          >
            <FileSpreadsheet className="w-4 h-4 text-primary" />
            <span>ثبت گروهی با اکسل</span>
          </Link>

          <Link
            href="/ai-assistant"
            className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-accent/40 bg-accent/15 text-accent text-xs font-bold hover:bg-accent/25"
          >
            <Sparkles className="w-4 h-4" />
            <span>دستیار نوشتن متن</span>
          </Link>

          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-400 text-xs font-bold hover:bg-rose-500/25 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>شروع مجدد از صفر</span>
          </button>
        </div>
      </div>

      <GettingStartedCard
        hasConnectedAccount={basalamConn?.status === 'CONNECTED'}
        productCount={kpis.totalProducts}
        publishedCount={uploadedCount}
        hasSeenSync={uploadedCount > 0}
        onRefresh={loadData}
      />

      {/* Simple Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <Link href="/products" className="bg-card border border-border rounded-2xl p-4 hover:border-primary/40 transition-all card-hover-lift">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>همه محصولات</span>
            <Package className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-2.5 text-2xl font-black text-foreground">
            <AnimatedCounter value={kpis.totalProducts} />
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">کالاهای ثبت‌شده</span>
        </Link>

        <Link href="/products?status=ACTIVE" className="bg-card border border-border rounded-2xl p-4 hover:border-emerald-500/40 transition-all card-hover-lift">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>آماده فروش</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2.5 text-2xl font-black text-emerald-400">
            <AnimatedCounter value={kpis.activeProducts} />
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">فعال در فروشگاه</span>
        </Link>

        <Link href="/orders" className="bg-card border border-border rounded-2xl p-4 hover:border-primary/40 transition-all card-hover-lift">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>همه سفارش‌ها</span>
            <ShoppingCart className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-2.5 text-2xl font-black text-foreground">
            <AnimatedCounter value={kpis.totalOrders} />
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">سفارش‌های مشتریان</span>
        </Link>

        <Link href="/orders" className="bg-card border border-border rounded-2xl p-4 hover:border-amber-500/40 transition-all card-hover-lift">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>در انتظار ارسال</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2.5 text-2xl font-black text-amber-400">
            <AnimatedCounter value={kpis.pendingOrders} />
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">نیازمند پیگیری</span>
        </Link>

        <Link href="/basalam" className="bg-card border border-border rounded-2xl p-4 hover:border-orange-500/40 transition-all card-hover-lift">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>در غرفه باسلام</span>
            <span className="w-5 h-5 rounded-md bg-white p-0.5 inline-flex items-center justify-center shrink-0">
              <img src="/images/basalam-mark.png" alt="باسلام" className="w-full h-full object-contain" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl font-black text-orange-400">
            <AnimatedCounter value={uploadedCount} />
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">کالای آپلود شده</span>
        </Link>

        <Link href="/sync" className="bg-card border border-border rounded-2xl p-4 hover:border-rose-500/40 transition-all card-hover-lift">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>نیازمند بررسی</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2.5 text-2xl font-black text-rose-400">
            <AnimatedCounter value={kpis.failedSyncJobs} />
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">ارسال ناموفق</span>
        </Link>
      </div>

      {/* Main Chart + Basalam Connection Report Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-card border border-border rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-extrabold text-foreground">نمودار فروش و سفارش‌ها</h2>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div>
                <span className="text-muted-foreground">مجموع فروش: </span>
                <span className="font-black text-primary">{formatToman(kpis.totalRevenue)}</span>
              </div>
              <div>
                <span className="text-muted-foreground">میانگین هر سفارش: </span>
                <span className="font-bold text-foreground">{formatToman(kpis.averageOrderValue)}</span>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="h-52 rounded-xl bg-secondary animate-pulse" />
          ) : (
            <RevenueAreaChart data={analytics?.revenueSeries || []} />
          )}
        </div>

        {/* Basalam Connection Report Card */}
        <div className="lg:col-span-4 bg-card border border-border rounded-2xl p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-white p-0.5 inline-flex items-center justify-center shrink-0 border border-border/60">
                  <img src="/images/basalam-mark.png" alt="باسلام" className="w-full h-full object-contain" />
                </span>
                <span>گزارش اتصال شما به باسلام</span>
              </h2>
              <span
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                  basalamConn?.status === 'CONNECTED'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                }`}
              >
                {basalamConn?.status === 'CONNECTED' ? 'متصل' : 'قطع'}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3.5 rounded-xl bg-secondary/60 border border-border flex items-center justify-between">
                <span className="text-muted-foreground">محصولات آپلود شده :</span>
                <span className="font-black text-orange-400">
                  {formatUploadedProductsCount(uploadedCount)}
                </span>
              </div>

              {isSecurityHigh ? (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>سطح امنیت رمزنگاری :</span>
                  </span>
                  <span className="font-black text-emerald-400">{securityLabel}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSecurityGuide(true)}
                  className="w-full p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 hover:bg-rose-500/20 flex items-center justify-between text-start transition-colors"
                >
                  <div>
                    <span className="text-foreground font-bold flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-rose-400" />
                      <span>سطح امنیت رمزنگاری :</span>
                    </span>
                    <span className="text-[10px] text-rose-300 block mt-0.5">
                      برای راهنمایی و رفع مشکل کلیک کنید
                    </span>
                  </div>
                  <span className="font-black text-rose-400 px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-500/30">
                    {securityLabel}
                  </span>
                </button>
              )}
            </div>
          </div>

          {basalamConn?.status === 'CONNECTED' ? (
            <Link
              href="/basalam"
              className="w-full h-10 rounded-xl bg-orange-500/15 border border-orange-500/40 text-orange-400 hover:bg-orange-500/25 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <span>مدیریت اتصال باسلام</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <a
              href="/api/integrations/basalam/oauth/start?returnTo=/overview"
              className="w-full h-10 rounded-xl bg-[#FF5C00] hover:bg-[#E55300] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <span>اتصال با باسلام (شروع مجوز)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={showResetConfirm}
        title="شروع مجدد فروشگاه از صفر"
        description="با تایید این عملیات، تمام کالاها، سفارش‌ها و اتصال باسلام پاک می‌شوند تا بتوانید دوباره کل فرآیند را از ابتدا (اتصال به باسلام ← افزودن کالا ← انتشار در غرفه) انجام دهید."
        confirmLabel="بله، همه را ریست کن"
        loading={resetting}
        onConfirm={handleResetAll}
        onCancel={() => setShowResetConfirm(false)}
      />

      {/* Simple Guided Modal when Encryption Security is LOW */}
      {showSecurityGuide && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 space-y-4 shadow-2xl text-start">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-400" />
                <h3 className="text-base font-black text-foreground">
                  راهنمای رفع مشکل امنیت اتصال باسلام
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSecurityGuide(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:bg-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 leading-relaxed">
              {securityReason}
            </div>

            <div className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p className="font-bold text-foreground">چطور این مشکل را در چند ثانیه حل کنیم؟</p>
              <ol className="list-decimal list-inside space-y-1.5">
                <li>روی دکمه سبز رنگ زیر بزنید تا اتصال امن شما به‌طور خودکار بازسازی شود.</li>
                <li>در صورت نیاز به بررسی کالاها، پس از آن وارد صفحه غرفه باسلام شوید و کالاها را به‌روزرسانی کنید.</li>
              </ol>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                disabled={fixingSecurity}
                onClick={handleFixEncryptionSecurity}
                className="flex-1 h-10 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Wrench className="w-4 h-4" />
                <span>{fixingSecurity ? 'در حال تعمیر...' : 'تعمیر و فعال‌سازی فوری امنیت'}</span>
              </button>
              <Link
                href="/basalam"
                onClick={() => setShowSecurityGuide(false)}
                className="h-10 px-4 rounded-xl border border-border bg-secondary hover:border-primary/40 text-xs font-bold inline-flex items-center justify-center"
              >
                رفتن به غرفه باسلام
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
