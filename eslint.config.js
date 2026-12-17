// @ts-check

// ESLint 9+ flat config (eslint 10). Replaces the former .eslintrc.json.
// Rule parity with the eslintrc setup: eslint:recommended + Angular recommended
// + typescript-eslint recommended for *.ts; Angular template recommended for
// *.html; same three opt-outs and the use-lifecycle-interface error.
// No processor: inline component templates were never linted under eslintrc.
// The recommended sets live in the meta-packages: the @angular-eslint 22 /
// typescript-eslint 8 split packages no longer export shareable configs.

const { defineConfig } = require('eslint/config');
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

module.exports = defineConfig([
  {
    // Components, directives, pipes, services, specs — TypeScript files
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended,
    ],
    rules: {
      // House rules (parity with .eslintrc.json)
      '@angular-eslint/use-lifecycle-interface': 'error',
      // Deliberate opt-outs (dev-only config, not published)
      '@angular-eslint/prefer-standalone': 'off',
      '@angular-eslint/prefer-inject': 'off',
    },
  },
  {
    // External templates (and nothing else — no inline-template processor)
    files: ['**/*.html'],
    extends: [
      ...angular.configs.templateRecommended,
    ],
    rules: {
      // Deliberate opt-out: the house keeps the 16 *ngIf/*ngFor sites
      '@angular-eslint/template/prefer-control-flow': 'off',
    },
  },
]);
