import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Layers,
  RefreshCw,
  BarChart3,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  ShoppingCart,
  Network,
} from 'lucide-react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { RasanaLogo } from '@/components/ui/RasanaLogo';

export default async function LandingPage() {
  const session = await getServerSession(authOptions);
  if (session?.user) {
    redirect('/overview');
  }

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <header className="w-full border-b border-border bg-secondary/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <RasanaLogo variant="full" size="md" className="transition-transform group-hover:scale-103" />
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/api-docs"
              className="hidden sm:inline-flex items-center justify-center h-10 px-4 rounded-xl border border-border text-muted-foreground hover:text-foreground font-semibold text-xs transition-colors"
            >
              مستندات API
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center h-10 px-5 rounded-xl border border-border bg-card text-foreground font-bold text-xs hover:border-primary/50 transition-colors"
            >
              ورود به پنل
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:opacity-95 transition-all gap-1.5"
            >
              <span>شروع رایگان</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-20 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6 text-start">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs font-bold">
              <Sparkles className="w-4 h-4" />
              <span>مدیریت ساده فروشگاه آنلاین و غرفه باسلام</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight leading-[1.28]">
              تمام کارهای فروشگاه خود را از{' '}
              <span className="text-primary">یک پیشخوان ساده</span> مدیریت کنید
            </h1>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
              رسانا به فروشندگان کمک می‌کند کالاها، قیمت و موجودی، سفارش‌های مشتریان و ارسال خودکار محصولات به غرفه باسلام را به‌صورت امن و بدون نیاز به دانش فنی مدیریت کنند.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center justify-center h-12 px-7 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-95 transition-all gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>ورود به پنل فروشگاه</span>
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center h-12 px-7 rounded-xl border border-border bg-card text-foreground font-bold text-sm hover:border-primary/50 transition-colors"
              >
                ایجاد فروشگاه جدید
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                اتصال امن و رمزنگاری‌شده به غرفه باسلام
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ثبت گروهی کالاها با فایل اکسل
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                دستیار هوشمند نوشتن عنوان و توضیحات
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-card border border-border rounded-3xl p-6 shadow-2xl space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Network className="w-4 h-4 text-primary" />
                  <span className="text-xs font-extrabold text-foreground">
                    کانال‌های فروش متصل
                  </span>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/30">
                  آماده اتصال
                </span>
              </div>

              <div className="space-y-2.5 text-start">
                {[
                  { name: 'اتصال امن به غرفه باسلام', desc: 'صدور و حفاظت رمزنگاری‌شده کلید اتصال غرفه شما', badge: 'گام ۱' },
                  { name: 'افزودن و مدیریت کالاها', desc: 'ثبت قیمت تومانی، موجودی، تصاویر و ورود با فایل اکسل', badge: 'گام ۲' },
                  { name: 'انتشار یک‌کلیکی در باسلام', desc: 'ارسال خودکار کالاهای انتخاب‌شده به غرفه باسلام', badge: 'گام ۳' },
                  { name: 'مشاهده زنده در شبیه‌ساز باسلام', desc: 'بررسی غرفه، ثبت سفارش آزمایشی و گزارش ساده کارها', badge: 'گام ۴' },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="p-3 rounded-2xl bg-secondary/70 border border-border flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="text-xs font-bold text-foreground block">{item.name}</span>
                      <span className="text-[11px] text-muted-foreground">{item.desc}</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 shrink-0">
                      {item.badge}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-16">
          {[
            { icon: Layers, title: 'کالاها و فایل اکسل', desc: 'مدیریت ساده قیمت، موجودی، تصاویر و ثبت گروهی کالاها با اکسل.' },
            { icon: ShoppingCart, title: 'مدیریت سفارشات', desc: 'پیگیری کارتی تمام سفارش‌ها از لحظه ثبت تا ارسال و تحویل.' },
            { icon: RefreshCw, title: 'ارسال خودکار به باسلام', desc: 'به‌روزرسانی فوری کالاها در غرفه باسلام با یک کلیک.' },
            { icon: Sparkles, title: 'دستیار هوشمند متن', desc: 'پیشنهاد خودکار عنوان جذاب و توضیحات استاندارد برای فروش بیشتر.' },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="bg-card border border-border rounded-2xl p-5 space-y-3 card-hover-lift">
                <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-foreground">{f.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </main>

      <footer className="w-full border-t border-border bg-secondary/60 py-5 text-xs text-muted-foreground">
        <div className="max-w-[1200px] mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span>رسانا (Rasana) — پلتفرم مدیریت چندمارکت‌پلیسی</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/api-docs" className="hover:text-foreground">Swagger / OpenAPI</Link>
            <Link href="/login" className="hover:text-foreground">ورود</Link>
            <Link href="/register" className="hover:text-foreground">ثبت‌نام</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
