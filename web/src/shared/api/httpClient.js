import axios from 'axios';

export const httpClient = axios.create({ baseURL: '/api/v1', withCredentials: true });
let unauthorizedHandler;
let hasNotified = false;

export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = undefined;
  };
}

httpClient.interceptors.response.use(
  (response) => {
    if (['/auth/masuk', '/auth/saya'].includes(response.config.url)) hasNotified = false;
    return response;
  },
  (error) => {
    if (
      error.response?.status === 401 &&
      error.config?.url !== '/auth/masuk' &&
      !hasNotified &&
      unauthorizedHandler
    ) {
      hasNotified = true;
      unauthorizedHandler();
    }
    return Promise.reject(error);
  },
);
