'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronLeft, Home } from 'lucide-react';

export function Breadcrumbs() {
  const pathname = usePathname();

  const labels: Record<string, string> = {
    overview: 'پیشخوان',
    products: 'محصولات',
    new: 'ثبت کالای جدید',
    edit: 'ویرایش کالا',
    import: 'ورود گروهی CSV/Excel',
    orders: 'سفارشات',
    'ai-assistant': 'دستیار هوش مصنوعی',
    basalam: 'غرفه باسلام',
    sync: 'موتور همگام‌سازی',
    activity: 'گزارش فعالیت‌ها',
    settings: 'تنظیمات و تیم',
    'mock-control': 'کنترل شبیه‌ساز',
    'api-docs': 'مستندات API',
  };

  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0 || segments[0] === 'overview') {
    return null;
  }

  return (
    <nav className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4 font-semibold text-start">
      <Link href="/overview" className="hover:text-primary transition-colors flex items-center gap-1">
        <Home className="w-3.5 h-3.5" />
        <span>پیشخوان</span>
      </Link>

      {segments.map((seg, idx) => {
        const isLast = idx === segments.length - 1;
        const href = `/${segments.slice(0, idx + 1).join('/')}`;
        const label = labels[seg] || (seg.length > 20 ? `${seg.slice(0, 8)}...` : seg);

        return (
          <React.Fragment key={href}>
            <ChevronLeft className="w-3 h-3 opacity-40 shrink-0" />
            {isLast ? (
              <span className="text-foreground font-bold">{label}</span>
            ) : (
              <Link href={href} className="hover:text-primary transition-colors">
                {label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
