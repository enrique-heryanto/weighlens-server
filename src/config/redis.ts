import { env } from './env';

const redisConnection = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined, // Optional, can be undefined if not set
  enableOfflineQueue: false, // fail fast when redis is not available so it doesn't block the request
};

export default redisConnection;
