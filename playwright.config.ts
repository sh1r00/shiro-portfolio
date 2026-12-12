import { defineConfig } from '@playwright/test'

// E2E smoke test against the dev server.
//
//   npm run dev        (or let webServer start it)
//   npm run test:e2e
//
// There is deliberately no CI job for this yet. The obvious host — `NITRO_PRESET=node-server` build
// served by `node .output/server/index.mjs` — does not work: measured 2026-12-12, that server answers
// `/` with 200 but 404s every prerendered path (`/work/shop-tulu`, `/admin/login`), because the node
// preset does not serve `publicAssets` the way the Cloudflare binding does. A suite run against it
// fails on pages that are live and correct in production, so it would be a red gate that means
// nothing. TODO.md item 14 records the measured detail and the two viable targets.
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
  },
  webServer: {
    command: 'npm run dev',
    url: process.env.E2E_BASE_URL || 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120_000,
  },
})


