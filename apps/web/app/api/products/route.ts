import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, ProductStatus } from '@resana/db';
import { productSchema } from '@resana/shared';
import { checkRateLimit } from '@/lib/rate-limiter';

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission('products:read');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || undefined;
  const categoryId = searchParams.get('categoryId') || undefined;
  const status = (searchParams.get('status') as ProductStatus) || undefined;
  const stockFilter = (searchParams.get('stockFilter') as any) || undefined;
  const sortBy = (searchParams.get('sortBy') as any) || 'createdAt';
  const sortDir = (searchParams.get('sortDir') as any) || 'desc';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50', 10) || 50));

  const dal = createScopedDAL(auth.ctx.organizationId);
  const all = await dal.getProducts({ search, categoryId, status, stockFilter, sortBy, sortDir });
  const total = all.length;
  const start = (page - 1) * limit;
  const products = all.slice(start, start + limit);

  return NextResponse.json({
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission('products:write', req);
  if (auth.errorResponse) return auth.errorResponse;

  const rateCheck = checkRateLimit(`prod-create:${auth.ctx.organizationId}`, 30, 60);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: `درخواست‌های بیش از حد مجاز. لطفاً ${rateCheck.retryAfter} ثانیه دیگر مجدداً تلاش فرمایید.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const validatedData = productSchema.parse(body);

    const dal = createScopedDAL(auth.ctx.organizationId);
    const product = await dal.createProduct({
      sku: validatedData.sku,
      title: validatedData.title,
      description: validatedData.description,
      basePrice: validatedData.basePrice,
      originalPrice: validatedData.originalPrice ?? null,
      inventoryQuantity: validatedData.inventoryQuantity,
      categoryId: validatedData.categoryId,
      status: validatedData.status as ProductStatus,
      attributes: validatedData.attributes,
      images: validatedData.images,
    });

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'PRODUCT_CREATED',
      resource: 'Product',
      resourceId: product.id,
      metadata: { sku: product.sku, title: product.title, basePrice: product.basePrice },
    });

    return NextResponse.json({ success: true, product }, { status: 201 });
  } catch (err: any) {
    if (err.errors) {
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی ورودی', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: err.message || 'خطا در ثبت محصول' }, { status: 400 });
  }
}
