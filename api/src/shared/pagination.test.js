import { describe, expect, it } from 'vitest';
import { parsePagination, toPaginationMeta } from './pagination.js';

describe('pagination', () => {
  it('uses defaults and calculates the offset', () => {
    expect(parsePagination({})).toEqual({ page: 1, limit: 20, offset: 0 });
    expect(parsePagination({ page: '3', limit: '10' })).toEqual({ page: 3, limit: 10, offset: 20 });
    expect(toPaginationMeta({ page: 3, limit: 10, total: 24 })).toEqual({ page: 3, limit: 10, total: 24 });
  });
  it('rejects invalid page and limit', () => {
    expect(() => parsePagination({ page: '0' })).toThrow();
    expect(() => parsePagination({ limit: '500' })).toThrow();
  });
});
