import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, TenantAccessDeniedError } from '@resana/db';

export async function GET(_req: NextRequest, { params }: { params: { listingId: string } }) {
  const auth = await requireApiPermission('sync:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const dal = createScopedDAL(auth.ctx.organizationId);
    const logs = await dal.getSyncLogs(params.listingId);
    return NextResponse.json({ logs });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return NextResponse.json({ error: 'خطا در دریافت لاگ‌ها' }, { status: 500 });
  }
}
