import Redis from 'ioredis';
import env from './env';

const redisConnection = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

redisConnection.on('error', (err: any) => {
  console.error('Redis error:', err);
});

export default redisConnection;
