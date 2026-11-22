'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChannelType, CHANNELS, formatToman, toPersianDigits } from '@resana/shared';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import {
  Send,
  X,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Clock,
  Sparkles,
  ArrowLeft,
  Edit3,
  RotateCcw,
  Check,
} from 'lucide-react';

interface PublishModalProps {
  product: {
    id: string;
    title: string;
    basePrice: number;
    images?: { url: string }[];
  } | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function PublishModal({ product, isOpen, onClose, onSuccess }: PublishModalProps) {
  const [selectedChannels, setSelectedChannels] = useState<ChannelType[]>([
    'DIGIKALA',
    'BASALAM',
    'DIVAR',
  ]);
  const [connectedChannels, setConnectedChannels] = useState<Set<ChannelType>>(new Set());
  const [loadingChannels, setLoadingChannels] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Live progress view state
  const [publishSubmitted, setPublishSubmitted] = useState(false);
  const [liveLaneStatuses, setLiveLaneStatuses] = useState<
    Record<ChannelType, { status: string; reason?: string }>
  >({
    DIGIKALA: { status: 'QUEUED' },
    BASALAM: { status: 'QUEUED' },
    DIVAR: { status: 'QUEUED' },
  });

  const { showToast } = useToast();

  // Load connected channels on open
  useEffect(() => {
    if (!isOpen) {
      setPublishSubmitted(false);
      setValidationErrors([]);
      return;
    }

    const fetchConnected = async () => {
      try {
        setLoadingChannels(true);
        const res = await fetch('/api/channels');
        const data = await res.json();
        if (res.ok && data.channels) {
          const connected = new Set<ChannelType>(
            data.channels
              .filter((c: any) => c.status === 'CONNECTED')
              .map((c: any) => c.channel as ChannelType)
          );
          setConnectedChannels(connected);
          // Default selection to connected channels
          setSelectedChannels(Array.from(connected));
        }
      } catch {
        // Fallback
      } finally {
        setLoadingChannels(false);
      }
    };

    fetchConnected();
  }, [isOpen]);

  // Live polling when publishSubmitted is true
  useEffect(() => {
    if (!publishSubmitted || !product) return;

    const pollStatus = async () => {
      try {
        const res = await fetch('/api/sync');
        const data = await res.json();
        if (res.ok && data.listings) {
          const productListings = data.listings.filter(
            (l: any) => l.productId === product.id
          );
          const updated: Record<ChannelType, { status: string; reason?: string }> = { ...liveLaneStatuses };

          for (const pl of productListings) {
            updated[pl.channel as ChannelType] = {
              status: pl.status,
              reason: pl.rejectionReason || pl.lastError,
            };
          }
          setLiveLaneStatuses(updated);
        }
      } catch {
        // Silent fail
      }
    };

    const interval = setInterval(pollStatus, 1500);
    return () => clearInterval(interval);
  }, [publishSubmitted, product, liveLaneStatuses]);

  if (!isOpen || !product) return null;

  const handleToggleChannel = (ch: ChannelType) => {
    if (!connectedChannels.has(ch)) return;
    setSelectedChannels((prev) =>
      prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch]
    );
  };

  const handleExecutePublish = async () => {
    if (selectedChannels.length === 0) {
      showToast('warning', 'لطفاً حداقل یک کانال متصل را انتخاب نمایید.');
      return;
    }

    setIsSubmitting(true);
    setValidationErrors([]);

    try {
      const res = await fetch(`/api/products/${product.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channels: selectedChannels }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.validationErrors && data.validationErrors.length > 0) {
          setValidationErrors(data.validationErrors.map((e: any) => `${e.channel}: ${e.messageFa}`));
          showToast('error', 'اعتبارسنجی قوانین مارکت‌ها ناموفق بود.');
          return;
        }
        throw new Error(data.error || 'خطا در فرآیند انتشار');
      }

      showToast('success', data.message || 'محصول برای انتشار در صف قرار گرفت.');
      setPublishSubmitted(true);
      onSuccess();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در انتشار');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-card border border-border rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-5 text-start animate-in zoom-in-95 relative max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Send className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h3 className="text-base font-black text-foreground">
                {publishSubmitted ? 'پیگیری زنده انتشار در مارکت‌ها' : 'انتشار یکپارچه محصول'}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {publishSubmitted ? 'وضعیت پردازش صف و تایید ناظران' : 'کانال‌های فروشگاه را انتخاب کنید'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:bg-secondary transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selected Product Card */}
        <div className="p-3.5 rounded-2xl bg-secondary/50 border border-border flex items-center gap-3">
          {product.images?.[0]?.url && (
            <div className="w-12 h-12 rounded-xl bg-card border border-border overflow-hidden shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.images[0].url} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="space-y-0.5">
            <span className="text-xs font-bold text-foreground line-clamp-1">{product.title}</span>
            <span className="text-xs text-primary font-bold">{formatToman(product.basePrice)}</span>
          </div>
        </div>

        {/* STEP 1: CHANNEL SELECTION (Before publish) */}
        {!publishSubmitted && (
          <div className="space-y-4">
            {/* Validation errors if any */}
            {validationErrors.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>خطاهای شناسایی شده:</span>
                </div>
                <ul className="space-y-1 list-disc list-inside ps-1 opacity-90 leading-relaxed text-[11px]">
                  {validationErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-2">
              <span className="text-xs font-bold text-foreground block">
                مارکت‌پلیس‌های هدف:
              </span>

              <div className="space-y-2.5">
                {(['DIGIKALA', 'BASALAM', 'DIVAR'] as ChannelType[]).map((ch) => {
                  const isConnected = connectedChannels.has(ch);
                  const isChecked = selectedChannels.includes(ch);
                  const meta = CHANNELS[ch];

                  return (
                    <div
                      key={ch}
                      onClick={() => isConnected && handleToggleChannel(ch)}
                      className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                        !isConnected
                          ? 'border-border bg-secondary/20 opacity-60 cursor-not-allowed'
                          : isChecked
                          ? 'border-primary bg-primary/5 cursor-pointer shadow-xs'
                          : 'border-border bg-card hover:bg-secondary/30 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                            isChecked
                              ? 'bg-primary border-primary text-primary-foreground'
                              : 'border-border bg-card'
                          }`}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <MarketplaceChip channel={ch} size="sm" />
                            {!isConnected && (
                              <span className="text-[10px] text-rose-600 font-bold bg-rose-500/10 px-1.5 py-0.2 rounded">
                                متصل نیست
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-muted-foreground block mt-1">
                            {ch === 'DIGIKALA'
                              ? 'تبدیل ریالی (x۱۰) · حداقل ۳ تصویر · بازبینی ناظر'
                              : ch === 'BASALAM'
                              ? 'محاسبه تومانی · تایید آنی غرفه'
                              : 'آگهی ۳۰ روزه · حداکثر ۷۰ کاراکتر عنوان'}
                          </span>
                        </div>
                      </div>

                      {!isConnected && (
                        <Link
                          href="/connections"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[11px] font-bold text-primary hover:underline bg-primary/10 px-2.5 py-1 rounded-lg shrink-0"
                        >
                          اتصال سریع
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                className="h-11 px-4 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:bg-secondary transition-colors"
              >
                انصراف
              </button>

              <button
                type="button"
                onClick={handleExecutePublish}
                disabled={isSubmitting || selectedChannels.length === 0}
                className="h-11 px-6 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-md shadow-primary/20 hover:opacity-95 transition-all flex items-center gap-2 active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>در حال اعتبارسنجی و ارسال...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>تایید و ارسال به صف انتشار</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: LIVE LANES PROGRESS VIEW (After publish) */}
        {publishSubmitted && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <div className="p-3 bg-primary/5 border border-primary/20 rounded-2xl flex items-center gap-2 text-xs text-primary font-bold">
              <Sparkles className="w-4 h-4 text-primary shrink-0" />
              <span>عملیات با موفقیت به صف ورکر ارسال شد. وضعیت هر کانال را زنده مشاهده کنید:</span>
            </div>

            {/* 3 Channel Lanes */}
            <div className="space-y-3">
              {selectedChannels.map((ch) => {
                const lane = liveLaneStatuses[ch] || { status: 'QUEUED' };
                const isLive = lane.status === 'LIVE';
                const isPending = lane.status === 'PENDING_REVIEW';
                const isRejected = lane.status === 'REJECTED' || lane.status === 'FAILED';
                const isQueued = lane.status === 'QUEUED' || lane.status === 'PROCESSING';

                return (
                  <div
                    key={ch}
                    className={`p-4 rounded-2xl border transition-all space-y-2.5 ${
                      isLive
                        ? 'bg-emerald-50/40 border-emerald-300 dark:bg-emerald-950/20'
                        : isRejected
                        ? 'bg-rose-50/40 border-rose-300 dark:bg-rose-950/20'
                        : 'bg-card border-border'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <MarketplaceChip channel={ch} size="sm" />
                      <StatusBadge status={lane.status} />
                    </div>

                    {/* Lane Step Pipeline */}
                    <div className="flex items-center justify-between gap-1 text-[11px] pt-1">
                      <div className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>صف دریافت</span>
                      </div>
                      <span className="text-muted-foreground opacity-40">→</span>

                      <div
                        className={`flex items-center gap-1 font-semibold ${
                          isLive || isPending || isRejected
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-500 animate-pulse'
                        }`}
                      >
                        {isLive || isPending || isRejected ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        <span>ارسال داده</span>
                      </div>
                      <span className="text-muted-foreground opacity-40">→</span>

                      <div
                        className={`flex items-center gap-1 font-semibold ${
                          isLive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isRejected
                            ? 'text-rose-500'
                            : isPending
                            ? 'text-amber-500'
                            : 'text-muted-foreground opacity-50'
                        }`}
                      >
                        {isLive ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : isRejected ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : isPending ? (
                          <Clock className="w-3.5 h-3.5 animate-pulse" />
                        ) : (
                          <span className="w-3.5 h-3.5 rounded-full border border-muted-foreground inline-block" />
                        )}
                        <span>{isRejected ? 'رد شد' : isPending ? 'در انتظار ناظر' : 'تایید و انتشار'}</span>
                      </div>
                    </div>

                    {/* Rejection / Error hint with deep link */}
                    {isRejected && (
                      <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 line-clamp-1">
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>علت: {lane.reason || 'رد توسط ناظر شبیه‌ساز'}</span>
                        </div>
                        <Link
                          href={`/products/${product.id}/edit`}
                          className="shrink-0 text-[11px] font-bold text-primary hover:underline flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>ویرایش و اصلاح</span>
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Live View Close Button */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <Link
                href="/sync"
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
              >
                <span>مشاهده داشبورد کامل همگام‌سازی</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>

              <button
                type="button"
                onClick={onClose}
                className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-95"
              >
                متوجه شدم
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
