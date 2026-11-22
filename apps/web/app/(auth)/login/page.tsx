'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/Toast';
import { LogIn, Loader2, Sparkles, AlertCircle, Lock, Mail } from 'lucide-react';
import { DEMO_SELLER } from '@resana/shared';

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

  const handleFillDemo = () => {
    setEmail(DEMO_SELLER.email);
    setPassword(DEMO_SELLER.password);
    showToast('info', 'اطلاعات حساب دمو درج شد. روی دکمه ورود کلیک کنید.');
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-block group">
            <div className="w-14 h-14 rounded-2xl bg-primary text-primary-foreground mx-auto flex items-center justify-center font-black text-2xl shadow-sm transition-transform group-hover:scale-105">
              ر
            </div>
            <h1 className="text-3xl font-black tracking-tight text-primary mt-2">رسانا</h1>
          </Link>
          <p className="text-sm text-foreground font-medium">
            یک‌بار ثبت، <span className="text-primary font-bold">همه‌جا منتشر</span>
          </p>
          <p className="text-xs text-muted-foreground font-normal">
            پلتفرم انتشار و همگام‌سازی یکپارچه محصولات در دیجی‌کالا، باسلام و دیوار
          </p>
        </div>

        {/* Demo Seller Hint Banner */}
        <div className="bg-card border border-border rounded-2xl p-4 flex items-center justify-between gap-3 shadow-sm">
          <div className="text-xs text-start">
            <span className="font-bold text-foreground block">اکانت آزمایشی دمو:</span>
            <span className="text-muted-foreground font-mono text-[11px] block mt-0.5">
              {DEMO_SELLER.email}
            </span>
          </div>
          <button
            type="button"
            onClick={handleFillDemo}
            className="flex items-center gap-1.5 h-9 px-3 rounded-xl bg-accent text-accent-foreground border border-primary/20 text-xs font-bold hover:bg-primary hover:text-primary-foreground transition-all active:scale-95 shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>تکمیل خودکار دمو</span>
          </button>
        </div>

        {/* Main Login Card */}
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-foreground text-start">
            ورود به <span className="text-primary font-bold">پنل فروشنده</span>
          </h2>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5 text-start">
              <label className="text-xs font-semibold text-foreground">ایمیل حساب کاربری</label>
              <div className="relative">
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seller@example.com"
                  className="w-full h-11 ps-10 pe-3.5 rounded-xl border border-input text-sm bg-card transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent text-start"
                />
                <Mail className="w-4 h-4 text-muted-foreground absolute start-3 top-3.5" />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5 text-start">
              <label className="text-xs font-semibold text-foreground">رمز عبور</label>
              <div className="relative">
                <input
                  type="password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 ps-10 pe-3.5 rounded-xl border border-input text-sm bg-card transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent text-start"
                />
                <Lock className="w-4 h-4 text-muted-foreground absolute start-3 top-3.5" />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 flex items-center justify-center gap-2 px-4 bg-primary text-primary-foreground rounded-xl font-bold text-sm shadow-sm hover:opacity-95 transition-all active:scale-[0.99] disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>در حال بررسی مشخصات...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>ورود به پنل فروشنده</span>
                </>
              )}
            </button>
          </form>

          {/* Footer note */}
          <div className="text-center pt-3 border-t border-border">
            <span className="text-xs text-muted-foreground">حساب کاربری ندارید؟ </span>
            <Link href="/register" className="text-xs font-bold text-primary hover:underline">
              ثبت‌نام فروشنده جدید
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
