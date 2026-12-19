import IORedis from 'ioredis';
import { serverEnv } from '../config.js';
import { LOGGER } from '../logging.js';

const redis = new IORedis({
  host: serverEnv.redisHost,
  port: serverEnv.redisPort,
});

const subClient = redis.duplicate();

redis.on('error', (error) => {
  LOGGER.error({ err: error }, 'Redis error');
});

subClient.on('error', (error) => {
  LOGGER.error({ err: error }, 'Redis subscriber error');
});

redis.on('connect', () => {
  LOGGER.info('Connected to Redis');
});

export { subClient };

export default redis;
