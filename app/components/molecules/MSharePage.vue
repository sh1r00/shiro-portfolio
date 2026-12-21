<script setup lang="ts">
/**
 * MSharePage — the page-level share control: a button that calls useShare and opens MSharePanel.
 *
 * One wiring for every page that should be forwardable. The behaviour lives in useShare(); the visible
 * outcome lives in MSharePanel; this pairs them under a button (the same pattern as MProjectCard).
 */
const props = defineProps<{ title: string; path?: string }>()

const { t } = useI18n()
const route = useRoute()
const siteUrl = useRuntimeConfig().public.siteUrl

const url = computed(() => `${siteUrl}${props.path ?? route.fullPath}`)
const shareOpen = ref(false)
const shareCopied = ref(false)
const { share: runShare } = useShare()

async function share() {
  const outcome = await runShare(props.title, url.value)
  shareCopied.value = outcome === 'copied'
  shareOpen.value = true
}
</script>

<template>
  <div class="relative inline-flex">
    <button
      type="button"
      class="inline-flex items-center gap-2 rounded-full border border-[var(--md-sys-color-outline-variant)] px-4 py-2 text-sm text-[var(--md-sys-color-on-surface-variant)] transition-colors hover:text-[var(--md-sys-color-on-surface)]"
      :aria-label="t('works.share_aria', { title })"
      @click.stop="share"
    >
      <AIcon name="share" size="sm" :filled="shareCopied" />
      <span>{{ t('works.share') }}</span>
    </button>
    <div v-if="shareOpen" class="project-card-share-slot">
      <MSharePanel :url="url" :title="title" :copied="shareCopied" @close="shareOpen = false" />
    </div>
  </div>
</template>
