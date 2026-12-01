import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, TenantAccessDeniedError } from '@resana/db';
import { aiOptimizeProductSchema } from '@resana/shared';
import { getAIProvider } from '@/lib/ai/provider';

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission('ai:use', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const data = aiOptimizeProductSchema.parse(body);

    const dal = createScopedDAL(auth.ctx.organizationId);
    const product = await dal.getProductById(data.productId);
    if (!product) {
      return NextResponse.json({ error: 'محصول یافت نشد.' }, { status: 404 });
    }

    const provider = getAIProvider();
    const generated = await provider.generateProductContent({
      title: product.title,
      description: product.description,
      categoryId: product.categoryId,
      basePrice: product.basePrice,
      attributes: product.attributes,
      taskType: 'OPTIMIZE_MARKETPLACE',
      targetChannel: data.targetChannel,
      tone: data.tone,
      imageCount: product.images.length,
    });

    const record = await dal.createAIGeneration({
      userId: auth.ctx.userId,
      productId: product.id,
      providerMode: generated.providerMode,
      taskType: 'OPTIMIZE_MARKETPLACE',
      promptInput: { productId: product.id, targetChannel: data.targetChannel, tone: data.tone },
      generatedOutput: generated as unknown as Record<string, unknown>,
    });

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'AI_PRODUCT_OPTIMIZED',
      resource: 'AIContentGeneration',
      resourceId: record.id,
      metadata: { productId: product.id, providerMode: generated.providerMode },
    });

    return NextResponse.json({
      success: true,
      generationId: record.id,
      status: record.status,
      product: { id: product.id, title: product.title, sku: product.sku },
      result: generated,
    });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err.errors) {
      return NextResponse.json({ error: 'ورودی نامعتبر است.', details: err.errors }, { status: 400 });
    }
    return NextResponse.json({ error: err.message || 'خطا در بهینه‌سازی محصول' }, { status: 500 });
  }
}
