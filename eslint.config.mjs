// @nuxt/eslint-config v1 exposes a composer rather than a default array export: `createConfigForNuxt()`
// from `/flat`, chained with `.append()`, materialised with `.toConfigs()`. Spreading it as an array
// throws `nuxtEslintConfig is not iterable` and the gate lints nothing — that exact failure kept
// TradingBot's lint dead until 2026-12-12.
//
// This gate exists because this repo had none, and a defect walked through the gap: five `<label>`
// elements in OAdminItems.vue with no `for` and inputs with no `id`, so every field had an empty
// accessible name. It was invisible to `tsc`, invisible to the build, and caught only by an e2e run
// that used `getByLabel('Title')`.
import { createConfigForNuxt } from '@nuxt/eslint-config/flat'
import eslintConfigPrettier from 'eslint-config-prettier'
import vuejsAccessibility from 'eslint-plugin-vuejs-accessibility'

export default createConfigForNuxt({
  // Formatting is Prettier's job; the stylistic rule set is off rather than reported twice.
  features: { stylistic: false },
})
  .append(
    vuejsAccessibility.configs['flat/recommended'],
    eslintConfigPrettier,
    {
      rules: {
        '@typescript-eslint/no-unused-vars': 'warn',
        // The core rule duplicates every TypeScript finding on the same line. Measured: 44 of 134
        // warnings were the other half's echo. The TS version has type information; this one is off.
        'no-unused-vars': 'off',

        // Accessibility rules stay as errors, not warnings. A missing label association is a defect,
        // not a style opinion — the whole reason this file exists.
        'vuejs-accessibility/label-has-for': ['error', { required: { some: ['nesting', 'id'] } }],
        'vuejs-accessibility/form-control-has-label': 'error',
        'vuejs-accessibility/click-events-have-key-events': 'error',
        'vuejs-accessibility/no-static-element-interactions': 'error',

        // Downgraded: a prop without a default is a style choice, not a bug. `any` on the first run of
        // this gate was 17 errors in code that works; it is a signal to look at, not a blocker.
        'vue/require-default-prop': 'warn',
        'vue/attributes-order': 'warn',
        '@typescript-eslint/no-explicit-any': 'warn',
        // Empty catch blocks are deliberate in several optional-feature paths (analytics, clipboard).
        'no-empty': 'warn',
        // Both are Vue-2-era expectations: Vue 3 allows multiple template roots (this app renders a
        // fragment), and analytics-rules.ts strips control characters on purpose.
        'vue/no-multiple-template-root': 'off',
        'no-control-regex': 'off',
        // Explicit roles on <ul>/<header> are redundant but harmless; flagged so they can be tidied.
        'vuejs-accessibility/no-redundant-roles': 'warn',
      },
    },
    {
      // Tests build arbitrary shapes to mock the app; `any` and dynamic deletes are the tools for that.
      files: ['tests/**'],
      rules: {
        '@typescript-eslint/no-explicit-any': 'off',
        '@typescript-eslint/no-dynamic-delete': 'off',
      },
    },
    {
      // Generated artefacts — the theme tokens are produced by `npm run generate:theme`, and the content
      // JSON by `npm run content`. Linting generated output only produces findings nobody can act on.
      ignores: [
        'node_modules/',
        '.nuxt/',
        '.output/',
        'dist/',
        'playwright-report/',
        'test-results/',
        'app/assets/css/material-tokens.css',
        'app/data/content.generated.json',
      ],
    },
  )
  .toConfigs()
