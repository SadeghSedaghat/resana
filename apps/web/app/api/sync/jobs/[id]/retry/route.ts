import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, SyncJobStatus, TenantAccessDeniedError } from '@resana/db';
import { processSyncJob, circuitBreaker } from '@resana/worker';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireApiPermission('sync:retry', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const dal = createScopedDAL(auth.ctx.organizationId);
    const job = await dal.getSyncJobById(params.id);
    if (!job) {
      return NextResponse.json({ error: 'جاب همگام‌سازی یافت نشد.' }, { status: 404 });
    }
    if (!job.listingId) {
      return NextResponse.json({ error: 'این جاب به هیچ لیست محصولی متصل نیست.' }, { status: 400 });
    }

    const listing = await dal.getListingById(job.listingId);
    if (!listing) {
      return NextResponse.json({ error: 'لیست مرتبط یافت نشد.' }, { status: 404 });
    }
    const product = await dal.getProductById(listing.productId);
    if (!product) {
      return NextResponse.json({ error: 'محصول مرتبط یافت نشد.' }, { status: 404 });
    }

    await dal.updateSyncJob(job.id, {
      status: SyncJobStatus.PENDING,
      errorMessage: null,
    });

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

    // Manual retry explicitly probes the provider, resetting any tripped circuit breaker
    circuitBreaker.reset(job.provider);

    try {
      await processSyncJob({
        sellerId: auth.ctx.organizationId,
        listingId: listing.id,
        productId: product.id,
        channel: job.provider,
        type: job.type as any,
        payload,
        idempotencyKey: job.idempotencyKey,
        dbJobId: job.id,
      });

      await dal.addActivityLog({
        actorId: auth.ctx.userId,
        actorEmail: auth.ctx.email,
        action: 'SYNC_JOB_RETRIED',
        resource: 'SyncJob',
        resourceId: job.id,
        metadata: { provider: job.provider },
      });

      const updated = await dal.getSyncJobById(job.id);
      return NextResponse.json({
        success: true,
        job: updated,
        message: 'تلاش مجدد جاب همگام‌سازی با موفقیت انجام شد.',
      });
    } catch (err: any) {
      const failedJob = await dal.getSyncJobById(job.id);
      return NextResponse.json(
        {
          success: false,
          job: failedJob,
          error: failedJob?.errorMessage || err.message || 'تلاش مجدد ناموفق بود.',
        },
        { status: 502 }
      );
    }
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return NextResponse.json({ error: err.message || 'خطا در اجرای مجدد' }, { status: 500 });
  }
}
