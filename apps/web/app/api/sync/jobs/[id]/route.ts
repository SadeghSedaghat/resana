import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, TenantAccessDeniedError } from '@resana/db';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireApiPermission('sync:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const dal = createScopedDAL(auth.ctx.organizationId);
    const job = await dal.getSyncJobById(params.id);
    if (!job) {
      return NextResponse.json({ error: 'جاب همگام‌سازی یافت نشد.' }, { status: 404 });
    }
    const logs = job.listingId ? await dal.getSyncLogs(job.listingId) : [];
    return NextResponse.json({ job, logs: logs.filter((l) => !l.jobId || l.jobId === job.id) });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return NextResponse.json({ error: 'خطا در دریافت جاب' }, { status: 500 });
  }
}
