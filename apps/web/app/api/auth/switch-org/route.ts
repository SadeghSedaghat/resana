import { NextRequest, NextResponse } from 'next/server';
import { switchOrgSchema } from '@resana/shared';
import { getCurrentSeller, ACTIVE_ORG_COOKIE } from '@/lib/session';
import { createScopedDAL } from '@resana/db';

export async function POST(req: NextRequest) {
  const ctx = await getCurrentSeller();
  if (!ctx) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { organizationId } = switchOrgSchema.parse(body);

    const target = ctx.organizations.find((o) => o.organizationId === organizationId);
    if (!target) {
      return NextResponse.json(
        { error: 'شما عضو این سازمان نیستید.', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const dal = createScopedDAL(target.organizationId);
    await dal.addActivityLog({
      actorId: ctx.userId,
      actorEmail: ctx.email,
      action: 'ORGANIZATION_SWITCHED',
      resource: 'Organization',
      resourceId: target.organizationId,
      metadata: { organizationName: target.organizationName, role: target.role },
    });

    const res = NextResponse.json({
      success: true,
      organization: target,
      message: `سازمان فعال به «${target.organizationName}» تغییر یافت.`,
    });

    res.cookies.set(ACTIVE_ORG_COOKIE, target.organizationId, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: (process.env.NEXTAUTH_URL || '').startsWith('https://'),
      maxAge: 7 * 24 * 60 * 60,
    });

    return res;
  } catch (err: any) {
    if (err.errors) {
      return NextResponse.json({ error: 'شناسه سازمان نامعتبر است.' }, { status: 400 });
    }
    return NextResponse.json({ error: 'خطا در تغییر سازمان' }, { status: 500 });
  }
}
