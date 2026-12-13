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

  // Numeric ids are share hops, not old case-study slugs. `work-routes.ts` owns them: crawlers get the
  // project's own OG tags, humans get a 302 to /#work-<id> so they land on the card. Middleware runs in
  // filename order, so without this guard the 301 below swallowed the hop and sent /work/7 to
  // /case-studies/7, which does not exist.
  const tail = path.slice(MOVED.length).replace(/^\//, '').replace(/\/$/, '')
  if (tail && /^\d+$/.test(tail)) return

  const target = `/case-studies${path.slice(MOVED.length)}`
  return sendRedirect(event, target || '/case-studies', 301)
})
