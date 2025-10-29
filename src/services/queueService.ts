import { Queue } from 'bullmq';
import redisConnection from '../config/redis';

// creates a redis connection for the queue
class QueueService {
  private emailQueue: Queue;

  constructor() {
    this.emailQueue = new Queue('emailQueue', { connection: redisConnection });
  }

  /**
   * Adds a job to the email queue
   * @param name - The name of the job
   * @param data - The data to be processed by the job
   */
  public async addEmailJob(name: string, data: object) {
    await this.emailQueue.add(name, data);
  }
}

// singleton instance
const queueService = new QueueService();

export default queueService;
