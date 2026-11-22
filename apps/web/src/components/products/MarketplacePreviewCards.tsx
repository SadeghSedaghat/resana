'use client';

import React, { useState } from 'react';
import { formatToman, formatRial, toPersianDigits } from '@resana/shared';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';
import { ShieldCheck, Truck, Clock, Phone, Eye } from 'lucide-react';

interface PreviewProps {
  title: string;
  description: string;
  basePrice: number;
  primaryImageUrl?: string;
  storeName?: string;
}

export function MarketplacePreviewCards({
  title,
  description,
  basePrice,
  primaryImageUrl,
  storeName = 'فروشگاه رسانا',
}: PreviewProps) {
  const [activeTab, setActiveTab] = useState<'DIGIKALA' | 'BASALAM' | 'DIVAR'>('DIGIKALA');

  const displayTitle = title.trim() || 'عنوان محصول در اینجا نمایش داده می‌شود';
  const displayImage = primaryImageUrl || 'https://placehold.co/400x300?text=تصویر+کالا';

  return (
    <div className="bg-card border border-border rounded-3xl p-5 shadow-sm space-y-4 text-start">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-primary" />
          <h3 className="text-xs font-bold text-foreground">
            پیش‌نمایش زنده در مارکت‌پلیس‌ها
          </h3>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 bg-secondary/80 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('DIGIKALA')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
              activeTab === 'DIGIKALA' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            دیجی‌کالا
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('BASALAM')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
              activeTab === 'BASALAM' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            باسلام
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('DIVAR')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
              activeTab === 'DIVAR' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            دیوار
          </button>
        </div>
      </div>

      {/* Preview Container */}
      <div className="p-4 rounded-2xl bg-secondary/40 border border-border flex items-center justify-center">
        {/* Digikala Preview Card */}
        {activeTab === 'DIGIKALA' && (
          <div className="max-w-xs w-full bg-card rounded-2xl border border-border overflow-hidden shadow-sm space-y-3 p-4">
            <div className="flex items-center justify-between">
              <MarketplaceChip channel="DIGIKALA" size="sm" />
              <span className="text-[10px] text-muted-foreground">فروشنده رسمی</span>
            </div>

            <div className="aspect-square w-full rounded-xl overflow-hidden bg-secondary relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={displayImage} alt="" className="w-full h-full object-cover" />
              <span className="absolute bottom-2 start-2 text-[10px] bg-black/60 text-white px-2 py-0.5 rounded-md font-bold">
                دیجی‌کالا
              </span>
            </div>

            <div className="space-y-1.5 text-start">
              <h4 className="font-bold text-xs text-foreground line-clamp-2 leading-relaxed">
                {displayTitle}
              </h4>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>گارانتی اصالت و سلامت فیزیکی</span>
              </div>
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">قیمت به ریال:</span>
              <span className="text-sm font-extrabold text-foreground">
                {formatRial(basePrice * 10)}
              </span>
            </div>
          </div>
        )}

        {/* Basalam Preview Card */}
        {activeTab === 'BASALAM' && (
          <div className="max-w-xs w-full bg-card rounded-2xl border border-border overflow-hidden shadow-sm space-y-3 p-4">
            <div className="flex items-center justify-between">
              <MarketplaceChip channel="BASALAM" size="sm" />
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-full">
                غرفه {storeName}
              </span>
            </div>

            <div className="aspect-square w-full rounded-xl overflow-hidden bg-secondary relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={displayImage} alt="" className="w-full h-full object-cover" />
              <span className="absolute bottom-2 start-2 text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-md font-bold">
                باسلام
              </span>
            </div>

            <div className="space-y-1.5 text-start">
              <h4 className="font-bold text-xs text-foreground line-clamp-2 leading-relaxed">
                {displayTitle}
              </h4>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <Truck className="w-3.5 h-3.5 text-primary" />
                <span>ارسال مستقیم از غرفه فروشنده</span>
              </div>
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">قیمت:</span>
              <span className="text-sm font-extrabold text-primary">
                {formatToman(basePrice)}
              </span>
            </div>
          </div>
        )}

        {/* Divar Preview Card */}
        {activeTab === 'DIVAR' && (
          <div className="max-w-xs w-full bg-card rounded-2xl border border-border overflow-hidden shadow-sm space-y-3 p-4">
            <div className="flex items-center justify-between">
              <MarketplaceChip channel="DIVAR" size="sm" />
              <span className="text-[10px] font-bold text-red-700 bg-red-50 dark:bg-red-950 px-2 py-0.5 rounded-full">
                آگهی شخصی / فروشگاهی
              </span>
            </div>

            <div className="aspect-square w-full rounded-xl overflow-hidden bg-secondary relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={displayImage} alt="" className="w-full h-full object-cover" />
              <span className="absolute bottom-2 start-2 text-[10px] bg-red-700 text-white px-2 py-0.5 rounded-md font-bold">
                دیوار
              </span>
            </div>

            <div className="space-y-1.5 text-start">
              <h4 className="font-bold text-xs text-foreground line-clamp-2 leading-relaxed">
                {displayTitle.substring(0, 70)}
              </h4>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                <span>اعتبار ۳۰ روزه در دیوار</span>
              </div>
            </div>

            <div className="pt-2 border-t border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">قیمت مقطوع:</span>
                <span className="text-sm font-extrabold text-foreground">
                  {formatToman(basePrice)}
                </span>
              </div>
              <div className="w-full h-8 bg-red-700/10 text-red-700 dark:text-red-300 font-bold text-[11px] rounded-lg flex items-center justify-center gap-1.5">
                <Phone className="w-3 h-3" />
                <span>اطلاعات تماس در دیوار</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
