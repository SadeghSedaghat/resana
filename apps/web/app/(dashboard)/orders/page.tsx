'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ShoppingCart,
  Search,
  Eye,
  Info,
  MapPin,
  Phone,
  Calendar,
  Package,
} from 'lucide-react';
import {
  formatToman,
  formatJalaliDate,
  toPersianDigits,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  OrderStatusEnum,
  PaymentStatusEnum,
} from '@resana/shared';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';
import { useToast } from '@/components/ui/Toast';

export default function OrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [providerFilter, setProviderFilter] = useState('ALL');

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (providerFilter !== 'ALL') params.set('sourceProvider', providerFilter);

      const res = await fetch(`/api/orders?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.orders) setOrders(data.orders);
    } catch {
      showToast('error', 'خطا در بارگذاری سفارشات');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, providerFilter, showToast]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  return (
    <div className="space-y-5 text-start pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">سفارش‌های فروشگاه</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            پیگیری ساده سفارش‌های ثبت‌شده از غرفه باسلام و سایر کانال‌های فروش
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl bg-primary/10 text-primary border border-primary/25">
          <Info className="w-3.5 h-3.5" />
          سفارش‌های نمونه فروشگاه
        </span>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-card border border-border p-3.5 rounded-2xl">
        <div className="sm:col-span-2 relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو شماره سفارش، نام یا تلفن مشتری..."
            className="w-full h-10 ps-9 pe-3 rounded-xl border border-border bg-secondary text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <Search className="w-4 h-4 text-muted-foreground absolute start-3 top-3" />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-border bg-secondary text-xs font-semibold"
        >
          <option value="ALL">همه وضعیت‌های سفارش</option>
          <option value="PENDING">در انتظار تایید</option>
          <option value="CONFIRMED">تایید شده</option>
          <option value="PROCESSING">در حال آماده‌سازی</option>
          <option value="SHIPPED">ارسال شده</option>
          <option value="DELIVERED">تحویل داده شده</option>
          <option value="CANCELLED">لغو شده</option>
        </select>

        <select
          value={providerFilter}
          onChange={(e) => setProviderFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-border bg-secondary text-xs font-semibold"
        >
          <option value="ALL">همه سفارش‌ها</option>
          <option value="BASALAM">فقط غرفه باسلام</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-card border border-border animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="p-12 text-center bg-card border border-border rounded-2xl space-y-3">
          <ShoppingCart className="w-10 h-10 text-primary mx-auto opacity-80" />
          <p className="text-sm font-bold text-foreground">هیچ سفارشی با این فیلتر یافت نشد</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {orders.map((ord) => {
            const stMeta = ORDER_STATUS_META[ord.status as OrderStatusEnum];
            const payMeta = PAYMENT_STATUS_META[ord.paymentStatus as PaymentStatusEnum];
            const itemsCount = ord.items?.length || 0;
            const firstItemTitle = ord.items?.[0]?.title;

            return (
              <article
                key={ord.id}
                className="bg-card border border-border hover:border-primary/40 rounded-2xl p-4 flex flex-col justify-between gap-4 transition-all"
              >
                {/* Header: Order Number + Status */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono font-black text-sm text-foreground block">
                        {ord.orderNumber}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
                        <Calendar className="w-3 h-3" />
                        {formatJalaliDate(ord.orderedAt, false)}
                      </span>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${stMeta?.badgeClass || ''}`}
                    >
                      {stMeta?.labelFa || ord.status}
                    </span>
                  </div>

                  {/* Source Marketplace & Payment */}
                  <div className="flex items-center justify-between gap-2">
                    <MarketplaceChip channel={ord.sourceProvider} size="sm" />
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${payMeta?.badgeClass || ''}`}
                    >
                      {payMeta?.labelFa || ord.paymentStatus}
                    </span>
                  </div>

                  {/* Customer Info */}
                  <div className="bg-secondary/50 border border-border/70 rounded-xl p-3 space-y-1.5">
                    <span className="font-bold text-xs text-foreground block">
                      {ord.customer?.name || 'مشتری نامشخص'}
                    </span>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-primary/80" />
                        {ord.customer?.city || 'نامشخص'}
                      </span>
                      {ord.customer?.phone && (
                        <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                          <Phone className="w-3 h-3 text-primary/80" />
                          {ord.customer.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Items Preview */}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Package className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="font-bold text-foreground shrink-0">
                      {toPersianDigits(itemsCount)} قلم:
                    </span>
                    <span className="truncate">{firstItemTitle || 'اقلام سفارش'}</span>
                  </div>
                </div>

                {/* Footer: Amount + View CTA */}
                <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-muted-foreground block">مبلغ کل سفارش</span>
                    <span className="text-base font-black text-primary">
                      {formatToman(ord.totalAmount)}
                    </span>
                  </div>

                  <Link
                    href={`/orders/${ord.id}`}
                    className="h-9 px-3.5 rounded-xl bg-secondary hover:bg-primary hover:text-primary-foreground border border-border hover:border-primary text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>جزئیات سفارش</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
