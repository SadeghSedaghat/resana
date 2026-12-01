import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, ListingStatus, SyncJobType } from '@resana/db';
import { ALL_CHANNELS, CHANNELS, ChannelType } from '@resana/shared';
import { processSyncJob } from '@resana/worker';

export async function POST(req: NextRequest, { params }: { params: { provider: string } }) {
  const auth = await requireApiPermission('integrations:sync', req);
  if (auth.errorResponse) return auth.errorResponse;

  const provider = params.provider.toUpperCase() as ChannelType;
  if (!ALL_CHANNELS.includes(provider)) {
    return NextResponse.json({ error: 'مارکت‌پلیس نامعتبر است.' }, { status: 400 });
  }

  const dal = createScopedDAL(auth.ctx.organizationId);
  const accounts = await dal.getChannelAccounts();
  const acc = accounts.find((a) => a.channel === provider);
  if (!acc || acc.status !== 'CONNECTED') {
    return NextResponse.json(
      { error: `ابتدا اتصال دمو به ${CHANNELS[provider].nameFa} را فعال کنید.` },
      { status: 400 }
    );
  }

  const products = await dal.getProducts({ status: 'ACTIVE' as any });
  const targetProducts = products.slice(0, 10);

  let completedCount = 0;
  let failedCount = 0;
  const jobs = [];

  for (const prod of targetProducts) {
    const existingListing = prod.listings?.find((l) => l.channel === provider);
    const listing = await dal.upsertListing(prod.id, provider, {
      status: ListingStatus.QUEUED,
      lastError: null,
    });

    const jobType = existingListing?.channelListingId ? SyncJobType.UPDATE : SyncJobType.CREATE;
    const idempotencyKey = `sync-${provider}-${listing.id}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const payload = {
      id: prod.id,
      sku: prod.sku,
      title: prod.title,
      description: prod.description,
      basePrice: prod.basePrice,
      inventoryQuantity: prod.inventoryQuantity,
      categoryId: prod.categoryId,
      images: prod.images,
    };

    const dbJob = await dal.createSyncJob(listing.id, jobType, payload, idempotencyKey, provider);
    try {
      await processSyncJob({
        sellerId: auth.ctx.organizationId,
        listingId: listing.id,
        productId: prod.id,
        channel: provider,
        type: jobType as any,
        payload,
        idempotencyKey,
        dbJobId: dbJob.id,
      });
      completedCount++;
    } catch {
      failedCount++;
    }
    const updatedJob = await dal.getSyncJobById(dbJob.id);
    if (updatedJob) jobs.push(updatedJob);
  }

  await dal.addActivityLog({
    actorId: auth.ctx.userId,
    actorEmail: auth.ctx.email,
    action: 'MARKETPLACE_SYNC_COMPLETED',
    resource: 'MarketplaceConnection',
    resourceId: provider,
    result: failedCount > 0 && completedCount === 0 ? 'FAILURE' : 'SUCCESS',
    metadata: { provider, total: targetProducts.length, completedCount, failedCount },
  });

  return NextResponse.json({
    success: failedCount === 0 || completedCount > 0,
    provider,
    synced: completedCount,
    failed: failedCount,
    jobs,
    message:
      failedCount > 0
        ? `همگام‌سازی ${CHANNELS[provider].nameFa}: ${completedCount} موفق و ${failedCount} ناموفق (در تاریخچه قابل بررسی و تلاش مجدد است).`
        : `${completedCount} محصول با موفقیت با ${CHANNELS[provider].nameFa} همگام‌سازی شد.`,
  });
}
