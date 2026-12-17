import axios from 'axios';
import { toast } from '../ui/Toaster.jsx';

const SLOW_SERVER_NOTICE_MS = 4000;
let slowNotice;
let slowRequests = 0;


export const httpClient = axios.create({ baseURL: '/api/v1', withCredentials: true });
let unauthorizedHandler;
let hasNotified = false;

export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = undefined;
  };
}

httpClient.interceptors.request.use((config) => {
  config.slowTimer = setTimeout(() => {
    config.isSlow = true;
    slowRequests += 1;
    if (slowRequests === 1) slowNotice = toast.loading('Menyiapkan server, tunggu sebentar…');
  }, SLOW_SERVER_NOTICE_MS);
  return config;
});

function finishRequest(config) {
  if (!config) return;
  clearTimeout(config.slowTimer);
  if (!config.isSlow) return;
  slowRequests -= 1;
  if (slowRequests === 0) toast.dismiss(slowNotice);
}

httpClient.interceptors.response.use(
  (response) => {
    finishRequest(response.config);
    if (['/auth/masuk', '/auth/saya'].includes(response.config.url)) hasNotified = false;
    return response;
  },
  (error) => {
    finishRequest(error.config);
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
