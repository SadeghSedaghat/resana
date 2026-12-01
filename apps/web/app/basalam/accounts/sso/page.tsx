'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  ArrowLeft,
  XCircle,
  Loader2,
  Store,
  Package,
  ShoppingBag,
  UserCheck,
  ChevronDown,
  ChevronUp,
  Code2,
} from 'lucide-react';

const SCOPE_DESCRIPTIONS: Record<string, { title: string; desc: string; icon: any }> = {
  'vendor.profile.read': {
    title: 'مشاهده مشخصات غرفه شما',
    desc: 'خواندن نام غرفه، شناسه غرفه‌دار و وضعیت تایید در باسلام',
    icon: Store,
  },
  'vendor.product.read': {
    title: 'مشاهده فهرست کالاهای غرفه',
    desc: 'بررسی کالاهای موجود در غرفه جهت هماهنگی با رسانا',
    icon: Package,
  },
  'vendor.product.write': {
    title: 'ثبت، ویرایش و ارسال کالا و تصویر به غرفه',
    desc: 'آپلود تصویر کالا و انتشار خودکار محصولات از رسانا در غرفه باسلام',
    icon: Package,
  },
  'vendor.order.read': {
    title: 'دریافت سفارش‌های ثبت‌شده غرفه',
    desc: 'همگام‌سازی سفارش‌های مشتریان باسلام با پنل رسانا',
    icon: ShoppingBag,
  },
  'customer.order.read': {
    title: 'خواندن وضعیت ارسال و مرسولات سفارش',
    desc: 'نمایش آخرین وضعیت ارسال مرسولات خریداران',
    icon: UserCheck,
  },
};

function BasalamSsoConsentInner() {
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const seller = session?.user as any;

  const clientId = searchParams.get('client_id') || 'rasana-seller-studio';
  const redirectUri = searchParams.get('redirect_uri') || '/api/integrations/basalam/oauth/callback';
  const state = searchParams.get('state') || '';
  const scopeRaw =
    searchParams.get('scope') ||
    'vendor.profile.read vendor.product.read vendor.product.write vendor.order.read';
  const requestedScopes = scopeRaw.split(/\s+/).filter(Boolean);

  const [submitting, setSubmitting] = useState<'approve' | 'deny' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [showTechParams, setShowTechParams] = useState(false);

  const handleDecision = async (approved: boolean) => {
    setSubmitting(approved ? 'approve' : 'deny');
    setErrorMsg('');
    try {
      const res = await fetch('/api/mock-basalam/oauth/authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          redirect_uri: redirectUri,
          scope: scopeRaw,
          state,
          approved,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'خطا در تایید دسترسی باسلام');
      }
      if (json.redirectUrl) {
        window.location.href = json.redirectUrl;
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'خطایی در ارتباط با سرور احراز هویت باسلام رخ داد.');
      setSubmitting(null);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#F7F8FA] text-[#1F2937] flex flex-col justify-between">
      {/* Top Simulation Bar */}
      <div className="bg-[#1F2937] text-[#F9FAFB] text-[11px] py-2 px-4">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-[#FF5C00] text-white font-bold text-[10px]">
              شبیه‌ساز باسلام SSO
            </span>
            <span className="text-[#D1D5DB]">
              شبیه‌سازی صفحه مجوز OAuth 2.0 باسلام (مطابق basalam.com/accounts/sso)
            </span>
          </div>
          <Link href="/basalam" className="text-[#FDBA74] hover:text-white font-bold">
            بازگشت به غرفه
          </Link>
        </div>
      </div>

      {/* Main Consent Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-xl space-y-5">
          {/* 3-Step Visual Stepper */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-3.5 grid grid-cols-3 gap-2 text-[11px]">
            <div className="flex items-center gap-2 text-[#059669] font-bold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>۱. درخواست اتصال از رسانا</span>
            </div>
            <div className="flex items-center gap-2 text-[#FF5C00] font-black justify-center border-x border-[#E5E7EB] px-2">
              <span className="w-4 h-4 rounded-full bg-[#FF5C00] text-white text-[10px] flex items-center justify-center shrink-0">
                ۲
              </span>
              <span>تایید شما در باسلام</span>
            </div>
            <div className="flex items-center gap-2 text-[#6B7280] font-semibold justify-end">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>۳. صدور توکن امن</span>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            {/* Brand Link Header */}
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="flex items-center justify-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-[#FFF4EE] border border-[#FFD6C2] p-2 flex items-center justify-center">
                  <img src="/images/basalam-mark.png" alt="باسلام" className="w-full h-full object-contain" />
                </div>

                <div className="flex items-center gap-1.5 text-[#059669]">
                  <span className="w-6 border-t-2 border-dashed border-[#D1D5DB]" />
                  <span className="w-8 h-8 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center">
                    <Lock className="w-4 h-4" />
                  </span>
                  <span className="w-6 border-t-2 border-dashed border-[#D1D5DB]" />
                </div>

                <div className="w-16 h-16 rounded-2xl bg-[#F3FAF7] border border-[#CBECE0] p-2.5 flex items-center justify-center">
                  <img src="/images/rasana-mark.png" alt="رسانا" className="w-full h-full object-contain" />
                </div>
              </div>

              <div className="space-y-1">
                <h1 className="text-lg sm:text-xl font-black text-[#111827]">
                  برنامه «رسانا» درخواست دسترسی به غرفه باسلام شما را دارد
                </h1>
                <p className="text-xs text-[#6B7280]">
                  با تایید این مرحله، رسانا می‌تواند کالاهای شما را مستقیماً به غرفه باسلام ارسال کند.
                </p>
              </div>
            </div>

            {status === 'loading' ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#6B7280]">
                <Loader2 className="w-4 h-4 animate-spin text-[#FF5C00]" />
                <span>در حال بررسی حساب غرفه‌دار...</span>
              </div>
            ) : !seller ? (
              <div className="p-5 rounded-2xl bg-[#FFF7F2] border border-[#FED7AA] text-center space-y-3">
                <p className="text-xs font-bold text-[#9A3412]">
                  برای ادامه احراز هویت و اعطای دسترسی به غرفه، ابتدا باید وارد حساب خود شوید.
                </p>
                <Link
                  href="/login"
                  className="inline-flex h-10 px-5 rounded-xl bg-[#FF5C00] text-white text-xs font-bold items-center justify-center"
                >
                  ورود به حساب کاربری
                </Link>
              </div>
            ) : (
              <>
                {/* Authenticated Vendor Summary */}
                <div className="p-4 rounded-2xl bg-[#F9FAFB] border border-[#E5E7EB] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#FF5C00]/10 text-[#FF5C00] flex items-center justify-center font-black">
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs font-black text-[#111827] block">
                        غرفه {seller.organizationName || seller.storeName}
                      </span>
                      <span className="text-[11px] text-[#6B7280]">{seller.email}</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
                    غرفه‌دار تاییدشده
                  </span>
                </div>

                {/* Requested Scopes List */}
                <div className="space-y-2.5">
                  <span className="text-xs font-extrabold text-[#111827] block">
                    دسترسی‌هایی که پس از تایید به «رسانا» داده می‌شود:
                  </span>
                  <div className="space-y-2">
                    {requestedScopes.map((sc) => {
                      const info = SCOPE_DESCRIPTIONS[sc] || {
                        title: sc,
                        desc: 'دسترسی استاندارد SalamAPI',
                        icon: ShieldCheck,
                      };
                      const Icon = info.icon;
                      return (
                        <div
                          key={sc}
                          className="p-3 rounded-xl border border-[#E5E7EB] bg-white flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-[#FFF0E6] text-[#FF5C00] flex items-center justify-center shrink-0 mt-0.5">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-xs font-bold text-[#111827] block">
                                {info.title}
                              </span>
                              <span className="text-[11px] text-[#6B7280] block">{info.desc}</span>
                            </div>
                          </div>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[#F3F4F6] text-[#4B5563] shrink-0" dir="ltr">
                            {sc}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
                    {errorMsg}
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={submitting !== null}
                    onClick={() => handleDecision(true)}
                    className="flex-1 h-11 rounded-xl bg-[#FF5C00] hover:bg-[#E55300] text-white text-xs font-black inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    {submitting === 'approve' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>در حال صدور مجوز و انتقال امن به رسانا...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>تایید و اعطای دسترسی به رسانا</span>
                        <ArrowLeft className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={submitting !== null}
                    onClick={() => handleDecision(false)}
                    className="h-11 px-5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-xs font-bold text-[#4B5563] inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <XCircle className="w-4 h-4 text-[#9CA3AF]" />
                    <span>انصراف</span>
                  </button>
                </div>

                {/* Collapsible Technical OAuth2 Details */}
                <div className="pt-2 border-t border-[#F3F4F6]">
                  <button
                    type="button"
                    onClick={() => setShowTechParams((v) => !v)}
                    className="text-[11px] font-bold text-[#6B7280] hover:text-[#111827] inline-flex items-center gap-1.5"
                  >
                    <Code2 className="w-3.5 h-3.5 text-[#FF5C00]" />
                    <span>مشاهده پارامترهای OAuth 2.0 (ویژه بررسی فنی)</span>
                    {showTechParams ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {showTechParams && (
                    <div
                      className="mt-2.5 p-3 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] text-[11px] space-y-1 text-[#374151]"
                      dir="ltr"
                    >
                      <div>client_id: {clientId}</div>
                      <div>redirect_uri: {redirectUri}</div>
                      <div>state (CSRF): {state || 'none'}</div>
                      <div>scope: {scopeRaw}</div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function BasalamSsoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center text-xs text-[#6B7280]">
          در حال بارگذاری صفحه مجوز باسلام...
        </div>
      }
    >
      <BasalamSsoConsentInner />
    </Suspense>
  );
}
