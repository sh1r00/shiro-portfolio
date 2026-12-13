<script setup lang="ts">
// The consent notice, rendered on the SERVER as `<ClientOnly>`'s fallback.
//
// Why this exists, measured 2026-12-12: the real banner was the page's Largest Contentful Paint at
// 2,888 ms, because it only mounted after hydration — the largest thing on a phone screen appeared once
// the JavaScript had finished. Lighthouse's breakdown put it plainly: TTFB 160 ms, element render delay
// 1,466 ms. The content was ready long before the element that showed it.
//
// The fix is not to move the whole banner to the server. Two attempts at that returned [500] on all 159
// prerendered routes with no error message from Nitro, while the identical code answered 200 on every
// route in dev SSR — so the fault sits in the prerenderer, not here, and chasing it costs more than it is
// worth for a notice that is plain text.
//
// So: this component is deliberately dumb. No store, no cookie, no state, no buttons — just the title and
// the notice, which is all a first paint needs. The real, interactive banner replaces it the moment the
// client mounts. A visitor with JavaScript disabled reads the notice and keeps it.
//
// Keep this markup in step with OConsentBanner's shell (same `.consent` / `.consent-inner` classes) so
// the swap does not move anything.
const { t } = useI18n()
</script>

<template>
  <aside class="consent" role="region" :aria-label="t('consent.title')">
    <div class="consent-inner">
      <p class="consent-title">{{ t('consent.title') }}</p>
      <p class="consent-body">{{ t('consent.body') }}</p>
    </div>
  </aside>
</template>
