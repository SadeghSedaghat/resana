'use client';

import React, { useState, useEffect } from 'react';
import { HelpCircle, X, ArrowLeft, ArrowRight, Sparkles, Check } from 'lucide-react';

interface TourStep {
  title: string;
  description: string;
  target?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'به سامانه یکپارچه‌ساز رسانا خوش آمدید!',
    description: '«یک‌بار ثبت، همه‌جا منتشر». با رسانا می‌توانید کالای خود را یک‌بار ایجاد کنید و به صورت خودکار در دیجی‌کالا، باسلام و دیوار منتشر و همگام نگه دارید.',
  },
  {
    title: 'سایدبار و منوی کاربری',
    description: 'از سایدبار سمت راست به مدیریت محصولات، اتصال کانال‌ها، مانیتورینگ وضعیت همگام‌سازی و شبیه‌ساز مارکت‌پلیس‌ها دسترسی دارید.',
  },
  {
    title: 'ثبت محصول هوشمند و فرم ۳ مرحله‌ای',
    description: 'در فرم ثبت کالا، پنل بررسی زنده قوانین فعال است و خطاهای هر مارکت (مانند سقف ۷۰ کاراکتری دیوار و کلمات ممنوعه دیجی‌کالا) را قبل از انتشار به شما تذکر می‌دهد.',
  },
  {
    title: 'انتشار یک‌کلیکی و مانیتورینگ زنده',
    description: 'با یک کلیک روی «انتشار در مارکت‌ها»، کالا به صف ارسال شده و در داشبورد همگام‌سازی وضعیت آن را تا زمان انتشار نهایی به صورت زنده رصد می‌کنید.',
  },
];

export function TourGuide() {
  const [isOpen, setIsOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const seen = localStorage.getItem('resana_tour_completed');
      if (!seen) {
        // Automatically show tour on very first visit after a slight delay
        const timer = setTimeout(() => setIsOpen(true), 1200);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  const handleClose = () => {
    setIsOpen(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('resana_tour_completed', 'true');
    }
  };

  const handleNext = () => {
    if (stepIndex < TOUR_STEPS.length - 1) {
      setStepIndex(stepIndex + 1);
    } else {
      handleClose();
    }
  };

  const handlePrev = () => {
    if (stepIndex > 0) {
      setStepIndex(stepIndex - 1);
    }
  };

  // Expose replay function globally for help menu
  useEffect(() => {
    (window as any).__replayResanaTour = () => {
      setStepIndex(0);
      setIsOpen(true);
    };
  }, []);

  if (!isOpen) return null;

  const currentStep = TOUR_STEPS[stepIndex];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-card border border-border rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 text-start animate-in zoom-in-95 relative">
        {/* Top header */}
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-primary">تور راهنمای رسانا</span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:bg-secondary transition-colors"
            title="بستن تور"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Content */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-foreground">
              {currentStep.title}
            </h3>
            <span className="text-[11px] font-bold text-muted-foreground font-mono bg-secondary px-2 py-0.5 rounded-md">
              {stepIndex + 1} از {TOUR_STEPS.length}
            </span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed pt-1">
            {currentStep.description}
          </p>
        </div>

        {/* Dots progress */}
        <div className="flex items-center justify-center gap-1.5 pt-2">
          {TOUR_STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === stepIndex ? 'w-6 bg-primary' : 'w-2 bg-secondary'
              }`}
            />
          ))}
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <button
            type="button"
            onClick={handleClose}
            className="text-xs text-muted-foreground hover:text-foreground font-semibold px-2 py-1"
          >
            رد کردن تور
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl border border-border hover:bg-secondary text-foreground transition-colors"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>قبلی</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1 text-xs font-bold px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:opacity-95 shadow-sm transition-all"
            >
              {stepIndex < TOUR_STEPS.length - 1 ? (
                <>
                  <span>مرحله بعد</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>پایان و شروع کار</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
