import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, ChannelType, SyncJobStatus } from '@resana/db';

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission('sync:read');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const provider = (searchParams.get('provider') as ChannelType) || undefined;
  const status = (searchParams.get('status') as SyncJobStatus) || undefined;

  const dal = createScopedDAL(auth.ctx.organizationId);
  const jobs = await dal.getAllSyncJobs({ provider, status });

  return NextResponse.json({
    jobs,
    summary: {
      total: jobs.length,
      pending: jobs.filter((j) => j.status === 'PENDING').length,
      processing: jobs.filter((j) => j.status === 'PROCESSING').length,
      completed: jobs.filter((j) => j.status === 'COMPLETED').length,
      failed: jobs.filter((j) => j.status === 'FAILED').length,
      cancelled: jobs.filter((j) => j.status === 'CANCELLED').length,
    },
  });
}
