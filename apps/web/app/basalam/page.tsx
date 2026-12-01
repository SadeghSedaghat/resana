'use client';

import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  Star,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Plug,
  PowerOff,
  Lock,
  ExternalLink,
  ShoppingBag,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  PackageOpen,
  Code2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { formatToman, formatJalaliDate, toPersianDigits } from '@resana/shared';
import { useToast } from '@/components/ui/Toast';

interface BoothProduct {
  id: string;
  listingId: string;
  externalId: string;
  sku: string;
  title: string;
  description: string;
  price: number;
  originalPrice: number | null;
  discountPercent: number;
  stock: number;
  categoryId: string;
  categoryNameFa: string;
  images: string[];
  status: string;
  productStatus: string;
  lastSyncedAt: string | null;
  salamApiPayload: {
    vendor_id: number;
    name: string;
    photo: number;
    photos: number[];
    brief: string;
    description: string;
    preparation_days: number;
    weight: number;
    package_weight: number;
    primary_price: number;
    stock: number;
    sku: string;
    category_id: string;
  };
}

interface ApiTraceEntry {
  id: string;
  timestamp: string;
  method: string;
  endpoint: string;
  statusCode: number;
  summaryFa: string;
}

interface BoothResponse {
  authenticated: boolean;
  seller?: {
    organizationName: string;
    storeName: string;
    email: string;
    role: string;
  };
  booth: {
    vendorId: number;
    vendorIdentifier?: string;
    vendorName: string;
    city: string;
    rating: number;
    reviewsCount: number;
    followersCount: number;
    satisfactionPercent: number;
    isSimulated: boolean;
    docsUrl: string;
    scopes: string[];
  } | null;
  connection: {
    provider: string;
    status: string;
    oauthFlow?: string;
    clientId?: string;
    tokenType?: string;
    expiresAt?: string | null;
    connectedAt: string | null;
    lastSyncedAt: string | null;
    lastError: string | null;
    encryptionAlgorithm: string;
    encryptedTokenPreview: string | null;
    encryptionLevel: 'HIGH' | 'LOW';
    encryptionLevelLabel: 'بالا' | 'پایین';
    encryptionIssueReason: string | null;
    syncedProducts: number;
    syncableRasanaProductsCount: number;
    pendingJobs: number;
    failedJobs: number;
    simulatedFailureMode: string;
  } | null;
  products: BoothProduct[];
  stats: {
    ordersCount: number;
    totalSalesToman: number;
  } | null;
  recentOrders: {
    id: string;
    orderNumber: string;
    totalAmount: number;
    status: string;
    orderedAt: string;
    customerName: string;
  }[];
  apiTraces?: ApiTraceEntry[];
}

function BasalamReplicaInner() {
  const { showToast } = useToast();
  const searchParams = useSearchParams();
  const [data, setData] = useState<BoothResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [orderingId, setOrderingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [showSecurityGuide, setShowSecurityGuide] = useState(false);

  const fetchBooth = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/basalam/booth', { cache: 'no-store' });
      const json = await res.json();
      setData(json);
    } catch {
      showToast('error', 'خطا در دریافت اطلاعات غرفه باسلام');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchBooth();
  }, [fetchBooth]);

  useEffect(() => {
    const oauthResult = searchParams.get('oauth');
    const oauthErr = searchParams.get('oauth_error');
    if (oauthResult === 'connected') {
      showToast(
        'success',
        'مجوز باسلام تایید و توکن دسترسی (OAuth 2.0) با رمزنگاری امن ذخیره شد.'
      );
    } else if (oauthErr) {
      showToast(
        'warning',
        oauthErr === 'access_denied'
          ? 'تایید دسترسی در صفحه باسلام لغو شد.'
          : `خطا در فرآیند اتصال OAuth باسلام (${oauthErr})`
      );
    }
  }, [searchParams, showToast]);

  const handleStartOAuth = () => {
    window.location.href = '/api/integrations/basalam/oauth/start?returnTo=/basalam';
  };

  const handleIntegrationAction = async (
    action: 'disconnect' | 'sync',
    successFallback: string
  ) => {
    setBusyAction(action);
    try {
      const res = await fetch(`/api/integrations/BASALAM/${action}`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        showToast('error', json.error || 'مشکلی در ارتباط با غرفه باسلام پیش آمد.');
      } else {
        showToast('success', json.message || successFallback);
      }
      await fetchBooth();
    } catch {
      showToast('error', 'خطا در برقراری ارتباط با غرفه باسلام');
    } finally {
      setBusyAction(null);
    }
  };

  const handleFailureModeChange = async (mode: string) => {
    setBusyAction('failure');
    try {
      const res = await fetch('/api/integrations/BASALAM/simulate-failure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      const json = await res.json();
      if (res.ok) {
        showToast('info', json.message);
        await fetchBooth();
      } else {
        showToast('error', json.error || 'تغییر وضعیت آزمایشی انجام نشد');
      }
    } catch {
      showToast('error', 'خطا در تنظیم حالت آزمایشی');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRepairSecurity = async () => {
    setBusyAction('repair');
    try {
      await fetch('/api/integrations/BASALAM/simulate-failure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'NONE' }),
      });
      setShowSecurityGuide(false);
      // Re-run real Basalam SSO OAuth consent flow to issue a fresh encrypted token
      window.location.href = '/api/integrations/basalam/oauth/start?returnTo=/basalam';
    } catch {
      showToast('error', 'خطا در شروع مجدد اتصال امن');
      setBusyAction(null);
    }
  };

  const handleTestOrderFromBooth = async (product: BoothProduct) => {
    setOrderingId(product.id);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceProvider: 'BASALAM',
          customerName: 'مریم بهرامی (خریدار باسلام)',
          customerPhone: '09123456789',
          customerCity: 'تهران',
          shippingAddress: 'تهران، خیابان انقلاب، پلاک ۴۲',
          shippingMethod: 'پست پیشتاز باسلام',
          paymentStatus: 'PAID',
          items: [
            {
              productId: product.id,
              sku: product.sku,
              title: product.title,
              quantity: 1,
              unitPrice: product.price,
            },
          ],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast('error', json.error || 'ثبت سفارش آزمایشی ناموفق بود');
      } else {
        showToast(
          'success',
          `سفارش ${json.order?.orderNumber || ''} با موفقیت ثبت شد.`
        );
        await fetchBooth();
      }
    } catch {
      showToast('error', 'خطا در ثبت سفارش آزمایشی');
    } finally {
      setOrderingId(null);
    }
  };

  const categories = useMemo(() => {
    const items = data?.products || [];
    const seen = new Map<string, string>();
    items.forEach((p) => {
      if (!seen.has(p.categoryId)) {
        seen.set(p.categoryId, p.categoryNameFa);
      }
    });
    return Array.from(seen.entries()).map(([id, nameFa]) => ({ id, nameFa }));
  }, [data?.products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.products || []).filter((p) => {
      const matchCat = activeCategory === 'ALL' || p.categoryId === activeCategory;
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.externalId.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [data?.products, activeCategory, search]);

  const isConnected = data?.connection?.status === 'CONNECTED';
  const isSecurityHigh = data?.connection?.encryptionLevel === 'HIGH';

  return (
    <div dir="rtl" className="min-h-screen bg-[#F7F8FA] text-[#1F2937] font-sans">
      {/* Simulation Disclaimer Strip */}
      <div className="bg-[#1F2937] text-[#F9FAFB] text-[11px] py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FF5C00] text-white font-bold text-[10px]">
              پیش‌نمایش آزمایشی باسلام
            </span>
            <span className="text-[#D1D5DB]">
              شبیه‌ساز کامل غرفه باسلام و پروتکل SalamAPI (OAuth 2.0 + آپلود دودرحله‌ای تصویر و کالا مطابق developers.basalam.com)
            </span>
          </div>
          <Link
            href="/overview"
            className="inline-flex items-center gap-1 text-[#FDBA74] hover:text-white font-bold"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>بازگشت به پیشخوان رسانا</span>
          </Link>
        </div>
      </div>

      {/* Basalam Top Marketplace Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E5E7EB] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <img
              src="/images/basalam-logo.png"
              alt="لوگوی باسلام"
              className="h-12 w-auto object-contain"
            />
            <div className="hidden sm:block border-s border-[#E5E7EB] ps-3">
              <span className="text-xs font-extrabold text-[#374151] block">بازار بی‌مرز</span>
              <span className="text-[10px] text-[#6B7280] block">
                نمایش زنده کالاهای ارسالی از رسانا
              </span>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex-1 max-w-xl hidden md:block">
            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجو در محصولات این غرفه..."
                className="w-full h-10 ps-4 pe-11 rounded-xl bg-[#F3F4F6] border border-transparent focus:border-[#FF5C00]/40 focus:bg-white text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none transition-all"
              />
              <button
                type="button"
                aria-label="جستجو"
                className="w-8 h-8 rounded-lg bg-[#FF5C00] text-white flex items-center justify-center absolute end-1 top-1"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Header Nav Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/orders"
              className="h-9 px-3 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-xs font-bold text-[#374151] inline-flex items-center gap-1.5"
            >
              <ShoppingBag className="w-4 h-4 text-[#FF5C00]" />
              <span className="hidden sm:inline">سفارش‌های غرفه</span>
              {data?.stats && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#FFF0E6] text-[#FF5C00] text-[10px] font-black">
                  {toPersianDigits(data.stats.ordersCount)}
                </span>
              )}
            </Link>

            <Link
              href="/products"
              className="h-9 px-3.5 rounded-xl bg-[#FF5C00] hover:bg-[#E55300] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
            >
              <span>مدیریت کالاها در رسانا</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {loading ? (
          <div className="space-y-4">
            <div className="h-44 rounded-3xl bg-white border border-[#E5E7EB] animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-72 rounded-2xl bg-white border border-[#E5E7EB] animate-pulse" />
              ))}
            </div>
          </div>
        ) : !data?.authenticated || !data.booth || !data.connection ? (
          <div className="bg-white border border-[#E5E7EB] rounded-3xl p-10 text-center max-w-xl mx-auto space-y-4 shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-[#FFF0E6] text-[#FF5C00] mx-auto flex items-center justify-center">
              <Lock className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-black text-[#111827]">ورود برای مشاهده غرفه شما</h1>
            <p className="text-sm text-[#6B7280] leading-relaxed">
              برای دیدن کالاهایی که از پنل رسانا به غرفه خود فرستاده‌اید و تنظیم اتصال OAuth غرفه، ابتدا وارد حساب خود شوید.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                href="/login"
                className="h-11 px-6 rounded-xl bg-[#FF5C00] text-white text-sm font-bold inline-flex items-center gap-2 hover:bg-[#E55300]"
              >
                <span>ورود به پنل فروشنده</span>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Mobile Search */}
            <div className="md:hidden relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجو در کالاهای غرفه..."
                className="w-full h-10 ps-4 pe-10 rounded-xl bg-white border border-[#E5E7EB] text-xs"
              />
              <Search className="w-4 h-4 text-[#9CA3AF] absolute end-3 top-3" />
            </div>

            {/* Booth Identity Card */}
            <section className="bg-white border border-[#E5E7EB] rounded-3xl overflow-hidden shadow-xs">
              <div className="h-24 sm:h-28 bg-linear-to-l from-[#FF5C00]/15 via-[#FF8A47]/10 to-[#FFF7F2] border-b border-[#F3F4F6] px-6 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#9A3412]">
                  <Sparkles className="w-4 h-4 text-[#FF5C00]" />
                  <span>غرفه آنلاین متصل به رسانا · شناسه غرفه: {toPersianDigits(data.booth.vendorId)}</span>
                </div>

                {isSecurityHigh ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>سطح امنیت رمزنگاری: بالا</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSecurityGuide(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border bg-[#FEF2F2] text-[#DC2626] border-[#FECACA] hover:bg-[#FEE2E2]"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>سطح امنیت رمزنگاری: پایین (برای رفع کلیک کنید)</span>
                  </button>
                )}
              </div>

              <div className="px-5 sm:px-7 pb-6 -mt-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
                <div className="flex items-end gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-md flex items-center justify-center shrink-0 overflow-hidden p-1.5">
                    <div className="w-full h-full rounded-xl bg-[#FFF4EE] flex items-center justify-center p-1.5">
                      <img
                        src="/images/basalam-mark.png"
                        alt="نماد باسلام"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </div>
                  <div className="pt-8 sm:pt-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-xl sm:text-2xl font-black text-[#111827]">
                        غرفه {data.booth.vendorName}
                      </h1>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFF0E6] text-[#FF5C00]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {isConnected ? 'متصل از طریق OAuth باسلام' : 'در انتظار اتصال'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B7280]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#9CA3AF]" />
                        {data.booth.city}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#111827] font-bold">
                        <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                        {toPersianDigits(data.booth.rating)} ({toPersianDigits(data.booth.reviewsCount)} نظر)
                      </span>
                      <span>{toPersianDigits(data.booth.satisfactionPercent)}٪ رضایت خریداران</span>
                      <span>{toPersianDigits(data.booth.followersCount)} دنبال‌کننده</span>
                    </div>
                  </div>
                </div>

                {/* Booth Metrics */}
                <div className="grid grid-cols-3 gap-3 sm:gap-4 bg-[#F9FAFB] border border-[#E5E7EB] rounded-2xl px-4 py-3 text-center">
                  <div>
                    <span className="text-[11px] text-[#6B7280] block">کالاهای غرفه</span>
                    <span className="text-base font-black text-[#111827]">
                      {toPersianDigits(data.products.length)}
                    </span>
                  </div>
                  <div className="border-x border-[#E5E7EB] px-3">
                    <span className="text-[11px] text-[#6B7280] block">سفارش‌های غرفه</span>
                    <span className="text-base font-black text-[#FF5C00]">
                      {toPersianDigits(data.stats?.ordersCount || 0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#6B7280] block">آخرین ارسال کالا</span>
                    <span className="text-xs font-bold text-[#374151] mt-0.5 block">
                      {data.connection.lastSyncedAt
                        ? formatJalaliDate(data.connection.lastSyncedAt, false)
                        : 'هنوز انجام نشده'}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* OAuth2 Step-by-Step Connection & Sync Control Bar */}
            <section className="bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#FF5C00]" />
                    <h2 className="text-sm font-black text-[#111827]">
                      اتصال رسمی غرفه باسلام به رسانا (فرآیند مرحله‌به‌مرحله OAuth 2.0)
                    </h2>
                  </div>
                  <p className="text-xs text-[#6B7280]">
                    {isConnected
                      ? `توکن دسترسی باسلام صادر شده است (${toPersianDigits(data.connection.syncableRasanaProductsCount)} کالای آماده فروش در رسانا آماده ارسال به این غرفه هستند).`
                      : 'برای لینک کردن رسانا به این غرفه، روی دکمه نارنجی کلیک کنید تا وارد صفحه تایید مجوز رسمی باسلام (/basalam/accounts/sso) شوید.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!isConnected ? (
                    <button
                      type="button"
                      onClick={handleStartOAuth}
                      className="h-10 px-4 rounded-xl bg-[#FF5C00] hover:bg-[#E55300] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
                    >
                      <Plug className="w-4 h-4" />
                      <span>اتصال به باسلام (ورود به صفحه مجوز SSO)</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          handleIntegrationAction(
                            'sync',
                            'محصولات فعال رسانا با آپلود دو مرحله‌ای (/v1/files و /v1/vendors/products) در غرفه باسلام ثبت شدند.'
                          )
                        }
                        className="h-10 px-4 rounded-xl bg-[#FF5C00] hover:bg-[#E55300] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`w-4 h-4 ${busyAction === 'sync' ? 'animate-spin' : ''}`}
                        />
                        <span>
                          {busyAction === 'sync' ? 'در حال ارسال...' : 'ارسال و به‌روزرسانی کالاها از رسانا'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          handleIntegrationAction('disconnect', 'اتصال و توکن دسترسی غرفه باسلام باطل شد.')
                        }
                        className="h-10 px-3.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                      >
                        <PowerOff className="w-4 h-4" />
                        <span>قطع اتصال و ابطال توکن</span>
                      </button>
                    </>
                  )}

                  <select
                    aria-label="آزمایش وضعیت‌های خطا"
                    value={data.connection.simulatedFailureMode}
                    disabled={busyAction !== null}
                    onChange={(e) => handleFailureModeChange(e.target.value)}
                    className="h-10 px-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] text-xs font-semibold text-[#374151]"
                  >
                    <option value="NONE">وضعیت ارتباط: عادی</option>
                    <option value="AUTH">آزمایش: مشکل کلید امنیتی (401)</option>
                    <option value="RATE_LIMIT">آزمایش: شلوغی سرور باسلام (429)</option>
                    <option value="NETWORK">آزمایش: قطعی موقت اینترنت (503)</option>
                    <option value="VALIDATION">آزمایش: نقص اطلاعات محصول (422)</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setShowTechDetails((v) => !v)}
                    className="h-10 px-3.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-xs font-bold text-[#374151] inline-flex items-center gap-1.5"
                  >
                    <Code2 className="w-4 h-4 text-[#FF5C00]" />
                    <span>اطلاعات فنی و لاگ SalamAPI</span>
                    {showTechDetails ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {!isSecurityHigh && (
                <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{data.connection.encryptionIssueReason}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSecurityGuide(true)}
                    className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white font-bold hover:bg-[#B91C1C]"
                  >
                    راهنمایی و رفع مشکل
                  </button>
                </div>
              )}

              {data.connection.lastError && (
                <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>پیام اخیر سیستم: {data.connection.lastError}</span>
                </div>
              )}

              {/* Collapsible SalamAPI OAuth2 & Protocol Inspector */}
              {showTechDetails && (
                <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-4 space-y-4 text-xs">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h3 className="font-black text-[#111827] flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                        <span>وضعیت توکن OAuth 2.0 و رمزنگاری</span>
                      </h3>
                      <div className="bg-white border border-[#E5E7EB] rounded-lg p-3 space-y-1.5 text-[11px]" dir="ltr">
                        <div className="flex justify-between">
                          <span className="text-[#6B7280]">Flow:</span>
                          <span className="font-bold text-[#111827]">Authorization Code Flow</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#6B7280]">client_id:</span>
                          <span className="text-[#111827]">{data.connection.clientId}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#6B7280]">vendor_id:</span>
                          <span className="font-bold text-[#FF5C00]">{data.booth.vendorId}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#6B7280]">Encryption:</span>
                          <span className="font-bold text-[#059669]">{data.connection.encryptionAlgorithm}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[#6B7280]">Encrypted Bundle:</span>
                          <span className="text-[#111827] truncate">
                            {data.connection.encryptedTokenPreview || 'Not connected'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[#6B7280]">Scopes:</span>
                          <span className="text-[#374151] text-right">{data.booth.scopes.join(', ')}</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="font-black text-[#111827]">مسیرهای رسمی پیاده‌سازی‌شده (SalamAPI)</h3>
                        <a
                          href={data.booth.docsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#FF5C00] hover:underline inline-flex items-center gap-1 font-bold"
                        >
                          <span>developers.basalam.com</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <div className="bg-white border border-[#E5E7EB] rounded-lg p-3 space-y-1 text-[11px] text-[#374151]" dir="ltr">
                        <div>GET  /basalam/accounts/sso (OAuth Consent)</div>
                        <div>POST /api/mock-basalam/oauth/token (auth.basalam.com)</div>
                        <div>GET  /api/mock-basalam/v1/users/me (core.basalam.com)</div>
                        <div>POST /api/mock-basalam/v1/files (file_type=product.photo)</div>
                        <div>POST /api/mock-basalam/v1/vendors/{data.booth.vendorId}/products</div>
                      </div>
                    </div>
                  </div>

                  {/* Live API Protocol Trace */}
                  <div className="space-y-2">
                    <h3 className="font-black text-[#111827]">ردیابی زنده فراخوانی‌های سرور شبیه‌ساز باسلام</h3>
                    {!data.apiTraces || data.apiTraces.length === 0 ? (
                      <div className="bg-white border border-[#E5E7EB] rounded-lg p-3 text-[#6B7280] text-[11px]">
                        هنوز درخواستی ثبت نشده است؛ پس از اتصال یا ارسال کالا، مراحل ارتباط اینجا ثبت می‌شوند.
                      </div>
                    ) : (
                      <div className="bg-white border border-[#E5E7EB] rounded-lg divide-y divide-[#F3F4F6] max-h-48 overflow-y-auto">
                        {data.apiTraces.map((tr) => (
                          <div key={tr.id} className="p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-2" dir="ltr">
                              <span
                                className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                                  tr.statusCode < 400
                                    ? 'bg-[#ECFDF5] text-[#059669]'
                                    : 'bg-[#FEF2F2] text-[#DC2626]'
                                }`}
                              >
                                {tr.statusCode}
                              </span>
                              <span className="font-bold text-[#111827]">{tr.method}</span>
                              <span className="text-[#4B5563]">{tr.endpoint}</span>
                            </div>
                            <span className="text-[#374151]">{tr.summaryFa}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Category Filter Pills */}
            {categories.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setActiveCategory('ALL')}
                  className={`h-9 px-4 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                    activeCategory === 'ALL'
                      ? 'bg-[#FF5C00] text-white'
                      : 'bg-white border border-[#E5E7EB] text-[#4B5563] hover:border-[#FF5C00]/40'
                  }`}
                >
                  همه کالاهای غرفه ({toPersianDigits(data.products.length)})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`h-9 px-4 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                      activeCategory === cat.id
                        ? 'bg-[#FF5C00] text-white'
                        : 'bg-white border border-[#E5E7EB] text-[#4B5563] hover:border-[#FF5C00]/40'
                    }`}
                  >
                    {cat.nameFa}
                  </button>
                ))}
              </div>
            )}

            {/* Basalam Booth Product Grid */}
            {filteredProducts.length === 0 ? (
              <div className="bg-white border border-[#E5E7EB] rounded-3xl p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#FFF0E6] text-[#FF5C00] mx-auto flex items-center justify-center">
                  <PackageOpen className="w-8 h-8" />
                </div>
                <h3 className="text-base font-black text-[#111827]">
                  هنوز کالایی در غرفه باسلام قرار نگرفته است
                </h3>
                <p className="text-xs text-[#6B7280] max-w-md mx-auto leading-relaxed">
                  {isConnected
                    ? 'کافی است دکمه «ارسال و به‌روزرسانی کالاها از رسانا» را بزنید تا محصولات آماده فروش شما با پروتکل دو مرحله‌ای باسلام در این غرفه منتشر شوند.'
                    : 'ابتدا روی دکمه «اتصال به باسلام» بزنید تا فرآیند تایید دسترسی (OAuth 2.0) انجام شود.'}
                </p>
                {isConnected ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      handleIntegrationAction(
                        'sync',
                        'محصولات فعال رسانا در غرفه باسلام قرار گرفتند.'
                      )
                    }
                    className="h-10 px-5 rounded-xl bg-[#FF5C00] text-white text-xs font-bold inline-flex items-center gap-2 hover:bg-[#E55300]"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>ارسال فوری کالاها به غرفه</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartOAuth}
                    className="h-10 px-5 rounded-xl bg-[#FF5C00] text-white text-xs font-bold inline-flex items-center gap-2 hover:bg-[#E55300]"
                  >
                    <Plug className="w-4 h-4" />
                    <span>اتصال رسمی به باسلام (OAuth 2.0)</span>
                  </button>
                )}
              </div>
            ) : (
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredProducts.map((product) => (
                  <article
                    key={product.id}
                    className="bg-white border border-[#E5E7EB] hover:border-[#FF5C00]/40 hover:shadow-md rounded-2xl overflow-hidden flex flex-col transition-all group"
                  >
                    <div className="relative h-52 bg-[#F3F4F6] overflow-hidden">
                      {product.images[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.title}
                          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-[#9CA3AF] gap-1.5">
                          <ShoppingBag className="w-10 h-10 opacity-50" />
                          <span className="text-[11px]">بدون تصویر کالا</span>
                        </div>
                      )}

                      {product.discountPercent > 0 && (
                        <span className="absolute top-3 start-3 px-2 py-0.5 rounded-lg bg-[#FF5C00] text-white text-[11px] font-black shadow-xs">
                          {toPersianDigits(product.discountPercent)}٪ تخفیف
                        </span>
                      )}

                      <span className="absolute bottom-2.5 end-2.5 px-2 py-0.5 rounded-md bg-white/95 backdrop-blur text-[10px] font-bold text-[#374151] border border-[#E5E7EB]">
                        کد غرفه: {product.externalId}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B7280]">
                          <span>{product.categoryNameFa}</span>
                          <span className="inline-flex items-center gap-0.5 font-bold text-[#111827]">
                            <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                            ۴.۸
                          </span>
                        </div>
                        <h3 className="text-sm font-extrabold text-[#111827] line-clamp-2 leading-snug">
                          {product.title}
                        </h3>
                        <p className="text-[11px] text-[#6B7280] line-clamp-2 leading-relaxed">
                          {product.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[#F3F4F6] space-y-3">
                        <div className="flex items-end justify-between gap-2">
                          <div>
                            <span
                              className={`text-[11px] font-bold block ${
                                product.stock > 0 ? 'text-[#059669]' : 'text-[#DC2626]'
                              }`}
                            >
                              {product.stock > 0
                                ? `موجود (${toPersianDigits(product.stock)} عدد)`
                                : 'ناموجود'}
                            </span>
                            <span className="text-[10px] text-[#9CA3AF]">
                              آماده‌سازی: {toPersianDigits(product.salamApiPayload.preparation_days)} روز · کد تصویر: {toPersianDigits(product.salamApiPayload.photo)}
                            </span>
                          </div>

                          <div className="text-end">
                            {product.originalPrice && product.originalPrice > product.price && (
                              <span className="text-[11px] text-[#9CA3AF] line-through block">
                                {formatToman(product.originalPrice)}
                              </span>
                            )}
                            <span className="text-base font-black text-[#111827]">
                              {formatToman(product.price)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={orderingId === product.id || product.stock <= 0}
                            onClick={() => handleTestOrderFromBooth(product)}
                            className="flex-1 h-9 rounded-xl bg-[#FF5C00] hover:bg-[#E55300] disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF] text-white text-xs font-bold transition-colors"
                          >
                            {orderingId === product.id
                              ? 'در حال ثبت...'
                              : product.stock <= 0
                              ? 'ناموجود در غرفه'
                              : 'ثبت سفارش آزمایشی'}
                          </button>

                          <Link
                            href={`/products/${product.id}`}
                            className="h-9 px-3 rounded-xl border border-[#E5E7EB] hover:border-[#FF5C00]/40 text-[11px] font-bold text-[#374151] inline-flex items-center justify-center"
                          >
                            مشاهده در رسانا
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </section>
            )}
          </>
        )}
      </main>

      {/* Security Repair Guide Modal */}
      {showSecurityGuide && data?.connection && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4 shadow-2xl text-start">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-[#DC2626]" />
                <h3 className="text-base font-black text-[#111827]">
                  چطور سطح امنیت رمزنگاری را به «بالا» برگردانیم؟
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSecurityGuide(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] leading-relaxed">
              {data.connection.encryptionIssueReason}
            </div>

            <div className="space-y-2 text-xs text-[#4B5563] leading-relaxed">
              <p className="font-bold text-[#111827]">مراحل ساده رفع مشکل:</p>
              <ol className="list-decimal list-inside space-y-1.5">
                <li>روی دکمه نارنجی زیر کلیک کنید تا به صفحه تایید مجوز باسلام هدایت شوید.</li>
                <li>در صفحه باسلام دسترسی را تایید کنید تا توکن دسترسی و کلید رمزنگاری جدید صادر شود.</li>
              </ol>
            </div>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handleRepairSecurity}
              className="w-full h-10 rounded-xl bg-[#FF5C00] hover:bg-[#E55300] text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Wrench className="w-4 h-4" />
              <span>
                {busyAction === 'repair' ? 'در حال انتقال...' : 'شروع اتصال امن و صدور مجدد توکن'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BasalamReplicaPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center text-xs text-[#6B7280]">
          در حال بارگذاری غرفه باسلام...
        </div>
      }
    >
      <BasalamReplicaInner />
    </Suspense>
  );
}
