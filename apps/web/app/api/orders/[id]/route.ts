import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, TenantAccessDeniedError } from '@resana/db';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireApiPermission('orders:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const dal = createScopedDAL(auth.ctx.organizationId);
    const order = await dal.getOrderById(params.id);
    if (!order) {
      return NextResponse.json({ error: 'سفارش یافت نشد.' }, { status: 404 });
    }
    return NextResponse.json({ order });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message, code: 'TENANT_ACCESS_DENIED' }, { status: 403 });
    }
    return NextResponse.json({ error: 'خطا در دریافت سفارش' }, { status: 500 });
  }
}
