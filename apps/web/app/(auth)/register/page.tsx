'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/Toast';
import { UserPlus, Loader2, AlertCircle, Lock, Mail, User, Store } from 'lucide-react';
import { signIn } from 'next-auth/react';

export default function RegisterPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, storeName, email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.details?.join(' | ') || data.error || 'خطا در ثبت‌نام');
      }

      showToast('success', 'ثبت‌نام با موفقیت انجام شد. در حال ورود خودکار...');

      // Auto sign in
      const loginRes = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (!loginRes?.error) {
        router.push('/products');
        router.refresh();
      } else {
        router.push('/login');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'خطا در ثبت‌نام');
      showToast('error', err.message || 'خطا در ثبت‌نام');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-primary text-primary-foreground mx-auto flex items-center justify-center font-extrabold text-2xl shadow-lg shadow-primary/25">
            ر
          </div>
          <h1 className="text-2xl font-black tracking-tight text-foreground">ثبت‌نام فروشنده جدید در رسانا</h1>
          <p className="text-xs text-muted-foreground">
            فروشگاه خود را تعریف کنید و محصولاتتان را همزمان در ۳ مارکت‌پلیس بفروشید
          </p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-start">
            {/* Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">نام و نام‌خانوادگی</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: علی احمدی"
                  className="w-full ps-10 pe-3.5 py-2.5 rounded-xl border border-border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
                <User className="w-4 h-4 text-muted-foreground absolute start-3 top-3" />
              </div>
            </div>

            {/* Store Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">نام فروشگاه شما</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="مثال: دیجیتال استور ایران"
                  className="w-full ps-10 pe-3.5 py-2.5 rounded-xl border border-border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
                <Store className="w-4 h-4 text-muted-foreground absolute start-3 top-3" />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">آدرس ایمیل</label>
              <div className="relative">
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seller@example.com"
                  className="w-full ps-10 pe-3.5 py-2.5 rounded-xl border border-border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-start"
                />
                <Mail className="w-4 h-4 text-muted-foreground absolute start-3 top-3" />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">رمز عبور (حداقل ۸ کاراکتر و شامل حروف و رقم)</label>
              <div className="relative">
                <input
                  type="password"
                  dir="ltr"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full ps-10 pe-3.5 py-2.5 rounded-xl border border-border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-start"
                />
                <Lock className="w-4 h-4 text-muted-foreground absolute start-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-primary text-primary-foreground rounded-xl font-semibold text-sm shadow-md shadow-primary/25 hover:bg-primary/90 transition-all active:scale-[0.98] disabled:opacity-50 mt-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>در حال ایجاد حساب...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>تکمیل ثبت‌نام و ورود</span>
                </>
              )}
            </button>
          </form>

          <div className="text-center pt-2 border-t border-border">
            <span className="text-xs text-muted-foreground">قبلاً ثبت‌نام کرده‌اید؟ </span>
            <Link href="/login" className="text-xs font-semibold text-primary hover:underline">
              ورود به حساب
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
