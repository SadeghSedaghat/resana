import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, hashPassword, RoleName } from '@resana/db';
import { addMemberSchema } from '@resana/shared';

export async function GET() {
  const auth = await requireApiPermission('org:read');
  if (auth.errorResponse) return auth.errorResponse;

  const dal = createScopedDAL(auth.ctx.organizationId);
  const members = await dal.getMembers();
  return NextResponse.json({ members });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission('members:manage', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const data = addMemberSchema.parse(body);

    if (data.role === 'OWNER' && auth.ctx.role !== 'OWNER') {
      return NextResponse.json(
        { error: 'تنها مالک سازمان می‌تواند نقش OWNER اختصاص دهد.' },
        { status: 403 }
      );
    }

    const dal = createScopedDAL(auth.ctx.organizationId);
    const passwordHash = data.password ? await hashPassword(data.password) : undefined;
    const member = await dal.addMember({
      email: data.email,
      name: data.name,
      role: data.role as RoleName,
      passwordHash,
    });

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'MEMBER_ADDED',
      resource: 'OrganizationMember',
      resourceId: member.id,
      metadata: { memberEmail: member.user.email, role: member.role },
    });

    return NextResponse.json({ success: true, member }, { status: 201 });
  } catch (err: any) {
    if (err.errors) {
      return NextResponse.json({ error: 'اطلاعات عضو نامعتبر است.', details: err.errors }, { status: 400 });
    }
    return NextResponse.json({ error: err.message || 'خطا در افزودن عضو' }, { status: 400 });
  }
}
