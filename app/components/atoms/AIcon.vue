<script setup lang="ts">
// Inline SVG icons — no icon font, no third-party request.
//
// Why this replaced the font: `Material Symbols Outlined` was loaded from fonts.gstatic.com with four
// variable axes (opsz, wght, FILL, GRAD) and weighed **3,939 KB** — 89% of the home page's 4,410 KB — to
// render thirteen glyphs. Measured 2026-12-12 with Lighthouse. The same site's /agent-skills page, which
// needs its icons below the fold, scored 97 while the home page scored 37; the font was one of two causes.
//
// The path data lives in `app/data/icons.json` (data, not code), sourced from Google's own Material Symbols
// SVGs (Apache-2.0) at build time and committed. Nothing is fetched at runtime, so there is no CDN
// dependency, no flash of invisible text, and the icons inherit `currentColor` like text does.
//
// Adding an icon: add its name to icons.json from
//   https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/<name>/default/24px.svg
// then run `npm run check:icons` — it fails the build if any component asks for a name that is missing.
import iconSet from '~/data/icons.json'

const props = defineProps<{
  name: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
}>()

// Sizes are font-size classes with the SVG at 1em, so an icon scales exactly as the glyph it replaced did.
const sizeMap: Record<string, string> = {
  sm: 'text-lg',
  md: 'text-2xl',
  lg: 'text-4xl',
  xl: 'text-6xl',
}

const icons = iconSet as Record<string, { viewBox: string, paths: string[] }>
const icon = computed(() => icons[props.name])
</script>

<template>
  <svg
    v-if="icon"
    :class="['inline-block shrink-0 select-none fill-current', sizeMap[size || 'md']]"
    :viewBox="icon.viewBox"
    width="1em"
    height="1em"
    aria-hidden="true"
    focusable="false"
    role="presentation"
  >
    <path v-for="(d, i) in icon.paths" :key="i" :d="d" />
  </svg>
</template>
