import 'dotenv/config';
import { Worker, Job } from 'bullmq';
import EmailService from '../services/emailService';
import { env } from '../config/env';

const emailService = new EmailService();

const processor = async (job: Job) => {
  switch (job.name) {
    case 'sendVerificationEmail':
      const { to, token } = job.data;
      await emailService.sendVerificationEmail(to, token);
      break;

    default:
      throw new Error(`Unknown job type: ${job.name}`);
  }
};

// don't use redis.ts config here
const redisConnection = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined, // Optional, can be undefined if not set
};

const emailWorker = new Worker('emailQueue', processor, { connection: redisConnection });

emailWorker.on('completed', (job) => {
  console.log(`Job completed: ${job.id}`);
});

emailWorker.on('failed', (job, err) => {
  if (job) {
    console.error(`Job failed: ${job.id}, Error: ${err.message}`);
    console.error(`Stack trace: ${err.stack}`);
  } else {
    console.error(`Unknown Job failed with error: ${err.message}`);
  }
});

console.log('Email worker started');
