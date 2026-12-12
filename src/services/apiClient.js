import { clearLegacyDiagnosticData } from './diagnosticPrivacy.js';
import { formatApiError } from '../utils/apiErrorHandler.js';
import { prepareFormBody } from '../utils/formValidation.js';
import { beginRequest } from './requestActivity.js';
/**
 * V-Eval API Gateway Client
 *
 * Provides unified HTTP communication connecting the Web Client to the V-Eval YARP API Gateway (Port 5212).
 * Supports automatic JWT injection, Gateway header handling (e.g. X-Token-Refresh-Required),
 * token refresh on 401, and standardized response formatting.
 */

export const getGatewayBaseUrl = () => {
  if (typeof window !== 'undefined' && (window.location.hostname.includes('veval.io.vn') || window.location.hostname.includes('pickic.io.vn'))) {
    if (window.location.hostname.includes('veval.io.vn')) {
      return 'https://api.veval.io.vn';
    }
    return 'https://api.pickic.io.vn';
  }
  return import.meta.env?.VITE_API_GATEWAY_URL || 'http://localhost:5212';
};

const BASE_URL = getGatewayBaseUrl();

const TOKEN_KEY = 'veval_access_token';
const REFRESH_TOKEN_KEY = 'veval_refresh_token';
const USER_KEY = 'veval_user_profile';

clearLegacyDiagnosticData(globalThis.localStorage, globalThis.sessionStorage);
let sessionVersion = 0;

export const tokenStorage = {
  getSessionVersion: () => sessionVersion,
  getAccessToken: () => localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY),
  getUser: () => {
    try {
      const u = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  },
  setTokens: (accessToken, refreshToken, user = null, rememberMe) => {
    if (user) ++sessionVersion;
    clearLegacyDiagnosticData(localStorage, sessionStorage);
    const persist = rememberMe ?? !sessionStorage.getItem(TOKEN_KEY);
    if (!user) user = tokenStorage.getUser();
    const storage = persist ? localStorage : sessionStorage;
    // Clear opposite storage to avoid stale tokens
    const altStorage = persist ? sessionStorage : localStorage;
    altStorage.removeItem(TOKEN_KEY);
    altStorage.removeItem(REFRESH_TOKEN_KEY);
    altStorage.removeItem(USER_KEY);

    if (accessToken) storage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) storage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    // Chỉ lưu hồ sơ user khi có accessToken hợp lệ, tránh tạo hồ sơ "bóng ma" sau khi logout
    if (user && accessToken) storage.setItem(USER_KEY, JSON.stringify(user));
  },
  clearTokens: () => {
    ++sessionVersion;
    clearLegacyDiagnosticData(localStorage, sessionStorage);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  }
};

/**
 * Check if a JWT token is nearing expiration (within 5 minutes / 300s)
 */
function isTokenNearingExpiry(token) {
  if (!token) return false;
  try {
    const payloadBase64 = token.split('.')[1];
    if (!payloadBase64) return false;
    const decodedJson = atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(decodedJson);
    if (!payload.exp) return false;
    const nowInSeconds = Math.floor(Date.now() / 1000);
    // Refresh if token expires in less than 5 minutes (300 seconds)
    return (payload.exp - nowInSeconds) < 300;
  } catch {
    return false;
  }
}

let isRefreshing = false;
let refreshSubscribers = [];

const subscribeTokenRefresh = (callback) => {
  refreshSubscribers.push(callback);
};

const onTokenRefreshed = (newAccessToken) => {
  refreshSubscribers.forEach((callback) => callback(newAccessToken));
  refreshSubscribers = [];
};

/**
 * Perform silent token refresh against Identity Service through Gateway
 */
async function silentRefreshToken() {
  if (isRefreshing) {
    return new Promise((resolve) => {
      subscribeTokenRefresh((token) => resolve(token));
    });
  }

  isRefreshing = true;
  const refreshToken = tokenStorage.getRefreshToken();
  const accessToken = tokenStorage.getAccessToken();

  if (!refreshToken) {
    isRefreshing = false;
    tokenStorage.clearTokens();
    return null;
  }

  try {
    const response = await fetch(`${BASE_URL}/api/v1/identity/auth/refresh-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        accessToken,
        refreshToken
      })
    });

    if (!response.ok) {
      // Fallback endpoint if not using identity prefix
      const fallbackResponse = await fetch(`${BASE_URL}/api/auth/refresh-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken, refreshToken })
      });

      if (!fallbackResponse.ok) {
        tokenStorage.clearTokens();
        isRefreshing = false;
        return null;
      }
      const data = await fallbackResponse.json();
      const newAccess = data.accessToken || data.token;
      const newRefresh = data.refreshToken || refreshToken;
      tokenStorage.setTokens(newAccess, newRefresh);
      isRefreshing = false;
      onTokenRefreshed(newAccess);
      return newAccess;
    }

    const data = await response.json();
    const newAccess = data.accessToken || data.token;
    const newRefresh = data.refreshToken || refreshToken;
    tokenStorage.setTokens(newAccess, newRefresh);
    isRefreshing = false;
    onTokenRefreshed(newAccess);
    return newAccess;
  } catch (err) {
    console.error('[API Gateway] Silent token refresh failed:', err);
    tokenStorage.clearTokens();
    isRefreshing = false;
    return null;
  }
}

/**
 * Core HTTP Request Dispatcher
 */
async function request(endpoint, options = {}, isRetry = false) {
  const finish = beginRequest();
  try {
    return await dispatchRequest(endpoint, options, isRetry);
  } finally {
    finish();
  }
}

async function dispatchRequest(endpoint, options = {}, isRetry = false) {
  const currentBaseUrl = getGatewayBaseUrl();
  let url = endpoint.startsWith('http') ? endpoint : `${currentBaseUrl}${endpoint}`;

  if (options.params && typeof options.params === 'object') {
    const searchParams = new URLSearchParams();
    Object.entries(options.params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        searchParams.append(key, String(val));
      }
    });
    const qs = searchParams.toString();
    if (qs) {
      url += (url.includes('?') ? '&' : '?') + qs;
    }
  }

  let token = tokenStorage.getAccessToken();

  // Proactively check if token is nearing expiry (< 5 mins) before request
  if (token && isTokenNearingExpiry(token) && !isRetry) {
    const refreshedToken = await silentRefreshToken().catch(() => null);
    if (refreshedToken) token = refreshedToken;
  }


  const headers = {
    Accept: 'application/json',
    ...options.headers,
  };

  // Do not set Content-Type for FormData (browser will set multipart/form-data with boundary)
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers
    });

    // 1. Gateway Alert Check: Check if token is nearing expiration (< 5 mins)
    if (response.headers.get('X-Token-Refresh-Required') === 'true') {
      silentRefreshToken().catch(() => { });
    }

    // 2. Handle 401 Unauthorized with token refresh and single retry
    if (response.status === 401 && !isRetry && tokenStorage.getRefreshToken()) {
      const newAccessToken = await silentRefreshToken();
      if (newAccessToken) {
        return request(endpoint, options, true);
      }
    }

    // 3. Handle 502 Bad Gateway transient connection refused during backend startup
    if (response.status === 502 && !isRetry && !options.noRetry502) {
      await new Promise((res) => setTimeout(res, 2000));
      return request(endpoint, options, true);
    }

    // Parse JSON or text safely; support fetch mocks that only implement response.json()
    let data = null;
    const contentType = response.headers?.get?.('content-type') || '';
    if (typeof response.text === 'function') {
      const rawBody = await response.text();
      if (rawBody) {
        try {
          data = JSON.parse(rawBody);
        } catch {
          data = rawBody;
        }
      }
    } else if (typeof response.json === 'function' && contentType.includes('application/json')) {
      data = await response.json();
    } else if (typeof response.json === 'function') {
      try {
        data = await response.json();
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      const errorMessage = formatApiError(
        data,
        'Không thể xử lý yêu cầu lúc này. Vui lòng thử lại sau.',
        response.status
      );

      const error = new Error(errorMessage);
      error.status = response.status;
      error.data = data;
      error.response = {
        data,
        status: response.status,
        headers: response.headers
      };
      error.headers = response.headers;
      throw error;
    }

    return {
      success: true,
      data,
      status: response.status,
      headers: response.headers
    };
  } catch (error) {
    if (typeof error?.status === 'number') {
      throw error;
    }
    const networkError = new Error(
      formatApiError(error, 'Không thể kết nối tới máy chủ. Vui lòng thử lại sau.', 0)
    );
    networkError.status = 0;
    networkError.originalError = error;
    throw networkError;
  }
}

export const apiClient = {
  getBaseUrl: () => getGatewayBaseUrl(),

  get: (endpoint, options = {}) =>
    request(endpoint, { method: 'GET', ...options }),

  post: (endpoint, body = {}, options = {}) =>
    request(endpoint, {
      method: 'POST',
      body: prepareFormBody(body),
      ...options
    }),

  put: (endpoint, body = {}, options = {}) =>
    request(endpoint, {
      method: 'PUT',
      body: prepareFormBody(body),
      ...options
    }),

  patch: (endpoint, body = null, options = {}) =>
    request(endpoint, {
      method: 'PATCH',
      ...(body !== null && body !== undefined
        ? { body: prepareFormBody(body) }
        : {}),
      ...options
    }),

  delete: (endpoint, options = {}) =>
    request(endpoint, { method: 'DELETE', ...options }),

  upload: (endpoint, formData, options = {}) =>
    request(endpoint, {
      method: 'POST',
      body: prepareFormBody(formData),
      ...options
    })
};

export default apiClient;
