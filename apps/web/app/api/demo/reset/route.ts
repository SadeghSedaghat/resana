import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { resetOrganizationData, createScopedDAL } from '@resana/db';
import { mockMarketplaceStore, basalamMockServer } from '@resana/adapters';

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission('products:write', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await resetOrganizationData(auth.ctx.organizationId);
    mockMarketplaceStore.clear();
    basalamMockServer.clearAll();
    mockMarketplaceStore.setChaosLevel(0);
    mockMarketplaceStore.setSimulatedFailure('BASALAM', 'NONE');

    const dal = createScopedDAL(auth.ctx.organizationId);
    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'SYSTEM_RESET',
      resource: 'Organization',
      resourceId: auth.ctx.organizationId,
      metadata: {
        summary: 'بازنشانی کامل فروشگاه برای شروع فرآیند از ابتدا (اتصال به باسلام ← افزودن کالا ← انتشار در غرفه)',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'همه اطلاعات پاک و اتصال باسلام قطع شد. اکنون می‌توانید از مرحله اول (اتصال به باسلام) دوباره شروع کنید.',
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'خطا در بازنشانی اطلاعات فروشگاه' },
      { status: 500 }
    );
  }
}
