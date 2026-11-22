'use client';

import React, { useEffect } from 'react';
import { AlertCircle, RotateCcw, Home } from 'lucide-react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Global App Error]:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-background">
      <div className="max-w-md w-full bg-card border border-border rounded-3xl p-8 shadow-sm space-y-5">
        <div className="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-600 mx-auto flex items-center justify-center">
          <AlertCircle className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-lg font-black text-foreground">خطای غیرمنتظره در سامانه</h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            متأسفانه در پردازش درخواست شما مشکلی پیش آمده است. جای نگرانی نیست؛ اطلاعات شما محفوظ است.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto h-11 px-5 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-sm hover:opacity-95 transition-all inline-flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>تلاش مجدد</span>
          </button>
          <Link
            href="/overview"
            className="w-full sm:w-auto h-11 px-5 rounded-xl border border-border text-foreground hover:bg-secondary text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <Home className="w-4 h-4" />
            <span>صفحه اصلی پیشخوان</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
