'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, CheckCircle2, AlertTriangle, Clock, X } from 'lucide-react';
import { formatRelativeTime } from '@resana/shared';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';

interface NotificationItem {
  id: string;
  type: 'APPROVED' | 'REJECTED' | 'PENDING';
  title: string;
  message: string;
  channel: string;
  time: string;
  link: string;
  isRead: boolean;
}

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    // Poll sync listings to generate live notification events
    const fetchEvents = async () => {
      try {
        const res = await fetch('/api/sync');
        const data = await res.json();
        if (res.ok && data.listings) {
          const items: NotificationItem[] = data.listings.slice(0, 5).map((l: any) => ({
            id: l.id,
            type: l.status === 'LIVE' ? 'APPROVED' : l.status === 'REJECTED' || l.status === 'FAILED' ? 'REJECTED' : 'PENDING',
            title: l.product?.title || 'کالای ثبت شده',
            message:
              l.status === 'LIVE'
                ? `آگهی در ${l.channel} تایید و منتشر گردید.`
                : l.status === 'REJECTED' || l.status === 'FAILED'
                ? `خطا در ${l.channel}: ${l.rejectionReason || l.lastError || 'رد شد'}`
                : `در صف بررسی ناظران ${l.channel}`,
            channel: l.channel,
            time: l.lastSyncedAt || new Date().toISOString(),
            link: '/sync',
            isRead: false,
          }));
          setNotifications(items);
        }
      } catch {
        // Silent fail
      }
    };

    fetchEvents();
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 rounded-xl border border-border hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors relative"
        title="اعلان‌ها"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-2 end-2 w-2 h-2 rounded-full bg-primary ring-2 ring-card animate-pulse" />
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute end-0 top-12 z-50 w-80 sm:w-96 bg-card border border-border rounded-3xl shadow-2xl p-4 space-y-3 text-start animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xs text-foreground">اعلان‌های همگام‌سازی</span>
                {unreadCount > 0 && (
                  <span className="text-[10px] bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-full">
                    {unreadCount} جدید
                  </span>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-[11px] text-primary hover:underline font-bold flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>خوانده شد</span>
                </button>
              )}
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  هیچ اعلان جدیدی وجود ندارد.
                </div>
              ) : (
                notifications.map((n) => (
                  <Link
                    key={n.id}
                    href={n.link}
                    onClick={() => setIsOpen(false)}
                    className={`block p-3 rounded-2xl border transition-all text-xs space-y-1 ${
                      n.isRead
                        ? 'bg-card border-border opacity-70'
                        : 'bg-secondary/40 border-primary/20 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <MarketplaceChip channel={n.channel} size="sm" />
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {formatRelativeTime(n.time)}
                      </span>
                    </div>

                    <p className="font-bold text-foreground line-clamp-1">{n.title}</p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
                      {n.message}
                    </p>
                  </Link>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-border text-center">
              <Link
                href="/sync"
                onClick={() => setIsOpen(false)}
                className="text-xs font-bold text-primary hover:underline"
              >
                مشاهده همه رویدادها در داشبورد همگام‌سازی
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
