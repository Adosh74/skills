import axios from 'axios';
import { serverEnv } from '../config.js';
import AppError from './appError.js';

const services = {
  user: serverEnv.userMicroserviceUrl,
  product: serverEnv.productMicroserviceUrl,
};

/**
 * @param {keyof typeof services} service
 * @param {'GET' | 'POST' | 'PATCH' | 'DELETE'} method
 * @param {string} path path after /api/v1, e.g. /products
 * @param {{ data?: object, params?: object }} options
 */
const requestWrapper = async (service, method, path, { data = {}, params } = {}) => {
  try {
    return await axios({
      method,
      url: `${services[service]}/api/v1${path}`,
      data,
      params,
    });
  }
  catch (error) {
    if (!error.response) {
      throw new AppError(`Cannot reach the ${service} service`, 502);
    }

    const { status, data: body } = error.response;
    throw new AppError(body?.message ?? `${service} service request failed`, status, body?.errors);
  }
};

export default requestWrapper;
