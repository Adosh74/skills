import jwt from 'jsonwebtoken';
import { serverEnv } from '../config.js';
import redis from '../config/redis.js';
import AppError from '../utils/appError.js';
import catchAsync from '../utils/catchAsync.js';
import requestWrapper from '../utils/requestWrapper.js';

/**
 * @param {string} token
 * @returns {Promise<{ id: string, name: string, email: string, role: 'admin' | 'user' }>} user
 */
export const getUserFromToken = async (token) => {
  const { id } = jwt.verify(token, serverEnv.jwtSecret);

  const cachedUser = await redis.get(`user:${id}`);

  if (cachedUser) {
    return JSON.parse(cachedUser);
  }

  let response;
  try {
    response = await requestWrapper('user', 'GET', `/users/${id}`);
  }
  catch (error) {
    if (error.statusCode === 404) {
      throw new AppError('The user belonging to this token no longer exists.', 401);
    }
    throw error;
  }

  const { _id, name, email, role } = response.data.data;
  const user = { id: _id, name, email, role };

  await redis.setex(`user:${id}`, serverEnv.userCacheTtl, JSON.stringify(user));

  return user;
};

export const protect = catchAsync(async (req, res, next) => {
  const [bearer, token] = req.headers.authorization?.split(' ') ?? [];

  if (bearer !== 'Bearer' || !token) {
    return next(new AppError('You are not logged in! Please log in to get access.', 401));
  }

  req.user = await getUserFromToken(token);

  next();
});

export const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new AppError('You do not have permission to perform this action', 403));
  }

  next();
};
