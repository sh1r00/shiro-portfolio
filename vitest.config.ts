import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      // Nuxt's `~` points at app/. Vitest does not know that, so a util that imports a JSON fixture
      // through the alias works in the app and fails here — which is exactly how CI caught a local
      // build that looked green: `app/utils/renderMarkdown.ts` imports `~/data/image-variants.json`,
      // and `npm run test:unit` died with ERR_MODULE_NOT_FOUND while typecheck and build passed.
      '~': fileURLToPath(new URL('./app', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
})
