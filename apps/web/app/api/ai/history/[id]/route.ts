import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, AIContentStatus, TenantAccessDeniedError } from '@resana/db';
import { aiDecisionSchema } from '@resana/shared';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireApiPermission('ai:use', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const data = aiDecisionSchema.parse(body);

    const dal = createScopedDAL(auth.ctx.organizationId);
    const updated = await dal.updateAIGenerationStatus(params.id, data.decision as AIContentStatus);
    if (!updated) {
      return NextResponse.json({ error: 'رکورد تولید محتوا یافت نشد.' }, { status: 404 });
    }

    let updatedProduct = null;
    if ((data.decision === 'ACCEPTED' || data.decision === 'EDITED') && data.applyToProduct && updated.productId) {
      const genOut = updated.generatedOutput as any;
      updatedProduct = await dal.updateProduct(updated.productId, {
        ...(data.editedTitle ? { title: data.editedTitle } : {}),
        ...(data.editedDescription
          ? { description: data.editedDescription }
          : genOut?.generatedDescription
          ? { description: genOut.generatedDescription }
          : {}),
        ...(data.editedAttributes
          ? { attributes: data.editedAttributes }
          : genOut?.suggestedAttributes
          ? { attributes: genOut.suggestedAttributes }
          : {}),
      });
    }

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: `AI_CONTENT_${data.decision}`,
      resource: 'AIContentGeneration',
      resourceId: params.id,
      metadata: { appliedToProduct: Boolean(updatedProduct) },
    });

    return NextResponse.json({
      success: true,
      generation: updated,
      product: updatedProduct,
      message:
        data.decision === 'REJECTED'
          ? 'پیشنهاد هوش مصنوعی رد شد.'
          : updatedProduct
          ? 'محتوای تاییدشده با موفقیت روی محصول ذخیره شد.'
          : 'تصمیم شما ثبت شد.',
    });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return NextResponse.json({ error: err.message || 'خطا در ثبت تصمیم' }, { status: 400 });
  }
}
