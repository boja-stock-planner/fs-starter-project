import { createMockMlClient } from './mockMlClient.js';
import { createHttpMlClient } from './httpMlClient.js';

export function createMlClient(config) {
  if (config.mlMode === 'http') return createHttpMlClient(config);
  return createMockMlClient(config);
}
