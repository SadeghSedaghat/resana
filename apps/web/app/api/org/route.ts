import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL } from '@resana/db';
import { z } from 'zod';

const updateOrgSchema = z.object({
  name: z.string().min(2).max(60).trim().optional(),
  syncIntervalMinutes: z.coerce.number().int().min(5).max(1440).optional(),
});

export async function GET() {
  const auth = await requireApiPermission('org:read');
  if (auth.errorResponse) return auth.errorResponse;

  const dal = createScopedDAL(auth.ctx.organizationId);
  const organization = await dal.getOrganization();
  return NextResponse.json({ organization, role: auth.ctx.role });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiPermission('org:manage', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const data = updateOrgSchema.parse(body);

    const dal = createScopedDAL(auth.ctx.organizationId);
    const updated = await dal.updateOrganization(data);

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'ORGANIZATION_UPDATED',
      resource: 'Organization',
      resourceId: auth.ctx.organizationId,
      metadata: data,
    });

    return NextResponse.json({ success: true, organization: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'خطا در بروزرسانی سازمان' }, { status: 400 });
  }
}
