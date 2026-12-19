import { LOGGER } from '../logging.js';

export function requestLoggerMiddleware(req, _res, next) {
  // Log an object, not a string, so the redact paths in logging.js apply.
  LOGGER.info({ method: req.method, path: req.path, body: req.body }, 'Incoming request');
  next();
}
