<script setup lang="ts">
const { locale } = useI18n()
const head = useLocaleHead({ seo: true })
const siteUrl = useRuntimeConfig().public.siteUrl
const TITLE = 'shiro — where style meets function'
const DESCRIPTION = 'Full-stack web development portfolio — Nuxt 4, Vue 3, M3 Design, production apps and ready-to-use templates'

// Structured data: who this site belongs to. No `knowsAbout` list — that copy already exists in the
// skills section, and a second hand-maintained copy would drift.
const personSchema = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'shiro',
  url: `${siteUrl}/`,
  jobTitle: 'Full-stack developer',
  sameAs: ['https://github.com/sh1r00'],
}

useHead(() => ({
  script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(personSchema) }],
  title: TITLE,
  meta: [
    { name: 'description', content: DESCRIPTION },
    ...(head.value.meta || []),
    { property: 'og:title', content: TITLE },
    { property: 'og:description', content: DESCRIPTION },
    { property: 'og:url', content: `${siteUrl}/` },
  ],
  link: [...(head.value.link || [])],
  htmlAttrs: { ...(head.value.htmlAttrs || {}), lang: locale.value },
}))
</script>

<template>
  <!--
    Hydration budget (measured 2026-12-12, Lighthouse mobile, 4x CPU):
    the page still carried a 0.59 s long task attributed to the document. It is NOT the payload —
    inline scripts total 2,150 bytes and __NUXT_DATA__ is 627 bytes, because Nuxt already writes
    per-route _payload.json. It is hydration: all ten organisms mounted their JS at once.

    Everything below the hero is now lazily hydrated on visibility. The server still renders all of
    it, so the HTML a crawler reads is unchanged — only the JavaScript work is deferred until a
    section is about to be seen. The hero and the marquee stay eager: they are above the fold.
  -->
  <OHeroSection />
  <MMarquee />
  <LazyOStatsSection v-reveal hydrate-on-visible />
  <LazyOWorksSection v-reveal hydrate-on-visible />
  <LazyOCaseStudiesSection v-reveal hydrate-on-visible />
  <LazyOScreenshotsCarousel v-reveal hydrate-on-visible />
  <LazyOSkillsSection v-reveal hydrate-on-visible />
  <LazyOAgentSkillsSection v-reveal hydrate-on-visible />
  <LazyOAboutSection v-reveal hydrate-on-visible />
  <LazyOContactSection v-reveal hydrate-on-visible />
</template>
