import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, OrderStatus, PaymentStatus, ChannelType } from '@resana/db';
import { createOrderSchema } from '@resana/shared';

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission('orders:read');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || undefined;
  const status = (searchParams.get('status') as OrderStatus) || undefined;
  const paymentStatus = (searchParams.get('paymentStatus') as PaymentStatus) || undefined;
  const sourceProvider = (searchParams.get('sourceProvider') as ChannelType) || undefined;
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50', 10) || 50));

  const dal = createScopedDAL(auth.ctx.organizationId);
  const all = await dal.getOrders({ search, status, paymentStatus, sourceProvider });
  const total = all.length;
  const start = (page - 1) * limit;
  const orders = all.slice(start, start + limit);

  return NextResponse.json({
    orders,
    isDemoData: true,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission('orders:write', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const data = createOrderSchema.parse(body);

    const dal = createScopedDAL(auth.ctx.organizationId);
    const order = await dal.createOrder({
      sourceProvider: data.sourceProvider as ChannelType,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      customerCity: data.customerCity,
      shippingAddress: data.shippingAddress,
      shippingMethod: data.shippingMethod,
      paymentStatus: data.paymentStatus as PaymentStatus,
      items: data.items,
    });

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'ORDER_CREATED',
      resource: 'Order',
      resourceId: order.id,
      metadata: { orderNumber: order.orderNumber, totalAmount: order.totalAmount },
    });

    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (err: any) {
    if (err.errors) {
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی سفارش', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: err.message || 'خطا در ثبت سفارش' }, { status: 500 });
  }
}
