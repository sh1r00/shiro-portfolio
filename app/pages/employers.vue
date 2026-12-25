<script setup lang="ts">
import { links } from '~~/shared/config/links'

const localePath = useLocalePath()
// /employers — the page the QR code on the resume points to, for hiring managers.
//
// Was /hire until 2026-12-12. The audience is specifically people who hire developers into a team;
// freelance client enquiries belong on /#contact, which is a different reader with a different ask.
//
// Deliberately composition-only: three organisms, no inline sections. It exists because the QR used to
// drop a hiring manager on a portfolio homepage built for clients, where the first thing they saw was
// other people's projects rather than an answer to "can I hire this person".
import { hireProof } from '~/data/hireProof'

const { t } = useI18n()
const siteUrl = useRuntimeConfig().public.siteUrl
// Canonical + hreflang have to be declared by the page that ships, not only by app.vue: a global
// call attaches them to the shell, and the prerendered page goes out without them. Measured
// 2026-12-12 on production: /employers, /case-studies and /method carried no canonical and no hreflang
// at all, which is the one tag that stops duplicate-content consolidation across the workers.dev
// alias and the custom domain.
const head = useLocaleHead({ seo: true })

useSeoMeta({
  title: () => t('hire.metaTitle'),
  description: () => t('hire.metaDescription'),
  ogTitle: () => t('hire.metaTitle'),
  ogDescription: () => t('hire.metaDescription'),
  ogImage: `${siteUrl}/img/og-banner.png`,
})

// Structured data a recruiter's tooling can read without parsing prose.
useHead(() => ({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        mainEntity: {
          '@type': 'Person',
          name: 'Ras Mikael',
          jobTitle: 'Full Stack Engineer',
          email: 'mailto:rasisg@gmail.com',
          url: `${siteUrl}/employers`,
          address: { '@type': 'PostalAddress', addressLocality: 'Alexandria', addressRegion: 'VA', addressCountry: 'US' },
          knowsLanguage: ['English', 'Amharic', 'Italian'],
          knowsAbout: ['Nuxt', 'Vue', 'TypeScript', 'Node.js', 'Cloudflare Workers', 'PostgreSQL'],
        },
        hasPart: hireProof.map((p) => ({
          '@type': 'CreativeWork',
          name: p.name,
          url: `${siteUrl}/work/${p.slug}`,
          description: p.blurb,
        })),
      }),
    },
  ],
  link: [...(head.value.link || [])],
  htmlAttrs: { ...(head.value.htmlAttrs || {}) },
}))

</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-10 sm:py-14">
    <OHireHero />
    <OHireProof />
    <OHireFacts />

    <p class="pb-2 text-sm text-[var(--md-sys-color-on-surface-variant)]">
      {{ t('hire.footerNote') }}
    </p>
    <!-- The other direction of the audience split. The contact form sends hiring managers here; this sends
         clients the other way. Without both halves the split only works one way round. -->
    <p class="pb-4 text-sm text-[var(--md-sys-color-on-surface-variant)]">
      {{ t('hire.clientInstead') }}
      <NuxtLink :to="localePath(links.contact)" class="font-medium text-[var(--md-sys-color-primary)] underline underline-offset-2">{{ t('hire.clientLink') }}</NuxtLink>
    </p>
    <div class="mt-8">
      <MSharePage :title="t('hire.metaTitle')" />
    </div>
  </div>
</template>
