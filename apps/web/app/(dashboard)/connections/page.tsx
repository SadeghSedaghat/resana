'use client';

import React, { useState, useEffect } from 'react';
import { CHANNELS, ChannelType } from '@resana/shared';
import { useToast } from '@/components/ui/Toast';
import {
  Network,
  CheckCircle2,
  XCircle,
  KeyRound,
  ShieldCheck,
  RefreshCw,
  Power,
  PowerOff,
  Info,
  Loader2,
} from 'lucide-react';

interface ChannelConnection {
  channel: ChannelType;
  nameFa: string;
  taglineFa: string;
  isSimulated: boolean;
  currency: 'RIAL' | 'TOMAN';
  features: string[];
  status: 'CONNECTED' | 'DISCONNECTED' | 'ERROR';
  connectedAt: string | null;
}

export default function ConnectionsPage() {
  const [channels, setChannels] = useState<ChannelConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});

  const { showToast } = useToast();

  const fetchChannels = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/channels');
      const data = await res.json();
      if (res.ok && data.channels) {
        setChannels(data.channels);
      }
    } catch {
      showToast('error', 'خطا در بارگذاری کانال‌های فروشگاهی');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChannels();
  }, []);

  const handleConnect = async (channel: ChannelType) => {
    setActionLoading((prev) => ({ ...prev, [channel]: true }));
    try {
      const res = await fetch('/api/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          apiKey: `simulated-key-${channel.toLowerCase()}-${Date.now()}`,
          apiSecret: 'aes-encrypted-secret-sample',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در برقراری اتصال');

      showToast('success', data.message || `اتصال به ${CHANNELS[channel].nameFa} با موفقیت برقرار شد.`);
      await fetchChannels();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در اتصال');
    } finally {
      setActionLoading((prev) => ({ ...prev, [channel]: false }));
    }
  };

  const handleDisconnect = async (channel: ChannelType) => {
    if (!confirm(`آیا از قطع ارتباط با مارکت‌پلیس ${CHANNELS[channel].nameFa} مطمئن هستید؟`)) return;

    setActionLoading((prev) => ({ ...prev, [channel]: true }));
    try {
      const res = await fetch(`/api/channels?channel=${channel}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در قطع ارتباط');

      showToast('info', data.message || `ارتباط با ${CHANNELS[channel].nameFa} قطع شد.`);
      await fetchChannels();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در قطع اتصال');
    } finally {
      setActionLoading((prev) => ({ ...prev, [channel]: false }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">
            اتصال و مدیریت <span className="text-primary font-bold">مارکت‌پلیس‌ها</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            کلیدهای دسترسی به فروشگاه‌های خود در دیجی‌کالا، باسلام و دیوار را متصل و مدیریت نمایید.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-xl">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>امنیت اعتبارنامه‌ها با استاندارد رمزنگاری AES-256-GCM</span>
        </div>
      </div>

      {/* Info Notice */}
      <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 text-xs text-foreground flex items-start gap-3 text-start">
        <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold block">توجه: کانال‌های فعلی در وضعیت «شبیه‌ساز هوشمند» هستند</span>
          <p className="text-muted-foreground leading-relaxed">
            به جهت ارزیابی ۲ هفته‌ای MVP و عدم دسترسی به پنل رسمی سلر بازارهای ایرانی در محیط لوکال، کلیه فرایندها
            (تایید محتوا، بررسی کلمات ممنوعه، خطای ۵۰۳ و تبدیل ریال/تومان) توسط موتور شبیه‌ساز رسانا به طور کامل و زنده اجرا می‌گردند.
          </p>
        </div>
      </div>

      {/* Channel Cards Grid */}
      {loading ? (
        <div className="p-16 text-center text-muted-foreground space-y-3 bg-card border border-border rounded-2xl">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="text-sm">در حال دریافت وضعیت اتصالات کانال‌ها...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {channels.map((item) => {
            const isConnected = item.status === 'CONNECTED';
            const isActionLoading = actionLoading[item.channel];

            return (
              <div
                key={item.channel}
                className={`bg-card border rounded-3xl p-6 shadow-sm flex flex-col justify-between text-start transition-all ${
                  isConnected
                    ? 'border-border shadow-xs hover:border-primary/40'
                    : 'border-border opacity-75'
                }`}
              >
                <div className="space-y-4">
                  {/* Card Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-lg text-foreground">{item.nameFa}</span>
                      <span className="text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full">
                        شبیه‌ساز
                      </span>
                    </div>

                    {/* Status Badge */}
                    {isConnected ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-full">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>متصل</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground bg-secondary border border-border px-2.5 py-1 rounded-full">
                        <XCircle className="w-3.5 h-3.5" />
                        <span>قطع</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {item.taglineFa}
                  </p>

                  {/* Features List */}
                  <div className="pt-2 border-t border-border space-y-1.5">
                    <span className="text-[11px] font-semibold text-muted-foreground block">
                      ویژگی‌های پیاده‌سازی شده:
                    </span>
                    <ul className="text-xs space-y-1 text-foreground">
                      {item.features?.map((f, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Security Notice */}
                  <div className="p-2.5 rounded-xl bg-secondary/50 border border-border text-[11px] text-muted-foreground flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-primary shrink-0" />
                    <span>کلید API فرضی در دیتابیس به صورت هش AES ذخیره می‌گردد.</span>
                  </div>
                </div>

                {/* Card Action Button */}
                <div className="pt-5 mt-4 border-t border-border">
                  {isConnected ? (
                    <button
                      onClick={() => handleDisconnect(item.channel)}
                      disabled={isActionLoading}
                      className="w-full h-11 flex items-center justify-center gap-2 px-4 rounded-xl border border-foreground bg-transparent text-foreground hover:bg-foreground/5 text-sm font-bold transition-colors disabled:opacity-50"
                    >
                      {isActionLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <PowerOff className="w-4 h-4" />
                          <span>قطع اتصال کانال</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      onClick={() => handleConnect(item.channel)}
                      disabled={isActionLoading}
                      className="w-full h-11 flex items-center justify-center gap-2 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-bold shadow-sm hover:opacity-95 transition-all active:scale-[0.99] disabled:opacity-50"
                    >
                      {isActionLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Power className="w-4 h-4" />
                          <span>اتصال و ذخیره کلید رمزشده</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
