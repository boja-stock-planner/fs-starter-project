export default [
  { ignores: ['dist/**', 'coverage/**', 'node_modules/**'] },
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      complexity: ['error', 8],
      'max-depth': ['error', 2],
      'max-params': ['error', 3],
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
      'max-statements': ['error', 15],
      'max-lines': ['error', 200],
      'no-nested-ternary': 'error',
      'id-length': ['error', { min: 3, exceptions: ['i', 'id', 'db', 'tx'] }],
      'no-param-reassign': 'error',
      'prefer-const': 'error',
      'id-denylist': ['error', 'info', 'item', 'obj', 'tmp', 'val', 'res2', 'flag', 'result', 'helper', 'util', 'manager'],
      'no-magic-numbers': ['error', { ignore: [-1, 0, 1, 401], ignoreArrayIndexes: true, enforceConst: false }],
      'no-restricted-syntax': ['error', { selector: "Literal[value=/#[0-9a-fA-F]{3,8}\\b/]", message: 'Gunakan token warna.' }, { selector: "TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\\b/]", message: 'Gunakan token warna.' }],
    },
  },
  { files: ['src/**/*.jsx'], rules: { 'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }] } },
  { files: ['**/*.test.{js,jsx}'], rules: { 'no-magic-numbers': 'off', 'id-denylist': 'off', 'max-lines-per-function': 'off', 'max-statements': 'off' } },
];
