import { Worker, Job } from 'bullmq';
import { QUEUE_NAME, getRedisClient, SyncJobPayload } from './queue';
import { processSyncJob } from './processor';
import { logger } from './logger';

export * from './queue';
export * from './processor';
export * from './circuit-breaker';

let worker: Worker<SyncJobPayload> | null = null;
let workerErrorLogged = false;

export function startWorker() {
  const connection = getRedisClient();

  worker = new Worker<SyncJobPayload>(
    QUEUE_NAME,
    async (job: Job<SyncJobPayload>) => {
      logger.info({ jobId: job.id, attemptsMade: job.attemptsMade }, 'Starting sync job execution in worker');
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
    logger.info('🚀 Rasana worker started successfully and listening for queue jobs');
  });

  worker.on('completed', (job) => {
    logger.info({ jobId: job.id }, 'Task completed successfully');
  });

  worker.on('failed', (job, err) => {
    logger.warn(
      { jobId: job?.id, attempt: job?.attemptsMade, err: err.message },
      'Task failed, scheduling retry'
    );
  });

  worker.on('error', (err) => {
    if (!workerErrorLogged) {
      logger.warn({ err: err.message }, 'Queue worker running without external Redis (offline fallback mode)');
      workerErrorLogged = true;
    }
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`Received signal ${signal}. Shutting down worker gracefully...`);
    if (worker) {
      await worker.close();
    }
    await connection.quit();
    logger.info('Rasana worker shut down successfully.');
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (process.argv[1]?.includes('worker') || process.argv[1]?.includes('index')) {
  startWorker();
}
