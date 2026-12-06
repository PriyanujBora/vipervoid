import { localInvoiceWorkspace } from '../../workspace.js';

export class ApiError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(method, path, body, options = {}) {
  const params = Object.fromEntries(Object.entries(options.params ?? {}).filter(([, value]) => value !== '' && value != null));
  try {
    return await localInvoiceWorkspace.request(method, path, body, params);
  } catch (error) {
    if (error.name === 'QuotaExceededError' || error.name === 'SecurityError') {
      throw new ApiError('This browser could not save the invoice. Check its storage settings and try again.');
    }
    throw new ApiError(error.details?.[0]?.message ?? error.message, error);
  }
}

export default {
  get: (path, options) => request('GET', path, undefined, options),
  post: (path, body, options) => request('POST', path, body, options),
  put: (path, body, options) => request('PUT', path, body, options),
  patch: (path, body, options) => request('PATCH', path, body, options),
  delete: (path, options) => request('DELETE', path, undefined, options),
};
