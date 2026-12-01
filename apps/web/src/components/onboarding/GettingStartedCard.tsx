'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { CheckCircle2, ChevronDown, ChevronUp, ArrowLeft, Sparkles, Check, Network, PackagePlus, Send, RefreshCw } from 'lucide-react';
import { toPersianDigits } from '@resana/shared';

interface GettingStartedProps {
  hasConnectedAccount: boolean;
  productCount: number;
  publishedCount: number;
  hasSeenSync: boolean;
  onRefresh?: () => void;
}

export function GettingStartedCard({
  hasConnectedAccount,
  productCount,
  publishedCount,
  hasSeenSync,
}: GettingStartedProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [celebrated, setCelebrated] = useState(false);

  const steps = [
    {
      id: 1,
      title: 'اتصال رسانا به باسلام',
      description: 'ابتدا مجوز دسترسی را در صفحه باسلام تایید کنید',
      href: !hasConnectedAccount
        ? '/api/integrations/basalam/oauth/start?returnTo=/overview'
        : '/basalam',
      isExternalApiNav: !hasConnectedAccount,
      isDone: hasConnectedAccount,
      icon: Network,
      cta: 'ورود به مجوز باسلام',
    },
    {
      id: 2,
      title: 'افزودن محصول در رسانا',
      description: 'عنوان، قیمت تومانی، موجودی و تصویر کالای خود را ثبت کنید',
      href: '/products/new',
      isDone: productCount > 0,
      icon: PackagePlus,
      cta: 'افزودن محصول',
    },
    {
      id: 3,
      title: 'انتشار محصول در باسلام',
      description: 'از بخش محصولات روی «ارسال به باسلام» بزنید تا در غرفه منتشر شود',
      href: '/products',
      isDone: publishedCount > 0,
      icon: Send,
      cta: 'انتشار محصول',
    },
    {
      id: 4,
      title: 'بررسی غرفه باسلام',
      description: 'کالای منتشرشده و سفارش‌های غرفه باسلام را ببینید',
      href: '/basalam',
      isDone: hasConnectedAccount && publishedCount > 0,
      icon: RefreshCw,
      cta: 'مشاهده نتیجه در باسلام',
    },
  ];

  const completedCount = steps.filter((s) => s.isDone).length;
  const isAllDone = completedCount === 4;

  useEffect(() => {
    if (isAllDone && !celebrated) {
      setCelebrated(true);
    }
  }, [isAllDone, celebrated]);

  if (isAllDone && collapsed) {
    return null;
  }

  return (
    <div className="bg-card border border-border rounded-3xl p-5 shadow-sm space-y-4 text-start transition-all overflow-hidden relative">
      {/* Peach / Orange Subtle Accent Glow */}
      <div className="absolute top-0 end-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-extrabold text-foreground">
                شروع سریع با رسانا
              </h2>
              <span className="text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                {toPersianDigits(completedCount)} از {toPersianDigits(4)} گام
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              ۴ گام ساده از اتصال به باسلام تا افزودن و انتشار کالا در غرفه
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-xl border border-border hover:bg-secondary text-muted-foreground transition-colors"
          title={collapsed ? 'گسترش' : 'بستن'}
        >
          {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
        <div
          className="bg-primary h-full transition-all duration-500 rounded-full"
          style={{ width: `${(completedCount / 4) * 100}%` }}
        />
      </div>

      {/* Step Items */}
      {!collapsed && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {steps.map((step: any) => {
            const Icon = step.icon;
            const CardWrapper: any = step.isExternalApiNav ? 'a' : Link;
            return (
              <CardWrapper
                key={step.id}
                href={step.href}
                className={`group p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${step.isDone
                  ? 'bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800/40 text-foreground'
                  : 'bg-card border-border hover:border-primary/40 hover:bg-primary/[0.02]'
                  }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center ${step.isDone
                        ? 'bg-emerald-500 text-white'
                        : 'bg-secondary text-muted-foreground group-hover:text-primary'
                        }`}
                    >
                      {step.isDone ? <Check className="w-4 h-4 stroke-[3]" /> : <Icon className="w-3.5 h-3.5" />}
                    </div>
                    <span className="text-[10px] font-bold text-muted-foreground font-mono">
                      گام {toPersianDigits(step.id)}
                    </span>
                  </div>

                  <h3 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                    {step.title}
                  </h3>
                  <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
                    {step.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs font-semibold">
                  {step.isDone ? (
                    <span className="text-emerald-600 dark:text-emerald-400 text-[11px] font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      انجام شد
                    </span>
                  ) : (
                    <span className="text-primary text-[11px] flex items-center gap-1 group-hover:translate-x-[-2px] transition-transform">
                      <span>{step.cta}</span>
                      <ArrowLeft className="w-3 h-3" />
                    </span>
                  )}
                </div>
              </CardWrapper>
            );
          })}
        </div>
      )}

      {/* Completion Celebration Notice */}
      {isAllDone && !collapsed && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <span className="text-base">🎉</span>
            <span className="font-bold">
              تبریک! تمام گام‌های راه‌اندازی را با موفقیت سپری کردید. رسانا اکنون آماده بهره‌برداری کامل است.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="text-[11px] underline font-bold hover:opacity-80"
          >
            بستن راهنما
          </button>
        </div>
      )}
    </div>
  );
}
