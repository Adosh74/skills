import { createAdapter } from '@socket.io/redis-adapter';
import { Server } from 'socket.io';
import { serverEnv } from '../config.js';
import { LOGGER } from '../logging.js';
import { getUserFromToken } from '../middlewares/authMiddleware.js';
import redis, { subClient } from './redis.js';

const io = new Server({
  cors: { origin: '*' },
  adapter: createAdapter(redis, subClient),
});

io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;

  if (!token) {
    return next(new Error('Authentication error: token missing'));
  }

  if (token === serverEnv.socketAccessToken) {
    socket.data.isService = true;
    return next();
  }

  try {
    socket.data.user = await getUserFromToken(token.replace(/^Bearer /, ''));
    next();
  }
  catch (error) {
    LOGGER.warn({ reason: error.message }, 'Socket authentication failed');
    next(new Error('Authentication error: invalid token'));
  }
});

io.on('connection', (socket) => {
  if (socket.data.isService) {
    socket.on('productUpdated', payload => io.to('users').emit('product:updated', payload));
    return;
  }

  socket.join(['users', `user:${socket.data.user.id}`]);
});

export default io;
