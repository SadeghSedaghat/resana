'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatJalaliDate, formatRelativeTime, formatToman, formatRial, CHANNELS, ChannelType } from '@resana/shared';
import { RefreshCw, AlertCircle, ChevronDown, ChevronUp, ExternalLink, RotateCcw, Clock, ShieldAlert } from 'lucide-react';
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
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [logs, setLogs] = useState<Record<string, SyncLogItem[]>>({});
  const [loadingLogs, setLoadingLogs] = useState<Record<string, boolean>>({});
  const [retryingIds, setRetryingIds] = useState<Record<string, boolean>>({});
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [filterChannel, setFilterChannel] = useState<string>('ALL');

  const { showToast } = useToast();

  const fetchListings = async (silent: boolean = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await fetch('/api/sync');
      const data = await res.json();
      if (res.ok && data.listings) {
        setListings(data.listings);
        setLastRefreshed(new Date());
      }
    } catch {
      // Background polling silent fail
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Auto-refresh via polling every 3 seconds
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

  const filtered = listings.filter((l) => {
    if (filterChannel === 'ALL') return true;
    return l.channel === filterChannel;
  });

  return (
    <div className="space-y-6">
      {/* Table Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card border border-border p-4 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
            <RefreshCw className="w-5 h-5 animate-[spin_6s_linear_infinite]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">
              داشبورد مانیتورینگ و <span className="text-primary font-bold">وضعیت همگام‌سازی</span>
            </h2>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>بروزرسانی خودکار زنده (هر ۳ ثانیه)</span>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 bg-secondary/80 p-1 rounded-xl text-xs font-medium">
          <button
            onClick={() => setFilterChannel('ALL')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              filterChannel === 'ALL' ? 'bg-card text-foreground shadow-sm font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            همه کانال‌ها
          </button>
          <button
            onClick={() => setFilterChannel('DIGIKALA')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              filterChannel === 'DIGIKALA' ? 'bg-card text-foreground shadow-sm font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            دیجی‌کالا
          </button>
          <button
            onClick={() => setFilterChannel('BASALAM')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              filterChannel === 'BASALAM' ? 'bg-card text-foreground shadow-sm font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            باسلام
          </button>
          <button
            onClick={() => setFilterChannel('DIVAR')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              filterChannel === 'DIVAR' ? 'bg-card text-foreground shadow-sm font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            دیوار
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-muted-foreground space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary" />
            <p className="text-sm">در حال بارگذاری اطلاعات وضعیت همگام‌سازی...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground space-y-2">
            <p className="text-sm font-semibold">هیچ موردی در این فیلتر یافت نشد.</p>
            <p className="text-xs">محصولی را منتشر کنید یا فیلتر کانال‌ها را تغییر دهید.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="bg-secondary/50 border-b border-border text-xs text-muted-foreground font-semibold">
                <tr>
                  <th className="py-3 px-4 text-start">کالا</th>
                  <th className="py-3 px-4 text-start">کانال فروشگاه</th>
                  <th className="py-3 px-4 text-start">وضعیت انتشار</th>
                  <th className="py-3 px-4 text-start">قیمت در مارکت</th>
                  <th className="py-3 px-4 text-start">آخرین بروزرسانی</th>
                  <th className="py-3 px-4 text-start">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((item) => {
                  const channelMeta = CHANNELS[item.channel];
                  const isExpanded = expandedId === item.id;
                  const itemLogs = logs[item.id] || [];
                  const isRetrying = retryingIds[item.id];
                  const hasIssue = item.status === 'REJECTED' || item.status === 'FAILED';

                  return (
                    <React.Fragment key={item.id}>
                      <tr className={`hover:bg-secondary/30 transition-colors ${isExpanded ? 'bg-secondary/20' : ''}`}>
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
                                className="font-semibold text-xs text-foreground hover:text-primary transition-colors line-clamp-1"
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
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-xs text-foreground">
                              {channelMeta.nameFa}
                            </span>
                            <span className="text-[10px] bg-secondary text-muted-foreground px-1.5 py-0.5 rounded border border-border">
                              شبیه‌ساز
                            </span>
                          </div>
                          {item.channelListingId && (
                            <span className="text-[10px] text-muted-foreground font-mono block mt-0.5">
                              {item.channelListingId}
                            </span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusBadge status={item.status} />
                          {item.rejectionReason && (
                            <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 max-w-xs line-clamp-2">
                              {item.rejectionReason}
                            </p>
                          )}
                          {item.lastError && (
                            <p className="text-[11px] text-rose-500 mt-1 max-w-xs line-clamp-2">
                              {item.lastError}
                            </p>
                          )}
                        </td>

                        {/* Price in Market */}
                        <td className="py-3.5 px-4 whitespace-nowrap font-medium text-xs">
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
                              <div>{formatRelativeTime(item.lastSyncedAt)}</div>
                              <div className="text-[10px] opacity-75">{formatJalaliDate(item.lastSyncedAt, true)}</div>
                            </div>
                          ) : (
                            <span>—</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            {hasIssue && (
                              <button
                                onClick={() => handleRetry(item.id)}
                                disabled={isRetrying}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500 text-white text-xs font-medium hover:bg-rose-600 active:scale-95 transition-all disabled:opacity-50"
                              >
                                <RotateCcw className={`w-3 h-3 ${isRetrying ? 'animate-spin' : ''}`} />
                                <span>تلاش مجدد</span>
                              </button>
                            )}

                            <button
                              onClick={() => toggleExpand(item.id)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                            >
                              <span>تاریخچه لاگ</span>
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Log Timeline */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={6} className="p-0 bg-secondary/15">
                            <div className="p-4 sm:p-6 border-b border-border space-y-3">
                              <div className="flex items-center justify-between">
                                <h3 className="text-xs font-bold text-foreground flex items-center gap-2">
                                  <Clock className="w-4 h-4 text-primary" />
                                  <span>گاه‌شمار رویدادها و لاگ‌های ثبت شده در صف (SyncLog Timeline)</span>
                                </h3>
                                <span className="text-[11px] text-muted-foreground font-mono">
                                  شناسه رکورد: {item.id}
                                </span>
                              </div>

                              {loadingLogs[item.id] ? (
                                <div className="p-6 text-center text-xs text-muted-foreground">
                                  در حال دریافت رویدادها...
                                </div>
                              ) : itemLogs.length === 0 ? (
                                <div className="p-4 text-center text-xs text-muted-foreground bg-card rounded-xl border border-border">
                                  هنوز لاگی برای این کالا ثبت نشده است.
                                </div>
                              ) : (
                                <div className="relative ps-6 space-y-4 before:content-[''] before:absolute before:top-2 before:bottom-2 before:start-2.5 before:w-0.5 before:bg-border">
                                  {itemLogs.map((log) => {
                                    const isErr = log.level === 'ERROR';
                                    const isWarn = log.level === 'WARN';

                                    return (
                                      <div key={log.id} className="relative flex items-start gap-3">
                                        <div
                                          className={`absolute -start-[19px] top-1 w-3.5 h-3.5 rounded-full border-2 border-background ${
                                            isErr ? 'bg-rose-500' : isWarn ? 'bg-amber-500' : 'bg-primary'
                                          }`}
                                        />
                                        <div className="flex-1 bg-card border border-border p-3 rounded-xl shadow-xs text-xs space-y-1">
                                          <div className="flex items-center justify-between">
                                            <span
                                              className={`font-semibold ${
                                                isErr ? 'text-rose-600' : isWarn ? 'text-amber-600' : 'text-primary'
                                              }`}
                                            >
                                              [{log.level}] {log.message}
                                            </span>
                                            <span className="text-[10px] text-muted-foreground">
                                              {formatJalaliDate(log.createdAt, true)}
                                            </span>
                                          </div>
                                          {log.meta && (
                                            <pre className="text-[10px] font-mono bg-secondary/80 p-2 rounded-lg text-muted-foreground overflow-x-auto text-start dir-ltr">
                                              {log.meta}
                                            </pre>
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
