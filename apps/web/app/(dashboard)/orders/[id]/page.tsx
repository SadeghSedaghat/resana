'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  User,
  MapPin,
  Truck,
  Package,
  CreditCard,
  Loader2,
} from 'lucide-react';
import {
  formatToman,
  formatJalaliDate,
  toPersianDigits,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  VALID_ORDER_TRANSITIONS,
  OrderStatusEnum,
  PaymentStatusEnum,
} from '@resana/shared';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';

export default function OrderDetailsPage({ params }: { params: { id: string } }) {
  const { showToast } = useToast();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [trackingCode, setTrackingCode] = useState('');
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/orders/${params.id}`);
      const data = await res.json();
      if (res.ok && data.order) {
        setOrder(data.order);
        setTrackingCode(data.order.trackingCode || '');
      }
    } catch {
      showToast('error', 'خطا در دریافت جزئیات سفارش');
    } finally {
      setLoading(false);
    }
  }, [params.id, showToast]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleStatusUpdate = async (newStatus: OrderStatusEnum) => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/orders/${params.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, trackingCode: trackingCode || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در تغییر وضعیت');
      setOrder(data.order);
      showToast('success', 'وضعیت سفارش با موفقیت به‌روزرسانی شد.');
      setCancelConfirmOpen(false);
    } catch (err: any) {
      showToast('error', err.message || 'خطا در تغییر وضعیت');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-2xl bg-card border border-border animate-pulse" />;
  }

  if (!order) {
    return (
      <div className="p-12 text-center bg-card border border-border rounded-2xl space-y-3">
        <p className="text-sm font-bold text-foreground">سفارش مورد نظر یافت نشد.</p>
        <Link href="/orders" className="text-xs text-primary font-bold hover:underline">
          بازگشت به لیست سفارشات
        </Link>
      </div>
    );
  }

  const stMeta = ORDER_STATUS_META[order.status as OrderStatusEnum];
  const payMeta = PAYMENT_STATUS_META[order.paymentStatus as PaymentStatusEnum];
  const nextStatuses = VALID_ORDER_TRANSITIONS[order.status as OrderStatusEnum] || [];

  return (
    <div className="space-y-6 max-w-5xl mx-auto text-start pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            className="w-10 h-10 rounded-xl border border-border bg-card hover:bg-secondary flex items-center justify-center"
          >
            <ArrowRight className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-black font-mono text-foreground">{order.orderNumber}</h1>
              <MarketplaceChip channel={order.sourceProvider} size="sm" showBadge />
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              ثبت‌شده در {formatJalaliDate(order.orderedAt)}
              {order.externalOrderId ? ` · شناسه مرجع: ${order.externalOrderId}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${payMeta?.badgeClass || ''}`}>
            {payMeta?.labelFa || order.paymentStatus}
          </span>
          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${stMeta?.badgeClass || ''}`}>
            {stMeta?.labelFa || order.status}
          </span>
        </div>
      </div>

      {/* Status Management */}
      {nextStatuses.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-[240px]">
            <Truck className="w-5 h-5 text-primary shrink-0" />
            <input
              type="text"
              dir="ltr"
              value={trackingCode}
              onChange={(e) => setTrackingCode(e.target.value)}
              placeholder="کد رهگیری مرسوله پستی (اختیاری)"
              className="flex-1 h-10 px-3 rounded-xl border border-border bg-secondary text-xs font-mono"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {nextStatuses
              .filter((s) => s !== 'CANCELLED')
              .map((next) => (
                <button
                  key={next}
                  type="button"
                  disabled={updating}
                  onClick={() => handleStatusUpdate(next)}
                  className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-95 disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  {updating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>تغییر به: {ORDER_STATUS_META[next].labelFa}</span>
                </button>
              ))}

            {nextStatuses.includes('CANCELLED') && (
              <button
                type="button"
                disabled={updating}
                onClick={() => setCancelConfirmOpen(true)}
                className="h-10 px-4 rounded-xl border border-destructive/40 bg-destructive/15 text-destructive text-xs font-bold hover:bg-destructive/25"
              >
                لغو سفارش
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Customer */}
        <div className="bg-card border border-border rounded-2xl p-5 space-y-3 text-xs">
          <h2 className="text-sm font-extrabold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
            <User className="w-4 h-4 text-primary" />
            <span>اطلاعات خریدار</span>
          </h2>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">نام کامل:</span>
              <span className="font-bold text-foreground">{order.customer?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">شماره تماس:</span>
              <span className="font-mono font-bold text-foreground">{order.customer?.phone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">شهر:</span>
              <span className="font-bold text-foreground">{order.customer?.city}</span>
            </div>
          </div>
        </div>

        {/* Shipping */}
        <div className="bg-card border border-border rounded-2xl p-5 space-y-3 text-xs">
          <h2 className="text-sm font-extrabold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
            <MapPin className="w-4 h-4 text-primary" />
            <span>اطلاعات ارسال و پرداخت</span>
          </h2>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">روش ارسال:</span>
              <span className="font-bold text-foreground">{order.shippingMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">کد رهگیری:</span>
              <span className="font-mono font-bold text-primary">{order.trackingCode || 'ثبت نشده'}</span>
            </div>
            <p className="text-muted-foreground leading-relaxed pt-1">
              آدرس: <span className="text-foreground">{order.shippingAddress}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-extrabold text-foreground flex items-center gap-2">
          <Package className="w-4 h-4 text-primary" />
          <span>اقلام سفارش</span>
        </h2>

        <table className="w-full text-xs">
          <thead className="bg-secondary/70 border-b border-border text-muted-foreground">
            <tr>
              <th className="p-3">SKU</th>
              <th className="p-3">عنوان کالا</th>
              <th className="p-3">تعداد</th>
              <th className="p-3">قیمت واحد</th>
              <th className="p-3 text-end">جمع</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {order.items.map((item: any) => (
              <tr key={item.id}>
                <td className="p-3 font-mono text-muted-foreground">{item.sku}</td>
                <td className="p-3 font-bold text-foreground">{item.title}</td>
                <td className="p-3">{toPersianDigits(item.quantity)}</td>
                <td className="p-3">{formatToman(item.unitPrice)}</td>
                <td className="p-3 text-end font-bold text-primary">{formatToman(item.totalPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border text-sm">
          <CreditCard className="w-4 h-4 text-primary" />
          <span className="text-muted-foreground">مبلغ کل سفارش:</span>
          <span className="font-black text-primary text-base">{formatToman(order.totalAmount)}</span>
        </div>
      </div>

      <ConfirmDialog
        open={cancelConfirmOpen}
        title="تایید لغو سفارش"
        description={`آیا از لغو سفارش ${order.orderNumber} مطمئن هستید؟`}
        confirmLabel="لغو قطعی سفارش"
        loading={updating}
        onConfirm={() => handleStatusUpdate('CANCELLED')}
        onCancel={() => setCancelConfirmOpen(false)}
      />
    </div>
  );
}
