const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  { ignores: ['build/**', 'dist/**', '.venv/**'] },
  js.configs.recommended,
  {
    files: ['pond.js'],
    languageOptions: { sourceType: 'script', globals: globals.browser },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { globals: globals.node },
  },
  {
    // Playwright evaluates callbacks in the page's browser context.
    files: ['tests/**/*.cjs'],
    languageOptions: { globals: globals.browser },
  },
];
