'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Package,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowLeft,
  PlusCircle,
  Network,
  RotateCcw,
  Sparkles,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
} from 'lucide-react';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { GettingStartedCard } from '@/components/onboarding/GettingStartedCard';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SeedDemoDataButton } from '@/components/common/SeedDemoDataButton';
import { formatToman, formatRelativeTime, formatJalaliDate, ChannelType, toPersianDigits } from '@resana/shared';
import { useToast } from '@/components/ui/Toast';

export default function OverviewPage() {
  const { data: session } = useSession();
  const seller = session?.user as any;

  const [products, setProducts] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [retryingIds, setRetryingIds] = useState<Record<string, boolean>>({});

  const { showToast } = useToast();

  const loadData = async () => {
    try {
      setLoading(true);
      const [prodRes, syncRes, chanRes] = await Promise.all([
        fetch('/api/products').then((r) => r.json()),
        fetch('/api/sync').then((r) => r.json()),
        fetch('/api/channels').then((r) => r.json()),
      ]);

      if (prodRes?.products) setProducts(prodRes.products);
      if (syncRes?.listings) setListings(syncRes.listings);
      if (chanRes?.channels) setChannels(chanRes.channels);
    } catch {
      // Background fail safe
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRetryListing = async (listingId: string) => {
    setRetryingIds((prev) => ({ ...prev, [listingId]: true }));
    try {
      const res = await fetch(`/api/sync/${listingId}/retry`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در تلاش مجدد');

      showToast('success', data.message || 'درخواست همگام‌سازی مجدد ارسال شد.');
      await loadData();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در تلاش مجدد');
    } finally {
      setRetryingIds((prev) => ({ ...prev, [listingId]: false }));
    }
  };

  const totalProducts = products.length;
  const liveListings = listings.filter((l) => l.status === 'LIVE').length;
  const pendingReview = listings.filter((l) => l.status === 'PENDING_REVIEW' || l.status === 'QUEUED' || l.status === 'PROCESSING').length;
  const needsAttentionList = listings.filter((l) => l.status === 'REJECTED' || l.status === 'FAILED');
  const needsAttentionCount = needsAttentionList.length;

  const connectedChannelsCount = channels.filter((c) => c.status === 'CONNECTED').length;

  return (
    <div className="space-y-7 pb-10">
      {/* Greeting & Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card border border-border p-6 rounded-3xl shadow-sm relative overflow-hidden text-start">
        <div className="absolute top-0 end-0 w-64 h-full bg-brand-glow opacity-50 pointer-events-none" />

        <div className="space-y-1 relative z-10">
          <div className="flex items-center gap-2">
            <span className="text-xl">👋</span>
            <h1 className="text-xl sm:text-2xl font-black text-foreground">
              سلام {seller?.name || 'فروشنده گرامی'}، روز پرفروشی داشته باشید!
            </h1>
          </div>
          <p className="text-xs text-muted-foreground font-normal">
            فروشگاه <span className="font-bold text-foreground">{seller?.storeName || 'رسانا'}</span> · مدیریت و همگام‌سازی متمرکز در دیجی‌کالا، باسلام و دیوار
          </p>
        </div>

        <div className="flex items-center gap-2.5 relative z-10 shrink-0">
          <SeedDemoDataButton onSuccess={loadData} variant="secondary" />
          <Link
            href="/products/new"
            className="h-11 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-sm hover:opacity-95 transition-all active:scale-[0.98]"
          >
            <PlusCircle className="w-4 h-4" />
            <span>ثبت کالا</span>
          </Link>
        </div>
      </div>

      {/* Onboarding Checklist Card */}
      <GettingStartedCard
        hasConnectedAccount={connectedChannelsCount > 0}
        productCount={totalProducts}
        publishedCount={liveListings + pendingReview + needsAttentionCount}
        hasSeenSync={listings.length > 0}
        onRefresh={loadData}
      />

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Products */}
        <Link
          href="/products"
          className="bg-card border border-border rounded-2xl p-4 shadow-sm hover:border-primary/40 hover:shadow-md transition-all text-start group card-hover-lift"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">کل محصولات</span>
            <div className="w-8 h-8 rounded-xl bg-secondary text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <AnimatedCounter value={totalProducts} className="text-2xl font-black text-foreground" />
            <span className="text-xs text-muted-foreground font-medium">کالا</span>
          </div>
          <span className="text-[11px] text-primary font-bold mt-2 flex items-center gap-1 group-hover:translate-x-[-2px] transition-transform">
            <span>مشاهده انبار</span>
            <ChevronLeft className="w-3 h-3" />
          </span>
        </Link>

        {/* Live Listings */}
        <Link
          href="/sync"
          className="bg-card border border-border rounded-2xl p-4 shadow-sm hover:border-emerald-500/40 hover:shadow-md transition-all text-start group card-hover-lift"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">فعال در مارکت‌ها</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 flex items-center justify-center group-hover:scale-105 transition-transform">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <AnimatedCounter value={liveListings} className="text-2xl font-black text-emerald-600 dark:text-emerald-400" />
            <span className="text-xs text-muted-foreground font-medium">آگهی فعال</span>
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-2 flex items-center gap-1 group-hover:translate-x-[-2px] transition-transform">
            <span>مشاهده وضعیت</span>
            <ChevronLeft className="w-3 h-3" />
          </span>
        </Link>

        {/* Pending Review */}
        <Link
          href="/sync"
          className="bg-card border border-border rounded-2xl p-4 shadow-sm hover:border-amber-500/40 hover:shadow-md transition-all text-start group card-hover-lift"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">در انتظار بررسی</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <AnimatedCounter value={pendingReview} className="text-2xl font-black text-amber-600 dark:text-amber-400" />
            <span className="text-xs text-muted-foreground font-medium">در صف ناظر</span>
          </div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-bold mt-2 flex items-center gap-1 group-hover:translate-x-[-2px] transition-transform">
            <span>پیگیری لحظه‌ای</span>
            <ChevronLeft className="w-3 h-3" />
          </span>
        </Link>

        {/* Needs Attention */}
        <Link
          href="/sync"
          className="bg-card border border-border rounded-2xl p-4 shadow-sm hover:border-rose-500/40 hover:shadow-md transition-all text-start group card-hover-lift"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">نیازمند توجه</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 flex items-center justify-center group-hover:scale-105 transition-transform">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <AnimatedCounter value={needsAttentionCount} className="text-2xl font-black text-rose-600 dark:text-rose-400" />
            <span className="text-xs text-muted-foreground font-medium">رد / خطا</span>
          </div>
          <span className="text-[11px] text-rose-600 dark:text-rose-400 font-bold mt-2 flex items-center gap-1 group-hover:translate-x-[-2px] transition-transform">
            <span>بررسی و رفع</span>
            <ChevronLeft className="w-3 h-3" />
          </span>
        </Link>
      </div>

      {/* Main Grid: Needs Attention & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Needs Attention Section (8 Cols) */}
        <div className="lg:col-span-8 bg-card border border-border rounded-3xl p-5 shadow-sm space-y-4 text-start">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              <h2 className="text-sm font-bold text-foreground">
                کالاهای نیازمند توجه و اصلاح (رد شده یا با خطا)
              </h2>
            </div>
            {needsAttentionCount > 0 && (
              <span className="text-[11px] font-bold bg-rose-500/10 text-rose-600 px-2 py-0.5 rounded-full">
                {toPersianDigits(needsAttentionCount)} مورد
              </span>
            )}
          </div>

          {needsAttentionList.length === 0 ? (
            <div className="p-8 text-center space-y-2 bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/30 rounded-2xl">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                عالی است! هیچ کالایی نیازمند اصلاح نیست
              </p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                تمام کالاهای منتشر شده در مارکت‌پلیس‌ها بدون خطا و در وضعیت تایید شده قرار دارند.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {needsAttentionList.slice(0, 4).map((item) => {
                const isRetrying = retryingIds[item.id];
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-start"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <MarketplaceChip channel={item.channel} size="sm" />
                        <Link
                          href={`/products/${item.productId}/edit`}
                          className="text-xs font-bold text-foreground hover:text-primary transition-colors line-clamp-1"
                        >
                          {item.product?.title || 'محصول بدون عنوان'}
                        </Link>
                      </div>
                      <p className="text-xs text-rose-700 dark:text-rose-400 font-medium">
                        دلیل: {item.rejectionReason || item.lastError || 'خطای اتصال به مارکت‌پلیس'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/products/${item.productId}/edit`}
                        className="px-3 py-1.5 rounded-xl border border-border text-xs font-bold text-foreground hover:bg-secondary transition-colors"
                      >
                        ویرایش کالا
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRetryListing(item.id)}
                        disabled={isRetrying}
                        className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-xs hover:opacity-90 disabled:opacity-50 flex items-center gap-1"
                      >
                        <RotateCcw className={`w-3 h-3 ${isRetrying ? 'animate-spin' : ''}`} />
                        <span>ارسال مجدد</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Activity & Connection Status (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Channel Connection Health */}
          <div className="bg-card border border-border rounded-3xl p-5 shadow-sm space-y-3 text-start">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Network className="w-4 h-4 text-primary" />
                <span>وضعیت اتصال مارکت‌ها</span>
              </h2>
              <Link href="/connections" className="text-[11px] text-primary font-bold hover:underline">
                مدیریت
              </Link>
            </div>

            <div className="space-y-2">
              {(['DIGIKALA', 'BASALAM', 'DIVAR'] as ChannelType[]).map((ch) => {
                const conn = channels.find((c) => c.channel === ch);
                const isConn = conn?.status === 'CONNECTED';
                return (
                  <div
                    key={ch}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-border bg-secondary/30 text-xs"
                  >
                    <MarketplaceChip channel={ch} size="sm" />
                    {isConn ? (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        متصل
                      </span>
                    ) : (
                      <Link
                        href="/connections"
                        className="text-[11px] font-bold text-primary hover:underline"
                      >
                        اتصال سریع
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Shortcuts */}
          <div className="bg-card border border-border rounded-3xl p-5 shadow-sm space-y-3 text-start">
            <h2 className="text-xs font-bold text-foreground">دسترسی‌های سریع</h2>
            <div className="space-y-1.5 text-xs font-semibold">
              <Link
                href="/products/new"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-secondary transition-colors text-foreground"
              >
                <span>ثبت کالای جدید</span>
                <ChevronLeft className="w-4 h-4 text-muted-foreground" />
              </Link>
              <Link
                href="/sync"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-secondary transition-colors text-foreground"
              >
                <span>پایش زنده صف همگام‌سازی</span>
                <ChevronLeft className="w-4 h-4 text-muted-foreground" />
              </Link>
              <Link
                href="/mock-control"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-secondary transition-colors text-foreground"
              >
                <span>تنظیمات شبیه‌ساز و آزمون آشوب</span>
                <ChevronLeft className="w-4 h-4 text-muted-foreground" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
