import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSeller } from '@/lib/session';
import { seedDemoForSeller } from '@resana/db';

export async function POST(req: NextRequest) {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  try {
    await seedDemoForSeller(seller.id);
    return NextResponse.json({
      success: true,
      message: 'اطلاعات نمونه دمو (۷ محصول و اتصالات کانال‌ها) با موفقیت بارگذاری شد.',
    });
  } catch (err: any) {
    console.error('[Demo Seed Error]:', err);
    return NextResponse.json({ error: err.message || 'خطا در بارگذاری اطلاعات دمو' }, { status: 500 });
  }
}
