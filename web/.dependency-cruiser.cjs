module.exports = {
  forbidden: [
    { name: 'no-cross-feature-imports', severity: 'error', from: { path: '^src/features/([^/]+)/' }, to: { path: '^src/features/', pathNot: '^src/features/$1/' } },
    { name: 'axios-only-in-api', severity: 'error', from: { path: '^src/', pathNot: '^src/shared/api/' }, to: { path: '(^|/)node_modules/axios/' } },
  ],
  options: { doNotFollow: { path: 'node_modules' }, exclude: { path: '\\.test\\.(js|jsx)$' } },
};
