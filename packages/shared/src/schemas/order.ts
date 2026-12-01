import { z } from 'zod';
import { channelEnum } from './channel';

export const orderStatusEnum = z.enum([
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
]);
export type OrderStatusEnum = z.infer<typeof orderStatusEnum>;

export const paymentStatusEnum = z.enum(['UNPAID', 'PAID', 'REFUNDED', 'FAILED']);
export type PaymentStatusEnum = z.infer<typeof paymentStatusEnum>;

export const ORDER_STATUS_META: Record<
  OrderStatusEnum,
  { labelFa: string; badgeClass: string }
> = {
  PENDING: { labelFa: 'در انتظار تایید', badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  CONFIRMED: { labelFa: 'تایید شده', badgeClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30' },
  PROCESSING: { labelFa: 'در حال آماده‌سازی', badgeClass: 'bg-violet-500/15 text-violet-400 border-violet-500/30' },
  SHIPPED: { labelFa: 'ارسال شده', badgeClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
  DELIVERED: { labelFa: 'تحویل داده شده', badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  CANCELLED: { labelFa: 'لغو شده', badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatusEnum,
  { labelFa: string; badgeClass: string }
> = {
  PAID: { labelFa: 'پرداخت شده', badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  UNPAID: { labelFa: 'در انتظار پرداخت', badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  REFUNDED: { labelFa: 'عودت داده شده', badgeClass: 'bg-violet-500/15 text-violet-400 border-violet-500/30' },
  FAILED: { labelFa: 'پرداخت ناموفق', badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
};

export const VALID_ORDER_TRANSITIONS: Record<OrderStatusEnum, OrderStatusEnum[]> = {
  PENDING: ['CONFIRMED', 'PROCESSING', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'SHIPPED', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
};

export const updateOrderStatusSchema = z.object({
  status: orderStatusEnum,
  trackingCode: z.string().max(64).optional(),
  notes: z.string().max(500).optional(),
});

export const createOrderSchema = z.object({
  sourceProvider: channelEnum.default('MANUAL'),
  customerName: z.string().min(2, 'نام مشتری الزامی است').max(100),
  customerPhone: z.string().min(7, 'شماره تماس مشتری الزامی است').max(20),
  customerCity: z.string().min(2).max(60).default('تهران'),
  shippingAddress: z.string().min(5, 'آدرس ارسال الزامی است').max(500),
  shippingMethod: z.string().default('پست پیشتاز'),
  paymentStatus: paymentStatusEnum.default('PAID'),
  items: z
    .array(
      z.object({
        productId: z.string().optional(),
        sku: z.string().min(1),
        title: z.string().min(1),
        quantity: z.coerce.number().int().positive(),
        unitPrice: z.coerce.number().int().positive(),
      })
    )
    .min(1, 'حداقل یک قلم کالا در سفارش الزامی است'),
});
