import { pino } from 'pino';
import pretty from 'pino-pretty';

import { serverEnv } from './config.js';

const streams = [
  serverEnv.nodeEnv === 'production' ? process.stdout : pretty(),
];

const LOGGER = pino(
  {
    redact: {
      paths: [
        'body.password',
        'body.currentPassword',
        'body.newPassword',
        'body.passwordConfirm',
        'body.token',
        'body.refreshToken',
        // body-parser attaches the raw request body to parse errors
        'err.body',
      ],
      remove: true,
    },
    formatters: {
      bindings: () => ({}),
    },
  },
  pino.multistream(streams),
);

export { LOGGER };
