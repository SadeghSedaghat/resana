import { SyncJobPayload } from './queue';
import { createScopedDAL, LogLevel, ListingStatus } from '@resana/db';
import { getChannelAdapter } from '@resana/adapters';
import { CHANNELS } from '@resana/shared';
import { circuitBreaker } from './circuit-breaker';
import { logger } from './logger';

export async function processSyncJob(jobData: SyncJobPayload): Promise<any> {
  const { sellerId, listingId, channel, type, payload, idempotencyKey } = jobData;
  const channelNameFa = CHANNELS[channel]?.nameFa || channel;
  logger.info({ listingId, channel, type, idempotencyKey }, `Processing sync job ${type} for channel ${channel}`);

  const dal = createScopedDAL(sellerId);
  const listing = await dal.getListingById(listingId);

  if (!listing) {
    throw new Error(`Listing ${listingId} not found for seller.`);
  }

  // Circuit breaker check
  circuitBreaker.check(channel);

  const adapter = getChannelAdapter(channel);

  try {
    let result: any;

    if (type === 'CREATE') {
      result = await adapter.createListing(payload);
    } else if (type === 'UPDATE') {
      if (!listing.channelListingId) {
        throw new Error(`Product not yet created on ${channel} (channel listing ID is missing).`);
      }
      result = await adapter.updateListing(listing.channelListingId, payload);
    } else if (type === 'PRICE') {
      if (!listing.channelListingId) {
        throw new Error(`Product not yet created on ${channel} (channel listing ID is missing).`);
      }
      result = await adapter.updatePrice(listing.channelListingId, payload.price);
    } else {
      throw new Error(`Invalid sync job operation type: ${type}`);
    }

    // Success handling
    circuitBreaker.recordSuccess(channel);

    // Update listing status in DB
    await dal.upsertListing(listing.productId, channel, {
      channelListingId: result.channelListingId || listing.channelListingId || undefined,
      status: result.status as ListingStatus,
      lastSyncedAt: new Date(),
      lastError: null,
      rejectionReason: result.rejectionReason || null,
      expiresAt: result.expiresAt || null,
    });

    // Write SyncLog
    const logMessage = result.status === 'LIVE'
      ? `محصول با موفقیت در ${channelNameFa} همگام‌سازی و فعال شد.`
      : result.status === 'PENDING_REVIEW'
      ? `محصول به صف بررسی ناظران ${channelNameFa} ارسال شد.`
      : result.status === 'REJECTED'
      ? `محصول توسط ${channelNameFa} رد شد: ${result.rejectionReason}`
      : `عملیات ${type} در ${channelNameFa} با وضعیت ${result.status} تکمیل شد.`;

    await dal.addSyncLog(
      listingId,
      result.status === 'REJECTED' ? LogLevel.WARN : LogLevel.INFO,
      logMessage,
      {
        channelListingId: result.channelListingId,
        channelPrice: result.channelPrice,
        currency: result.currency,
      }
    );

    logger.info({ listingId, channel, status: result.status }, `Sync operation for channel ${channel} completed successfully`);
    return result;
  } catch (error: any) {
    circuitBreaker.recordFailure(channel);

    const errorMessage = error.message || 'Marketplace communication error';
    logger.error({ listingId, channel, err: errorMessage }, `Error processing sync job for channel ${channel}`);

    // Update listing status to FAILED in DB
    await dal.upsertListing(listing.productId, channel, {
      status: ListingStatus.FAILED,
      lastSyncedAt: new Date(),
      lastError: errorMessage,
    });

    await dal.addSyncLog(
      listingId,
      LogLevel.ERROR,
      `شکست در همگام‌سازی ${channelNameFa}: ${errorMessage}`,
      { error: errorMessage }
    );

    throw error; // Rethrow to let BullMQ trigger exponential backoff retry
  }
}
