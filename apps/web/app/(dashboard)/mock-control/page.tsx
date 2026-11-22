'use client';

import React, { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/Toast';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatJalaliDate, formatRial, formatToman, toPersianDigits, ChannelType } from '@resana/shared';
import {
  SlidersHorizontal,
  Zap,
  CheckCircle2,
  XCircle,
  Database,
  RefreshCw,
  AlertTriangle,
  Flame,
  ShieldCheck,
  Package,
} from 'lucide-react';

interface MockListing {
  channelListingId: string;
  channel: ChannelType;
  title: string;
  description: string;
  channelPrice: number;
  currency: 'RIAL' | 'TOMAN';
  images: string[];
  status: string;
  rejectionReason?: string;
  submittedAt: string;
  expiresAt?: string;
}

export default function MockControlPage() {
  const [chaosLevel, setChaosLevel] = useState<number>(0.15);
  const [forceReject, setForceReject] = useState<boolean>(false);
  const [listings, setListings] = useState<MockListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ChannelType>('DIGIKALA');
  const [isUpdating, setIsUpdating] = useState(false);

  const { showToast } = useToast();

  const fetchMockState = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/mock-control');
      const data = await res.json();
      if (res.ok) {
        setChaosLevel(data.config.chaosLevel);
        setForceReject(data.config.forceReject);
        setListings(data.listings || []);
      }
    } catch {
      showToast('error', 'خطا در بارگذاری وضعیت شبیه‌ساز');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMockState();
  }, []);

  const handleUpdateChaos = async (newLevel: number) => {
    setChaosLevel(newLevel);
    try {
      const res = await fetch('/api/mock-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'setChaos', chaosLevel: newLevel }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('info', data.message);
      }
    } catch {
      showToast('error', 'خطا در تغییر سطح آشوب');
    }
  };

  const handleToggleForceReject = async () => {
    const nextVal = !forceReject;
    setForceReject(nextVal);
    try {
      const res = await fetch('/api/mock-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggleForceReject', forceReject: nextVal }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast(nextVal ? 'warning' : 'info', data.message);
      }
    } catch {
      showToast('error', 'خطا در تغییر وضعیت رد اجباری');
    }
  };

  const handleForceApprove = async () => {
    setIsUpdating(true);
    try {
      const res = await fetch('/api/mock-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'forceApprove' }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('success', data.message);
        await fetchMockState();
      }
    } catch {
      showToast('error', 'خطا در تایید کالاهای در انتظار');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleForceReject = async () => {
    setIsUpdating(true);
    try {
      const res = await fetch('/api/mock-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'forceReject' }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('warning', data.message);
        await fetchMockState();
      }
    } catch {
      showToast('error', 'خطا در رد کالاهای در انتظار');
    } finally {
      setIsUpdating(false);
    }
  };

  const filteredListings = listings.filter((l) => l.channel === activeTab);

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-foreground">
              پنل کنترل <span className="text-primary font-bold">شبیه‌ساز مارکت‌ها</span> (Mock Control)
            </h1>
            <span className="text-[11px] font-bold bg-amber-500/15 text-amber-600 px-2.5 py-0.5 rounded-full border border-amber-500/20">
              ویژه دمو و ارزیابی معماری
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            تزریق خطاهای تصادفی، تست مکانیزم تلاش مجدد (Retry) صف، و بازرسی زنده کالاهای ذخیره شده در هر مارکت‌پلیس
          </p>
        </div>

        <button
          onClick={fetchMockState}
          className="flex items-center gap-1.5 h-11 px-4 rounded-xl border border-foreground bg-transparent text-foreground text-xs font-bold hover:bg-foreground/5 transition-colors shadow-xs"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>بروزرسانی داده‌ها</span>
        </button>
      </div>

      {/* Control Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-start">
        {/* Chaos Injection Card */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">سطح آشوب شبیه‌ساز (Chaos Level)</h2>
              <p className="text-xs text-muted-foreground">احتمال تزریق خطای ۵۰۳ و تایم‌اوت تصادفی در شبکه</p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">درصد شکست تصادفی:</span>
              <span className="font-extrabold text-sm text-primary font-mono">
                {toPersianDigits(Math.round(chaosLevel * 100))}٪
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={chaosLevel}
              onChange={(e) => handleUpdateChaos(parseFloat(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />

            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>۰٪ (بدون خطا)</span>
              <span>۱۵٪ (پیش‌فرض واقع‌گرایانه)</span>
              <span>۱۰۰٪ (خرابی کامل شبکه)</span>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground bg-secondary/50 p-3 rounded-xl leading-relaxed">
            با افزایش این مقدار، ورکر در زمان انتشار یا تغییر قیمت با خطای 503 مواجه می‌شود و الگوریتم بازگشت نمایی (Exponential Backoff) با ۳ بار تلاش مجدد خودکار اجرا خواهد شد.
          </p>
        </div>

        {/* Manual Actions Card */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">اقدامات ناظر دیجی‌کالا</h2>
              <p className="text-xs text-muted-foreground">کنترل دستی صف بازبینی برای تسریع فرایند دمو</p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {/* Force Reject Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-secondary/40">
              <div>
                <span className="text-xs font-bold text-foreground block">رد اجباری کالاها توسط ناظر:</span>
                <span className="text-[11px] text-muted-foreground">
                  کالاهای جدید در صف دیجی‌کالا با دلیل رد Persian رد خواهند شد
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleForceReject}
                className={`w-12 h-6 rounded-full transition-colors relative ${
                  forceReject ? 'bg-rose-500' : 'bg-muted-foreground/30'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform absolute top-0.5 ${
                    forceReject ? 'start-6.5' : 'start-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Force Approve Button */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={handleForceApprove}
                disabled={isUpdating}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 transition-colors shadow-xs active:scale-95 disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>تایید فوری همه (Approve)</span>
              </button>

              <button
                onClick={handleForceReject}
                disabled={isUpdating}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600 transition-colors shadow-xs active:scale-95 disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>رد فوری همه (Reject)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Live Store Inspector */}
      <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-5 text-start">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">بازرس انبار شبیه‌سازها (Marketplace Stores Inspector)</h2>
              <p className="text-xs text-muted-foreground">
                اثبات عینی ذخیره کالا در انبار هر مارکت‌پلیس با قیمت و واحد پولی مختص به آن مارکت
              </p>
            </div>
          </div>

          {/* Market Tabs */}
          <div className="flex items-center gap-1 bg-secondary/80 p-1 rounded-xl text-xs font-medium">
            <button
              onClick={() => setActiveTab('DIGIKALA')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                activeTab === 'DIGIKALA' ? 'bg-card text-foreground font-bold shadow-xs' : 'text-muted-foreground'
              }`}
            >
              دیجی‌کالا ({toPersianDigits(listings.filter((l) => l.channel === 'DIGIKALA').length)})
            </button>
            <button
              onClick={() => setActiveTab('BASALAM')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                activeTab === 'BASALAM' ? 'bg-card text-foreground font-bold shadow-xs' : 'text-muted-foreground'
              }`}
            >
              باسلام ({toPersianDigits(listings.filter((l) => l.channel === 'BASALAM').length)})
            </button>
            <button
              onClick={() => setActiveTab('DIVAR')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                activeTab === 'DIVAR' ? 'bg-card text-foreground font-bold shadow-xs' : 'text-muted-foreground'
              }`}
            >
              دیوار ({toPersianDigits(listings.filter((l) => l.channel === 'DIVAR').length)})
            </button>
          </div>
        </div>

        {/* Listings in Target Mock */}
        {loading ? (
          <div className="p-8 text-center text-xs text-muted-foreground">در حال بارگذاری اقلام انبار...</div>
        ) : filteredListings.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground space-y-1">
            <Package className="w-8 h-8 mx-auto opacity-40 text-primary" />
            <p className="text-xs font-semibold">هیچ کالایی در انبار شبیه‌ساز این کانال ثبت نشده است.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredListings.map((item) => (
              <div
                key={item.channelListingId}
                className="bg-secondary/30 border border-border rounded-2xl p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-primary">{item.channelListingId}</span>
                  <StatusBadge status={item.status} />
                </div>

                <h3 className="text-xs font-bold text-foreground line-clamp-1">{item.title}</h3>

                <div className="text-xs flex items-center justify-between border-t border-border pt-2">
                  <span className="text-muted-foreground">قیمت ثبت‌شده:</span>
                  <span className="font-extrabold text-foreground">
                    {item.currency === 'RIAL' ? formatRial(item.channelPrice) : formatToman(item.channelPrice)}
                  </span>
                </div>

                {item.rejectionReason && (
                  <p className="text-[11px] text-rose-600 bg-rose-50 dark:bg-rose-950/40 p-2 rounded-lg border border-rose-200 dark:border-rose-800">
                    علت رد: {item.rejectionReason}
                  </p>
                )}

                {item.expiresAt && (
                  <div className="text-[10px] text-muted-foreground">
                    انقضای آگهی: {formatJalaliDate(item.expiresAt, false)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
