// Motion budget, decided on the device instead of guessed from its pointer.
//
// The first version of this gate was pure CSS: no decorative motion on `(hover: none), (pointer: coarse),
// (max-width: 767px)`. That is a proxy for "weak device" which stopped being true years ago — a current
// phone got exactly the treatment of a five-year-old one, and the aurora, spotlight and blur disappeared
// for everyone on touch.
//
// Measured before changing it (2026-12-12, production, real browser, 390x844, effects on vs off, two runs
// each): TBT 221/84 ms vs 116/125 ms. The decoration costs ~30 ms of blocking on a real device — inside
// run variance — against a 200 ms "good" threshold with roughly 1.8 s of headroom. So the lab evidence
// the old gate was built on (a 4x-throttled simulation) did not describe the field.
//
// What decides it now, in this order:
//   1. `prefers-reduced-motion: reduce` — the user's own choice. Always wins; an accessibility contract.
//   2. Hardware that would actually feel it — 4 or fewer logical cores, or 4 GB or less of memory.
//   3. Otherwise: full motion, including on phones.
//
// Written as an attribute on <html> rather than a component ref so the decision is made once, before
// first paint of the sections, and so CSS can own the whole gate (the ancestor-selector trap in
// `nuxt4-lighthouse-perf`: a scoped rule cannot target `html[data-…]` and silently compiles away).
export default defineNuxtPlugin(() => {
  if (typeof window === 'undefined') return

  const root = document.documentElement
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

  // deviceMemory is Chromium-only and rounded (0.25, 0.5, 1, 2, 4, 8); absent on Safari/Firefox, where
  // undefined must mean "do not penalise" rather than "assume weak".
  const cores = navigator.hardwareConcurrency || 0
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory

  function apply() {
    const userAsked = motionQuery.matches
    const weakHardware = (cores > 0 && cores <= 4) || (typeof memory === 'number' && memory <= 4)
    root.dataset.motion = userAsked || weakHardware ? 'reduced' : 'full'
  }

  apply()
  // The OS setting can change mid-session; honour it without a reload.
  motionQuery.addEventListener('change', apply)
})
