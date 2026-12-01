import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, TenantAccessDeniedError } from '@resana/db';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireApiPermission('sync:cancel', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const dal = createScopedDAL(auth.ctx.organizationId);
    const cancelled = await dal.cancelSyncJob(params.id);
    if (!cancelled) {
      return NextResponse.json({ error: 'جاب یافت نشد.' }, { status: 404 });
    }
    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'SYNC_JOB_CANCELLED',
      resource: 'SyncJob',
      resourceId: params.id,
    });
    return NextResponse.json({ success: true, job: cancelled });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return NextResponse.json({ error: err.message || 'خطا در لغو جاب' }, { status: 400 });
  }
}
