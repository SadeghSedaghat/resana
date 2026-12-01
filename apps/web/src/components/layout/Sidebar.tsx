'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Sparkles,
  RefreshCw,
  History,
  Settings,
  PlusCircle,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';

const navItems = [
  { href: '/overview', label: 'پیشخوان', icon: LayoutDashboard, description: 'خلاصه وضعیت فروشگاه' },
  { href: '/products', label: 'محصولات', icon: Package, description: 'کالاها، قیمت و موجودی' },
  { href: '/ai-assistant', label: 'دستیار هوشمند', icon: Sparkles, description: 'نوشتن عنوان و توضیح کالا', badge: 'هوشمند' },
  { href: '/sync', label: 'ارسال خودکار', icon: RefreshCw, description: 'وضعیت ارسال کالا به باسلام' },
  { href: '/activity', label: 'تاریخچه کارها', icon: History, description: 'گزارش ساده کارهای انجام‌شده' },
  { href: '/settings', label: 'تنظیمات', icon: Settings, description: 'اطلاعات فروشگاه و همکاران' },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`${
        collapsed ? 'w-20' : 'w-64'
      } shrink-0 border-e border-border bg-secondary/70 backdrop-blur-md hidden md:flex flex-col justify-between p-3 min-h-[calc(100vh-4rem)] transition-all duration-200`}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          {!collapsed && (
            <Link
              href="/products/new"
              className="flex-1 flex items-center justify-center gap-2 h-10 px-3 bg-primary text-primary-foreground rounded-xl font-bold text-xs shadow-sm hover:opacity-95 transition-all"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>ثبت محصول جدید</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="w-10 h-10 rounded-xl border border-border bg-card hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground shrink-0"
            title={collapsed ? 'باز کردن منو' : 'جمع کردن منو'}
          >
            {collapsed ? <PanelRightOpen className="w-4 h-4" /> : <PanelRightClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/overview' && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 p-2.5 rounded-xl transition-all duration-150 group ${
                  isActive
                    ? 'bg-primary/15 text-primary border border-primary/30 font-bold'
                    : 'text-muted-foreground hover:bg-card hover:text-foreground border border-transparent'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card text-muted-foreground group-hover:text-foreground border border-border/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                {!collapsed && (
                  <div className="flex-1 flex flex-col text-start overflow-hidden">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold truncate">{item.label}</span>
                      {item.badge && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded border bg-accent/20 text-accent border-accent/30">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] opacity-70 font-normal truncate">
                      {item.description}
                    </span>
                  </div>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {!collapsed && (
        <div className="bg-card/80 rounded-xl p-3 border border-border text-start space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>سیستم آماده به کار است</span>
          </div>
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            فروشگاه شما به پنل باسلام متصل است و اطلاعات با امنیت بالا نگهداری می‌شوند.
          </p>
        </div>
      )}
    </aside>
  );
}
