'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Loader2, CheckCircle2, ArrowRight } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.details?.join(' | ') || data.error || 'خطا در تغییر رمز';
        throw new Error(msg);
      }
      showToast('success', data.message);
      router.push('/login');
    } catch (err: any) {
      showToast('error', err.message || 'خطا در بازنشانی رمز عبور');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground">توکن بازیابی</label>
        <input
          type="text"
          dir="ltr"
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
          className="w-full h-11 px-3.5 rounded-xl border border-border text-xs font-mono bg-secondary focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground">
          رمز عبور جدید (حداقل ۸ کاراکتر شامل حرف بزرگ، کوچک و عدد)
        </label>
        <div className="relative">
          <input
            type="password"
            dir="ltr"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="NewPass123"
            className="w-full h-11 ps-10 pe-3.5 rounded-xl border border-border text-sm bg-secondary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <Lock className="w-4 h-4 text-muted-foreground absolute start-3 top-3.5" />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
        <span>ذخیره رمز عبور جدید</span>
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-xl space-y-5 text-start">
        <div>
          <h1 className="text-base font-black text-foreground">تنظیم رمز عبور جدید</h1>
          <p className="text-xs text-muted-foreground mt-1">رمز عبور امن جدید خود را وارد کنید</p>
        </div>

        <Suspense fallback={<div className="text-xs text-muted-foreground">در حال بارگذاری...</div>}>
          <ResetPasswordForm />
        </Suspense>

        <div className="pt-3 border-t border-border">
          <Link href="/login" className="text-xs text-primary font-bold flex items-center gap-1 hover:underline">
            <ArrowRight className="w-3.5 h-3.5" />
            <span>بازگشت به ورود</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
