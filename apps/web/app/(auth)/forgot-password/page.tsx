'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowRight, Loader2, CheckCircle2, KeyRound } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLink, setDemoLink] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در ارسال درخواست');

      setSubmitted(true);
      if (data.demoToken) {
        setDemoLink(`/reset-password?token=${data.demoToken}`);
      }
      showToast('success', data.message);
    } catch (err: any) {
      showToast('error', err.message || 'خطا در درخواست بازیابی');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-xl space-y-5 text-start">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-black text-foreground">بازیابی رمز عبور</h1>
            <p className="text-xs text-muted-foreground">لینک تغییر رمز عبور برای شما صادر می‌شود</p>
          </div>
        </div>

        {submitted ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>درخواست بازیابی ثبت شد</span>
              </div>
              <p className="text-muted-foreground">
                در صورت ثبت ایمیل در سیستم، توکن بازیابی ۳۰ دقیقه‌ای ایجاد می‌شود.
              </p>
            </div>

            {demoLink && (
              <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/30 text-xs space-y-2">
                <span className="font-bold text-primary block">
                  پیش‌نمایش محیط لوکال (بدون سرور ایمیل SMTP):
                </span>
                <Link
                  href={demoLink}
                  className="inline-flex items-center gap-1.5 font-bold text-foreground underline hover:text-primary"
                >
                  باز کردن صفحه تنظیم رمز عبور جدید
                </Link>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">ایمیل حساب کاربری</label>
              <div className="relative">
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="demo@rasana.local"
                  className="w-full h-11 ps-10 pe-3.5 rounded-xl border border-border text-sm bg-secondary focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                <Mail className="w-4 h-4 text-muted-foreground absolute start-3 top-3.5" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>ارسال لینک بازیابی</span>
            </button>
          </form>
        )}

        <div className="pt-3 border-t border-border">
          <Link href="/login" className="text-xs text-primary font-bold flex items-center gap-1 hover:underline">
            <ArrowRight className="w-3.5 h-3.5" />
            <span>بازگشت به صفحه ورود</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
