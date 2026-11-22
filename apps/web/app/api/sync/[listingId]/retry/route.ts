import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCurrentSeller } from '@/lib/session';
import { createScopedDAL, ListingStatus, SyncJobType } from '@resana/db';
import { enqueueSyncJob, processSyncJob } from '@resana/worker';

export async function POST(req: NextRequest, { params }: { params: { listingId: string } }) {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  const dal = createScopedDAL(seller.id);
  const listing = await dal.getListingById(params.listingId);

  if (!listing) {
    return NextResponse.json({ error: 'شناسه لیست یافت نشد.' }, { status: 404 });
  }

  const product = await dal.getProductById(listing.productId);
  if (!product) {
    return NextResponse.json({ error: 'محصول یافت نشد.' }, { status: 404 });
  }

  // Reset status to QUEUED
  await dal.upsertListing(product.id, listing.channel, {
    status: ListingStatus.QUEUED,
    lastError: null,
    rejectionReason: null,
  });

  const jobType = listing.channelListingId ? SyncJobType.UPDATE : SyncJobType.CREATE;
  const idempotencyKey = `retry-${listing.id}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

  const payload = {
    id: product.id,
    title: product.title,
    description: product.description,
    basePrice: product.basePrice,
    categoryId: product.categoryId,
    images: product.images,
  };

  await dal.createSyncJob(listing.id, jobType, payload, idempotencyKey);

  const jobData = {
    sellerId: seller.id,
    listingId: listing.id,
    productId: product.id,
    channel: listing.channel,
    type: (jobType as any),
    payload,
    idempotencyKey,
  };

  await enqueueSyncJob(jobData);

  // Trigger async processor for immediate reactive update
  processSyncJob(jobData).catch(() => {});

  return NextResponse.json({
    success: true,
    message: `تلاش مجدد برای همگام‌سازی با ${listing.channel} آغاز شد.`,
  });
}
