import tailwindcss from '@tailwindcss/vite'
// The blog's own data, so the prerender list cannot drift from the pages that exist.
import { readdirSync } from 'node:fs'
import { caseStudies } from './app/data/caseStudies'

// Blog routes come from the directory, not from a module: nuxt.config is evaluated by plain Node
// (nuxi prepare), which cannot import `?raw` markdown. Reading the folder also means a new post is
// prerendered automatically instead of requiring a second list to remember.
const BLOG_SLUGS = readdirSync('./app/data/blog')
  .filter((f) => f.endsWith('.md'))
  .map((f) => f.replace(/\.md$/, ''))
  .sort()

// One place for the canonical origin. og:image, og:url, i18n alternates, the sitemap and robots all
// read runtimeConfig.public.siteUrl, which is this value — overridable with NUXT_PUBLIC_SITE_URL.
// Launch day is then one environment variable, not a search-and-replace across four files that drift.
const SITE_URL = process.env.NUXT_PUBLIC_SITE_URL || 'https://shiro-portfolio.rasisg.workers.dev'

// One declaration of the locale set, because two lists that must agree is how they stop agreeing.
// The same array feeds `i18n.locales` and the prerender route list below, so adding a fourth locale
// cannot leave it rendering per request while the other three are static.
const DEFAULT_LOCALE = 'en'
const LOCALES = [
  { code: 'en', language: 'en', iso: 'en-US', name: 'English', file: 'en.json' },
  { code: 'es', language: 'es', iso: 'es-ES', name: 'Español', file: 'es.json' },
  { code: 'am', language: 'am', iso: 'am-ET', name: 'አማርኛ', file: 'am.json' },
]

// The pages that exist in every locale. `/` is in this list as of 2026-12-12: it used to be excluded
// because the works grid is DB-driven (`useWorks()` → `/api/works`), and freezing that list seemed
// like a defect. It is not one — the deploy job runs `npm run sync:portfolio` against Turso before
// the build, so the grid is a build-time snapshot either way, and a project added to the database now
// appears on the next release instead of instantly. The alternative was paying a Worker invocation
// for every visitor on the Cloudflare Free plan, where a page view costs CPU that a static asset does
// not. See docs/cloudflare-compute-budget-2026-12-12.md, Phase 2.
const LOCALISED_ROUTES = [
  '/',
  '/agent-skills',
  '/blog',
  '/case-studies',
  '/employers',
  '/method',
  // Blog bodies are markdown files imported with ?raw, so they cannot break a template literal
  // the way the case-study bodies did — but they are prerendered for the same reason: they are
  // static prose and should not wait for a runtime.
  ...BLOG_SLUGS.map((slug) => `/blog/${slug}`),
  ...caseStudies.map((c) => `/case-studies/${c.slug}`),
]

// prefix_except_default: the default locale is served unprefixed, every other locale carries its
// code. '/es' + '/' is '/es', not '/es/', because Workers' drop-trailing-slash would 307 the latter.
const withPrefix = (prefix: string, route: string) =>
  route === '/' ? prefix || '/' : `${prefix}${route}`

const PRERENDER_ROUTES = [
  ...new Set(
    LOCALES.flatMap((locale) =>
      LOCALISED_ROUTES.map((route) =>
        withPrefix(locale.code === DEFAULT_LOCALE ? '' : `/${locale.code}`, route),
      ),
    ),
  ),
].sort()

// nuxt-security's rate limiter is a fixed per-IP bucket (default 150 tokens). A full prerender issues
// every route AND its `_payload.json` AND the i18n message files from a single address: measured
// 2026-12-12, 78 routes produced 165 requests. The bucket empties part-way through and the DB-backed
// home page gets a 429 that Nitro reports only as "[500] Server Error" — with no route name, which is
// why this reads as a home-page bug until you count the requests.
//
// `rateLimiter: { enabled: false }` does NOT work: nuxt-security registers the middleware
// unconditionally and gates it on the option being truthy, and an object is truthy even when its own
// `enabled` is false. Only literal `false` empties the gate. This exact defect cost a round in
// TradingBot, so it is written down where it bites next.
//
// A build has no untrusted caller, so the limiter has nothing to protect there. Production keeps it.
const IS_BUILD = process.argv.some((arg) => arg === 'build' || arg === 'generate')


export default defineNuxtConfig({
  compatibilityDate: '2025-07-01',
  modules: [
  '@pinia/nuxt',
  '@nuxtjs/i18n',
  'nuxt-security',
  ],
  // Self-hosted Inter (variable, wght axis, unicode-range per subset). The browser fetches only the
  // latin file — 47.2 KB — from our own origin. Replaced Google Fonts on 2026-12-12: same bytes, one
  // fewer third-party connection, and the last external dependency on the page.
  css: ['@fontsource-variable/inter/wght.css', '~/assets/css/main.css'],
  // Auto-import app/components/{atoms,molecules,organisms} by filename only
  // (ABadge, OHeroSection, …) — without this the dir becomes a prefix
  // (OrganismsOHeroSection) and every section silently renders empty.
  components: [{ path: '~/components', pathPrefix: false }],
  vite: { plugins: [tailwindcss()] },
  i18n: {
    baseUrl: SITE_URL,
    strategy: 'prefix_except_default',
    defaultLocale: DEFAULT_LOCALE,
    locales: LOCALES,
    detectBrowserLanguage: false,
    lazy: true,
    langDir: 'locales',
  },
  security: {
    // Prerendered pages have no request, so nuxt-security cannot inject a nonce — and with
    // 'strict-dynamic' in script-src, host allowlisting is ignored too, so every inline script on a
    // prerendered page is blocked and hydration dies. Hashing them is the supported fix.
    // Prerendered pages are served as static assets, so their CSP is written into the generated
    // `.output/public/_headers` file — and Cloudflare rejects any line over 2000 characters. With 22
    // prerendered pages the per-page hash list pushed that line to 2005. `object-src 'none'` is
    // already implied by `default-src 'none'`, so it was the cheapest thing to drop.
    // Written out explicitly rather than inherited: `_headers` has a hard 2000-character line limit
    // and the hash list grows with every prerendered page. Two things pay for that headroom:
    //   - font-src is `'self' data:` only. It used to keep `https:` because the site loaded Google Fonts;
    //     that stopped being true when Inter was self-hosted and the Material Symbols icon font was
    //     replaced with inline SVG (v1.4.1). Leaving `https:` would let any origin serve fonts into a
    //     page with no reason to — verified 2026-12-12: zero third-party requests on the live page.
    //   - frame-ancestors was previously dropped on the belief that nuxt-security already sent
    //     `X-Frame-Options: DENY`. It sends `SAMEORIGIN`, and the live CSP carried `frame-ancestors 'self'`
    //     — i.e. the site could be framed by itself while the comment claimed it could not be framed at
    //     all. Both are now explicit: `'none'` in the policy, DENY on the header (`xFrameOptions`), which
    //     costs 23 characters here and keeps the second signal honest.
    // Ceiling if pages keep growing: serve HTML through the Worker so the CSP uses a runtime nonce
    // instead of a growing hash list. See TODO.md, "Closed — with the evidence" (~§10).
    headers: {
      xFrameOptions: 'DENY',
      contentSecurityPolicy: {
        'base-uri': ["'none'"],
        'frame-ancestors': ["'none'"],
        'font-src': ["'self'", 'data:'],
        'form-action': ["'self'"],
        'img-src': ["'self'", 'data:'],
        'object-src': ["'none'"],
        'script-src-attr': ["'none'"],
        'style-src': ["'self'", 'https:', "'unsafe-inline'"],
        'script-src': ["'self'", "'unsafe-inline'", "'strict-dynamic'", "'nonce-{{nonce}}'"],
        'upgrade-insecure-requests': true,
      },
    },
    // hashScripts hashes every inline script nuxt-security finds, including the inert per-page
    // `application/json` payload — so the list grows with the number of prerendered pages. At 78
    // routes the `_headers` CSP line reached 2072 characters and Cloudflare rejects anything over
    // 2000, which is the ceiling TODO.md ~§10 recorded. nitroHeaders:false stops the CSP being
    // written into `_headers`; the identical policy (hashes included) is emitted as a per-page
    // <meta http-equiv="content-security-policy">, where no length limit applies. `frame-ancestors`
    // is the one directive a meta CSP cannot express, and `X-Frame-Options: DENY` above covers it.
    ssg: { hashScripts: true, nitroHeaders: false },

    // See IS_BUILD above: a prerender run has no untrusted caller, and its 165 requests trip the
    // 150-token bucket, turning a healthy home page into a build failure. Undefined = module default.
    rateLimiter: IS_BUILD ? false : undefined,

    // xssValidator breaks POST bodies (escapeHtml TypeError on any POST) — inputs are
    // validated server-side instead. csrf off: the admin session cookie is SameSite=lax,
    // which blocks cross-site POST (the primary CSRF vector for a single-user admin).
    xssValidator: false,
    csrf: false,
  },
  nitro: {
    prerender: {
      // true, not false: a green build that silently dropped every /work page is how a broken
      // backtick reached a deploy during this session.
      failOnError: true,
      // No crawling: from '/' it would pull pages that read the database, and freeze them at build
      // time. The explicit list above covers every locale instead — see PRERENDER_ROUTES.
      crawlLinks: false,
      // Every locale's full route set, generated from one list so a new page or a new locale cannot
      // silently fall back to per-request rendering. Was the English static set only until
      // 2026-12-12; es/am rendered per request, which cost a Worker invocation for every visit.
      routes: PRERENDER_ROUTES,
    },

    // @libsql/client ships a native/WASM libsql binding for `file:` mode — don't bundle it.
    externals: { external: ['@libsql/client', 'libsql'] },

    // Overridable for one reason: the e2e suite runs the server under Node, and the Workers bundle
    // cannot execute there (`ERR_UNSUPPORTED_ESM_URL_SCHEME: Received protocol 'cloudflare:'`).
    // CI builds a second time with NITRO_PRESET=node-server purely to have something to test against;
    // the deployed artefact is always the cloudflare_module build above.
    preset: process.env.NITRO_PRESET || 'cloudflare_module',


    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
      wrangler: {
        name: 'shiro-portfolio',
        compatibility_date: '2025-07-01',
        // Prerendered routes are emitted as <route>/index.html, and Workers' default
        // "auto-trailing-slash" then 307s /route -> /route/ — so every URL in the sitemap would be a
        // redirect. Same defect documented in marketing-gen's handoff; drop the slash instead.
        assets: { html_handling: 'drop-trailing-slash' },
      },
    },
  },
  runtimeConfig: {
    adminSecret: '', // NUXT_ADMIN_SECRET (32+ chars) — session signing
    public: { baseUrl: '', siteUrl: SITE_URL },
  },
  app: {
    head: {
      meta: [
        // og:locale / og:locale:alternate come from useLocaleHead; these are the rest.
        { property: 'og:site_name', content: 'shiro' },
        { property: 'og:type', content: 'website' },
        { property: 'og:image', content: `${SITE_URL}/img/og-home.png` },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'shiro — full-stack web development portfolio' },
        { name: 'twitter:card', content: 'summary_large_image' },
        // X falls back to og:title / og:description, which @nuxtjs/seo generates per page, so duplicating
        // them here would only create a second source of truth. The image is worth stating explicitly, and
        // its alt with it: without twitter:image the card leans on og:image, and a missing alt is a
        // silent accessibility loss on every share.
        { name: 'twitter:image', content: `${SITE_URL}/img/og-home.png` },
        { name: 'twitter:image:alt', content: 'shiro — full-stack web development portfolio' },],
      // Site-level structured data. The per-page schemas (Article, Project, ItemList) name the subject of
      // each page; nothing described the site or the person behind it, which is what a knowledge panel and
      // most rich-result consumers need first. Emitted once, here, so every route carries it.
      script: [
        {
          type: 'application/ld+json',
          innerHTML: JSON.stringify([
            {
              '@context': 'https://schema.org',
              '@type': 'Person',
              name: 'shiro',
              url: SITE_URL,
              jobTitle: 'Full-stack web developer',
              knowsAbout: ['Nuxt', 'Vue', 'TypeScript', 'Node.js', 'Cloudflare Workers', 'PostgreSQL', 'Core Web Vitals'],
            },
            {
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'shiro',
              url: SITE_URL,
              inLanguage: ['en', 'es', 'am'],
            },
          ]),
        },
      ],
      link: [
        // One mark across every site: SVG first (sharp at any size), PNG fallbacks for older
        // browsers and iOS home screens. The SVG is 7.4 KB and replaces the identicon favicon.
        { rel: 'icon', type: 'image/svg+xml', href: '/mark.svg' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon-180.png' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
        // No font stylesheets and no Google preconnects: icons are inline SVG (AIcon.vue) and Inter is
        // self-hosted via @fontsource-variable (see `css` above). Measured 2026-12-12: the icon font
        // was 3,939 KB — 89% of the home page — and Inter was the last third-party request.
      ],
    },
  },
})