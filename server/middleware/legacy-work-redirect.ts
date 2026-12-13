// The case-study route was public as /work/<slug> until 2026-12-12.
//
// The nav had called the section "Case studies" for months while the URLs still said "work", so the
// route moved to match the label. The old paths cannot simply disappear: they are in search indexes,
// in links already shared, and in the case studies' own cross-references (which were rewritten, but the
// copies people already have were not).
//
// A 301 at the edge is the honest answer. This cannot be a `routeRules` redirect because the pages are
// prerendered — there is no rendered route to attach the rule to, so the rewrite happens before routing.
const MOVED = '/work'

export default defineEventHandler((event) => {
  const path = event.path || ''
  if (path !== MOVED && !path.startsWith(`${MOVED}/`)) return

  const target = `/case-studies${path.slice(MOVED.length)}`
  return sendRedirect(event, target || '/case-studies', 301)
})
