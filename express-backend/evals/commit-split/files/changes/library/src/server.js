import startApp from './app.js';
import connectDB from './config/database.js';
import { LOGGER } from './logging.js';
import seedBooks from './seeds/bookSeed.js';

process.on('uncaughtException', (err) => {
  LOGGER.error({ err }, 'Uncaught exception');
});

// Listen first so GET /health can report 503 (not ready) while MongoDB is still connecting.
(async () => {
  startApp();
  await connectDB();
  await seedBooks();
})();

process.on('unhandledRejection', (err) => {
  LOGGER.error({ err }, 'Unhandled rejection');
});

process.on('SIGTERM', () => {
  LOGGER.info('👋 SIGTERM RECEIVED. Shutting down.');
  process.exit(0);
});
