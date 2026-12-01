import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL } from '@resana/db';

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission('activity:read');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action') || undefined;
  const resource = searchParams.get('resource') || undefined;
  const result = searchParams.get('result') || undefined;
  const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '100', 10) || 100));

  const dal = createScopedDAL(auth.ctx.organizationId);
  const logs = await dal.getActivityLogs({ action, resource, result, limit });

  return NextResponse.json({ logs });
}
