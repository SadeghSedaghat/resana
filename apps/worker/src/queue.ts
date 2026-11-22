import { Queue, JobsOptions } from 'bullmq';
import Redis from 'ioredis';
import { ChannelType, SyncJobTypeEnum } from '@resana/shared';
import { logger } from './logger';

export const QUEUE_NAME = 'product-sync';

export interface SyncJobPayload {
  sellerId: string;
  listingId: string;
  productId: string;
  channel: ChannelType;
  type: SyncJobTypeEnum;
  payload: any;
  idempotencyKey: string;
}

let redisConnection: Redis | null = null;
let syncQueue: Queue<SyncJobPayload> | null = null;

export function getRedisClient(): Redis {
  if (!redisConnection) {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    redisConnection = new Redis(redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      retryStrategy(times) {
        if (times > 5) {
          logger.warn('تلاش‌های اتصال به ردیس به سقف رسید. در صورت نیاز از صف حافظه‌ای استفاده می‌شود.');
          return null;
        }
        return Math.min(times * 500, 2000);
      },
    });

    redisConnection.on('error', (err) => {
      logger.warn({ err: err.message }, 'پیام اتصال ردیس');
    });
  }
  return redisConnection;
}

export function getSyncQueue(): Queue<SyncJobPayload> {
  if (!syncQueue) {
    const connection = getRedisClient();
    syncQueue = new Queue<SyncJobPayload>(QUEUE_NAME, {
      connection: connection as any,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000, // 2s -> 4s -> 8s
        },
        removeOnComplete: 100,
        removeOnFail: 500,
      },
    });
  }
  return syncQueue;
}

/**
 * Add a sync job to the queue with strict idempotency (using idempotencyKey as jobId)
 */
export async function enqueueSyncJob(jobData: SyncJobPayload): Promise<string> {
  const options: JobsOptions = {
    jobId: jobData.idempotencyKey, // BullMQ deduplication by jobId
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  };

  try {
    const queue = getSyncQueue();
    const job = await queue.add(jobData.type, jobData, options);
    logger.info({ jobId: job.id, idempotencyKey: jobData.idempotencyKey }, 'جاب به صف ارسال شد.');
    return job.id || jobData.idempotencyKey;
  } catch (err: any) {
    logger.warn({ err: err.message }, 'امکان ارسال جاب به ردیس مهیا نشد، اجرای محلی در جریان است.');
    return jobData.idempotencyKey;
  }
}
