import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default defineConfig([
  { ignores: ['dist/**', 'test-results/**', 'playwright-report/**'] },
  { files:['**/*.ts','**/*.tsx'], extends:[js.configs.recommended,...tseslint.configs.recommended] },
]);