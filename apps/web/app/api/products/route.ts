import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSeller } from '@/lib/session';
import { createScopedDAL } from '@resana/db';
import { productSchema } from '@resana/shared';
import { checkRateLimit } from '@/lib/rate-limiter';

export async function GET(req: NextRequest) {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || undefined;
  const categoryId = searchParams.get('categoryId') || undefined;

  const dal = createScopedDAL(seller.id);
  const products = await dal.getProducts({ search, categoryId });

  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  const rateCheck = checkRateLimit(`prod-create:${seller.id}`, 20, 60);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: `درخواست‌های بیش از حد مجاز. لطفاً ${rateCheck.retryAfter} ثانیه دیگر مجدداً تلاش فرمایید.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const validatedData = productSchema.parse(body);

    const dal = createScopedDAL(seller.id);
    const product = await dal.createProduct({
      title: validatedData.title,
      description: validatedData.description,
      basePrice: validatedData.basePrice,
      categoryId: validatedData.categoryId,
      images: validatedData.images,
    });

    console.info(`[Product Created] Successfully created product "${product.id}" for seller "${seller.id}"`);
    return NextResponse.json({ success: true, product }, { status: 201 });
  } catch (err: any) {
    if (err.errors) {
      const errorDetails = err.errors.map((e: any) => `${e.path.join('.')}: ${e.message}`);
      console.error(`[Validation Error] POST /api/products validation failed:`, errorDetails.join(' | '));
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی ورودی', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    console.error(`[Server Error] POST /api/products failed:`, err.message || err);
    return NextResponse.json({ error: err.message || 'خطا در ثبت محصول' }, { status: 500 });
  }
}
