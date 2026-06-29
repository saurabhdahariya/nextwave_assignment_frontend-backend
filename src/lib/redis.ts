import Redis from 'ioredis';
import { env } from '../config/env';

export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
});

export const connectRedis = async (): Promise<void> => {
  if (redis.status === 'wait') {
    await redis.connect();
  }
};

export const closeRedis = async (): Promise<void> => {
  if (redis.status === 'ready' || redis.status === 'connect') {
    await redis.quit();
  }
};
