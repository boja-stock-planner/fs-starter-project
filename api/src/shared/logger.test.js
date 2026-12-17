import { describe, expect, it, vi } from 'vitest';
import { createLogger } from './logger.js';

describe('logger', () => {
  it('writes structured errors without sensitive fields', () => {
    const write = vi.fn();
    const logger = createLogger({ writeInfo: write, writeError: write, isSilent: false, now: () => new Date('2026-12-16T00:00:00Z') });
    logger.logError('request_failed', new Error('broken'), { requestId: 'request-1', method: 'GET', path: '/', cookie: 'secret', authorization: 'secret', body: 'secret', password: 'secret', token: 'secret' });
    const entry = JSON.parse(write.mock.calls[0][0]);
    expect(entry).toMatchObject({ level: 'error', event: 'request_failed', requestId: 'request-1' });
    expect(entry.stack).toContain('broken');
    expect(JSON.stringify(entry)).not.toContain('secret');
  });
  it('stays silent when configured for tests', () => {
    const write = vi.fn();
    const logger = createLogger({ writeInfo: write, writeError: write, isSilent: true, now: () => new Date() });
    logger.logInfo('request', { method: 'GET' });
    expect(write).not.toHaveBeenCalled();
  });
});
