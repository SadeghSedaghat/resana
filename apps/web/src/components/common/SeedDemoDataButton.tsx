'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface SeedDemoDataButtonProps {
  className?: string;
  variant?: 'outline' | 'primary' | 'secondary';
  label?: string;
  onSuccess?: () => void;
}

export function SeedDemoDataButton({
  className = '',
  variant = 'outline',
  label = 'بارگذاری داده‌های نمونه دمو',
  onSuccess,
}: SeedDemoDataButtonProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { showToast } = useToast();

  const handleSeed = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/demo/seed', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در بارگذاری');

      showToast('success', data.message || 'داده‌های دمو بارگذاری شدند.');
      if (onSuccess) onSuccess();
      router.refresh();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در بارگذاری داده‌های نمونه');
    } finally {
      setLoading(false);
    }
  };

  const baseStyles = 'inline-flex items-center justify-center gap-2 text-xs font-bold rounded-xl transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer';
  const variantStyles =
    variant === 'primary'
      ? 'bg-primary text-primary-foreground px-4 py-2.5 shadow-sm hover:opacity-95'
      : variant === 'secondary'
      ? 'bg-secondary border border-border text-foreground hover:bg-muted px-3.5 py-2'
      : 'border border-primary/30 text-primary hover:bg-primary/5 px-3.5 py-2';

  return (
    <button
      type="button"
      onClick={handleSeed}
      disabled={loading}
      className={`${baseStyles} ${variantStyles} ${className}`}
      title="بارگذاری ۷ کالای واقعی با تصاویر و وضعیت‌های مختلف در دیجی‌کالا، باسلام و دیوار"
    >
      {loading ? (
        <>
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>در حال ایجاد داده‌ها...</span>
        </>
      ) : (
        <>
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
