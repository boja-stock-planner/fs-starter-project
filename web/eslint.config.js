export default [
  { ignores: ['dist/**', 'coverage/**', 'node_modules/**'] },
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      'id-denylist': ['error', 'info', 'item', 'obj', 'tmp', 'val', 'result', 'helper', 'util', 'manager'],
      'no-magic-numbers': ['error', { ignore: [-1, 0, 1, 401], ignoreArrayIndexes: true, enforceConst: false }],
      'no-restricted-syntax': ['error', { selector: "Literal[value=/#[0-9a-fA-F]{3,8}\\b/]", message: 'Gunakan token warna.' }, { selector: "TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\\b/]", message: 'Gunakan token warna.' }],
    },
  },
  { files: ['**/*.test.{js,jsx}'], rules: { 'no-magic-numbers': 'off', 'id-denylist': 'off' } },
];
