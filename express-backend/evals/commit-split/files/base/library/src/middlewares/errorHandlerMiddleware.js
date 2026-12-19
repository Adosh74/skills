import { serverEnv } from '../config.js';
import { LOGGER } from '../logging.js';
import AppError from '../utils/appError.js';

function handleCastErrorDB(err) {
  const message = `Invalid ${err.path}: ${err.value}.`;
  return new AppError(message, 400);
}

function handleDuplicateFieldsDB(err) {
  const fields = Object.entries(err.keyValue ?? {})
    .map(([field, value]) => `${field}: ${JSON.stringify(value)}`);
  const message = fields.length
    ? `Duplicate value for ${fields.join(', ')}. Please use another value!`
    : 'Duplicate value. Please use another value!';
  return new AppError(message, 409);
}

function handleValidationErrorDB(err) {
  const errors = Object.values(err.errors).map(el => el.message);
  const message = `Invalid input data. ${errors.join('. ')}`;
  return new AppError(message, 400);
}

const handleJWTError = () => new AppError('Invalid token. Please login again', 401);

const handleJWTExpiredError = () => new AppError('Your token has expired! Please login again', 401);

const HTTP_ERROR_MESSAGES = {
  'entity.parse.failed': 'Request body is not valid JSON.',
  'entity.too.large': 'Request body is too large.',
};

function handleHttpClientError(err, statusCode) {
  return new AppError(HTTP_ERROR_MESSAGES[err.type] ?? err.message, statusCode);
}

function getStatusCode(err) {
  const code = err.statusCode ?? err.status;
  return Number.isInteger(code) && code >= 400 && code < 600 ? code : 500;
}

function normalizeError(err) {
  if (err.isOperational)
    return err;
  if (err.name === 'CastError')
    return handleCastErrorDB(err);
  if (err.code === 11000)
    return handleDuplicateFieldsDB(err);
  if (err.name === 'ValidationError')
    return handleValidationErrorDB(err);
  if (err.name === 'JsonWebTokenError')
    return handleJWTError();
  if (err.name === 'TokenExpiredError')
    return handleJWTExpiredError();

  const statusCode = getStatusCode(err);
  if (err.expose && statusCode < 500)
    return handleHttpClientError(err, statusCode);

  return err;
}

export default (err, req, res, next) => {
  if (res.headersSent)
    return next(err);

  const isDev = serverEnv.nodeEnv === 'development';
  const error = normalizeError(err);
  const isOperational = Boolean(error.isOperational);
  const statusCode = isOperational ? error.statusCode : 500;
  const status = statusCode < 500 ? 'fail' : 'error';

  if (statusCode >= 500)
    LOGGER.error({ err, method: req.method, path: req.path }, 'Request failed');
  else
    LOGGER.warn({ statusCode, method: req.method, path: req.path, reason: error.message }, 'Request rejected');

  const body = {
    status,
    message: isOperational || isDev ? error.message : 'Something went wrong!',
    errors: (isOperational && error.errors) || null,
    ...(isDev && { error: err, stack: err.stack }),
  };

  return res.status(statusCode).json(body);
};
