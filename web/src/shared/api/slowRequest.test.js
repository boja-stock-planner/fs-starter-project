import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { delay, http, HttpResponse } from 'msw';
import { httpClient } from './httpClient.js';
import { toast } from '../ui/Toaster.jsx';
import { server } from '../../test/server.js';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); server.resetHandlers(); });
afterAll(() => server.close());

describe('slow requests', () => {
  it('shows one notice after four seconds and dismisses it when the request completes', async () => {
    server.use(http.get('/api/v1/slow', async () => { await delay(5000); return HttpResponse.json({}); }));
    const show = vi.spyOn(toast, 'loading').mockReturnValue('slow');
    const dismiss = vi.spyOn(toast, 'dismiss').mockImplementation(() => {});
    vi.useFakeTimers();
    const response = httpClient.get('/slow');
    await vi.advanceTimersByTimeAsync(4000);
    expect(show).toHaveBeenCalledTimes(1);
    expect(show).toHaveBeenCalledWith('Menyiapkan server, tunggu sebentar…');
    await vi.advanceTimersByTimeAsync(1000);
    await response;
    expect(dismiss).toHaveBeenCalledWith('slow');
  });
});
