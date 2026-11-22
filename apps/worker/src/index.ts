import { Worker, Job } from 'bullmq';
import { QUEUE_NAME, getRedisClient, SyncJobPayload } from './queue';
import { processSyncJob } from './processor';
import { logger } from './logger';

export * from './queue';
export * from './processor';
export * from './circuit-breaker';

let worker: Worker<SyncJobPayload> | null = null;

export function startWorker() {
  const connection = getRedisClient();

  worker = new Worker<SyncJobPayload>(
    QUEUE_NAME,
    async (job: Job<SyncJobPayload>) => {
      logger.info({ jobId: job.id, attemptsMade: job.attemptsMade }, 'شروع اجرای تسک در ورکر');
      return await processSyncJob(job.data);
    },
    {
      connection: connection as any,
      concurrency: 5,
      limiter: {
        max: 10,
        duration: 1000,
      },
    }
  );

  worker.on('ready', () => {
    logger.info('🚀 ورکر رسانا با موفقیت راه‌اندازی شد و آماده دریافت جاب‌های صف است.');
  });

  worker.on('completed', (job) => {
    logger.info({ jobId: job.id }, 'تسک با موفقیت به پایان رسید.');
  });

  worker.on('failed', (job, err) => {
    logger.warn(
      { jobId: job?.id, attempt: job?.attemptsMade, err: err.message },
      'تسک با خطا مواجه شد و برای تلاش مجدد برنامه‌ریزی می‌شود.'
    );
  });

  worker.on('error', (err) => {
    logger.error({ err: err.message }, 'خطای داخلی در ورکر صف');
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`دریافت سیگنال ${signal}. در حال خاموش‌سازی ایمن ورکر...`);
    if (worker) {
      await worker.close();
    }
    await connection.quit();
    logger.info('ورکر رسانا با موفقیت خاموش شد.');
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (process.argv[1]?.includes('worker') || process.argv[1]?.includes('index')) {
  startWorker();
}
