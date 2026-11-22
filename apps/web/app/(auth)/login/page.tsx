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
        router.push('/products');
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
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-primary text-primary-foreground mx-auto flex items-center justify-center font-extrabold text-2xl shadow-lg shadow-primary/25">
            ر
          </div>
          <h1 className="text-2xl font-black tracking-tight text-foreground">رسانا (Rasana)</h1>
          <p className="text-xs text-muted-foreground">
            پلتفرم انتشار و همگام‌سازی یکپارچه محصولات در دیجی‌کالا، باسلام و دیوار
          </p>
        </div>

        {/* Demo Seller Hint Banner */}
        <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="text-xs">
            <span className="font-bold text-foreground block">اکانت آزمایشی ارزیابی (Demo):</span>
            <span className="text-muted-foreground font-mono text-[11px] block mt-0.5">
              {DEMO_SELLER.email}
            </span>
          </div>
          <button
            type="button"
            onClick={handleFillDemo}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all active:scale-95 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>تکمیل خودکار دمو</span>
          </button>
        </div>

        {/* Main Login Card */}
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-foreground text-start">ورود به حساب فروشنده</h2>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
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
                  className="w-full ps-10 pe-3.5 py-2.5 rounded-xl border border-border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-start"
                />
                <Mail className="w-4 h-4 text-muted-foreground absolute start-3 top-3" />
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
                  className="w-full ps-10 pe-3.5 py-2.5 rounded-xl border border-border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-start"
                />
                <Lock className="w-4 h-4 text-muted-foreground absolute start-3 top-3" />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-primary text-primary-foreground rounded-xl font-semibold text-sm shadow-md shadow-primary/25 hover:bg-primary/90 transition-all active:scale-[0.98] disabled:opacity-50"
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
          <div className="text-center pt-2 border-t border-border">
            <span className="text-xs text-muted-foreground">حساب کاربری ندارید؟ </span>
            <Link href="/register" className="text-xs font-semibold text-primary hover:underline">
              ثبت‌نام فروشنده جدید
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
