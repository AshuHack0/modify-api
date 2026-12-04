import { Worker } from 'bullmq';
import { env } from '../config/env';
import { AI_QUEUE, VisualizeJobData } from '../modules/ai/ai.queue';

/**
 * Separate process: `npm run worker:dev`. Picks visualize jobs off the queue.
 * TODO(ai): load ai_job, mark running, call the image model with a server-built prompt,
 * store the result in R2, record cost_usd, mark succeeded/failed.
 */
const url = new URL(env().REDIS_URL);

const worker = new Worker<VisualizeJobData>(
  AI_QUEUE,
  async (job) => {
    console.log(`[ai-worker] job ${job.data.jobId}: not built yet`);
  },
  { connection: { host: url.hostname, port: Number(url.port || 6379) }, concurrency: 2 },
);

worker.on('ready', () => console.log(`[ai-worker] listening on queue "${AI_QUEUE}"`));
worker.on('failed', (job, err) => console.error(`[ai-worker] job ${job?.id} failed:`, err.message));
