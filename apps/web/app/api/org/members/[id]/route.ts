import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, RoleName, TenantAccessDeniedError } from '@resana/db';
import { updateMemberRoleSchema } from '@resana/shared';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireApiPermission('members:manage', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const { role } = updateMemberRoleSchema.parse(body);

    if (role === 'OWNER' && auth.ctx.role !== 'OWNER') {
      return NextResponse.json({ error: 'تغییر نقش به مالک فقط توسط مالک مجاز است.' }, { status: 403 });
    }

    const dal = createScopedDAL(auth.ctx.organizationId);
    const updated = await dal.updateMemberRole(params.id, role as RoleName);

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'MEMBER_ROLE_UPDATED',
      resource: 'OrganizationMember',
      resourceId: params.id,
      metadata: { role },
    });

    return NextResponse.json({ success: true, member: updated });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return NextResponse.json({ error: err.message || 'خطا در تغییر نقش عضو' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireApiPermission('members:manage', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const dal = createScopedDAL(auth.ctx.organizationId);
    const removed = await dal.removeMember(params.id);
    if (!removed) {
      return NextResponse.json({ error: 'عضو یافت نشد.' }, { status: 404 });
    }

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'MEMBER_REMOVED',
      resource: 'OrganizationMember',
      resourceId: params.id,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return NextResponse.json({ error: err.message || 'خطا در حذف عضو' }, { status: 400 });
  }
}
