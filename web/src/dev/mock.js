import { setupWorker } from 'msw/browser';
import { mockHandlers } from './mockHandlers.js';
export { MockBanner } from './mockMode.jsx';

export async function startMock() {
  const worker = setupWorker(...mockHandlers);
  await worker.start({ onUnhandledRequest: 'bypass' });
}
