import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { seedDemoForSeller, createScopedDAL } from '@resana/db';

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission('products:write', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await seedDemoForSeller(auth.ctx.organizationId);
    const dal = createScopedDAL(auth.ctx.organizationId);
    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'DEMO_DATA_SEEDED',
      resource: 'Organization',
      resourceId: auth.ctx.organizationId,
    });
    return NextResponse.json({
      success: true,
      message: 'اطلاعات نمونه دمو (محصولات و اتصالات کانال‌ها) با موفقیت بارگذاری شد.',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'خطا در بارگذاری اطلاعات دمو' }, { status: 500 });
  }
}
