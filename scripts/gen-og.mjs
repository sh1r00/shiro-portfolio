#!/usr/bin/env node
/**
 * gen-og.mjs — one social card per shareable page.
 *
 * Why this exists: every page without its own og:image shared the home card, so a link to an article
 * about layout shift previewed as "shiro — where style meets function". The share text was right and the
 * picture was somebody else's page.
 *
 * Case studies already had their own screenshot (projectImage in app/utils/portfolio.ts). This covers the
 * two shapes that had nothing: blog posts, and the section indexes that are worth sharing on their own.
 *
 * Deterministic and idempotent: renders from the same content the site renders from, skips anything whose
 * card is newer than the source, and writes into public/img/og/. Run it from `prebuild` so a new post
 * cannot ship with the wrong card.
 *
 * Usage: node scripts/gen-og.mjs [--force]
 */
import { chromium } from 'playwright'
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const OUT_DIR = 'public/img/og'
const FORCE = process.argv.includes('--force')
const W = 1200
const H = 630

// Brand tokens (same as the site: violet / bone / gold).
const VIOLET = '#2E1065'
const BONE = '#F5F1E8'
const GOLD = '#D4AF37'

const content = JSON.parse(readFileSync('app/data/content.generated.json', 'utf8'))

/** @type {{slug:string,title:string,kicker:string,sub:string}[]} */
const cards = []

// Blog posts: the .md bodies carry no title (they open with the standfirst), so metadata comes from
// app/data/blogPosts.ts — the same module the blog pages render from. Parsed rather than imported because
// this is a build script and that file is TypeScript.
const postsSrc = readFileSync('app/data/blogPosts.ts', 'utf8')
const postRe = /slug:\s*'([^']+)'[\s\S]{0,300}?title:\s*'([^']+)'/g
let postMatch
while ((postMatch = postRe.exec(postsSrc))) {
  const [, slug, title] = postMatch
  const desc = new RegExp(`slug:\\s*'${slug}'[\\s\\S]{0,600}?description:\\s*'([^']+)'`).exec(postsSrc)?.[1] || ''
  cards.push({ slug, title, kicker: 'Article', sub: desc.replace(/\\s+/g, ' ').slice(0, 150) })
}

// Section pages that are worth a share in their own right.
cards.push(
  { slug: 'section-blog', title: 'Notes on building the web', kicker: 'Writing', sub: 'Measurements, not opinions — what each project actually cost.' },
  { slug: 'section-case-studies', title: 'Case studies', kicker: 'Work', sub: 'Eight sites, measured from the outside, with what is still wrong.' },
  { slug: 'section-agent-skills', title: 'Agent skills', kicker: 'Product', sub: 'Procedures an agent can follow, packaged and documented.' },
  { slug: 'section-method', title: 'How I measure', kicker: 'Method', sub: 'Every number on this site comes from a probe you can re-run.' },
)

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

function html({ title, kicker, sub }) {
  // Title scales down as it gets longer so a long headline never overflows the card.
  const size = title.length > 70 ? 54 : title.length > 46 ? 64 : 76
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body {
      width:${W}px; height:${H}px; background:${VIOLET}; color:${BONE};
      font-family: Inter, ui-sans-serif, system-ui, sans-serif;
      display:flex; flex-direction:column; justify-content:space-between;
      padding:72px; position:relative; overflow:hidden;
    }
    /* a single soft glow, drawn with a gradient so the card needs no image */
    body::before {
      content:''; position:absolute; width:900px; height:900px; right:-320px; top:-420px;
      background: radial-gradient(closest-side, ${GOLD}2e, transparent 70%); border-radius:50%;
    }
    .kicker { font-size:24px; letter-spacing:.18em; text-transform:uppercase; color:${GOLD}; font-weight:600; }
    h1 { font-size:${size}px; line-height:1.1; font-weight:800; letter-spacing:-0.02em; max-width:16ch; }
    .sub { font-size:26px; line-height:1.45; color:${BONE}cc; max-width:44ch; }
    .foot { display:flex; align-items:center; gap:16px; font-size:24px; color:${BONE}b3; }
    .dot { width:14px; height:14px; border-radius:50%; background:${GOLD}; }
  </style></head><body>
    <div class="kicker">${esc(kicker)}</div>
    <div><h1>${esc(title)}</h1></div>
    <div class="foot"><span class="dot"></span><span>shiro · shiro-portfolio.rasisg.workers.dev</span></div>
  </body></html>`
}

mkdirSync(OUT_DIR, { recursive: true })

const source = statSync('app/data/content.generated.json').mtimeMs
const todo = cards.filter(({ slug }) => FORCE || !existsSync(join(OUT_DIR, `${slug}.png`)) ||
  statSync(join(OUT_DIR, `${slug}.png`)).mtimeMs < source)

if (!todo.length) {
  console.log(`gen-og: ${cards.length} card(s) already current`)
  process.exit(0)
}

// The cards are committed, so a build machine without browsers must not fail: CI installs Playwright for
// e2e after the app build, and a missing browser here should skip, not break the deploy. `--force` still
// fails loudly if you asked for a regeneration and it could not happen.
let browser
try {
  browser = await chromium.launch()
} catch (err) {
  if (FORCE) throw err
  console.log(`gen-og: chromium unavailable (${String(err).split('\n')[0].slice(0, 80)}) — keeping the committed cards`)
  process.exit(0)
}
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
for (const card of todo) {
  await page.setContent(html(card), { waitUntil: 'load' })
  await page.screenshot({ path: join(OUT_DIR, `${card.slug}.png`), type: 'png' })
}
await browser.close()

// A manifest so pages never guess a filename that was not written.
const manifest = Object.fromEntries(cards.map((c) => [c.slug, `/img/og/${c.slug}.png`]))
writeFileSync(join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8')

console.log(`gen-og: ${todo.length} card(s) written, ${cards.length} total → ${OUT_DIR}`)
