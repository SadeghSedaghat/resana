import { NextRequest, NextResponse } from 'next/server';
import { mockMarketplaceStore } from '@resana/adapters';

export async function GET() {
  const listings = mockMarketplaceStore.getAllListingsByChannel();

  return NextResponse.json({
    config: mockMarketplaceStore.config,
    listings,
    counts: {
      total: listings.length,
      digikala: listings.filter((l) => l.channel === 'DIGIKALA').length,
      basalam: listings.filter((l) => l.channel === 'BASALAM').length,
      divar: listings.filter((l) => l.channel === 'DIVAR').length,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, chaosLevel, forceReject } = body;

    if (action === 'setChaos' && typeof chaosLevel === 'number') {
      mockMarketplaceStore.setChaosLevel(chaosLevel);
      return NextResponse.json({
        success: true,
        message: `سطح آشوب شبیه‌ساز روی ${Math.round(chaosLevel * 100)}٪ تنظیم شد.`,
        config: mockMarketplaceStore.config,
      });
    }

    if (action === 'toggleForceReject' && typeof forceReject === 'boolean') {
      mockMarketplaceStore.setForceReject(forceReject);
      return NextResponse.json({
        success: true,
        message: forceReject
          ? 'رد اجباری کالاهای در انتظار دیجی‌کالا فعال شد.'
          : 'رد اجباری غیرفعال شد.',
        config: mockMarketplaceStore.config,
      });
    }

    if (action === 'forceApprove') {
      const count = mockMarketplaceStore.forceApproveAllPending();
      return NextResponse.json({
        success: true,
        message: `${count} کالای در انتظار بازبینی دیجی‌کالا فوراً تایید و LIVE شدند.`,
        affected: count,
      });
    }

    if (action === 'forceReject') {
      const count = mockMarketplaceStore.forceRejectAllPending();
      return NextResponse.json({
        success: true,
        message: `${count} کالای در انتظار بازبینی دیجی‌کالا رد شدند.`,
        affected: count,
      });
    }

    return NextResponse.json({ error: 'دستور نامعتبر است.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'خطا در کنترل شبیه‌ساز' }, { status: 500 });
  }
}
