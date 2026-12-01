import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSeller, ACTIVE_ORG_COOKIE } from '@/lib/session';
import { createScopedDAL } from '@resana/db';

export async function POST(req: NextRequest) {
  const ctx = await getCurrentSeller();
  if (ctx) {
    try {
      const dal = createScopedDAL(ctx.organizationId);
      await dal.addActivityLog({
        actorId: ctx.userId,
        actorEmail: ctx.email,
        action: 'USER_LOGOUT',
        resource: 'Auth',
        resourceId: ctx.userId,
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      });
    } catch {}
  }

  const res = NextResponse.json({ success: true, message: 'خروج با موفقیت انجام شد.' });
  res.cookies.delete('next-auth.session-token');
  res.cookies.delete('__Secure-next-auth.session-token');
  res.cookies.delete(ACTIVE_ORG_COOKIE);
  return res;
}
