import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, OrderStatus, TenantAccessDeniedError } from '@resana/db';
import { updateOrderStatusSchema, VALID_ORDER_TRANSITIONS, OrderStatusEnum } from '@resana/shared';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireApiPermission('orders:write', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const data = updateOrderStatusSchema.parse(body);

    const dal = createScopedDAL(auth.ctx.organizationId);
    const existing = await dal.getOrderById(params.id);
    if (!existing) {
      return NextResponse.json({ error: 'سفارش یافت نشد.' }, { status: 404 });
    }

    const currentStatus = existing.status as OrderStatusEnum;
    const allowedNext = VALID_ORDER_TRANSITIONS[currentStatus] || [];
    if (data.status !== currentStatus && !allowedNext.includes(data.status)) {
      return NextResponse.json(
        { error: `انتقال وضعیت از ${currentStatus} به ${data.status} مجاز نیست.` },
        { status: 400 }
      );
    }

    const updated = await dal.updateOrderStatus(params.id, {
      status: data.status as OrderStatus,
      trackingCode: data.trackingCode,
      notes: data.notes,
    });

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'ORDER_STATUS_UPDATED',
      resource: 'Order',
      resourceId: updated.id,
      metadata: {
        orderNumber: updated.orderNumber,
        from: currentStatus,
        to: updated.status,
      },
    });

    return NextResponse.json({ success: true, order: updated });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err.errors) {
      return NextResponse.json({ error: 'ورودی نامعتبر است.', details: err.errors }, { status: 400 });
    }
    return NextResponse.json({ error: err.message || 'خطا در تغییر وضعیت سفارش' }, { status: 500 });
  }
}
