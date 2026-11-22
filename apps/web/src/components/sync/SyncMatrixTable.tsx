'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';
import { SeedDemoDataButton } from '@/components/common/SeedDemoDataButton';
import {
  formatJalaliDate,
  formatRelativeTime,
  formatToman,
  formatRial,
  CHANNELS,
  ChannelType,
  toPersianDigits,
} from '@resana/shared';
import {
  RefreshCw,
  Search,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Clock,
  Layers,
  Code,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

export interface ListingRow {
  id: string;
  productId: string;
  channel: ChannelType;
  channelListingId: string | null;
  status: string;
  lastSyncedAt: string | null;
  lastError: string | null;
  rejectionReason: string | null;
  expiresAt: string | null;
  product: {
    id: string;
    title: string;
    basePrice: number;
    images: { url: string }[];
  };
}

interface SyncLogItem {
  id: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  message: string;
  meta: string | null;
  createdAt: string;
}

export function SyncMatrixTable() {
  const [listings, setListings] = useState<ListingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterChannel, setFilterChannel] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedMetaId, setExpandedMetaId] = useState<string | null>(null);
  const [logs, setLogs] = useState<Record<string, SyncLogItem[]>>({});
  const [loadingLogs, setLoadingLogs] = useState<Record<string, boolean>>({});
  const [retryingIds, setRetryingIds] = useState<Record<string, boolean>>({});

  const { showToast } = useToast();

  const fetchListings = async (silent: boolean = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await fetch('/api/sync');
      const data = await res.json();
      if (res.ok && data.listings) {
        setListings(data.listings);
      }
    } catch {
      // Background silent fail
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings(false);
    const interval = setInterval(() => {
      fetchListings(true);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const toggleExpand = async (listingId: string) => {
    if (expandedId === listingId) {
      setExpandedId(null);
      return;
    }

    setExpandedId(listingId);
    if (!logs[listingId]) {
      setLoadingLogs((prev) => ({ ...prev, [listingId]: true }));
      try {
        const res = await fetch(`/api/sync/${listingId}/logs`);
        const data = await res.json();
        if (res.ok && data.logs) {
          setLogs((prev) => ({ ...prev, [listingId]: data.logs }));
        }
      } catch {
        showToast('error', 'خطا در بارگذاری لاگ‌ها');
      } finally {
        setLoadingLogs((prev) => ({ ...prev, [listingId]: false }));
      }
    }
  };

  const handleRetry = async (listingId: string) => {
    setRetryingIds((prev) => ({ ...prev, [listingId]: true }));
    try {
      const res = await fetch(`/api/sync/${listingId}/retry`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در تلاش مجدد');

      showToast('success', data.message || 'درخواست تلاش مجدد به صف ارسال شد.');
      await fetchListings(true);
    } catch (err: any) {
      showToast('error', err.message || 'خطا در تلاش مجدد');
    } finally {
      setRetryingIds((prev) => ({ ...prev, [listingId]: false }));
    }
  };

  // Status Counts
  const totalCount = listings.length;
  const liveCount = listings.filter((l) => l.status === 'LIVE').length;
  const pendingCount = listings.filter((l) => l.status === 'PENDING_REVIEW').length;
  const errorCount = listings.filter((l) => l.status === 'REJECTED' || l.status === 'FAILED').length;
  const queuedCount = listings.filter((l) => l.status === 'QUEUED' || l.status === 'PROCESSING').length;

  const filtered = listings.filter((l) => {
    // Channel filter
    if (filterChannel !== 'ALL' && l.channel !== filterChannel) return false;

    // Status filter
    if (filterStatus === 'LIVE' && l.status !== 'LIVE') return false;
    if (filterStatus === 'PENDING_REVIEW' && l.status !== 'PENDING_REVIEW') return false;
    if (filterStatus === 'NEEDS_ATTENTION' && l.status !== 'REJECTED' && l.status !== 'FAILED') return false;
    if (filterStatus === 'QUEUED' && l.status !== 'QUEUED' && l.status !== 'PROCESSING') return false;

    // Search filter
    if (search.trim() && !l.product?.title?.includes(search.trim())) return false;

    return true;
  });

  return (
    <div className="space-y-6 text-start">
      {/* Header & Status Indicator */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card border border-border p-5 rounded-3xl shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold">
            <RefreshCw className="w-5 h-5 animate-[spin_8s_linear_infinite]" />
          </div>
          <div>
            <h1 className="text-lg font-black text-foreground">
              داشبورد پایش و <span className="text-primary font-bold">وضعیت همگام‌سازی</span>
            </h1>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>به‌روزرسانی خودکار زنده صف هر ۳ ثانیه</span>
            </div>
          </div>
        </div>

        <SeedDemoDataButton onSuccess={() => fetchListings(true)} variant="secondary" />
      </div>

      {/* Top Status Summary Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterStatus('ALL')}
          className={`h-9 px-3.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
            filterStatus === 'ALL'
              ? 'bg-primary text-primary-foreground border-primary shadow-xs'
              : 'bg-card border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          <span>همه وضعیت‌ها</span>
          <span className="bg-black/10 dark:bg-white/10 px-1.5 py-0.2 rounded-full text-[10px]">
            {toPersianDigits(totalCount)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('LIVE')}
          className={`h-9 px-3.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
            filterStatus === 'LIVE'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
              : 'bg-card border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>منتشر شده (LIVE)</span>
          <span className="bg-black/10 dark:bg-white/10 px-1.5 py-0.2 rounded-full text-[10px]">
            {toPersianDigits(liveCount)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('PENDING_REVIEW')}
          className={`h-9 px-3.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
            filterStatus === 'PENDING_REVIEW'
              ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
              : 'bg-card border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          <span>در انتظار بررسی ناظر</span>
          <span className="bg-black/10 dark:bg-white/10 px-1.5 py-0.2 rounded-full text-[10px]">
            {toPersianDigits(pendingCount)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('NEEDS_ATTENTION')}
          className={`h-9 px-3.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
            filterStatus === 'NEEDS_ATTENTION'
              ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
              : 'bg-card border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-rose-500" />
          <span>رد شده / نیازمند اصلاح</span>
          <span className="bg-black/10 dark:bg-white/10 px-1.5 py-0.2 rounded-full text-[10px]">
            {toPersianDigits(errorCount)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('QUEUED')}
          className={`h-9 px-3.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
            filterStatus === 'QUEUED'
              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
              : 'bg-card border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-blue-500" />
          <span>در صف پردازش</span>
          <span className="bg-black/10 dark:bg-white/10 px-1.5 py-0.2 rounded-full text-[10px]">
            {toPersianDigits(queuedCount)}
          </span>
        </button>
      </div>

      {/* Search & Channel Tabs Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-card border border-border p-3 rounded-2xl shadow-sm">
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در میان عنوان کالاهای این جدول..."
            className="w-full h-10 ps-9 pe-3.5 rounded-xl border border-input text-xs bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
          <Search className="w-4 h-4 text-muted-foreground absolute start-3 top-3" />
        </div>

        {/* Channel Filter Pills */}
        <div className="flex items-center gap-1 bg-secondary/80 p-1 rounded-xl text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => setFilterChannel('ALL')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              filterChannel === 'ALL' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            همه مارکت‌ها
          </button>
          <button
            type="button"
            onClick={() => setFilterChannel('DIGIKALA')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              filterChannel === 'DIGIKALA' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            دیجی‌کالا
          </button>
          <button
            type="button"
            onClick={() => setFilterChannel('BASALAM')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              filterChannel === 'BASALAM' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            باسلام
          </button>
          <button
            type="button"
            onClick={() => setFilterChannel('DIVAR')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              filterChannel === 'DIVAR' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            دیوار
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-sm">
        {loading ? (
          /* Table Skeleton Rows */
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-3 animate-pulse">
                <div className="w-12 h-12 bg-secondary rounded-xl shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-secondary rounded-lg w-1/3" />
                  <div className="h-3 bg-secondary rounded-lg w-1/4" />
                </div>
                <div className="w-24 h-6 bg-secondary rounded-lg" />
                <div className="w-20 h-6 bg-secondary rounded-lg" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground space-y-3">
            <Layers className="w-10 h-10 mx-auto text-muted-foreground opacity-40" />
            <p className="text-sm font-bold text-foreground">موردی با این مشخصات یافت نشد</p>
            <p className="text-xs max-w-sm mx-auto">
              فیلتر وضعیت یا مارکت‌پلیس را تغییر دهید یا کالایی را منتشر فرمایید.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="bg-secondary/60 border-b border-border text-xs text-muted-foreground font-bold sticky top-0 z-10 backdrop-blur-xs">
                <tr>
                  <th className="py-3.5 px-4 text-start">کالا</th>
                  <th className="py-3.5 px-4 text-start">مارکت‌پلیس</th>
                  <th className="py-3.5 px-4 text-start">وضعیت انتشار</th>
                  <th className="py-3.5 px-4 text-start">قیمت در کانال</th>
                  <th className="py-3.5 px-4 text-start">آخرین همگام‌سازی</th>
                  <th className="py-3.5 px-4 text-start">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((item) => {
                  const isExpanded = expandedId === item.id;
                  const itemLogs = logs[item.id] || [];
                  const isRetrying = retryingIds[item.id];
                  const hasIssue = item.status === 'REJECTED' || item.status === 'FAILED';

                  return (
                    <React.Fragment key={item.id}>
                      <tr
                        className={`hover:bg-secondary/30 transition-colors ${
                          isExpanded ? 'bg-secondary/20' : ''
                        }`}
                      >
                        {/* Product */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl border border-border overflow-hidden bg-secondary shrink-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={item.product?.images?.[0]?.url || 'https://placehold.co/100x100?text=Rasana'}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex flex-col">
                              <Link
                                href={`/products/${item.productId}/edit`}
                                className="font-bold text-xs text-foreground hover:text-primary transition-colors line-clamp-1"
                              >
                                {item.product?.title}
                              </Link>
                              <span className="text-[11px] text-muted-foreground">
                                پایه: {formatToman(item.product?.basePrice)}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Channel */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <MarketplaceChip channel={item.channel} size="sm" showBadge />
                          {item.channelListingId && (
                            <span className="text-[10px] text-muted-foreground font-mono block mt-1">
                              {item.channelListingId}
                            </span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusBadge status={item.status} />

                          {/* Friendly human explanation */}
                          {item.rejectionReason && (
                            <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium mt-1 max-w-xs line-clamp-2">
                              علت رد: {item.rejectionReason}
                            </p>
                          )}
                          {item.lastError && (
                            <p className="text-[11px] text-rose-500 font-medium mt-1 max-w-xs line-clamp-2">
                              پیام خطا: {item.lastError}
                            </p>
                          )}
                        </td>

                        {/* Price in Market */}
                        <td className="py-3.5 px-4 whitespace-nowrap font-bold text-xs">
                          {item.channel === 'DIGIKALA' ? (
                            <span className="text-foreground">
                              {formatRial(item.product?.basePrice * 10)}
                            </span>
                          ) : (
                            <span className="text-foreground">
                              {formatToman(item.product?.basePrice)}
                            </span>
                          )}
                        </td>

                        {/* Last Synced */}
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs text-muted-foreground">
                          {item.lastSyncedAt ? (
                            <div>
                              <div className="font-semibold text-foreground">
                                {formatRelativeTime(item.lastSyncedAt)}
                              </div>
                              <div className="text-[10px] opacity-75">
                                {formatJalaliDate(item.lastSyncedAt, true)}
                              </div>
                            </div>
                          ) : (
                            <span>در صف</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            {hasIssue && (
                              <button
                                type="button"
                                onClick={() => handleRetry(item.id)}
                                disabled={isRetrying}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-50 shadow-xs"
                              >
                                <RotateCcw className={`w-3 h-3 ${isRetrying ? 'animate-spin' : ''}`} />
                                <span>تلاش مجدد</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => toggleExpand(item.id)}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                            >
                              <span>گاه‌شمار رویدادها</span>
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Log Timeline */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={6} className="p-0 bg-secondary/15">
                            <div className="p-5 sm:p-6 border-b border-border space-y-4">
                              <div className="flex items-center justify-between">
                                <h3 className="text-xs font-bold text-foreground flex items-center gap-2">
                                  <Clock className="w-4 h-4 text-primary" />
                                  <span>گاه‌شمار رویدادهای همگام‌سازی کالا در {CHANNELS[item.channel]?.nameFa || item.channel}</span>
                                </h3>
                                <span className="text-[10px] text-muted-foreground font-mono">
                                  شناسه رکورد: {item.id}
                                </span>
                              </div>

                              {loadingLogs[item.id] ? (
                                <div className="p-6 text-center text-xs text-muted-foreground animate-pulse">
                                  در حال دریافت تاریخچه رویدادها...
                                </div>
                              ) : itemLogs.length === 0 ? (
                                <div className="p-4 text-center text-xs text-muted-foreground bg-card rounded-2xl border border-border">
                                  هنوز رویدادی برای این آگهی ثبت نشده است.
                                </div>
                              ) : (
                                <div className="relative ps-6 space-y-4 before:content-[''] before:absolute before:top-2 before:bottom-2 before:start-2.5 before:w-0.5 before:bg-border">
                                  {itemLogs.map((log) => {
                                    const isErr = log.level === 'ERROR';
                                    const isWarn = log.level === 'WARN';
                                    const showMeta = expandedMetaId === log.id;

                                    return (
                                      <div key={log.id} className="relative flex items-start gap-3">
                                        <div
                                          className={`absolute -start-[19px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-background ${
                                            isErr ? 'bg-rose-500' : isWarn ? 'bg-amber-500' : 'bg-primary'
                                          }`}
                                        />
                                        <div className="flex-1 bg-card border border-border p-3.5 rounded-2xl shadow-xs text-xs space-y-1.5">
                                          <div className="flex items-center justify-between">
                                            <span
                                              className={`font-bold ${
                                                isErr ? 'text-rose-600 dark:text-rose-400' : isWarn ? 'text-amber-600 dark:text-amber-400' : 'text-primary'
                                              }`}
                                            >
                                              {log.message}
                                            </span>
                                            <span className="text-[10px] text-muted-foreground font-mono">
                                              {formatRelativeTime(log.createdAt)}
                                            </span>
                                          </div>

                                          {/* Collapsible Technical Details */}
                                          {log.meta && (
                                            <div className="pt-1">
                                              <button
                                                type="button"
                                                onClick={() => setExpandedMetaId(showMeta ? null : log.id)}
                                                className="text-[10px] font-bold text-muted-foreground hover:text-foreground flex items-center gap-1"
                                              >
                                                <Code className="w-3 h-3" />
                                                <span>{showMeta ? 'بستن جزئیات فنی' : 'مشاهده جزئیات فنی'}</span>
                                              </button>

                                              {showMeta && (
                                                <pre className="mt-2 text-[10px] font-mono bg-secondary/80 p-2.5 rounded-xl text-muted-foreground overflow-x-auto text-start dir-ltr">
                                                  {log.meta}
                                                </pre>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
