'use client';

import React from 'react';
import Link from 'next/link';
import { Home, ArrowRight, Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-background">
      <div className="max-w-md w-full bg-card border border-border rounded-3xl p-8 shadow-sm space-y-5">
        <div className="w-16 h-16 rounded-3xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
          <Compass className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <span className="text-4xl font-black text-primary block">۴۰۴</span>
          <h1 className="text-lg font-black text-foreground">صفحه مورد نظر یافت نشد</h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            آدرس وارد شده تغییر کرده یا وجود ندارد. می‌توانید از دکمه‌های زیر به بخش‌های اصلی رسانا برگردید.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <Link
            href="/overview"
            className="w-full sm:w-auto h-11 px-5 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-sm hover:opacity-95 transition-all inline-flex items-center justify-center gap-1.5"
          >
            <Home className="w-4 h-4" />
            <span>بازگشت به پیشخوان</span>
          </Link>
          <Link
            href="/products"
            className="w-full sm:w-auto h-11 px-5 rounded-xl border border-border text-foreground hover:bg-secondary text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <span>مشاهده محصولات</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
