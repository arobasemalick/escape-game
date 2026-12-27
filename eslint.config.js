import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist/', 'node_modules/', 'screenshots/', 'notebooks/', 'test-results/', 'playwright-report/', 'vault/']),
  js.configs.recommended,
  // Rules that rely on types: they catch a forgotten promise, for example.
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      eqeqeq: 'error',
      // A number inside a template string is harmless.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  {
    // Architecture rule from SPEC.md: puzzle logic does not depend on 3D.
    files: ['src/game/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['three', 'three/*', '**/scene/**', '**/ui/**', '**/audio/**'],
              message: 'src/game/ holds pure logic: no 3D, no UI, no audio.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', 'window', 'document'],
    },
  },
);
