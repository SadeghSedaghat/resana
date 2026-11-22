'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import {
  LogOut,
  Store,
  ShieldCheck,
  Search,
  HelpCircle,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { NotificationBell } from './NotificationBell';
import { ThemeToggle } from './ThemeToggle';
import { CommandPalette } from './CommandPalette';

export function Navbar() {
  const { data: session } = useSession();
  const seller = session?.user as any;
  const [showHelpMenu, setShowHelpMenu] = useState(false);

  const handleReplayTour = () => {
    setShowHelpMenu(false);
    if (typeof window !== 'undefined' && (window as any).__replayResanaTour) {
      (window as any).__replayResanaTour();
    }
  };

  const handleOpenSearch = () => {
    if (typeof window !== 'undefined' && (window as any).__openCommandPalette) {
      (window as any).__openCommandPalette();
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border bg-card/95 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          {/* Brand Logotype in Orange */}
          <div className="flex items-center gap-3">
            <Link href="/overview" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-black text-xl shadow-sm transition-transform group-hover:scale-105">
                ر
              </div>
              <div className="flex flex-col text-start">
                <span className="font-black text-2xl tracking-tight text-primary">رسانا</span>
                <span className="text-[11px] text-muted-foreground -mt-1 font-medium">یک‌بار ثبت، همه‌جا منتشر</span>
              </div>
            </Link>

            <span className="hidden lg:inline-flex items-center gap-1 text-[11px] font-semibold bg-accent text-accent-foreground px-2.5 py-0.5 rounded-full border border-border ms-2">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              نسخه آزمایشی (MVP)
            </span>
          </div>

          {/* Center Search / Command Palette Bar */}
          <div className="hidden md:flex items-center flex-1 max-w-sm mx-6">
            <button
              type="button"
              onClick={handleOpenSearch}
              className="w-full h-10 px-3.5 rounded-xl border border-border bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center justify-between text-xs transition-colors"
            >
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-muted-foreground" />
                <span>جستجوی سریع...</span>
              </div>
              <span className="text-[10px] font-mono bg-card px-1.5 py-0.5 rounded border border-border">
                Ctrl+K
              </span>
            </button>
          </div>

          {/* Right Actions & User Menu */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Mobile Search Button */}
            <button
              type="button"
              onClick={handleOpenSearch}
              className="md:hidden w-10 h-10 rounded-xl border border-border hover:bg-secondary flex items-center justify-center text-muted-foreground"
              title="جستجو (Ctrl+K)"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Notification Bell */}
            <NotificationBell />

            {/* Dark Mode Toggle */}
            <ThemeToggle />

            {/* Help Dropdown Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowHelpMenu(!showHelpMenu)}
                className="w-10 h-10 rounded-xl border border-border hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                title="راهنما و تور"
              >
                <HelpCircle className="w-4 h-4" />
              </button>

              {showHelpMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowHelpMenu(false)} />
                  <div className="absolute end-0 top-12 z-50 w-64 bg-card border border-border rounded-2xl shadow-xl p-2 space-y-1 text-start animate-in zoom-in-95 text-xs">
                    <button
                      type="button"
                      onClick={handleReplayTour}
                      className="w-full flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-secondary text-foreground font-bold transition-colors"
                    >
                      <Sparkles className="w-4 h-4 text-primary" />
                      <span>مشاهده مجدد تور راهنما</span>
                    </button>

                    <Link
                      href="/mock-control"
                      onClick={() => setShowHelpMenu(false)}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-secondary text-foreground font-bold transition-colors"
                    >
                      <BookOpen className="w-4 h-4 text-primary" />
                      <span>راهنمای قوانین مارکت‌پلیس‌ها</span>
                    </Link>
                  </div>
                </>
              )}
            </div>

            {/* User Info */}
            {seller && (
              <div className="hidden sm:flex items-center gap-2.5 bg-secondary/80 border border-border px-3 py-1.5 rounded-xl">
                <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Store className="w-3.5 h-3.5" />
                </div>
                <div className="flex flex-col text-start">
                  <span className="text-xs font-bold text-foreground line-clamp-1 max-w-[130px]">
                    {seller.storeName || seller.name || 'فروشگاه'}
                  </span>
                  <span className="text-[10px] text-muted-foreground -mt-0.5 line-clamp-1 max-w-[130px]">
                    {seller.email}
                  </span>
                </div>
              </div>
            )}

            {/* Logout Button */}
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              title="خروج از حساب"
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 px-3 py-2 rounded-xl transition-colors border border-transparent hover:border-destructive/20 font-bold"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Global Command Palette */}
      <CommandPalette />
    </>
  );
}
