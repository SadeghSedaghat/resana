import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, ProductStatus, ListingStatus, SyncJobType, TenantAccessDeniedError } from '@resana/db';
import { bulkProductActionSchema } from '@resana/shared';
import { enqueueSyncJob, processSyncJob } from '@resana/worker';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = bulkProductActionSchema.parse(body);

    const permission = parsed.action === 'DELETE' ? 'products:delete' : 'products:write';
    const auth = await requireApiPermission(permission, req);
    if (auth.errorResponse) return auth.errorResponse;

    const dal = createScopedDAL(auth.ctx.organizationId);

    if (parsed.action === 'DELETE') {
      const count = await dal.bulkDeleteProducts(parsed.productIds);
      await dal.addActivityLog({
        actorId: auth.ctx.userId,
        actorEmail: auth.ctx.email,
        action: 'PRODUCTS_BULK_DELETED',
        resource: 'Product',
        metadata: { count, productIds: parsed.productIds },
      });
      return NextResponse.json({ success: true, affected: count, message: `${count} محصول حذف شد.` });
    }

    if (parsed.action === 'SET_STATUS') {
      if (!parsed.status) {
        return NextResponse.json({ error: 'وضعیت جدید مشخص نشده است.' }, { status: 400 });
      }
      const count = await dal.bulkUpdateProductStatus(parsed.productIds, parsed.status as ProductStatus);
      await dal.addActivityLog({
        actorId: auth.ctx.userId,
        actorEmail: auth.ctx.email,
        action: 'PRODUCTS_BULK_STATUS_UPDATED',
        resource: 'Product',
        metadata: { count, status: parsed.status },
      });
      return NextResponse.json({ success: true, affected: count, message: `وضعیت ${count} محصول به‌روزرسانی شد.` });
    }

    if (parsed.action === 'SYNC') {
      const channels = parsed.channels?.length ? parsed.channels : (['BASALAM'] as const);
      let queued = 0;
      for (const productId of parsed.productIds) {
        const product = await dal.getProductById(productId);
        if (!product) continue;
        for (const channel of channels) {
          const listing = await dal.upsertListing(product.id, channel, { status: ListingStatus.QUEUED });
          const idempotencyKey = `bulk-${listing.id}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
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
          const dbJob = await dal.createSyncJob(listing.id, SyncJobType.CREATE, payload, idempotencyKey);
          const jobData = {
            sellerId: auth.ctx.organizationId,
            listingId: listing.id,
            productId: product.id,
            channel,
            type: 'CREATE' as const,
            payload,
            idempotencyKey,
            dbJobId: dbJob.id,
          };
          await enqueueSyncJob(jobData);
          processSyncJob(jobData).catch(() => {});
          queued++;
        }
      }
      await dal.addActivityLog({
        actorId: auth.ctx.userId,
        actorEmail: auth.ctx.email,
        action: 'PRODUCTS_BULK_SYNCED',
        resource: 'SyncJob',
        metadata: { productCount: parsed.productIds.length, jobsQueued: queued, channels },
      });
      return NextResponse.json({ success: true, affected: queued, message: `${queued} عملیات همگام‌سازی در صف قرار گرفت.` });
    }

    return NextResponse.json({ error: 'عملیات نامعتبر' }, { status: 400 });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return NextResponse.json({ error: err.message || 'خطا در عملیات گروهی' }, { status: 400 });
  }
}
