import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, ListingStatus, SyncJobType, TenantAccessDeniedError, ProductStatus } from '@resana/db';
import { updateProductSchema } from '@resana/shared';
import { enqueueSyncJob, processSyncJob } from '@resana/worker';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireApiPermission('products:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const dal = createScopedDAL(auth.ctx.organizationId);
    const product = await dal.getProductById(params.id);
    if (!product) {
      return NextResponse.json({ error: 'محصول یافت نشد.' }, { status: 404 });
    }
    return NextResponse.json({ product });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message, code: 'TENANT_ACCESS_DENIED' }, { status: 403 });
    }
    return NextResponse.json({ error: 'خطا در دریافت محصول' }, { status: 500 });
  }
}

async function handleUpdate(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireApiPermission('products:write', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const validatedData = updateProductSchema.parse(body);

    const dal = createScopedDAL(auth.ctx.organizationId);
    const existing = await dal.getProductById(params.id);
    if (!existing) {
      return NextResponse.json({ error: 'محصول یافت نشد.' }, { status: 404 });
    }

    const priceChanged =
      validatedData.basePrice !== undefined && validatedData.basePrice !== existing.basePrice;
    const contentChanged =
      (validatedData.title !== undefined && validatedData.title !== existing.title) ||
      (validatedData.description !== undefined && validatedData.description !== existing.description) ||
      validatedData.images !== undefined;

    const updated = await dal.updateProduct(params.id, {
      ...validatedData,
      status: validatedData.status as ProductStatus | undefined,
    });

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'PRODUCT_UPDATED',
      resource: 'Product',
      resourceId: updated.id,
      metadata: {
        sku: updated.sku,
        priceChanged,
        contentChanged,
        status: updated.status,
      },
    });

    const listings = await dal.getListingsForProduct(params.id);
    const activeListings = listings.filter(
      (l) => l.status === ListingStatus.LIVE || l.status === ListingStatus.PENDING_REVIEW
    );

    const enqueuedJobs: string[] = [];

    for (const listing of activeListings) {
      if (priceChanged && !contentChanged) {
        const idempotencyKey = `price-${listing.id}-${updated.basePrice}-${Date.now()}`;
        const dbJob = await dal.createSyncJob(
          listing.id,
          SyncJobType.PRICE,
          { price: updated.basePrice },
          idempotencyKey
        );

        const jobPayload = {
          sellerId: auth.ctx.organizationId,
          listingId: listing.id,
          productId: updated.id,
          channel: listing.channel,
          type: 'PRICE' as const,
          payload: { price: updated.basePrice },
          idempotencyKey,
          dbJobId: dbJob.id,
        };
        await enqueueSyncJob(jobPayload);
        processSyncJob(jobPayload).catch(() => {});
        enqueuedJobs.push(`${listing.channel}:PRICE`);
      } else if (contentChanged) {
        const idempotencyKey = `update-${listing.id}-${crypto.randomBytes(6).toString('hex')}`;
        const payload = {
          title: updated.title,
          description: updated.description,
          basePrice: updated.basePrice,
          images: updated.images,
        };
        const dbJob = await dal.createSyncJob(
          listing.id,
          SyncJobType.UPDATE,
          payload,
          idempotencyKey
        );

        const jobPayload = {
          sellerId: auth.ctx.organizationId,
          listingId: listing.id,
          productId: updated.id,
          channel: listing.channel,
          type: 'UPDATE' as const,
          payload,
          idempotencyKey,
          dbJobId: dbJob.id,
        };
        await enqueueSyncJob(jobPayload);
        processSyncJob(jobPayload).catch(() => {});
        enqueuedJobs.push(`${listing.channel}:UPDATE`);
      }
    }

    return NextResponse.json({
      success: true,
      product: updated,
      enqueuedJobs,
      message:
        enqueuedJobs.length > 0
          ? 'تغییرات ثبت و همگام‌سازی خودکار در کانال‌ها آغاز شد.'
          : 'تغییرات با موفقیت ذخیره شد.',
    });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message, code: 'TENANT_ACCESS_DENIED' }, { status: 403 });
    }
    if (err.errors) {
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی ورودی', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: err.message || 'خطا در ویرایش محصول' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, context: { params: { id: string } }) {
  return handleUpdate(req, context);
}

export async function PATCH(req: NextRequest, context: { params: { id: string } }) {
  return handleUpdate(req, context);
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireApiPermission('products:delete', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const dal = createScopedDAL(auth.ctx.organizationId);
    const existing = await dal.getProductById(params.id);
    if (!existing) {
      return NextResponse.json({ error: 'محصول یافت نشد.' }, { status: 404 });
    }

    await dal.deleteProduct(params.id);
    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'PRODUCT_DELETED',
      resource: 'Product',
      resourceId: params.id,
      metadata: { sku: existing.sku, title: existing.title },
    });

    return NextResponse.json({ success: true, message: 'محصول با موفقیت حذف شد.' });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message, code: 'TENANT_ACCESS_DENIED' }, { status: 403 });
    }
    return NextResponse.json({ error: 'خطا در حذف محصول' }, { status: 500 });
  }
}
