<script setup lang="ts">
// A slim horizontal banner for a project that is not live yet.
//
// Why not a full card: an "upcoming" entry in a grid of live work competes for the same attention at the
// same size, and it cannot be clicked through to anything that exists. As a single row it reads as a
// footnote under the work — which is what it is — and it stops the grid from advertising a 413px card
// that leads nowhere.
withDefaults(defineProps<{
  title: string
  url?: string
  thumbnail?: string
  workId?: string | number
}>(), {
  url: undefined,
  thumbnail: undefined,
  workId: undefined,
})
</script>

<template>
  <component
    :is="url ? 'a' : 'div'"
    :href="url || undefined"
    :target="url ? '_blank' : undefined"
    :rel="url ? 'noopener noreferrer' : undefined"
    class="upcoming-banner"
  >
    <span v-if="thumbnail" class="upcoming-banner-thumb">
      <img :src="thumbnail" :alt="''" width="56" height="56" loading="lazy" decoding="async">
    </span>

    <span class="upcoming-banner-body">
      <span class="upcoming-banner-title">
        {{ title }}
        <span class="upcoming-banner-badge">
          <span class="upcoming-banner-dot" aria-hidden="true" />
          {{ $t('works.upcoming_badge') }}
        </span>
      </span>
      <span class="upcoming-banner-desc">{{ $t('works.upcoming_desc') }}</span>
    </span>

    <span v-if="url" class="upcoming-banner-arrow" aria-hidden="true">↗</span>
  </component>
</template>

<style scoped>
.upcoming-banner {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.875rem 1.25rem;
  border: 1px dashed color-mix(in srgb, var(--md-sys-color-outline) 55%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--md-sys-color-surface-container-low) 60%, transparent);
  color: inherit;
  text-decoration: none;
  transition: border-color 200ms ease, background-color 200ms ease;
}

.upcoming-banner:hover,
.upcoming-banner:focus-visible {
  border-color: var(--md-sys-color-primary);
  background: color-mix(in srgb, var(--md-sys-color-primary) 6%, transparent);
}

.upcoming-banner-thumb img {
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 999px;
  object-fit: cover;
  display: block;
}

.upcoming-banner-body {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
}

.upcoming-banner-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
  font-size: 0.95rem;
}

.upcoming-banner-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  font-size: 0.65rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--md-sys-color-on-surface-variant);
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
}

.upcoming-banner-dot {
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--md-sys-color-primary);
}

.upcoming-banner-desc {
  font-size: 0.8rem;
  color: var(--md-sys-color-on-surface-variant);
}

.upcoming-banner-arrow {
  margin-left: auto;
  font-size: 1.1rem;
  color: var(--md-sys-color-on-surface-variant);
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.upcoming-banner:hover .upcoming-banner-arrow,
.upcoming-banner:focus-visible .upcoming-banner-arrow {
  transform: translate(3px, -3px);
}

@media (max-width: 640px) {
  .upcoming-banner {
    border-radius: 1rem;
    align-items: flex-start;
    padding: 0.75rem 1rem;
  }

  .upcoming-banner-arrow {
    display: none;
  }
}
</style>
