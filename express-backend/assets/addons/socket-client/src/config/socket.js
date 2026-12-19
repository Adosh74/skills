import { io } from 'socket.io-client';
import { serverEnv } from '../config.js';
import { LOGGER } from '../logging.js';

const socket = io(serverEnv.apiMicroserviceUrl, {
  auth: {
    token: serverEnv.socketAccessToken,
  },
  transports: ['websocket'],
});

socket.on('connect', () => {
  LOGGER.info('Socket.IO connected to the API gateway');
});

socket.on('connect_error', (err) => {
  LOGGER.error({ err }, 'Socket.IO connection error');
});

export default socket;
