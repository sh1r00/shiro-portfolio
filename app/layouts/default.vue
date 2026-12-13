<script setup lang="ts">
const darkMode = useDarkModeStore()

// Apply persisted dark mode on mount (toggle() already applies the class on change)
onMounted(() => {
  darkMode.initialize()
})
</script>

<template>
  <div>
    <!-- Skip to content — accessibility -->
    <a href="#main-content" class="skip-to-content">
      Skip to content
    </a>

    <ONavbar />

    <main id="main-content">
      <slot />
    </main>

    <OFooter />

    <!-- Consent sits outside <main> so it never interrupts the document flow a screen reader reads.
         The #fallback renders on the SERVER, which is the point: the notice is the page's Largest
         Contentful Paint candidate, and until now it appeared only after hydration (2,888 ms, with the
         element render delay at 1,466 ms of it). The fallback puts the same words in the first paint;
         the real, interactive banner takes over on mount. A visitor with a `vg_consent` cookie gets
         neither, because the banner decides that for itself on the client as before. -->
    <ClientOnly>
      <OConsentBanner />
      <template #fallback>
        <MConsentNoticeStatic />
      </template>
    </ClientOnly>
  </div>
</template>
