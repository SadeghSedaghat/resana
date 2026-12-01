'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  History,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Package,
  Store,
  ShoppingBag,
  Sparkles,
  Settings,
  RotateCcw,
  UserCheck,
  FileSpreadsheet,
  Clock,
} from 'lucide-react';
import { formatJalaliDate, formatRelativeTime, formatToman, toPersianDigits } from '@resana/shared';

interface ActionStyle {
  title: string;
  subtitle: string;
  icon: any;
  badgeCls: string;
}

const ACTION_MAP: Record<string, ActionStyle> = {
  SYSTEM_RESET: {
    title: 'شروع مجدد فروشگاه از صفر',
    subtitle: 'اطلاعات نمونه پاک شد و فروشگاه آماده اتصال دوباره به باسلام است.',
    icon: RotateCcw,
    badgeCls: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  },
  DEMO_DATA_SEEDED: {
    title: 'بارگذاری اطلاعات نمونه',
    subtitle: 'کالاها و اطلاعات آزمایشی در فروشگاه ثبت شد.',
    icon: Package,
    badgeCls: 'bg-primary/15 text-primary border-primary/30',
  },
  PRODUCT_CREATED: {
    title: 'محصول جدید ثبت شد',
    subtitle: 'یک کالای جدید به فهرست محصولات فروشگاه اضافه شد.',
    icon: Package,
    badgeCls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  PRODUCT_UPDATED: {
    title: 'اطلاعات محصول ویرایش شد',
    subtitle: 'تغییرات قیمت، موجودی یا مشخصات کالا ذخیره شد.',
    icon: Package,
    badgeCls: 'bg-primary/15 text-primary border-primary/30',
  },
  PRODUCT_DELETED: {
    title: 'محصول حذف شد',
    subtitle: 'کالا از فهرست محصولات فعال فروشگاه حذف گردید.',
    icon: Package,
    badgeCls: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  },
  PRODUCTS_BULK_DELETED: {
    title: 'چند محصول به‌صورت گروهی حذف شدند',
    subtitle: 'کالاهای انتخاب‌شده از فروشگاه حذف شدند.',
    icon: Package,
    badgeCls: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  },
  PRODUCTS_BULK_STATUS_UPDATED: {
    title: 'وضعیت چند محصول تغییر یافت',
    subtitle: 'وضعیت فروش گروهی از کالاها به‌روزرسانی شد.',
    icon: Package,
    badgeCls: 'bg-primary/15 text-primary border-primary/30',
  },
  PRODUCTS_BULK_SYNC_QUEUED: {
    title: 'ارسال گروهی کالاها به باسلام',
    subtitle: 'محصولات انتخاب‌شده در صف ارسال به غرفه باسلام قرار گرفتند.',
    icon: Store,
    badgeCls: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  },
  PRODUCT_PUBLISH_QUEUED: {
    title: 'محصول به غرفه باسلام ارسال شد',
    subtitle: 'درخواست انتشار کالا در غرفه باسلام ثبت و پردازش شد.',
    icon: Store,
    badgeCls: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  },
  PRODUCTS_IMPORTED: {
    title: 'ثبت گروهی کالاها با فایل اکسل',
    subtitle: 'کالاهای فایل اکسل بررسی و وارد فروشگاه شدند.',
    icon: FileSpreadsheet,
    badgeCls: 'bg-primary/15 text-primary border-primary/30',
  },
  MARKETPLACE_CONNECT_DEMO: {
    title: 'اتصال به غرفه باسلام برقرار شد',
    subtitle: 'ارتباط امن بین پنل رسانا و غرفه باسلام فعال شد.',
    icon: Store,
    badgeCls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  MARKETPLACE_DISCONNECTED: {
    title: 'اتصال غرفه باسلام قطع شد',
    subtitle: 'ارتباط فروشگاه با غرفه باسلام متوقف شد.',
    icon: Store,
    badgeCls: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  },
  MARKETPLACE_MANUAL_SYNC: {
    title: 'همگام‌سازی کامل با غرفه باسلام',
    subtitle: 'تمامی کالاهای فعال به غرفه باسلام ارسال و به‌روزرسانی شدند.',
    icon: RefreshCw,
    badgeCls: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  },
  ORDER_CREATED: {
    title: 'سفارش جدید ثبت شد',
    subtitle: 'یک سفارش تازه از غرفه باسلام دریافت و ثبت شد.',
    icon: ShoppingBag,
    badgeCls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  ORDER_STATUS_UPDATED: {
    title: 'وضعیت سفارش تغییر یافت',
    subtitle: 'مرحله پردازش یا ارسال سفارش به‌روزرسانی شد.',
    icon: ShoppingBag,
    badgeCls: 'bg-primary/15 text-primary border-primary/30',
  },
  AI_CONTENT_GENERATED: {
    title: 'متن هوشمند محصول تولید شد',
    subtitle: 'عنوان و توضیحات پیشنهادی برای معرفی بهتر کالا آماده شد.',
    icon: Sparkles,
    badgeCls: 'bg-accent/15 text-accent border-accent/30',
  },
  USER_LOGIN: {
    title: 'ورود به پنل فروشگاه',
    subtitle: 'کاربر با موفقیت وارد حساب کاربری خود شد.',
    icon: UserCheck,
    badgeCls: 'bg-primary/15 text-primary border-primary/30',
  },
  USER_REGISTER: {
    title: 'ثبت فروشگاه جدید',
    subtitle: 'حساب کاربری و فروشگاه جدید ایجاد شد.',
    icon: UserCheck,
    badgeCls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  ORG_UPDATED: {
    title: 'تنظیمات فروشگاه ذخیره شد',
    subtitle: 'مشخصات فروشگاه یا زمان به‌روزرسانی تغییر یافت.',
    icon: Settings,
    badgeCls: 'bg-primary/15 text-primary border-primary/30',
  },
  MEMBER_ADDED: {
    title: 'همکار جدید اضافه شد',
    subtitle: 'دسترسی برای همکار تازه در فروشگاه ثبت گردید.',
    icon: UserCheck,
    badgeCls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  SYNC_JOB_RETRY: {
    title: 'تلاش مجدد ارسال کالا',
    subtitle: 'ارسال کالای ناموفق دوباره انجام شد.',
    icon: RefreshCw,
    badgeCls: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  },
};

function buildFriendlyDetails(log: any): string {
  const meta = log.metadata;
  if (!meta || typeof meta !== 'object') {
    return ACTION_MAP[log.action]?.subtitle || 'عملیات در سیستم ثبت شد.';
  }

  const parts: string[] = [];
  if (meta.summary) parts.push(String(meta.summary));
  if (meta.title) parts.push(`نام کالا: ${meta.title}`);
  if (meta.orderNumber) parts.push(`شماره سفارش: ${meta.orderNumber}`);
  if (typeof meta.totalAmount === 'number') parts.push(`مبلغ: ${formatToman(meta.totalAmount)}`);
  if (typeof meta.count === 'number') parts.push(`تعداد: ${toPersianDigits(meta.count)} مورد`);
  if (typeof meta.importedRows === 'number') parts.push(`${toPersianDigits(meta.importedRows)} کالا ثبت شد`);
  if (typeof meta.synced === 'number') parts.push(`${toPersianDigits(meta.synced)} کالا در باسلام منتشر شد`);
  if (meta.message) parts.push(String(meta.message));

  if (parts.length > 0) return parts.join(' · ');
  return ACTION_MAP[log.action]?.subtitle || 'جزئیات عملیات با موفقیت ثبت شده است.';
}

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [resultFilter, setResultFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (resultFilter !== 'ALL') params.set('result', resultFilter);

      const res = await fetch(`/api/activity?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.logs) setLogs(data.logs);
    } finally {
      setLoading(false);
    }
  }, [resultFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filteredLogs = useMemo(() => {
    if (categoryFilter === 'ALL') return logs;
    return logs.filter((log) => {
      if (categoryFilter === 'PRODUCTS') {
        return log.resource === 'Product' || log.resource === 'ImportJob';
      }
      if (categoryFilter === 'BASALAM') {
        return (
          log.resource === 'MarketplaceConnection' ||
          log.resource === 'SyncJob' ||
          log.action.includes('PUBLISH') ||
          log.action.includes('SYNC')
        );
      }
      if (categoryFilter === 'ORDERS') return log.resource === 'Order';
      if (categoryFilter === 'AI') return log.resource === 'AIContentGeneration';
      if (categoryFilter === 'SETTINGS') {
        return log.resource === 'Organization' || log.resource === 'Auth';
      }
      return true;
    });
  }, [logs, categoryFilter]);

  return (
    <div className="space-y-5 text-start pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <History className="w-6 h-6 text-primary" />
            <span>تاریخچه کارهای انجام‌شده</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            مرور ساده تمام کارهایی که شما یا همکارانتان در فروشگاه و غرفه باسلام انجام داده‌اید
          </p>
        </div>

        <button
          type="button"
          onClick={loadLogs}
          className="h-10 px-4 rounded-xl border border-border bg-card hover:border-primary/40 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-primary ${loading ? 'animate-spin' : ''}`} />
          <span>بروزرسانی فهرست</span>
        </button>
      </div>

      {/* Simple Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border p-3.5 rounded-2xl">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'ALL', label: 'همه کارها' },
            { id: 'PRODUCTS', label: 'محصولات' },
            { id: 'BASALAM', label: 'غرفه باسلام' },
            { id: 'ORDERS', label: 'سفارش‌ها' },
            { id: 'AI', label: 'متن هوشمند' },
            { id: 'SETTINGS', label: 'تنظیمات و ورود' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold transition-colors ${
                categoryFilter === cat.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-muted-foreground hover:text-foreground'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <select
          value={resultFilter}
          onChange={(e) => setResultFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-border bg-secondary text-xs font-bold"
        >
          <option value="ALL">همه وضعیت‌ها</option>
          <option value="SUCCESS">فقط کارهای موفق</option>
          <option value="FAILURE">فقط موارد دارای خطا</option>
        </select>
      </div>

      {/* Friendly Timeline Cards */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-card border border-border animate-pulse" />
          ))}
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center space-y-3">
          <History className="w-10 h-10 text-primary mx-auto opacity-75" />
          <p className="text-sm font-bold text-foreground">هنوز کاری در این بخش ثبت نشده است</p>
          <p className="text-xs text-muted-foreground">
            هر زمان محصولی ثبت کنید یا به غرفه باسلام بفرستید، گزارش ساده آن اینجا نمایش داده می‌شود.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLogs.map((log) => {
            const meta = ACTION_MAP[log.action] || {
              title: 'فعالیت فروشگاه',
              subtitle: 'یک عملیات در فروشگاه انجام شد.',
              icon: History,
              badgeCls: 'bg-primary/15 text-primary border-primary/30',
            };
            const Icon = meta.icon;
            const isFailure = log.result === 'FAILURE';

            return (
              <article
                key={log.id}
                className="bg-card border border-border hover:border-primary/35 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                      isFailure
                        ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                        : meta.badgeCls
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-black text-foreground">{meta.title}</h2>
                      {isFailure ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                          <AlertTriangle className="w-3 h-3" />
                          نیازمند بررسی
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" />
                          انجام شد
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {buildFriendlyDetails(log)}
                    </p>
                  </div>
                </div>

                <div className="sm:text-end shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-1 text-[11px] text-muted-foreground border-t sm:border-t-0 border-border pt-2.5 sm:pt-0">
                  <span className="inline-flex items-center gap-1 font-bold text-foreground">
                    <Clock className="w-3.5 h-3.5 text-primary" />
                    {formatRelativeTime(log.createdAt)}
                  </span>
                  <span>{formatJalaliDate(log.createdAt, true)}</span>
                  <span className="text-[10px] opacity-80">
                    انجام‌دهنده: {log.actorEmail || 'سیستم'}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
