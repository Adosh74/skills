import http from 'node:http';
import cors from 'cors';
import express, { json } from 'express';
import mongoose from 'mongoose';
import { serverEnv } from './config.js';
import { LOGGER } from './logging.js';
import errorHandlerMiddleware from './middlewares/errorHandlerMiddleware.js';
import { requestLoggerMiddleware } from './middlewares/requestLoggerMiddleware.js';
import { indexRoutes } from './routes/indexRoute.js';
import AppError from './utils/appError.js';

const app = express();
const server = http.createServer(app);

app.use(json({ limit: serverEnv.bodyLimit }));
app.use(express.urlencoded({ limit: serverEnv.bodyLimit, extended: true }));
app.use(cors());

app.get('/health', (_req, res) => {
  const dbConnected = mongoose.connection.readyState === mongoose.ConnectionStates.connected;
  res.status(dbConnected ? 200 : 503).json({ status: dbConnected ? 'ok' : 'unavailable', db: dbConnected });
});

app.use(requestLoggerMiddleware);

app.use('/api/v1', indexRoutes);

app.use((req, _res, next) => {
  next(new AppError(`Cannot find ${req.method} ${req.path}`, 404));
});

app.use(errorHandlerMiddleware);

function startApp() {
  const port = serverEnv.port;

  server.on('error', (err) => {
    LOGGER.error({ err }, 'Server failed to start');
    process.exit(1);
  });

  server.listen(port, () => {
    LOGGER.info(`Server is up on port ${port}`);
  });
}

export { app };

export default startApp;
