'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Package, Network, RefreshCw, SlidersHorizontal, PlusCircle } from 'lucide-react';

const navItems = [
  {
    href: '/overview',
    label: 'پیشخوان',
    icon: LayoutDashboard,
    description: 'خلاصه وضعیت و آمارهای فروشگاه',
  },
  {
    href: '/products',
    label: 'محصولات',
    icon: Package,
    description: 'مدیریت و ثبت اقلام کالا',
  },
  {
    href: '/connections',
    label: 'اتصال مارکت‌ها',
    icon: Network,
    description: 'دیجی‌کالا، باسلام و دیوار',
  },
  {
    href: '/sync',
    label: 'وضعیت همگام‌سازی',
    icon: RefreshCw,
    description: 'پایش صف، وضعیت‌ها و لاگ‌ها',
  },
  {
    href: '/mock-control',
    label: 'شبیه‌ساز مارکت‌ها',
    icon: SlidersHorizontal,
    description: 'آزمون آشوب و بازبینی انبارها',
    badge: 'تست',
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 shrink-0 border-s border-border bg-card hidden md:flex flex-col justify-between p-4 min-h-[calc(100vh-4rem)]">
      <div className="space-y-6">
        {/* Quick Add Product Button */}
        <div>
          <Link
            href="/products/new"
            className="flex items-center justify-center gap-2 w-full h-11 px-4 bg-primary text-primary-foreground rounded-xl font-bold text-sm shadow-sm hover:opacity-95 transition-all active:scale-[0.99]"
          >
            <PlusCircle className="w-4 h-4" />
            <span>ثبت محصول جدید</span>
          </Link>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/products' && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-start gap-3 p-3 rounded-xl transition-all duration-150 group ${
                  isActive
                    ? 'bg-accent text-accent-foreground font-bold border border-primary/20 shadow-xs'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <div
                  className={`p-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground group-hover:text-foreground'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 flex flex-col text-start">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{item.label}</span>
                    {item.badge && (
                      <span className="text-[10px] font-bold bg-amber-500/15 text-amber-600 px-1.5 py-0.2 rounded-md border border-amber-500/20">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] opacity-75 font-normal line-clamp-1">
                    {item.description}
                  </span>
                </div>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer System Status Box */}
      <div className="bg-secondary/60 rounded-xl p-3 border border-border text-start">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground mb-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
          <span>وضعیت سیستم: آماده</span>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          تمامی کانال‌ها در وضعیت شبیه‌ساز (Mock) فعال هستند و صف پردازش آنلاین است.
        </p>
      </div>
    </aside>
  );
}
