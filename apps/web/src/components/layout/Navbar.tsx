'use client';

import React from 'react';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import { LogOut, User, Store, ShieldCheck } from 'lucide-react';

export function Navbar() {
  const { data: session } = useSession();
  const seller = session?.user as any;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-card">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        {/* Brand Logotype in Orange */}
        <div className="flex items-center gap-3">
          <Link href="/products" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-black text-xl shadow-sm transition-transform group-hover:scale-105">
              ر
            </div>
            <div className="flex flex-col">
              <span className="font-black text-2xl tracking-tight text-primary">رسانا</span>
              <span className="text-[11px] text-muted-foreground -mt-1 font-medium">یک‌بار ثبت، همه‌جا منتشر</span>
            </div>
          </Link>
          <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold bg-accent text-accent-foreground px-2.5 py-0.5 rounded-full border border-border ms-2">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            نسخه آزمایشی (MVP)
          </span>
        </div>

        {/* User Info & Actions */}
        <div className="flex items-center gap-4">
          {seller && (
            <div className="flex items-center gap-3 bg-secondary border border-border px-3.5 py-1.5 rounded-xl shadow-sm">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Store className="w-4 h-4" />
              </div>
              <div className="hidden sm:flex flex-col text-start">
                <span className="text-xs font-bold text-foreground">
                  {seller.storeName || seller.name || 'فروشگاه رسانا'}
                </span>
                <span className="text-[11px] text-muted-foreground">{seller.email}</span>
              </div>
            </div>
          )}

          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            title="خروج از حساب"
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 px-3 py-2 rounded-xl transition-colors border border-transparent hover:border-destructive/20 font-medium"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">خروج</span>
          </button>
        </div>
      </div>
    </header>
  );
}
