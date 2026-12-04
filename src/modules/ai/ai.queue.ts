/** BullMQ queue shared by the API (producer) and src/worker/ai.worker.ts (consumer). */
export const AI_QUEUE = 'ai-visualize';

export interface VisualizeJobData {
  jobId: string; // ai_job.id
}
