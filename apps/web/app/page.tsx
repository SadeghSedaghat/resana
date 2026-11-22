import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Layers, RefreshCw, BarChart2, CheckCircle2, ShieldCheck, Zap, Sparkles } from 'lucide-react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function LandingPage() {
  const session = await getServerSession(authOptions);
  if (session?.user) {
    redirect('/overview');
  }

  return (
    <div className="min-h-screen flex flex-col justify-between">
      {/* Top Navigation */}
      <header className="w-full border-b border-border bg-card/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-18 flex items-center justify-between py-3">
          {/* Brand Logotype in Orange */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-black text-xl shadow-sm transition-transform group-hover:scale-105">
              ر
            </div>
            <div className="flex flex-col">
              <span className="font-black text-2xl tracking-tight text-primary">رسانا</span>
              <span className="text-[11px] text-muted-foreground -mt-1 font-medium">یک‌بار ثبت، همه‌جا منتشر</span>
            </div>
          </Link>

          {/* Nav CTAs */}
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center justify-center h-11 px-5 rounded-xl border border-foreground bg-transparent text-foreground font-bold text-sm hover:bg-foreground/5 transition-colors shadow-xs"
            >
              ورود به پنل
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center justify-center h-11 px-5 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-95 transition-all shadow-sm active:scale-[0.99] gap-1.5"
            >
              <span>ثبت‌نام رایگان</span>
              <ArrowLeft className="w-4 h-4 rtl:rotate-0" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-20 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Right Column (in RTL: Headline & CTAs) */}
          <div className="lg:col-span-7 space-y-6 text-start">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent border border-primary/20 text-accent-foreground text-xs font-semibold">
              <Sparkles className="w-4 h-4 text-primary" />
              <span>پلتفرم تخصصی چندکاناله فروشندگان آنلاین</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight leading-[1.25]">
              یکپارچه‌سازی و انتشار سریع کالا در{' '}
              <span className="text-primary font-black">دیجی‌کالا، باسلام و دیوار</span>
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl font-normal">
              با «رسانا»، مشخصات و تصاویر محصولات خود را یک‌بار تعریف کنید و بدون سردرگمی در پنل‌های متعدد، کاتالوگ فروشگاه را در هر سه مارکت‌پلیس برتر کشور همگام و زنده نگه دارید.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/register"
                className="inline-flex items-center justify-center h-12 px-7 rounded-xl bg-primary text-primary-foreground font-bold text-base hover:opacity-95 transition-all shadow-sm active:scale-[0.99] gap-2"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>ثبت‌نام رایگان فروشنده</span>
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center h-12 px-7 rounded-xl border border-foreground bg-transparent text-foreground font-bold text-base hover:bg-foreground/5 transition-colors shadow-xs"
              >
                ورود به حساب کاربری
              </Link>
            </div>

            {/* Micro assurances */}
            <div className="flex flex-wrap items-center gap-6 pt-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                بدون نیاز به کارت اعتباری
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                راه‌اندازی فوری با اکانت دمو
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                امنیت تضمین‌شده در سطح سازمانی
              </span>
            </div>
          </div>

          {/* Left Column (in RTL: Visual Brand Gradient Card with flowing marketplace chips) */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-md bg-brand-gradient rounded-3xl p-8 text-white shadow-xl relative overflow-hidden border border-white/20">
              {/* Background graphic ornament */}
              <div className="absolute -top-12 -end-12 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
              <div className="absolute -bottom-12 -start-12 w-48 h-48 rounded-full bg-black/10 blur-2xl pointer-events-none" />

              <div className="relative z-10 space-y-6 text-center">
                {/* Central Rasana Hub Box */}
                <div className="inline-block mx-auto bg-white text-foreground rounded-2xl p-5 shadow-lg border border-white/40">
                  <div className="flex items-center justify-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-black text-lg">
                      ر
                    </div>
                    <span className="text-xl font-black text-primary tracking-tight">هسته متمرکز رسانا</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">یک‌بار ایجاد کاتالوگ و اعتبارسنجی خودکار</p>
                </div>

                {/* Connecting arrow indicator */}
                <div className="flex justify-center">
                  <div className="w-8 h-8 rounded-full bg-white/25 flex items-center justify-center text-white backdrop-blur-sm animate-bounce">
                    ↓
                  </div>
                </div>

                {/* Flowing Marketplace Chips (Text-only, clean, no external logos) */}
                <div className="space-y-3 text-start">
                  {/* Digikala Chip */}
                  <div className="bg-white/95 text-foreground rounded-xl p-3.5 shadow-md flex items-center justify-between border border-white/60">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <div>
                        <span className="font-bold text-sm block">دیجی‌کالا (شبیه‌ساز)</span>
                        <span className="text-[11px] text-muted-foreground">تبدیل خودکار به ریال + صف بررسی ناظر</span>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      همگام
                    </span>
                  </div>

                  {/* Basalam Chip */}
                  <div className="bg-white/95 text-foreground rounded-xl p-3.5 shadow-md flex items-center justify-between border border-white/60">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <div>
                        <span className="font-bold text-sm block">باسلام (شبیه‌ساز)</span>
                        <span className="text-[11px] text-muted-foreground">تأیید آنی غرفه + واحد تومان</span>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      فعال
                    </span>
                  </div>

                  {/* Divar Chip */}
                  <div className="bg-white/95 text-foreground rounded-xl p-3.5 shadow-md flex items-center justify-between border border-white/60">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <div>
                        <span className="font-bold text-sm block">دیوار (شبیه‌ساز)</span>
                        <span className="text-[11px] text-muted-foreground">سبک آگهی + انقضای ۳۰ روزه</span>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      منقضی ۳۰ روز
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Columns Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-16 sm:pt-24">
          {/* Feature 1 */}
          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm hover:border-primary/30 transition-colors space-y-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <Layers className="w-6 h-6 stroke-[2]" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-foreground">ثبت یکباره محصول</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                عنوان، توضیحات، دسته‌بندی و عکس‌ها را یک‌بار در فرم استاندارد رسانا وارد کنید تا به صورت خودکار مطابق قوانین اختصاصی هر مارکت آماده‌سازی شود.
              </p>
            </div>
          </div>

          {/* Feature 2 */}
          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm hover:border-primary/30 transition-colors space-y-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <RefreshCw className="w-6 h-6 stroke-[2]" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-foreground">همگام‌سازی خودکار قیمت و تصاویر</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                هرگونه تغییر در قیمت پایه یا تصاویر کالا با صف هوشمند BullMQ و مکانیزم تلاش مجدد به صورت نامتقارن در تمام مارکت‌پلیس‌های فعال بروزرسانی می‌گردد.
              </p>
            </div>
          </div>

          {/* Feature 3 */}
          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm hover:border-primary/30 transition-colors space-y-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <BarChart2 className="w-6 h-6 stroke-[2]" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-foreground">وضعیت زنده هر مارکت</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                داشبورد ماتریسی وضعیت هر کالا در دیجی‌کالا، باسلام و دیوار را با پولینگ زنده، تاریخ‌های شمسی و ریز لاگ‌های خط زمان به تصویر می‌کشد.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-border bg-card/60 py-6 mt-12 text-center text-xs text-muted-foreground">
        <div className="max-w-[1200px] mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© ۲۰۲۶ رسانا (Rasana) — طراحی شده برای آزمون Product Builder در آمدست</p>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-foreground transition-colors font-medium">ورود فروشنده</Link>
            <span>•</span>
            <Link href="/register" className="hover:text-foreground transition-colors font-medium">ثبت‌نام جدید</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
