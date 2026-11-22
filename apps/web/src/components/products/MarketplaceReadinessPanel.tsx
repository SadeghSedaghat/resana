'use client';

import React from 'react';
import { FORBIDDEN_WORDS, toPersianDigits } from '@resana/shared';
import { CheckCircle2, AlertTriangle, XCircle, Sparkles, Wand2 } from 'lucide-react';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';

interface ReadinessPanelProps {
  title: string;
  description: string;
  basePrice: number;
  imageCount: number;
  onFixTitleForDivar?: () => void;
  onRemoveForbiddenWords?: () => void;
}

export function MarketplaceReadinessPanel({
  title,
  description,
  basePrice,
  imageCount,
  onFixTitleForDivar,
  onRemoveForbiddenWords,
}: ReadinessPanelProps) {
  // Check Digikala rules
  const digiWordHits = FORBIDDEN_WORDS.filter(
    (w) => title.includes(w) || description.includes(w)
  );
  const digiTitleOk = title.trim().length >= 3 && title.length <= 100;
  const digiImageOk = imageCount >= 3;
  const digiPriceOk = basePrice >= 1000;
  const digiWordsOk = digiWordHits.length === 0;

  let digiScore = 0;
  if (digiTitleOk) digiScore += 25;
  if (digiImageOk) digiScore += 25;
  if (digiPriceOk) digiScore += 25;
  if (digiWordsOk) digiScore += 25;

  // Check Basalam rules
  const basalamTitleOk = title.trim().length >= 3 && title.length <= 120;
  const basalamImageOk = imageCount >= 1 && imageCount <= 10;
  const basalamPriceOk = basePrice >= 1000;

  let basalamScore = 0;
  if (basalamTitleOk) basalamScore += 35;
  if (basalamImageOk) basalamScore += 35;
  if (basalamPriceOk) basalamScore += 30;

  // Check Divar rules
  const divarTitleOk = title.trim().length >= 3 && title.length <= 70;
  const divarImageOk = imageCount <= 5;
  const divarPriceOk = basePrice > 0;

  let divarScore = 0;
  if (divarTitleOk) divarScore += 40;
  if (divarImageOk) divarScore += 30;
  if (divarPriceOk) divarScore += 30;

  return (
    <div className="bg-card border border-border rounded-3xl p-5 shadow-sm space-y-4 text-start">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <h3 className="text-xs font-bold text-foreground">
            پنل هوشمند آمادگی مارکت‌پلیس‌ها
          </h3>
        </div>
        <span className="text-[10px] bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-full">
          پیش‌بررسی زنده
        </span>
      </div>

      <p className="text-[11px] text-muted-foreground leading-relaxed">
        پیش از انتشار، کالا با قوانین دقیق هر مارکت سنجیده می‌شود تا از تاخیر یا رد ناظران جلوگیری گردد:
      </p>

      {/* 3 Channels Checklist */}
      <div className="space-y-3">
        {/* Digikala */}
        <div className="p-3 rounded-2xl border border-border bg-secondary/30 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <MarketplaceChip channel="DIGIKALA" size="sm" />
            <span
              className={`text-[11px] font-bold ${
                digiScore === 100
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {toPersianDigits(digiScore)}٪ آمادگی
            </span>
          </div>

          <ul className="space-y-1 text-[11px] text-muted-foreground pt-1">
            <li className="flex items-center gap-1.5">
              {digiTitleOk ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              )}
              <span>طول عنوان: {toPersianDigits(title.length)} از ۱۰۰ کاراکتر</span>
            </li>
            <li className="flex items-center gap-1.5">
              {digiImageOk ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              )}
              <span>
                تصاویر: {toPersianDigits(imageCount)} از حداقل ۳ تصویر{' '}
                {!digiImageOk && (
                  <span className="text-amber-600 font-bold">
                    (نیاز به {toPersianDigits(Math.max(0, 3 - imageCount))} تصویر دیگر)
                  </span>
                )}
              </span>
            </li>
            <li className="flex items-center gap-1.5">
              {digiWordsOk ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              )}
              <span>
                کلمات ممنوعه:{' '}
                {digiWordsOk ? (
                  'تایید (بدون کلمه ممنوعه)'
                ) : (
                  <span className="text-rose-600 font-bold">
                    یافت شد ({digiWordHits.join('، ')})
                  </span>
                )}
              </span>
            </li>
          </ul>

          {!digiWordsOk && onRemoveForbiddenWords && (
            <button
              type="button"
              onClick={onRemoveForbiddenWords}
              className="mt-1 text-[11px] font-bold text-primary hover:underline flex items-center gap-1 bg-primary/10 px-2 py-1 rounded-lg"
            >
              <Wand2 className="w-3 h-3" />
              <span>اصلاح خودکار: حذف کلمات ممنوعه</span>
            </button>
          )}
        </div>

        {/* Basalam */}
        <div className="p-3 rounded-2xl border border-border bg-secondary/30 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <MarketplaceChip channel="BASALAM" size="sm" />
            <span
              className={`text-[11px] font-bold ${
                basalamScore === 100
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {toPersianDigits(basalamScore)}٪ آمادگی
            </span>
          </div>

          <ul className="space-y-1 text-[11px] text-muted-foreground pt-1">
            <li className="flex items-center gap-1.5">
              {basalamTitleOk ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              )}
              <span>طول عنوان: {toPersianDigits(title.length)} از ۱۲۰ کاراکتر</span>
            </li>
            <li className="flex items-center gap-1.5">
              {basalamImageOk ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              )}
              <span>تصاویر: {toPersianDigits(imageCount)} از سقف ۱۰ تصویر</span>
            </li>
            <li className="flex items-center gap-1.5">
              {basalamPriceOk ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              )}
              <span>محاسبه تومانی مستقیم</span>
            </li>
          </ul>
        </div>

        {/* Divar */}
        <div className="p-3 rounded-2xl border border-border bg-secondary/30 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <MarketplaceChip channel="DIVAR" size="sm" />
            <span
              className={`text-[11px] font-bold ${
                divarScore === 100
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {toPersianDigits(divarScore)}٪ آمادگی
            </span>
          </div>

          <ul className="space-y-1 text-[11px] text-muted-foreground pt-1">
            <li className="flex items-center gap-1.5">
              {divarTitleOk ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              )}
              <span>
                سقف ۷۰ کاراکتری دیوار: {toPersianDigits(title.length)} / ۷۰{' '}
                {title.length > 70 && (
                  <span className="text-rose-600 font-bold">
                    ({toPersianDigits(title.length - 70)} کاراکتر مازاد)
                  </span>
                )}
              </span>
            </li>
            <li className="flex items-center gap-1.5">
              {divarImageOk ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              )}
              <span>سقف ۵ تصویر دیوار: {toPersianDigits(imageCount)} / ۵</span>
            </li>
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>انقضای آگهی ۳۰ روزه</span>
            </li>
          </ul>

          {title.length > 70 && onFixTitleForDivar && (
            <button
              type="button"
              onClick={onFixTitleForDivar}
              className="mt-1 text-[11px] font-bold text-primary hover:underline flex items-center gap-1 bg-primary/10 px-2 py-1 rounded-lg"
            >
              <Wand2 className="w-3 h-3" />
              <span>اصلاح خودکار: کوتاه‌سازی به ۷۰ کاراکتر</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
