// The case-study route was public as /work/<slug> until 2026-12-12.
//
// The nav had called the section "Case studies" for months while the URLs still said "work", so the
// route moved to match the label. The old paths cannot simply disappear: they are in search indexes,
// in links already shared, and in the case studies' own cross-references (which were rewritten, but the
// copies people already have were not).
//
// A 301 at the edge is the honest answer. This cannot be a `routeRules` redirect because the pages are
// prerendered — there is no rendered route to attach the rule to, so the rewrite happens before routing.
// Retired public URLs and where they went. Both renames came from the same cause: the label in the nav
// described an audience the URL did not (/work for "Case studies", /hire for a page now aimed specifically
// at hiring managers). Old paths stay as permanent redirects — they are in search indexes, in emails and
// on a printed resume QR code.
const MOVED = {
  '/work': '/case-studies',
  '/hire': '/employers',
}

export default defineEventHandler((event) => {
  const raw = event.path || ''

  // Locale-prefixed URLs were live too (/es/hire, /am/work/<slug>), so the match has to strip the prefix
  // and put it back. Missing this left /es/hire answering 404 while /hire redirected — a resume QR code
  // scanned in Spanish is still a lost link.
  const prefix = /^\/(es|am)(?=\/)/.exec(raw)?.[0] ?? ''
  const path = raw.slice(prefix.length) || '/'

  for (const [from, to] of Object.entries(MOVED)) {
    if (path !== from && !path.startsWith(`${from}/`)) continue

    // Numeric ids under /work are share hops, not old case-study slugs. `work-routes.ts` owns them:
    // crawlers get the project's own OG tags, humans get a 302 to /#work-<id>. Middleware runs in filename
    // order, so without this guard the 301 swallowed the hop and sent /work/7 to /case-studies/7, 404.
    const tail = path.slice(from.length).replace(/^\//, '').replace(/\/$/, '')
    if (from === '/work' && tail && /^\d+$/.test(tail)) return

    return sendRedirect(event, `${prefix}${to}${path.slice(from.length)}`, 301)
  }
})
