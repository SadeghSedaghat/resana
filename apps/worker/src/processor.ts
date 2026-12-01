import { SyncJobPayload } from './queue';
import { createScopedDAL, LogLevel, ListingStatus, SyncJobStatus } from '@resana/db';
import { getChannelAdapter, normalizeProviderError } from '@resana/adapters';
import { CHANNELS } from '@resana/shared';
import { circuitBreaker } from './circuit-breaker';
import { logger } from './logger';

export interface SyncJobExtendedPayload extends SyncJobPayload {
  dbJobId?: string;
}

export function calculateBackoffDelayMs(attempt: number, baseDelayMs: number = 1000): number {
  return Math.min(baseDelayMs * Math.pow(2, Math.max(0, attempt - 1)), 30000);
}

export async function processSyncJob(jobData: SyncJobExtendedPayload): Promise<any> {
  const { sellerId, listingId, channel, type, payload, idempotencyKey, dbJobId } = jobData;
  const channelNameFa = CHANNELS[channel]?.nameFa || channel;
  logger.info({ listingId, channel, type, idempotencyKey }, `Processing sync job ${type} for channel ${channel}`);

  const dal = createScopedDAL(sellerId);
  const listing = await dal.getListingById(listingId);

  if (!listing) {
    throw new Error(`Listing ${listingId} not found for seller.`);
  }

  // Mark SyncJob as PROCESSING if tracked
  let existingJob = dbJobId ? await dal.getSyncJobById(dbJobId) : null;
  if (!existingJob) {
    const jobs = await dal.getSyncJobs(listingId);
    existingJob = jobs.find((j) => j.idempotencyKey === idempotencyKey) || null;
  }

  if (existingJob?.status === SyncJobStatus.CANCELLED) {
    logger.info({ jobId: existingJob.id }, 'Sync job was cancelled, skipping execution');
    return { cancelled: true };
  }

  if (existingJob) {
    await dal.updateSyncJob(existingJob.id, {
      status: SyncJobStatus.PROCESSING,
      startedAt: existingJob.startedAt || new Date(),
      attempts: existingJob.attempts + 1,
      errorMessage: null,
    });
  }

  // Circuit breaker check
  circuitBreaker.check(channel);

  const adapter = getChannelAdapter(channel);

  try {
    let result: any;

    if (type === 'CREATE') {
      result = await adapter.createListing({ ...payload, sellerId, organizationId: sellerId });
    } else if (type === 'UPDATE') {
      if (!listing.channelListingId) {
        result = await adapter.createListing({ ...payload, sellerId, organizationId: sellerId });
      } else {
        result = await adapter.updateListing(listing.channelListingId, {
          ...payload,
          sellerId,
          organizationId: sellerId,
        });
      }
    } else if (type === 'PRICE') {
      if (!listing.channelListingId) {
        throw new Error(`Product not yet created on ${channel} (channel listing ID is missing).`);
      }
      result = await adapter.updatePrice(listing.channelListingId, payload.price);
    } else if (type === 'INVENTORY') {
      if (!listing.channelListingId) {
        throw new Error(`Product not yet created on ${channel}.`);
      }
      result = await adapter.updateInventory(listing.channelListingId, payload.inventoryQuantity ?? 0);
    } else {
      throw new Error(`Invalid sync job operation type: ${type}`);
    }

    circuitBreaker.recordSuccess(channel);

    await dal.upsertListing(listing.productId, channel, {
      channelListingId: result.channelListingId || listing.channelListingId || undefined,
      status: result.status as ListingStatus,
      externalPrice: result.channelPrice ?? null,
      lastSyncedAt: new Date(),
      lastError: null,
      rejectionReason: result.rejectionReason || null,
      expiresAt: result.expiresAt || null,
    });

    await dal.updateChannelStatus(channel, {
      lastSyncedAt: new Date(),
      lastError: null,
    });

    if (existingJob) {
      await dal.updateSyncJob(existingJob.id, {
        status: result.status === 'REJECTED' ? SyncJobStatus.FAILED : SyncJobStatus.COMPLETED,
        completedAt: new Date(),
        errorMessage: result.rejectionReason || null,
        result: JSON.stringify(result),
      });
    }

    const logMessage =
      result.status === 'LIVE'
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
      },
      existingJob?.id
    );

    logger.info({ listingId, channel, status: result.status }, `Sync operation for channel ${channel} completed successfully`);
    return result;
  } catch (error: any) {
    const normalized = normalizeProviderError(error, channel);
    circuitBreaker.recordFailure(channel);

    logger.error({ listingId, channel, code: normalized.code, retryable: normalized.retryable }, normalized.messageFa);

    await dal.upsertListing(listing.productId, channel, {
      status: ListingStatus.FAILED,
      lastSyncedAt: new Date(),
      lastError: normalized.messageFa,
    });

    await dal.updateChannelStatus(channel, {
      lastError: normalized.messageFa,
    });

    if (existingJob) {
      await dal.updateSyncJob(existingJob.id, {
        status: SyncJobStatus.FAILED,
        completedAt: new Date(),
        errorMessage: normalized.messageFa,
        result: JSON.stringify(normalized),
      });
    }

    await dal.addSyncLog(
      listingId,
      LogLevel.ERROR,
      `شکست در همگام‌سازی ${channelNameFa}: ${normalized.messageFa}`,
      { code: normalized.code, retryable: normalized.retryable, category: normalized.category },
      existingJob?.id
    );

    throw error;
  }
}

export async function runWithExponentialBackoff<T>(
  fn: () => Promise<T>,
  options: { maxAttempts?: number; baseDelayMs?: number; shouldRetry?: (err: unknown) => boolean } = {}
): Promise<{ result: T; attempts: number }> {
  const maxAttempts = options.maxAttempts ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 100;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const result = await fn();
      return { result, attempts: attempt };
    } catch (err) {
      lastError = err;
      const canRetry = options.shouldRetry ? options.shouldRetry(err) : true;
      if (!canRetry || attempt === maxAttempts) {
        throw err;
      }
      const delay = calculateBackoffDelayMs(attempt, baseDelayMs);
      await new Promise((r) => setTimeout(r, delay));
    }
  }

  throw lastError;
}
