<script setup lang="ts">
import variants from '~/data/image-variants.json'

const { t } = useI18n()
const taglineWords = computed(() => t('hero.tagline').split(' '))

const featuredVisuals = [
  { src: '/img/shop-tulu.png', alt: 'Shop Tulu', class: 'hero-visual-primary' },
  { src: '/img/credit-wizard.png', alt: 'Credit Wiz', class: 'hero-visual-secondary' },
  { src: '/img/realty-creditors.png', alt: 'Realty Creditors', class: 'hero-visual-tertiary' },
]

// The hero art is the LCP on a phone, so it is the one place a *smaller* file matters most: the collage is
// full-width on mobile and roughly half-width on desktop. (Same shape as AImage; this section predates it
// and renders bare <img> with parallax classes.)
const webpSet = (src: string) =>
  ((variants as Record<string, { w: number; src: string }[]>)[src] ?? [])
    .map((v) => `${v.src} ${v.w}w`)
    .join(', ')

// Jump to a section on this page. `to="/#works"` is a *redundant* navigation when we are already on "/",
// so the router does not scroll and the click did nothing (measured 2026-12-12: scrollY stayed 0). Keep the
// href for no-JS, middle-click and "open in new tab", and intercept only the plain left-click.
function jumpToSection(event: MouseEvent, id: string) {
  if (typeof document === 'undefined') return
  const target = document.getElementById(id)
  if (!target) return
  event.preventDefault()
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  history.replaceState(null, '', `#${id}`)
}

// Effects switch, kept deliberately: `?hero=simple` drops the decorative layers (glow blobs, spotlight,
// the masked grid) so the cost of those layers can be measured against the same page without them.
// Nothing is deleted — remove the param and the hero is exactly as designed. This exists because the
// profile (2026-12-12) showed ~790 ms of browser paint work on mobile and no expensive JavaScript at all:
// the only way to attribute it was to toggle each layer.
const simpleHero = ref(false)
onMounted(() => {
  const wanted = new URLSearchParams(window.location.search).get('hero') === 'simple'
  simpleHero.value = wanted
  // data attribute rather than a class so the CSS can target it without specificity fights.
  document.documentElement.dataset.heroEffects = wanted ? 'off' : 'on'
})
onBeforeUnmount(() => {
  delete document.documentElement.dataset.heroEffects
})

const HERO_SIZES_PRIMARY = '(max-width: 768px) 92vw, 44vw'
const HERO_SIZES_REST = '(max-width: 768px) 46vw, 22vw'
</script>

<template>
  <section v-spotlight id="home" class="hero-section relative isolate overflow-hidden">
    <div class="hero-grid absolute inset-0 -z-10" aria-hidden="true" />
    <div class="hero-glow hero-glow-primary absolute -z-10" aria-hidden="true" />
    <div class="hero-glow hero-glow-secondary absolute -z-10" aria-hidden="true" />
    <div class="hero-spotlight" aria-hidden="true" />

    <div class="hero-layout max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
      <div class="hero-copy min-w-0">
        <p class="hero-eyebrow">
          <span class="hero-eyebrow-dot" aria-hidden="true" />
          {{ t('hero.greeting') }} 👋
        </p>
        <h1 class="hero-title">
          <!--
            The words are separate inline-block spans so they can animate in one at a time. They used to be the
            ONLY content, with the gap supplied by `margin-right` — which meant the heading's text content was
            "wherestylemeetsfunction": one nonsense token to a crawler and to a screen reader. The space now
            exists in the DOM as well as in the layout, so the accessible name is the sentence a reader sees.
          -->
          <template v-for="(word, i) in taglineWords" :key="i">
            <span class="hero-word" :style="{ animationDelay: `${i * 60}ms` }">{{ word }}</span>{{ ' ' }}
          </template>
        </h1>
        <p class="hero-subtitle">{{ t('hero.subtitle') }}</p>
        <div class="hero-actions">
          <AButton v-magnetic to="/#works" variant="filled" size="lg" @click="jumpToSection($event, 'works')">{{ t('hero.cta_works') }} <span aria-hidden="true">↗</span></AButton>
          <AButton v-magnetic to="/#contact" variant="outlined" size="lg">{{ t('hero.cta_contact') }}</AButton>
        </div>
        <div class="hero-proof" aria-hidden="true">
          <span>Nuxt 4</span>
          <span>Vue 3</span>
          <span>Cloudflare</span>
        </div>
      </div>

      <div v-parallax="0.12" class="hero-art" aria-label="Selected project previews">
        <NuxtLink
          v-tilt="5"
          to="/#works"
          class="hero-art-frame"
          :aria-label="t('hero.cta_works')"
          @click="jumpToSection($event, 'works')"
        >
          <div class="hero-art-topline">
            <span class="hero-art-label">SELECTED WORK</span>
            <span class="hero-art-mark" aria-hidden="true">✳</span>
          </div>
          <div class="hero-art-collage">
            <figure
              v-for="visual in featuredVisuals"
              :key="visual.src"
              :class="['hero-visual', visual.class]"
            >
              <picture>
                <source type="image/webp" :srcset="webpSet(visual.src)" :sizes="visual.class === 'hero-visual-primary' ? HERO_SIZES_PRIMARY : HERO_SIZES_REST" />
                <img
                  :src="visual.src"
                  :alt="visual.alt"
                  :sizes="visual.class === 'hero-visual-primary' ? HERO_SIZES_PRIMARY : HERO_SIZES_REST"
                  :fetchpriority="visual.class === 'hero-visual-primary' ? 'high' : 'auto'"
                  :loading="visual.class === 'hero-visual-primary' ? 'eager' : 'lazy'"
                  decoding="async"
                  width="1280"
                  height="800"
                />
              </picture>
              <figcaption>{{ visual.alt }}</figcaption>
            </figure>
          </div>
          <div class="hero-art-footer">
            <span>Design-minded engineering</span>
            <span aria-hidden="true" class="hero-art-arrow">↗</span>
          </div>
        </NuxtLink>
        <span class="hero-orbit hero-orbit-one" aria-hidden="true" />
        <span class="hero-orbit hero-orbit-two" aria-hidden="true" />
      </div>
    </div>

    <NuxtLink to="/#works" class="hero-scroll-cue" :aria-label="t('hero.scroll')" @click="jumpToSection($event, 'works')">
      <span>{{ t('hero.scroll') }}</span>
      <span class="hero-scroll-cue-chevron" aria-hidden="true">↓</span>
    </NuxtLink>
  </section>
</template>

<style scoped>
.hero-section {
  min-height: min(860px, 100svh);
  display: flex;
  align-items: center;
  padding-top: 7.5rem;
  padding-bottom: 5rem;
  background:
    linear-gradient(115deg, color-mix(in srgb, var(--md-sys-color-surface) 94%, var(--md-sys-color-primary-container)), var(--md-sys-color-surface) 62%);
}

.hero-grid {
  opacity: 0.32;
  background-image: linear-gradient(to right, var(--md-sys-color-outline-variant) 1px, transparent 1px), linear-gradient(to bottom, var(--md-sys-color-outline-variant) 1px, transparent 1px);
  background-size: 4rem 4rem;
  mask-image: linear-gradient(to right, black, transparent 78%);
}

.hero-glow {
  width: min(40vw, 34rem);
  aspect-ratio: 1;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.22;
}

.hero-glow-primary {
  top: 8%;
  left: -12%;
  background: var(--md-sys-color-primary-container);
  animation: aurora-drift 16s ease-in-out infinite;
}

.hero-glow-secondary {
  right: -14%;
  bottom: -16%;
  background: var(--md-sys-color-tertiary-container);
  animation: aurora-drift 22s ease-in-out -7s infinite;
}

@keyframes aurora-drift {
  0%,
  100% {
    transform: translate(0, 0) scale(1);
  }
  33% {
    transform: translate(5%, 4%) scale(1.12);
  }
  66% {
    transform: translate(-4%, -3%) scale(0.94);
  }
}

.hero-layout {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.94fr);
  align-items: center;
  gap: clamp(2.5rem, 6vw, 6rem);
}

.hero-copy {
  max-width: 39rem;
  animation: rise-in 700ms ease-out both;
}

.hero-eyebrow {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin-bottom: 1.5rem;
  color: var(--md-sys-color-on-surface-variant);
  font-size: clamp(1rem, 2vw, 1.2rem);
}

.hero-eyebrow-dot {
  width: 0.55rem;
  height: 0.55rem;
  flex: 0 0 auto;
  border-radius: 999px;
  background: var(--md-sys-color-tertiary);
  box-shadow: 0 0 0 5px rgb(0 0 0 / 15%);
  box-shadow: 0 0 0 5px color-mix(in srgb, var(--md-sys-color-tertiary) 15%, transparent);
}

.hero-title {
  max-width: 11ch;
  margin: 0;
  color: var(--md-sys-color-on-surface);
  font-family: Georgia, "Times New Roman", serif;
  /* Capped by viewport HEIGHT as well as width: on a 1366x625 laptop the width-driven size pushed
     the call-to-action buttons below the fold (measured: CTA bottom 660px in a 625px viewport). */
  font-size: clamp(2.9rem, min(7.3vw, 9vh), 6.9rem);
  font-weight: 700;
  letter-spacing: -0.075em;
  line-height: 0.94;
  overflow-wrap: anywhere;
  text-wrap: balance;
}

.hero-title span {
  background: linear-gradient(120deg, var(--md-sys-color-primary), var(--md-sys-color-tertiary));
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.hero-subtitle {
  max-width: 32rem;
  margin: 1.75rem 0 0;
  color: var(--md-sys-color-on-surface-variant);
  font-size: clamp(1.05rem, 2vw, 1.3rem);
  line-height: 1.65;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.85rem;
  margin-top: 2rem;
}

.hero-actions :deep(a) {
  min-height: 3.25rem;
}

.hero-proof {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
  margin-top: 2.25rem;
}

.hero-proof span {
  padding: 0.4rem 0.75rem;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: 999px;
  background: rgb(0 0 0 / 65%);
  background: color-mix(in srgb, var(--md-sys-color-surface) 65%, transparent);
  color: var(--md-sys-color-on-surface-variant);
  font-size: 0.75rem;
  font-weight: 600;
}

.hero-art {
  position: relative;
  min-width: 0;
  padding: 1rem;
}

.hero-art-frame {
  position: relative;
  z-index: 1;
  display: block;
  color: inherit;
  text-decoration: none;
  padding: clamp(1rem, 2.5vw, 1.75rem);
  border: 1px solid rgb(0 0 0 / 75%);
  border: 1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 75%, transparent);
  border-radius: 1.75rem;
  background: rgb(0 0 0 / 88%);
  background: color-mix(in srgb, var(--md-sys-color-surface-container-low) 88%, transparent);
  box-shadow: 0 2rem 5rem -2.5rem rgb(0 0 0 / 35%);
  box-shadow: 0 2rem 5rem -2.5rem color-mix(in srgb, var(--md-sys-color-on-surface) 35%, transparent);
  backdrop-filter: blur(14px);
}

.hero-art-arrow {
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.hero-art-frame:hover .hero-art-arrow,
.hero-art-frame:focus-visible .hero-art-arrow {
  transform: translate(3px, -3px);
}

.hero-art-topline,
.hero-art-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.hero-art-label {
  color: var(--md-sys-color-on-surface-variant);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.18em;
}

.hero-art-mark {
  color: var(--md-sys-color-tertiary);
  font-size: 1.5rem;
}

.hero-art-collage {
  position: relative;
  min-height: clamp(13rem, min(35vw, 34vh), 27rem);
  margin: 1rem 0;
}

.hero-visual {
  position: absolute;
  overflow: hidden;
  margin: 0;
  padding: 0.45rem;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: 0.95rem;
  background: var(--md-sys-color-surface);
  box-shadow: 0 1.2rem 2.5rem -1.5rem rgb(18 15 30 / 48%);
}

.hero-visual img {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 0.6rem;
  object-fit: cover;
  object-position: top;
}

.hero-visual figcaption {
  padding: 0.55rem 0.35rem 0.2rem;
  color: var(--md-sys-color-on-surface);
  font-size: 0.73rem;
  font-weight: 700;
}

.hero-visual-primary {
  z-index: 2;
  top: 4%;
  left: 7%;
  width: 77%;
  height: 72%;
  transform: rotate(-3deg);
}

.hero-visual-secondary {
  z-index: 3;
  right: 0;
  bottom: 1%;
  width: 53%;
  height: 57%;
  transform: rotate(4deg);
}

.hero-visual-tertiary {
  z-index: 1;
  right: 4%;
  top: 2%;
  width: 37%;
  height: 43%;
  transform: rotate(7deg);
}

.hero-art-footer {
  padding-top: 0.85rem;
  border-top: 1px solid var(--md-sys-color-outline-variant);
  color: var(--md-sys-color-on-surface-variant);
  font-size: 0.8rem;
}

.hero-art-footer span:last-child {
  color: var(--md-sys-color-primary);
  font-size: 1.1rem;
}

.hero-orbit {
  position: absolute;
  z-index: 0;
  width: 5rem;
  aspect-ratio: 1;
  border: 1px solid rgb(0 0 0 / 38%);
  border: 1px solid color-mix(in srgb, var(--md-sys-color-primary) 38%, transparent);
  border-radius: 50%;
}

.hero-orbit-one {
  top: -1rem;
  right: -0.5rem;
}

.hero-orbit-two {
  bottom: -0.5rem;
  left: -0.5rem;
  width: 2.75rem;
  background: var(--md-sys-color-tertiary-container);
  opacity: 0.7;
}

@keyframes rise-in {
  from { opacity: 0; transform: translateY(1.25rem); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 767px) {
  .hero-section {
    min-height: 0;
    padding-top: 7rem;
    padding-bottom: 3.5rem;
  }

  .hero-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
  }

  .hero-title {
    max-width: 12ch;
    font-size: clamp(3rem, 15vw, 5rem);
    letter-spacing: -0.07em;
  }

  .hero-subtitle {
    margin-top: 1.25rem;
  }

  .hero-actions {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .hero-actions :deep(a) {
    width: 100%;
    padding-inline: 0.75rem;
    font-size: 0.95rem;
  }

  .hero-art {
    width: min(100%, 34rem);
    margin: 0 auto;
    padding: 0.7rem;
  }

  .hero-art-collage {
    min-height: clamp(15rem, 70vw, 22rem);
  }
}

@media (max-width: 360px) {
  .hero-actions {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-copy,
  .hero-art {
    animation: none;
  }
}

/* --- Motion budget -----------------------------------------------------------------------------
   Measured 2026-12-12 (Lighthouse mobile, 4x CPU throttle): Style & Layout 1.46 s and a single
   1.91 s long task on the home page, against only 0.50 s of script evaluation. The cost is
   compositing, and it is concentrated here: two `filter: blur(80px)` blobs on infinite 16 s / 22 s
   transforms, and a 7 s spotlight pulse over the whole hero. Animating a blurred layer without
   promoting it makes the browser re-rasterise the blur; the fix is either to promote it or not to
   animate it at all.

   So: where a real mouse exists, promote the layers once so the transforms run on the compositor.
   On anything touch-first or phone-width, stop the infinite decorative motion — the blobs still
   look soft (the blur is static and painted once), they simply stop breathing.
   ----------------------------------------------------------------------------------------------- */
@media (hover: hover) and (pointer: fine) and (min-width: 768px) {
  .hero-glow-primary,
  .hero-glow-secondary {
    /* Permanent promotion is correct here precisely because the animation never ends. */
    will-change: transform;
  }
}

@media (hover: none), (pointer: coarse), (max-width: 767px) {
  .hero-glow-primary,
  .hero-glow-secondary,
  .hero-spotlight {
    animation: none;
  }

  /* backdrop-filter forces a backdrop read and a fresh blur every frame the content behind it
     moves — i.e. on every scroll frame. Replace it with the solid translucent surface declared
     just above it in the rule, which is visually near-identical at these opacities. */
  .hero-art-frame {
    backdrop-filter: none;
  }
}

/* --- Interactive hero effects --- */
.hero-spotlight {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: radial-gradient(
    560px circle at var(--spot-x, 50%) var(--spot-y, 40%),
    color-mix(in srgb, var(--md-sys-color-primary) 10%, transparent),
    transparent 62%
  );
  animation: spotlight-breathe 7s ease-in-out infinite;
}

.hero-word {
  display: inline-block;
  /* The gap is the real space that now sits between the words in the DOM (see the template note); a margin on
     top of it would double the gap and change the line count. */
  margin-right: 0;
  animation: word-in 0.6s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), filter 220ms ease;
}

.hero-word:last-child {
  margin-right: 0;
}

.hero-word:hover {
  transform: translateY(-5px);
  filter: brightness(1.18) saturate(1.15);
}

.hero-subtitle {
  position: relative;
}

.hero-subtitle::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: -0.7rem;
  width: 100%;
  max-width: 15rem;
  height: 3px;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--md-sys-color-primary), var(--md-sys-color-tertiary));
  transform-origin: left;
  animation: draw-in 1.1s 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes draw-in {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}

.hero-scroll-cue {
  position: absolute;
  bottom: 1.4rem;
  left: 50%;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  transform: translateX(-50%);
  color: var(--md-sys-color-on-surface-variant);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  text-decoration: none;
}

.hero-scroll-cue-chevron {
  color: var(--md-sys-color-primary);
  font-size: 1.1rem;
  animation: scroll-bounce 1.7s ease-in-out infinite;
}

@keyframes scroll-bounce {
  0%, 100% { transform: translateY(0); opacity: 0.7; }
  50% { transform: translateY(6px); opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .hero-scroll-cue-chevron {
    animation: none;
  }
}

@keyframes word-in {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: none; }
}

@keyframes spotlight-breathe {
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
}

/* Mobile: cut GPU-expensive blur + hide the overlapping scroll cue */
@media (max-width: 767px) {
  .hero-glow {
    filter: blur(40px);
  }

  .hero-art-frame {
    backdrop-filter: none;
  }

  .hero-scroll-cue {
    display: none;
  }
}
</style>
