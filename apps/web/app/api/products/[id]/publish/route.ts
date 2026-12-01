import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, ListingStatus, SyncJobType, TenantAccessDeniedError } from '@resana/db';
import { getChannelAdapter } from '@resana/adapters';
import { enqueueSyncJob, processSyncJob } from '@resana/worker';
import { ChannelType, publishRequestSchema } from '@resana/shared';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireApiPermission('integrations:sync', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const dal = createScopedDAL(auth.ctx.organizationId);
    const product = await dal.getProductById(params.id);
    if (!product) {
      return NextResponse.json({ error: 'محصول یافت نشد.' }, { status: 404 });
    }

    const body = await req.json();
    const { channels } = publishRequestSchema.parse(body);

    const connectedAccounts = await dal.getChannelAccounts();
    const connectedChannels = new Set(
      connectedAccounts.filter((a) => a.status === 'CONNECTED').map((a) => a.channel)
    );

    const validationErrors: { channel: ChannelType; messageFa: string }[] = [];
    const validChannels: ChannelType[] = [];

    const productPayload = {
      id: product.id,
      sku: product.sku,
      title: product.title,
      description: product.description,
      basePrice: product.basePrice,
      inventoryQuantity: product.inventoryQuantity,
      categoryId: product.categoryId,
      images: product.images,
    };

    for (const channel of channels) {
      if (!connectedChannels.has(channel)) {
        validationErrors.push({
          channel,
          messageFa: `کانال ${channel} متصل نیست. لطفاً ابتدا در مرکز یکپارچه‌سازی آن را فعال کنید.`,
        });
        continue;
      }

      const adapter = getChannelAdapter(channel);
      const validation = adapter.validate(productPayload);

      if (!validation.valid) {
        for (const err of validation.errors) {
          validationErrors.push({ channel, messageFa: err.messageFa });
        }
      } else {
        validChannels.push(channel);
      }
    }

    if (validChannels.length === 0) {
      return NextResponse.json(
        { success: false, error: 'اعتبارسنجی انتشار ناموفق بود.', validationErrors },
        { status: 400 }
      );
    }

    const results = [];
    for (const channel of validChannels) {
      const listing = await dal.upsertListing(product.id, channel, {
        status: ListingStatus.QUEUED,
        lastError: null,
        rejectionReason: null,
      });

      const idempotencyKey = `create-${listing.id}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      const dbJob = await dal.createSyncJob(listing.id, SyncJobType.CREATE, productPayload, idempotencyKey);

      const jobData = {
        sellerId: auth.ctx.organizationId,
        listingId: listing.id,
        productId: product.id,
        channel,
        type: 'CREATE' as const,
        payload: productPayload,
        idempotencyKey,
        dbJobId: dbJob.id,
      };

      await enqueueSyncJob(jobData);
      processSyncJob(jobData).catch(() => {});

      results.push({ channel, listingId: listing.id, jobId: dbJob.id, status: 'QUEUED' });
    }

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'PRODUCT_PUBLISH_QUEUED',
      resource: 'Product',
      resourceId: product.id,
      metadata: { channels: validChannels },
    });

    return NextResponse.json({
      success: true,
      message: `محصول با موفقیت برای انتشار در ${validChannels.length} مارکت‌پلیس در صف قرار گرفت.`,
      enqueued: results,
      skippedErrors: validationErrors,
    });
  } catch (err: any) {
    if (err instanceof TenantAccessDeniedError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err.errors) {
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی ورودی', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: err.message || 'خطا در انتشار محصول' }, { status: 500 });
  }
}
