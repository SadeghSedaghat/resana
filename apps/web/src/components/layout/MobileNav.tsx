'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  RefreshCw,
  Menu,
  X,
  Sparkles,
  Store,
  History,
  Settings,
} from 'lucide-react';

export function MobileNav() {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const primaryItems = [
    { href: '/overview', label: 'پیشخوان', icon: LayoutDashboard },
    { href: '/products', label: 'محصولات', icon: Package },
    { href: '/ai-assistant', label: 'دستیار متن', icon: Sparkles },
    { href: '/activity', label: 'تاریخچه', icon: History },
  ];

  const allItems = [
    { href: '/overview', label: 'پیشخوان', icon: LayoutDashboard },
    { href: '/products', label: 'محصولات', icon: Package },
    { href: '/ai-assistant', label: 'دستیار نوشتن متن کالا', icon: Sparkles },
    { href: '/sync', label: 'وضعیت ارسال خودکار', icon: RefreshCw },
    { href: '/activity', label: 'تاریخچه کارها', icon: History },
    { href: '/settings', label: 'تنظیمات فروشگاه و همکاران', icon: Settings },
  ];

  return (
    <>
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-secondary/95 backdrop-blur-md border-t border-border px-2 py-2 flex items-center justify-around shadow-lg">
        {primaryItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/overview' && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 p-1 transition-colors ${isActive ? 'text-primary font-bold' : 'text-muted-foreground'
                }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px]">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center gap-1 p-1 text-muted-foreground hover:text-foreground"
        >
          <Menu className="w-4 h-4" />
          <span className="text-[10px]">بیشتر</span>
        </button>
      </div>

      {drawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end">
          <div className="w-72 bg-card border-s border-border h-full p-4 space-y-4 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="font-black text-sm text-primary">منوی کامل رسانا</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:bg-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="space-y-1.5">
              {allItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 p-2.5 rounded-xl text-xs font-bold ${isActive ? 'bg-primary/15 text-primary' : 'text-foreground hover:bg-secondary'
                      }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
