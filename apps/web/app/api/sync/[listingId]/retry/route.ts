import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, ListingStatus, SyncJobType, TenantAccessDeniedError } from '@resana/db';
import { enqueueSyncJob, processSyncJob, circuitBreaker } from '@resana/worker';

export async function POST(req: NextRequest, { params }: { params: { listingId: string } }) {
  const auth = await requireApiPermission('sync:retry', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const dal = createScopedDAL(auth.ctx.organizationId);
    const listing = await dal.getListingById(params.listingId);
    if (!listing) {
      return NextResponse.json({ error: 'شناسه لیست یافت نشد.' }, { status: 404 });
    }

    const product = await dal.getProductById(listing.productId);
    if (!product) {
      return NextResponse.json({ error: 'محصول یافت نشد.' }, { status: 404 });
    }

    await dal.upsertListing(product.id, listing.channel, {
      status: ListingStatus.QUEUED,
      lastError: null,
      rejectionReason: null,
    });

    const jobType = listing.channelListingId ? SyncJobType.UPDATE : SyncJobType.CREATE;
    const idempotencyKey = `retry-${listing.id}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

    const payload = {
      id: product.id,
      sku: product.sku,
      title: product.title,
      description: product.description,
      basePrice: product.basePrice,
      inventoryQuantity: product.inventoryQuantity,
      categoryId: product.categoryId,
      images: product.images,
    };

    const dbJob = await dal.createSyncJob(listing.id, jobType, payload, idempotencyKey);

    const jobData = {
      sellerId: auth.ctx.organizationId,
      listingId: listing.id,
      productId: product.id,
      channel: listing.channel,
      type: jobType as any,
      payload,
      idempotencyKey,
      dbJobId: dbJob.id,
    };

    circuitBreaker.reset(listing.channel);
    await enqueueSyncJob(jobData);
    processSyncJob(jobData).catch(() => {});

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'SYNC_LISTING_RETRIED',
      resource: 'MarketplaceProductMapping',
      resourceId: listing.id,
      metadata: { channel: listing.channel },
    });

    return NextResponse.json({
      success: true,
      jobId: dbJob.id,
      message: `تلاش مجدد برای همگام‌سازی با ${listing.channel} آغاز شد.`,
    });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return NextResponse.json({ error: err.message || 'خطا در تلاش مجدد' }, { status: 500 });
  }
}
