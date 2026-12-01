'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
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
    const fetchEvents = async () => {
      try {
        const res = await fetch('/api/sync/jobs');
        const data = await res.json();
        if (res.ok && data.jobs) {
          const items: NotificationItem[] = data.jobs.slice(0, 6).map((j: any) => ({
            id: j.id,
            type: j.status === 'COMPLETED' ? 'APPROVED' : j.status === 'FAILED' ? 'REJECTED' : 'PENDING',
            title: `عملیات ${j.type} در ${j.provider}`,
            message:
              j.status === 'COMPLETED'
                ? 'همگام‌سازی با موفقیت تکمیل شد.'
                : j.status === 'FAILED'
                ? j.errorMessage || 'خطا در اجرای جاب همگام‌سازی'
                : 'در صف پردازش همگام‌سازی',
            channel: j.provider,
            time: j.updatedAt || j.createdAt,
            link: '/sync',
            isRead: j.status === 'COMPLETED',
          }));
          setNotifications(items);
        }
      } catch {}
    };

    fetchEvents();
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-9 h-9 rounded-xl border border-border bg-secondary/60 hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors relative"
        title="اعلان‌ها"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full bg-primary ring-2 ring-secondary animate-pulse" />
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute end-0 top-11 z-50 w-80 sm:w-96 bg-card border border-border rounded-2xl shadow-2xl p-4 space-y-3 text-start">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xs text-foreground">اعلان‌های سیستم</span>
                {unreadCount > 0 && (
                  <span className="text-[10px] bg-primary/15 text-primary font-bold px-2 py-0.5 rounded-full">
                    {unreadCount}
                  </span>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))}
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
                    className={`block p-2.5 rounded-xl border transition-all text-xs space-y-1 ${
                      n.isRead ? 'bg-secondary/30 border-border opacity-75' : 'bg-secondary/60 border-primary/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <MarketplaceChip channel={n.channel} size="sm" />
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {formatRelativeTime(n.time)}
                      </span>
                    </div>
                    <p className="font-bold text-foreground line-clamp-1">{n.title}</p>
                    <p className="text-[11px] text-muted-foreground line-clamp-2">{n.message}</p>
                  </Link>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-border text-center">
              <Link href="/sync" onClick={() => setIsOpen(false)} className="text-xs font-bold text-primary hover:underline">
                مشاهده تاریخچه کامل همگام‌سازی
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
