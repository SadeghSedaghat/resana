'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Package, Plus, RefreshCw, Network } from 'lucide-react';

export function MobileNav() {
  const pathname = usePathname();

  const items = [
    { href: '/overview', label: 'پیشخوان', icon: LayoutDashboard },
    { href: '/products', label: 'محصولات', icon: Package },
    { href: '/products/new', label: 'ثبت', icon: Plus, isAction: true },
    { href: '/sync', label: 'همگام‌سازی', icon: RefreshCw },
    { href: '/connections', label: 'اتصالات', icon: Network },
  ];

  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur-md border-t border-border px-3 py-2 flex items-center justify-around shadow-lg">
      {items.map((item) => {
        const isActive = pathname === item.href;
        const Icon = item.icon;

        if (item.isAction) {
          return (
            <Link
              key={item.href}
              href={item.href}
              className="w-11 h-11 -mt-5 rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/30 flex items-center justify-center transition-transform active:scale-90"
              title={item.label}
            >
              <Plus className="w-5 h-5 stroke-[3]" />
            </Link>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center gap-1 p-1 transition-colors ${
              isActive ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="text-[10px]">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
