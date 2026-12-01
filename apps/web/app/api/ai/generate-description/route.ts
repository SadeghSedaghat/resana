import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL } from '@resana/db';
import { aiGenerateRequestSchema } from '@resana/shared';
import { getAIProvider } from '@/lib/ai/provider';

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission('ai:use', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const data = aiGenerateRequestSchema.parse(body);

    const dal = createScopedDAL(auth.ctx.organizationId);
    let imageCount = 0;
    if (data.productId) {
      const prod = await dal.getProductById(data.productId);
      if (prod) imageCount = prod.images.length;
    }

    const provider = getAIProvider();
    const generated = await provider.generateProductContent({
      title: data.title,
      description: data.description,
      categoryId: data.categoryId,
      basePrice: data.basePrice,
      attributes: data.attributes,
      taskType: data.taskType,
      targetChannel: data.targetChannel,
      tone: data.tone,
      imageCount,
    });

    const record = await dal.createAIGeneration({
      userId: auth.ctx.userId,
      productId: data.productId ?? null,
      providerMode: generated.providerMode,
      taskType: data.taskType,
      promptInput: data as unknown as Record<string, unknown>,
      generatedOutput: generated as unknown as Record<string, unknown>,
    });

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'AI_CONTENT_GENERATED',
      resource: 'AIContentGeneration',
      resourceId: record.id,
      metadata: {
        providerMode: generated.providerMode,
        taskType: data.taskType,
        productId: data.productId || null,
      },
    });

    return NextResponse.json({
      success: true,
      generationId: record.id,
      status: record.status,
      result: generated,
    });
  } catch (err: any) {
    if (err.errors) {
      return NextResponse.json(
        { error: 'ورودی تولید محتوا نامعتبر است.', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: err.message || 'خطا در تولید محتوای هوش مصنوعی' }, { status: 500 });
  }
}
