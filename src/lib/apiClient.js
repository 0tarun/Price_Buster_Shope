const configuredApiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';
const defaultApiUrl = import.meta.env.DEV ? 'http://localhost:5000/api' : '/api';

export const apiUrl = configuredApiUrl;
export const catalogApiUrl = configuredApiUrl || defaultApiUrl;
export const authApiUrl = import.meta.env.VITE_AUTH_API_URL
  || `${configuredApiUrl || defaultApiUrl}/auth`;
export const ADMIN_KEY_STORAGE = 'price-buster-admin-key';

export class ApiError extends Error {
  constructor(message, { status = null, code = 'API_ERROR', cause = null } = {}) {
    super(message, { cause });
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export async function fetchJson(url, options = {}) {
  const {
    headers: extraHeaders,
    timeoutMs = 15000,
    signal: externalSignal,
    ...requestOptions
  } = options;
  const controller = new AbortController();
  let timedOut = false;
  const timeout = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const abortRequest = () => controller.abort();
  if (externalSignal?.aborted) abortRequest();
  else externalSignal?.addEventListener('abort', abortRequest, { once: true });

  let response;
  try {
    response = await fetch(url, {
      ...requestOptions,
      signal: controller.signal,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(extraHeaders || {}),
      },
    });
  } catch (error) {
    const message = timedOut
      ? 'The request timed out. Please try again.'
      : error.name === 'AbortError'
        ? 'The request was cancelled.'
        : 'Unable to reach the server. Please try again.';
    throw new ApiError(message, {
      code: timedOut ? 'REQUEST_TIMEOUT' : error.name === 'AbortError' ? 'REQUEST_ABORTED' : 'NETWORK_ERROR',
      cause: error,
    });
  } finally {
    window.clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', abortRequest);
  }

  let data = null;
  if (response.status !== 204) {
    try {
      data = await response.json();
    } catch {
      if (response.ok) {
        throw new ApiError('The server returned an invalid response.', {
          status: response.status,
          code: 'INVALID_RESPONSE',
        });
      }
    }
  }

  if (!response.ok) {
    throw new ApiError(data?.message || `Request failed: ${response.status}`, {
      status: response.status,
      code: data?.code || 'HTTP_ERROR',
    });
  }

  return data;
}

export function readLocal(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
  return value;
}
