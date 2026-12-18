export function isMockMode({ isDevelopment, mockMode }) {
  return isDevelopment && mockMode === 'true';
}

export function MockBanner() {
  return <div className="mock-banner" role="status">Mode data contoh</div>;
}
