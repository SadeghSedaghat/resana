'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/Toast';
import { LogIn, Loader2, Sparkles, AlertCircle, Lock, Mail } from 'lucide-react';
import { DEMO_ACCOUNTS } from '@resana/shared';
import { RasanaLogo } from '@/components/ui/RasanaLogo';

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email || !password) {
      setErrorMsg('لطفاً ایمیل و رمز عبور را وارد کنید.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setErrorMsg('ایمیل یا رمز عبور وارد شده نادرست است.');
        showToast('error', 'ورود ناموفق بود.');
      } else {
        showToast('success', 'خوش آمدید! ورود موفقیت‌آمیز بود.');
        router.push('/overview');
        router.refresh();
      }
    } catch {
      setErrorMsg('خطای غیرمنتظره در فرآیند ورود رخ داد.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillDemo = (account: { email: string; password: string; role: string }) => {
    setEmail(account.email);
    setPassword(account.password);
    showToast('info', `مشخصات دمو (${account.role}) درج شد.`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2.5">
          <Link href="/" className="inline-block group">
            <RasanaLogo variant="full" size="lg" className="mx-auto transition-transform group-hover:scale-103" />
          </Link>
          <p className="text-xs text-muted-foreground">
            مدیریت ساده محصولات، سفارشات و غرفه باسلام از یک جا
          </p>
        </div>

        {/* Demo Accounts Quick-Fill (Owner & Operator only) */}
        <div className="bg-card border border-border rounded-2xl p-4 space-y-2.5 shadow-sm text-start">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              ورود سریع با حساب آزمایشی
            </span>
            <span className="text-[10px] text-muted-foreground">برای پر شدن کلیک کنید</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleFillDemo(DEMO_ACCOUNTS.OWNER)}
              className="p-2.5 rounded-xl bg-secondary border border-border hover:border-primary/50 text-center transition-colors"
            >
              <span className="text-xs font-bold text-primary block">مدیر اصلی فروشگاه</span>
              <span className="text-[10px] text-muted-foreground">demo@rasana.local</span>
            </button>
            <button
              type="button"
              onClick={() => handleFillDemo(DEMO_ACCOUNTS.OPERATOR)}
              className="p-2.5 rounded-xl bg-secondary border border-border hover:border-primary/50 text-center transition-colors"
            >
              <span className="text-xs font-bold text-emerald-400 block">همکار فروش و سفارش</span>
              <span className="text-[10px] text-muted-foreground">operator@rasana.local</span>
            </button>
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 sm:p-7 shadow-xl space-y-5">
          <h2 className="text-base font-bold text-foreground text-start">ورود به فضای کاری</h2>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5 text-start">
              <label className="text-xs font-semibold text-foreground">ایمیل</label>
              <div className="relative">
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="demo@rasana.local"
                  className="w-full h-11 ps-10 pe-3.5 rounded-xl border border-border text-sm bg-secondary focus:outline-none focus:ring-2 focus:ring-primary/30 text-start"
                />
                <Mail className="w-4 h-4 text-muted-foreground absolute start-3 top-3.5" />
              </div>
            </div>

            <div className="space-y-1.5 text-start">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground">رمز عبور</label>
                <Link href="/forgot-password" className="text-[11px] text-primary hover:underline font-semibold">
                  فراموشی رمز عبور؟
                </Link>
              </div>
              <div className="relative">
                <input
                  type="password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 ps-10 pe-3.5 rounded-xl border border-border text-sm bg-secondary focus:outline-none focus:ring-2 focus:ring-primary/30 text-start"
                />
                <Lock className="w-4 h-4 text-muted-foreground absolute start-3 top-3.5" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 flex items-center justify-center gap-2 px-4 bg-primary text-primary-foreground rounded-xl font-bold text-sm hover:opacity-95 transition-all disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>در حال احراز هویت...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>ورود به پنل رسانا</span>
                </>
              )}
            </button>
          </form>

          <div className="text-center pt-3 border-t border-border text-xs">
            <span className="text-muted-foreground">حساب کاربری ندارید؟ </span>
            <Link href="/register" className="font-bold text-primary hover:underline">
              ثبت‌نام و ساخت سازمان جدید
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
