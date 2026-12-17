import node from 'eslint-plugin-n';

export default [
  { ignores: ['coverage/**', 'node_modules/**'] },
  {
    files: ['src/**/*.js', 'scripts/**/*.js'],
    plugins: { n: node },
    rules: {
      'no-magic-numbers': ['error', { ignore: [-1, 0, 1, 204, 400, 401, 404, 409, 413, 429, 500], ignoreArrayIndexes: true, enforceConst: false }],
      'n/no-process-env': 'error',
      'no-restricted-syntax': ['error', { selector: "VariableDeclarator > Identifier.id[name='data']", message: 'Gunakan nama domain.' }],
      'id-denylist': ['error', 'info', 'item', 'obj', 'tmp', 'val', 'result', 'helper', 'util', 'manager'],
    },
  },
  { files: ['src/config.js', 'scripts/**/*.js'], rules: { 'n/no-process-env': 'off' } },
  { files: ['**/*.test.js', 'test/**/*.js'], rules: { 'no-magic-numbers': 'off', 'id-denylist': 'off' } },
];
