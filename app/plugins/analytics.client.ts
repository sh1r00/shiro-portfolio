// Analytics collector (client).
//
// Always sends page views: the server decides identity, and without consent it stores a daily-rotating
// hash instead of any identifier. Nothing is written to the device unless the visitor accepted
// analytics — which happens in the consent endpoint, not here.
export default defineNuxtPlugin((nuxtApp) => {
  const consent = useConsentStore()
  consent.hydrate()

  const send = (payload: Record<string, unknown>) => {
    // keepalive so the last event survives a navigation away
    $fetch('/api/analytics/collect', { method: 'POST', body: payload, keepalive: true }).catch(() => {})
  }

  const viewport = () => `${window.innerWidth}x${window.innerHeight}`

  const pageview = () => {
    const route = useRoute()
    send({
      kind: 'pageview',
      path: route.fullPath.split('?')[0],
      referrer: document.referrer || '',
      lang: navigator.language || '',
      viewport: viewport(),
    })
  }

  // First page, then every client-side navigation.
  nuxtApp.hook('app:mounted', () => setTimeout(pageview, 0))
  nuxtApp.hook('page:finish', () => pageview())

  // Core Web Vitals, reported as metric events. INP is not measured here — it needs a full
  // interaction-observer implementation, and a wrong INP is worse than a missing one.
  if (!('PerformanceObserver' in window)) return

  // Conversion events. Until now the site could say how many people arrived and nothing about what they
  // did, so "is this converting?" had no answer. These are the three actions that matter commercially:
  // sending an enquiry, copying the address, and opening the page aimed at hiring managers.
  //
  // Click-level capture is delegated from the document, so a link added tomorrow is measured without
  // touching this file. Components can report non-click events (a successful form submit) by dispatching
  // `analytics:track` with { name }.
  // `path` belongs to the flush() closure sixty lines down. Two callers outside it referenced the name
  // anyway — the click handler (added yesterday) and the LCP-element observer (added with the LCP
  // instrumentation) — so both threw "path is not defined" on every page load and every click. The toast
  // surfaced it to the visitor; the silent half is that lcp_element never once reached the server, which
  // is why that event never appeared in the admin aggregate.
  const where = () => (typeof window !== 'undefined' ? window.location.pathname : '')

  function trackEvent(name: string) {
    if (!name) return
    // The page the action happened on. Read from location rather than a shared `path` variable: that one
    // lives inside the route-change hook and using it here threw "path is not defined" on every click,
    // which the error toast surfaced to the visitor. A click handler must not depend on another
    // closure's internals.
    send({ kind: 'event', metric: name, value: 1, path: where() })
  }

  document.addEventListener('click', (event) => {
    const target = (event.target as Element | null)?.closest?.('a[href]')
    if (!target) return
    const href = target.getAttribute('href') || ''
    if (href.startsWith('mailto:')) trackEvent('mailto_click')
    else if (/^\/(es\/|am\/)?employers(\/|$|#)/.test(href)) trackEvent('employers_click')
    else if (href === '/#contact' || href === '#contact') trackEvent('contact_click')
  }, { capture: true, passive: true })

  window.addEventListener('analytics:track', ((e: CustomEvent<{ name?: string }>) => {
    trackEvent(e.detail?.name || '')
  }) as EventListener)

  let lcp = 0
  let cls = 0
  let blocking = 0   // total blocking time, ms

  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as any[]) {
        lcp = entry.startTime
        // Which element was the largest paint? The number alone kept sending us after the wrong
        // culprit: three fixes were aimed at the hero and the consent notice on dev-server evidence,
        // and production LCP never moved. This records the element's identity — tag plus its first
        // class, no id, no text, no dimensions — so the answer comes from real page-loads instead of
        // a throttled simulation. Sanitised to a fixed alphabet and clamped server-side.
        const el = entry.element as Element | undefined
        if (el && el.tagName) {
          const cls = (el.getAttribute('class') || '').split(/\s+/).filter(Boolean)[0] || ''
          const label = `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}`.replace(/[^a-z0-9.\-_]/gi, '').slice(0, 48)
          if (label) send({ kind: 'lcp_element', metric: label, value: Math.round(entry.startTime), path: where() })
        }
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true })

    // Long tasks: 50ms is the blocking threshold by definition, so anything beyond it is what a
    // visitor waits through.
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration > 50) blocking += entry.duration - 50
        }
      }).observe({ type: 'longtask', buffered: true })
    } catch {
      // Not every browser exposes longtask; a missing metric must not break the page.
    }
  } catch { /* unsupported */ }

  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as any[]) {
        if (!entry.hadRecentInput) cls += entry.value
      }
    }).observe({ type: 'layout-shift', buffered: true })
  } catch { /* unsupported */ }

  const flush = () => {
    const route = useRoute()
    const path = route.fullPath.split('?')[0]
    if (lcp > 0) send({ kind: 'vital', metric: 'lcp', value: Math.round(lcp), path })
    // TBT has no PerformanceObserver of its own: it is the sum, over every long task before the page
    // settles, of (duration - 50ms). This is the field half of the motion question - the motion gate
    // was shipped on lab evidence, and whether to give capable phones their effects back should be
    // answered by what real devices actually block on, not by a 4x-throttled Moto G.
    if (blocking > 0) send({ kind: 'vital', metric: 'tbt', value: Math.round(blocking), path })
    if (cls > 0) send({ kind: 'vital', metric: 'cls', value: Number(cls.toFixed(4)), path })
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush()
  })
  window.addEventListener('pagehide', flush, { once: true })
})
