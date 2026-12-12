<script setup lang="ts">
// The mark — one wrapper so it can be reused without being re-inlined.
//
// Deliberately an <img> and not inline SVG, which is the opposite of AIcon's choice, for a measured reason:
// the artwork is 175 elements (170 circles + 4 lines) and 6,955 bytes (1.8 KB gzipped). Inlined, that markup
// would be re-shipped inside the HTML of every page that shows the header; as a file it is fetched once and
// cached. Small icons gain from inlining; a 175-node illustration does not.
//
// Optimised on 2026-12-12 with SVGO --multipass (7,609 → 6,955 bytes). `public/mark.svg` is the source.
// If this ever needs to react to `currentColor` (dark mode, a monochrome footer), that is the point to inline
// it and accept the DOM cost — not before.
withDefaults(defineProps<{
  size?: number
  class?: string
}>(), {
  size: 28,
})
</script>

<template>
  <img
    src="/mark.svg"
    :width="size"
    :height="size"
    :class="['rounded-full shrink-0', $props.class]"
    alt=""
    aria-hidden="true"
    decoding="async"
  >
</template>
