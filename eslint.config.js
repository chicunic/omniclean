import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import globals from 'globals';

export default defineConfig([
  globalIgnores(['dist/**']),
  js.configs.recommended,
  {
    files: ['extension/**/*.js'],
    languageOptions: { globals: globals['shared-node-browser'] },
  },
  {
    files: ['extension/background.js'],
    languageOptions: { globals: { ...globals.serviceworker, chrome: 'readonly' } },
  },
  {
    files: ['extension/popup.js', 'extension/google.js', 'extension/suggestions.js'],
    languageOptions: { globals: { ...globals.browser, chrome: 'readonly' } },
  },
  {
    files: ['eslint.config.js', 'tests/**/*.mjs'],
    languageOptions: { globals: globals.nodeBuiltin },
  },
  prettier,
]);
