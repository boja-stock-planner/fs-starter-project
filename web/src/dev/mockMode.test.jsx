import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MockBanner, isMockMode } from './mockMode.jsx';

afterEach(cleanup);
it('enables and labels mock mode only in development', () => {
  expect(isMockMode({ isDevelopment: true, mockMode: 'true' })).toBe(true);
  expect(isMockMode({ isDevelopment: false, mockMode: 'true' })).toBe(false);
  expect(isMockMode({ isDevelopment: true, mockMode: 'false' })).toBe(false);
  render(<MockBanner />);
  expect(screen.getByText('Mode data contoh')).toBeInTheDocument();
});
