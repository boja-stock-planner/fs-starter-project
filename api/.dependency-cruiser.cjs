module.exports = {
  forbidden: [
    { name: 'ml-providers-only-in-factory', severity: 'error', from: { path: '^src/', pathNot: '^src/shared/mlClient/createMlClient\\.js$' }, to: { path: '^src/shared/mlClient/(mockMlClient|httpMlClient)\\.js$' } },
    { name: 'no-cross-module-imports', severity: 'error', from: { path: '^src/modules/([^/]+)/' }, to: { path: '^src/modules/', pathNot: '^src/modules/$1/' } },
    { name: 'pg-only-in-db-boundary', severity: 'error', from: { path: '^src/', pathNot: '(^src/shared/db\\.js$|\\.repo\\.js$)' }, to: { path: '(^|/)node_modules/pg/' } },
    { name: 'pure-rules', severity: 'error', from: { path: '\\.rules\\.js$' }, to: { path: '(^|/)node_modules/(express|pg|joi)/' } },
  ],
  options: { doNotFollow: { path: 'node_modules' }, exclude: { path: '\\.test\\.js$' } },
};
