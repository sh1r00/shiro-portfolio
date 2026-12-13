## HANDOFF — start here (written 2026-12-12, end of session)

### State
Live at **v1.8.4** (`32c7199`), 183 routes, 29/29 unit tests, six build gates green, tree clean.
Field truth: **LCP 0.44–0.53 s · TBT 62–121 ms · CLS 0.0001** · 479 KiB · **zero third-party requests** ·
100/100/100 a11y·BP·SEO. Lab mobile is ~70 and that gap is documented, not pursued.

### Finish here (in priority order)

1. **`/#contact` still speaks to nobody in particular.** `/employers` now owns hiring managers; the contact
   form must read as a **freelance client** enquiry. Until it does, the audience split is nominal. Copy work,
   en/es/am, same lockstep rule.
2. **The Amharic `/employers` strings are machine-drafted and need a native read.** They render correctly;
   correctness of tone is unverified. Flagged three times — do not let it drift into "done".
3. **Case studies carry stale "what is still wrong" lists** — sitemaps on credit-wiz / shop-tulu /
   kphone-marketing and the dice-arena stale deploy are all fixed but still read as open in places. Move each
   to "Fixed on <date>", keep the lesson.
4. **Nothing links the two corpora both ways.** Blog posts cite case studies; case studies should close with
   "the method behind this measurement →" to the relevant post.
5. ~~**`sync-installed-agent-skills.ps1` lied about being in sync.**~~ **FIXED 2026-12-13.** The `hermes`
   registry row pointed at `~/.agents/skills` — the same path as the `copilot` row — so the pull phase read a
   target instead of the live source and no new Hermes skill could ever enter the pool. It now reads
   `LOCALAPPDATA\hermes\skills` with `Hermes=$true`. Pool went 214 -> 215 and the three orphaned reference
   files synced. **Trust the count it prints now**, but check that the number moved when you add a skill.

### Then: apply the same full audit to **yield-grid**

Same five axes, same method — **probe live, never the build artefact**:

- **Efficiency** — field vitals first (`lcp`, `tbt`, `cls` via the site's own beacon if it has one; add the
  instrumentation if not), then Lighthouse as a floor. Compare lab against field before believing either.
- **Security** — HSTS, XFO, nosniff, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `Vary`, CSP (header or
  meta, and what it allows): probe the response, do not read `_headers`.
- **SEO** — title/description/canonical/hreflang, JSON-LD (site-level *and* per page), sitemap, robots, a real
  404, and **the social card each page actually shares** (og:image + twitter:image, absolute).
- **Convertibility** — count the links that lead *away* versus the one that converts; check the CTA is
  reachable from the nav; confirm conversion **events** exist, because a funnel you cannot measure is a guess.
- **Aesthetics** — motion gated by capability (`prefers-reduced-motion` first, hardware second), filled icon
  states where they carry meaning, and no effect that costs more than it gives on a real device.

Known starting points on that repo: the YieldGrid homepage sent `Cache-Control: no-store` (TTL fix shipped in
`0032b80`, drop not yet proved against a post-deploy traffic window), its TTFB was the slowest in the
portfolio at 0.588 s, and one homepage image had no `alt`. Re-measure rather than trusting those — they are
from 2026-12-10.

# TODO — verified open work

> **Rule for this file:** nothing stays here on memory. Every entry was re-derived from the repository
> or the live site on the date shown, and anything resolved moves to **Closed — with the evidence**
> instead of being deleted. A stale TODO causes a re-audit; a deleted one causes a re-investigation.
>
> Last full sweep: **2026-12-12** (repo at `987eed9`, production `shiro-portfolio.rasisg.workers.dev`).

## Performance: lab vs field — read this before optimising anything else (2026-12-12)

**The site is fast for real people. Lighthouse says otherwise, and Lighthouse is measuring a device nobody uses.**

| | Lighthouse mobile (simulated 4x CPU + slow 4G) | Real browser, same viewport 390x844 |
|---|---|---|
| LCP | 3.3 s | **360–504 ms** |
| CLS | 0 | **0.0001** |
| LCP element | not reported | **`img` — `/img/shop-tulu-480.webp`** |

Field numbers above come from a real production visit, captured by the site's own first-party analytics
(`kind='vital'`, `metric='lcp'`). That is the number a visitor experiences; the 3.3 s is a lab profile.

**Three fixes were built chasing the lab number and none of them moved it** — the hero decoration gate,
the consent copy shortening, and the consent notice's first-paint render. Each was justified by
dev-server measurement, and each was falsified by the throttled production run. The lesson is at the top
of `nuxt4-lighthouse-perf`: never diagnose LCP from a dev server, and never treat a simulated score as a
user complaint.

### Where the score actually stands

Mobile **~70** · desktop **~83** · a11y/BP/SEO **100** · 479 KiB · **zero third-party requests** ·
CLS ~0. The score gap is a synthetic-CPU artefact. Improving it further means optimising for a 4x
throttled phone: fewer DOM nodes, fewer images in the first paint, a simpler first screen. That is a
design decision, not a defect.

### Reading the field data (decision (c))

The instrumentation ships as of `v1.4.9`. To see which element is really the LCP, call the admin
aggregate — it now returns `lcpElements` alongside `vitals`:

```
# 1. session
curl -s -X POST https://shiro-portfolio.rasisg.workers.dev/api/admin/login \
  -H 'content-type: application/json' --data '{"password":"<admin password>"}' -c /tmp/c.txt
# 2. aggregate: look at .lcpElements and .vitals
curl -s -b /tmp/c.txt https://shiro-portfolio.rasisg.workers.dev/api/admin/analytics | jq '{lcpElements, vitals}'
```

`lcp_element` is an additive event kind on the existing `metric`/`value` columns — no schema change, and
every existing admin query filters `kind` explicitly, so nothing else moved.

**Decision taken 2026-12-12:** accept the lab score, keep the field reality, and let this data accumulate
before spending more on performance. Revisit only if the field LCP climbs above ~2.5 s.

### Field TBT, measured (2026-12-12)

Real browser, unthrottled, 390x844, production, two runs each — the effects switch exists so this is a
comparison and not an opinion:

| | LCP | TBT | CLS |
|---|---|---|---|
| effects **on** | 752 / 464 ms | **221 / 84 ms** | 0.0001 |
| effects **off** | 432 / 516 ms | **116 / 125 ms** | 0.0001 |

The decorative layers cost roughly **30 ms of blocking on a real device — inside run variance** (84–221
vs 116–125). The gate was built on lab evidence from a 4x-throttled simulation; the field says a capable
phone pays almost nothing for the aurora, the spotlight and the blur.

### Stage: give the SVGs the expressiveness the icon font had

The font was 3,939 KB and deserved to go, but it was not only a delivery mechanism — it carried four
variable axes (`opsz`, `wght`, `FILL`, `GRAD`). `AIcon` renders one fixed path per name, so icons can no
longer switch to a filled state, respond to weight, or animate per glyph. Restore the parts that earn
their keep, cheapest first:

1. **Filled variants.** Google serves `.../<name>/fill1/24px.svg` for every symbol. Add a `filled` key
   alongside `paths` in `app/data/icons.json`, and pick it in `AIcon` with a `filled` prop. Cost: only
   the icons that need it (an active nav state, a toggled control) — roughly **+0.3–0.6 kB each**, so a
   dozen is ~4 kB gzipped, still a thousandth of the font.
2. **Motion that the font could not do.** Each path is now a real DOM node: a CSS transition on
   `transform`/`opacity` inside the SVG is possible per icon, whereas a ligature glyph offered none.
   Rotate on open, pulse on change — cheap, and it inherits the motion gate.
3. **Weight, only if the design asks.** Two paths per icon is 2x the bytes; prefer a `stroke-width`
   variant on the path or accept one weight. Do not rebuild the variable font to get this.
4. **Gate it.** `check:icons` must validate the filled set as well as the default one, or a missing
   variant renders nothing — the same silent-blank failure mode the original gate was built for.

**Explicitly not:** re-adding the font, or any subset of it. The axis that mattered was FILL, and a
second path is a fraction of the price.

## Session close — 2026-12-12

**State.** `master` at `f6c75ea`, released as **v1.4.0** (tag pushed, Gates + Build-and-deploy green, live
probed). Every repo touched is clean and level with origin: yield-grid `0032b80`, TradingBot `2d6f3ffb`,
marketing-gen `2c6c526`, Shop-Tulu `5a508c9`, Yack-Shack `857bbfd`, dice-arena `a303078`, agents mirror
`294ffd5`.

**What this session proved, with numbers.**
- Home page **0.192 s** with `CF-Cache-Status: HIT`; 78 routes prerendered; **78/78** pages carry exactly one
  canonical and 4 hreflang alternates.
- Portfolio gates: lint **0 errors**, typecheck **0**, unit **29/29**, build **exit 0**.
- marketing-gen: **186/186** tests, build 0, three gates (JS lint, `tsc` on its own TS 7, template a11y).
- TradingBot: **296/296**, build 0, lint **0 problems** (was 64 warnings).
- YieldGrid cache: `/` served `x-edge-cache: hit` from request 2; TTLs raised 15 s → 300 s.
- Beacon: 7 origins answer **204**, yack-shack **403** (not in the allowlist, deferred — it is not live).
- Netlify: **0 of 300 credits used**; bandwidth flat at 69,114,278 B across three readings.

**What it did not prove.**
- e2e (Playwright) **3/3** — the label defect that failed test 3 is fixed and template-verified, but the
  re-run needs the first scheduled CI run on Linux; the local rebuild was blocked mid-session.
- YieldGrid's `exceededResources` **rate after the TTL change** — it deploys on push and needs a traffic window.
- marketing-gen's a11y rules via ESLint — impossible on TS 7; its own scanner covers the label class only.

**Traps that cost time (do not repeat).**
- **`curl` sends `Accept: */*`.** The middleware needs `text/html`, so a working edge cache looked dead and
  nearly got "fixed". Probe with a browser Accept header.
- **`taskkill //F` without `//T` leaves the respawner.** `workerd` restarts from its node parent; read the
  parent PID in taskkill's own output.
- **`wmic` returning blank is not absence** — the tool is unavailable on this host. Use PowerShell CIM.
- **Redirecting a build to a log records `scope: targeted`** and does not clear the stale-verification flag;
  pipe it instead.
- **Windows holds a directory while any shell has it as cwd.** My repeated renames split the yield-grid tree
  (`.git` in one folder, source in another). Verify each attempt's *result* before retrying.

**Next actions, in order.** (1) Watch the first scheduled e2e run and confirm 3/3. (2) Fan the `referrer`
payload out to the six sender repos (item 6). (3) Re-measure YieldGrid's failure rate after a traffic window.

**Open decisions.** None urgent. Dice Arena sign-in and `/agent-skills` notify-me are both parked with their
unblocking steps recorded in their own repos; `/hire` quotes and collaborators need owner-held facts.

## Open

### 1. ~~The `/es` and `/am` routes are not prerendered~~ — CLOSED 2026-12-12 (`bba3585`, tag `v1.1.0`)

Live after the release, measured against production rather than the build: `/` **200 in 0.192 s with
`CF-Cache-Status: HIT`** (was 0.71 s rendered per request), `/es` 0.294 s, `/am` 0.307 s, and all of
`/work/shop-tulu`, `/blog`, `/hire`, `/sitemap.xml`, `/robots.txt` 200. A headless browser pass on all
three home routes: `__vue_app__` mounted, **zero console errors** (so the meta CSP's hashes are
correct — a wrong hash would have logged a CSP violation and blocked hydration), and 9 external
project links present, i.e. the grid really rendered from the snapshot.


Fixed, and it was worth more than the locale variants: **`/` is prerendered too, in all three
locales** (78 routes, up from 22). `nitro.prerender.routes` is now generated from one `LOCALES` array
plus one `LOCALISED_ROUTES` list, so a new locale or a new page cannot silently fall back to
per-request rendering. Measured after the build: `index.html`, `es/index.html` and `am/index.html`
each ~105 KB with `lang` set correctly and the works grid present.

Three defects had to be fixed first, all of them latent because `/` had never been prerendered:

1. **`useWorks()` read the DB through `/api/works`, which has no database during a prerender.** The
   build runs inside the Cloudflare worker sandbox, where `TURSO_DATABASE_URL` does not exist (the
   Worker gets secrets from the dashboard, not from the build). At prerender time the grid now reads
   `app/data/portfolio.snapshot.json` — the file `sync:portfolio` already refreshes before every
   deploy — and the API stays the source of truth at runtime.
2. **Two components touched a Pinia store at setup** (`useWorks`, then `OContactSection`), which has
   no active instance during a prerender: `Cannot read properties of undefined (reading '_s')`, surfacing
   only as `[500] Server Error`. Fixed as a class, not a site: `app/composables/useToast.ts` resolves
   the store lazily, and every `useToastStore()` call site now uses it. **Rule: no component in this
   repo may touch a Pinia store at setup time.**
3. **The CSP hit Cloudflare's 2000-character header limit** — 2072 chars at 78 routes, because
   `hashScripts` hashes the inert per-page JSON payload, so the allowlist grows with page count. The
   policy now ships as a per-page `<meta http-equiv="Content-Security-Policy">` (`ssg.nitroHeaders:
   false`), where no length limit applies; hashes are unchanged, `X-Frame-Options: DENY` still covers
   `frame-ancestors` (which a meta CSP cannot express), and both live checks now assert the policy
   *enforces* rather than that it arrives as a header.

**Trade-off accepted:** the home grid is frozen at build time, so a project added to the database
appears on the next release instead of instantly. That is the price of serving a pageview as a static
asset instead of a Worker invocation — see `docs/cloudflare-compute-budget-2026-12-12.md`, Phase 2.

### 2. ~~Two pages still hardcode English chrome~~ — CLOSED 2026-12-12

There were **three**, not two. The audit missed `app/pages/case-studies/index.vue:22` → `<p class="blog-kicker">WORK</p>`,
which sat one line above the `Read the case study ↗` it did catch. All three are now keys in
`i18n/locales/{en,es,am}.json` under `caseStudies` (`kicker`, `singleKicker`, `readLink`), added in one
change per the lockstep rule.

Verified in the **built output**, per locale: `work/shop-tulu` → `CASE STUDY` / `CASO DE ESTUDIO` / `የጉዳይ ጥናት`,
and `case-studies` → `WORK` / `TRABAJOS` / `ሥራዎች` with `Read the case study` / `Leer el caso` / `የጉዳዩን ጥናት`.
Zero pages under `es/work/` or `am/work/` still contain the English kicker.


### 3. ~~Case-study bodies cannot contain images~~ — CLOSED 2026-12-12

`renderMarkdown.ts` now has both an inline image rule and a block rule: a line that is only an image
becomes `<figure><img …><figcaption>alt</figcaption></figure>`, so the alt text is a visible caption
rather than an attribute — these bodies discuss measured screenshots, so the caption is usually the
point. `srcset` is generated from `app/data/image-variants.json` when a ladder exists.

Three decisions worth keeping:

- **Images only from `/img/`.** This output goes through `v-html`; accepting an arbitrary URL from a
  markdown body would let a body inject a third-party `<img>` — a tracking pixel with no review step.
  An absolute target degrades to a link instead.
- **The image rule must run before the link rule**, which otherwise matches the `[alt](src)` tail and
  leaves a stray `!` in front of an anchor.
- **`npm run content` is part of the build for a reason.** Editing the markdown and running
  `npx nuxi build` renders the *old* body, because pages read `content.generated.json` (compiled by
  the `prebuild` hook). It cost a false "the renderer doesn't work" conclusion.

Verified in the built page and then live: `/work/shop-tulu` (200, 47 332 bytes) emits the figure with
`srcset="/img/shop-tulu-480.webp 480w, …800w, …1280w"`, a `<figcaption>`, and the same figure on
`/es/work/shop-tulu`. Shipped as **v1.3.1** — `v1.3.0` is a tag whose Gates job **failed**
(`ERR_MODULE_NOT_FOUND` on the `~` alias in Vitest) and never deployed; it is left in place rather than
deleted, so the failure stays visible. The fix is `vitest.config.ts` resolving `~` to `./app`.

### 4. ~~Three sibling sites have no analytics beacon~~ — CLOSED 2026-12-12

Shipped to **Shop-Tulu** (`f4af335`) and **Yack-Shack** (`d312336`): the composable copied from
credit-wizard (path only, query stripped, no cookies, DNT + GPC honoured, `sendBeacon` with a
`fetch(keepalive)` fallback) plus the `.client` plugin, and `runtimeConfig.public.analyticsBeaconUrl` so
each deploy can point elsewhere. Both build; the client chunk carries `sendBeacon` + the DNT check and the
runtime config carries the URL.

**There were two sites, not three.** `twitch-like-clone` contains no source — only `.kiro` specs and a
TODO — so there is nothing to add a beacon to.

### 5. ~~`ANALYTICS_BEACON_ORIGINS` must list every reporting host~~ — MEASURED 2026-12-12

The endpoint answers **503** when unconfigured and **403** when the origin is not listed, so the allowlist
can be measured without reading the secret. Posted one beacon per estate origin (harness UA, so no fake
pageview is written):

| Origin | Status |
|---|---|
| shop-tulu · marketing-gen · credit-wizard · trading-bot-dxt (pages.dev) | **204** |
| meti-site.onrender.com · skilled-trades-marketplace.vercel.app · sh1r00-dice-arena (workers.dev) | **204** |
| **yack-shack.pages.dev** | **403 — not in the allowlist** |

Seven of eight work. The 403 is the silent failure this item predicted: a browser cannot report its own
rejected beacon. `ANALYTICS_BEACON_ORIGINS` appeared in **no** example file, which is why it read as
unverifiable — it is documented in `.env.example` now (`ba90913`) with the format, the fail-closed
consequence and the seven verified hosts.

**Owner action, deferred by agreement:** Yack-Shack is not live, so adding the eighth host stays parked.
Rewriting the secret blind is unsafe — the value cannot be read back, so a careless write could drop
hosts that work today. The exact command and full list are in `.env.example`.

### 6. `/admin` referrers for beacon sites — collector DONE, senders pending

The beacon payload was `{ path }` only, so a beacon site's `referrers` was always `[]` while a reporting site
showed five hosts. Implemented 2026-12-12:

- **Schema** — a second rollup, `analytics_site_referrers (site_key, day, referrer, hits)`. Its own table
  because the path table's primary key is `(site_key, day, path)` and SQLite/Turso cannot widen a primary key
  with `ALTER`; additive migrations only.
- **Ingest** — `body.referrer` is parsed to a **host**, clamped to 120 chars, and dropped when it equals the
  reporting site's own host (an internal hop is not a referral, and counting it would put the site's own name
  at the top of its list). A client that sends nothing behaves exactly as before.
- **Read** — the top 5 hosts merge into the same `{ label, count }` shape the reporting sites already use, so
  the admin tab needed no change.

**Two slices remain, both on the sending side:**

1. `useAnalyticsBeacon.ts` sends `referrer: document.referrer`. Done in **Shop-Tulu** and **Yack-Shack**
   (disclosure comment updated too). The other six beacon sites — betting-system, credit-wizard,
   dice-arena-prototype, marketing-gen, meti-site, trades-app — still send `{ path }` and will keep showing an
   empty referrer list until they are updated.
2. Consent text. These sites run **no consent banner by design** (no cookie, no identifier, no IP); a referrer
   host does not change that, since it identifies a site rather than a person. The disclosure comment in each
   composable now states exactly what is sent. **If any of them ever gains a banner, its text must name the
   referrer host.**

### 7. `/agent-skills` notify-me — see **39**

The parked entry at the end of this file carries the full state. Short version — there is no checkout, so
there is nowhere for an address to go, and the page asks for an email instead.

### 8. Dice Arena social sign-in — belongs to the Dice Arena repo

Recorded in `dice-arena-prototype/docs/fixes-and-known-issues.md`: symptom, cause, evidence it is not a
regression, and the exact unblocking steps. `providers` is empty, the UI renders no buttons, so nothing is
broken; it is absent. Needed: Google/Discord OAuth credentials, which only the account holder can create.

### 9. `/hire` — metrics now dated; quotes and collaborators still need facts

Done 2026-12-12 (decision 2B): every proof card carries a **measurement date** — `2026-12-10`, which is the
date each number is given in its own case study (`app/data/content.generated.json`), not a new claim.
`hireProof.ts` gained a `measured` field and `OHireProof` renders it under the metric label; the string is a
key in all three locales (`hire.proofMeasured`).

Still missing, and still needing facts only the owner holds:

- **Two client quotes** with attribution and permission.
- **A collaborators block** — names, roles, and consent to be named.

Anything invented here is exactly what the case studies were rewritten to stop doing, so these stay absent
rather than plausible.

### 10. ~~Netlify credits~~ — CLOSED 2026-12-12, no dashboard visit needed

Recorded as "the credited-usage counter is not readable by any API" after `/usage`, `/usage/credits`,
`/billing` and `/insights/usage` all 404'd. **That conclusion was wrong**, and the miss was the search
strategy, not the API: the number sits on the account object
(`capabilities.credits = { included: 300, used: 0 }`), and the meter has its own working endpoint —
**`GET /api/v1/accounts/{slug}/bandwidth`** → 200.

| When | Bytes served this period |
|---|---|
| 2026-12-10 dashboard baseline | 68,586,793 |
| 2026-12-12T18:13Z | 69,114,278 |
| 2026-12-12T21:35Z | **69,114,278** — byte-identical, `last_updated_at` 21:32Z |

**The 30-site deletion worked.** Total growth since the baseline is 527,485 B (+0.77%), all of it before
the deletion; the meter has not moved since. `credits.used` is **0 of 300**, `sites_with_usage_exceeded`
is empty, period runs 21 Nov → 21 Dec.

Six sites remain live (trades-markets, eliasmechanic, shiro-storefront, tulu-text, albertcustomz,
writing-tool) and cost nothing measurable today. Removing them is optional hygiene now, not a credit
problem — decision left with the owner.

### 11. ~~Seed and production disagree by exactly one row~~ — CLOSED 2026-12-12 (`472fc39`)

`SH1R00 Portfolio` removed from the SEED. Verified: **SEED = 8 live rows**, production `/api/works` =
**8 live + 1 upcoming + 12 templates = 21**. The row never existed in the live database, so nothing changed
in production — only the document that claimed to describe it. A portfolio is not a portfolio piece.


### 12. ~~Three pages ship no `canonical`, and only one ships `hreflang`~~ — CLOSED 2026-12-12

Fixed by declaring `useLocaleHead({ seo: true })` **in each page**, not only in `app.vue`: a global call
attaches the tags to the app shell, and the prerendered page — which is what ships — went out without
them. Hand-written canonical links in `blog/index`, `blog/[slug]` and `work/[slug]` were replaced by the
locale head so canonical and hreflang come from one source.

Verified against the **built HTML**, not the source: **78/78 pages carry exactly one canonical**, and a
24-page sample across all three locales carries all four `hreflang` alternates (`en`, `es`, `am`,
`x-default`) with a correct `lang`. The same check found a defect the audit had missed — every
`/work/<slug>` page had **no `lang` attribute at all** in any locale — now fixed via `htmlAttrs`.


Measured against production 2026-12-12. `useLocaleHead({ seo: true })` is called in `app/app.vue`,
`app/pages/index.vue` and `app/pages/agent-skills.vue`, but the output does not follow:

| Route | `canonical` | `hreflang` |
|---|---|---|
| `/agent-skills` | yes | en / es / am / x-default |
| `/blog` | yes | none |
| `/hire`, `/case-studies`, `/method` | **none** | **none** |

A global call in `app.vue` is evidently not enough — the page that calls it itself is the page that gets
the tags. Canonical is the one tag that stops duplicate-content consolidation across
`workers.dev` / `pages.dev` aliases, so this is a real SEO defect, not cosmetics. `BUILD_PLAN.md` Phase 5
stays open for the same reason.

**Action:** call `useLocaleHead({ seo: true })` (or an equivalent `useHead` link block) in every page that
is prerendered or served under a second host, then re-verify the emitted tags rather than the source.

### 13. ~~`scripts/audit-share.mjs` has no retry~~ — CLOSED 2026-12-12

Implemented as decided (ledger #12, option A): **two attempts, 10 s apart, then fail**, with the attempt
count printed so a retried success stays visible rather than silent. The script now judges the run
(`panel > 0 && panel closed && link opened`) instead of only printing three columns, and exits non-zero
after the second failure.

Exercised against production: both device classes passed on the first attempt, exit 0.

**Follow-up, found by running it and fixed the same day (ledger #31):** both classes reported
`hover:none=true`, so the "touch laptop" context — the hybrid `pointer: coarse` + `hover: hover` case this
audit exists to test — was never simulated. The audit tested one device class twice and called it two.

Three attempts, measured:

| Approach | Result |
|---|---|
| `newContext({ hasTouch: true })` | `hover:none=true` — the option adds touch events and does not touch hover |
| CDP `Emulation.setEmulatedMedia({ features: [{name:'hover',value:'hover'}] })` | overridden by touch emulation; still `hover:none=true` |
| CDP `Emulation.setTouchEmulationEnabled` + media features | same override — headless Chromium cannot report coarse+hover, because on real hardware that combination comes from the OS reporting a touchscreen *and* a mouse |

What works: present the profile a touch laptop **answers**. The app's branch is decided through
`matchMedia`, so an init script answering `(pointer: coarse)` true and `(hover: none)` false reaches the
real code path. The run now reports `touch laptop coarse=true hover:none=false` and `phone coarse=true
hover:none=true` — and the script **fails** if the two classes ever stop diverging, so the original bug
cannot come back green.


### 14. ~~Playwright never runs in CI~~ — CLOSED 2026-12-12

The suite now runs against **the real runtime**. `.github/workflows/e2e.yml` builds the Cloudflare
artefact, writes the bindings to `.output/server/.dev.vars`, starts
`wrangler dev --persist-to $RUNNER_TEMP/wrangler-state`, waits for the first 200, then runs Playwright
with `E2E_BASE_URL`. Scheduled + dispatch only until it has gone green once, so a red run cannot block
a release.

**Why the two obvious hosts were wrong** (both measured before writing the job):

| Host | Result |
|---|---|
| `node .output/server/index.mjs` (node preset) | `/` 200, but **404 on every prerendered path** (`/work/shop-tulu`, `/admin/login`) — the node preset does not serve `publicAssets` the way the `assets` binding does |
| `npm run dev` | faithful for routing, but not the artefact that ships |
| **`wrangler dev` on the built Worker** | `/` `/hire` `/work/shop-tulu` **200**, `/api/works` **200 with real Turso rows**, `/admin` **302**, `/admin/login` **200** |

**A production-latent bug fell out of it.** `wrangler dev` answered 500 on every DB route while
production was fine. Cause: `server/utils/runtime-env.ts` read `event.req.runtime.cloudflare.env`, a
shape nothing sets — Nitro 2.13.5 puts the context on `event.context.cloudflare`. Every lookup was
silently falling through to `process.env`, which under `nodejs_compat` v1 happens to be populated in
production. The site worked for a reason the code did not describe, and any change to the compat flags
would have taken the database with it. Both shapes are read now, context first.

**A real a11y defect fell out of the first suite run.** 2 of 3 passed; the third failed on
`getByLabel('Title')` because `OAdminItems.vue` had five `<label>` elements with no `for` and inputs
with no `id`. All five are associated now, verified with `@vue/compiler-sfc` (5 labels, 0 unassociated,
template compiles) — note this repo has **no lint gate**, which is why nothing had caught it.

**Local caveat, for whoever runs this next:** `wrangler dev` writes miniflare state **inside**
`.output/server/.wrangler/state/` unless told otherwise, and on Windows those SQLite files stay locked
after the process dies — the next `npm run build` then fails with
`EBUSY: resource busy or locked, rmdir '.output'`, and no process in `tasklist`/`wmic` owns the handle.
The workflow uses `--persist-to` outside `.output` for exactly this reason. Locally, use the same flag
or expect to reboot before the next build.

### ~§1 Conflicting project counts — closed, never was a code defect

Grepping `16+` and `19 projects` across `app/`, `i18n/` and `nuxt.config.ts` returns nothing in code — the
figures existed only in this file and `DOCUMENTATION.md`. The counts are computed, not asserted:
`OStatsSection` renders `live.length + templates.length` from `useWorks()`. Live payload is
8 live + 1 upcoming + 12 templates, so the strip reads **21 / 12 / 8 / 3**. Both documents corrected
2026-12-12.

### ~§2 Placeholder / broken thumbnails — closed

All 21 live rows return a non-empty `/img/...` thumbnail; **zero** `*.netlify.app` URLs remain (canonical
`pages.dev` / `workers.dev` / `vercel.app` / `onrender.com`); the Yack-Shack banner is vendored locally at
`/img/yak-banner.svg`. Verified against production, not the seed, 2026-12-12.

### ~§3 Case-study vs works-grid mismatch — closed

**8** case studies on disk, **8** live rows in production: a clean 1:1. `MProjectSpotlight` no longer exists
in the repository, and Dice Arena is an ordinary card (id 24, `/img/dice-arena.png`), so the old "spotlight
only, not in the grid" ambiguity is gone.

### ~§4 Blog chrome hardcoded — resolved for `/blog`; the defect had moved

No hardcoded chrome strings remain under `app/pages/blog/`. The same class of defect survived on two other
pages, and is now item **2** above rather than a closed line.

### ~§5 / ~§7 `/agent-skills` prerender 500 — resolved 2026-12-08

Cause: `useShare()` instantiated the toast Pinia store at *setup*, and `/agent-skills` was the only
prerendered route that touched a store — fine at runtime, fatal under `cloudflare_module`. Fix: the store
resolves inside `share()`, which is only ever needed on a click. Transferable lesson, kept in the
`nuxt.config.ts` comment: *"works at runtime, fails only when prerendered"* points at setup-time side
effects — bisect the template before the script.

### ~§9 Deployment drift — closed by the pipeline

`.github/workflows/deploy.yml` runs the gates on every push, deploys on push to master, verifies the live
site afterwards (routes return 200 **and** the security headers are on the live response), and repeats that
verification daily at 06:17 UTC. "It was deployed" is now asserted, not remembered.

### ~§10 `_headers` 2000-character ceiling — solved, with a gate

`scripts/fix-headers.mjs` dedupes each route block against the global one (175 duplicated lines removed,
which also removed a comma-merged HSTS value a browser may reject); `scripts/check-headers.mjs` fails the
build on a header duplicated inside a block, a global header repeated per route, any line over 2000
characters, an orphan route line, or a missing `/*` block. Worst page when last measured: **1924 / 2000**.
Escape hatch if it bites again: serve HTML through the Worker (`assets.run_worker_first`) so the CSP uses a
runtime nonce and no hash list. `https:` must stay in `font-src` / `style-src` — the site loads Google Fonts.

### ~§12 Rebuild checklist — deploy pipeline

Secrets: `CLOUDFLARE_API_TOKEN` (Workers edit), `CLOUDFLARE_ACCOUNT_ID`, `TURSO_DATABASE_URL`,
`TURSO_AUTH_TOKEN`. Variables: `NUXT_PUBLIC_SITE_URL`, `DEPLOY_ENABLED=true`.

### ~§13 Deploy-on-every-commit — closed by policy, 2026-12-12

The estate spent its Cloudflare allowance on builds. This repository took **106 commits in five days**
(2026-12-07..11: 21 / 27 / 10 / 30 / 18) and each push to `master` ran `npm ci` + `npm run build` +
`wrangler deploy` on the **Free** plan; the daily 06:17 cron redeployed again whether or not anything
had changed. Push-to-deploy had been introduced to stop an eleven-day drift (~§9) and it over-corrected:
the failure moved from "never deploys" to "deploys constantly", and nothing measured either.

Now: every push runs the gates only; `deploy` requires a `v*` tag or a manual run; the daily job runs
the new `live` job, which asserts every URL in the sitemap answers 200 and that the security headers are
on the live response — the drift guarantee kept, at zero build cost. Release is `git tag v1.2.3 &&
git push --tags`. Measured context lives in `docs/cloudflare-compute-budget-2026-12-12.md`.

### 36. ~~44 unassociated `<label>` elements across four sibling repos~~ — CLOSED 2026-12-12

**The count was mine, not the estate's.** A first pass grepped for `<label>` without `for=` and found 44
across four repos. That number was wrong: **42 of the 44 were associated by nesting** — a label wrapping
its own `<input>` is complete, valid HTML, and it is what most of this estate uses. The same mistake as
`vuejs-accessibility/label-has-for`'s default (13 false positives in TradingBot): check the rule before
"fixing" correct markup.

Re-scanned with the real question — no `for` **and** no nested control:

| Repo | Genuine orphans |
|---|---|
| marketing-gen | **6** |
| betting-system · dice-arena-prototype · trades-app | 0 |

All six were in marketing-gen, all six fixed (`917a6de`): five fields with a label beside an unlabelled
control (announcement title/message/recipients, campaign description/content), plus `settings.vue`,
where a `<label>` wrapped the dark-mode **switch** — a label cannot associate with a button, so it
labelled nothing and the switch had no name of its own. That one became a `div` wrapper with
`aria-labelledby` on the switch.

Verified with `@vue/compiler-sfc` (0 orphans, 0 dangling `for=`, templates compile), vitest 186/186,
build exit 0.

**Two checker traps, both hit within the hour:** `\bfor=` also matches the `for=` inside `v-for=`, and a
regex that pairs a label with "the next control" will pair it with a control inside a `v-for` and invent a
`for` that points at nothing. Scan with `\sfor="`, and check association *inside* the label, not after it.

### 37. ~~marketing-gen cannot have a lint gate yet~~ — CLOSED 2026-12-12, as three gates

`@typescript-eslint/parser` refuses to load against TS >= 7, and marketing-gen compiles with
**typescript 7.0.2** — it throws at `require('typescript')` with no bypass (`if (versionMajor >= 7)
throw`), upstream typescript-eslint#10940. That kills every config built on `@nuxt/eslint-config`,
including after upgrading to 1.17.0.

Babel was tried and cannot do it either, measured against Babel 8: `@babel/preset-typescript` keys off
the file extension and never applies to a `.vue` filename (even with `allExtensions`, and
`@babel/eslint-parser` overwrites `babelOptions.filename` with the real one), `@babel/plugin-syntax-typescript`
is shadowed by the parser's default JSX mode, and forcing `ecmaFeatures.jsx: false` does not help. 120
files failed on the first `defineProps<{ … }>()`. Babel 8 also broke the PWA build (`workbox-build`
requires Babel 7), so it was removed entirely.

**The working split — the version problem stops mattering because no single tool touches both:**

| Gate | Command | What it covers |
|---|---|---|
| JavaScript | `npm run lint` | `eslint` + `@eslint/js` over `.js/.mjs/.cjs`. espree, no TypeScript, no Babel |
| TypeScript | `npm run typecheck` | `tsc --noEmit -p .nuxt/tsconfig.json` — run by the project's **own** compiler, so it is correct by construction at any TS version |
| Templates | `npm run check:a11y` | `scripts/check-a11y.mjs`, `@vue/compiler-sfc` template AST: no `<label>` without `for`/nesting, no `for=` pointing at a missing id |

`npm run verify` chains all three.

**What the first real run found** — six defects, all invisible before:

- `Boom` used twice in `hapi-server/plugins/openai/openai.controller.js` with **no import**: two
  validation paths threw `ReferenceError` instead of returning 400. `@hapi/boom` was already a dependency.
- 3 scripts calling `launch()` with no import (portfolio, same day).
- **9 TypeScript errors** that no gate had ever reported: a `Headers`-to-`Record` cast that could not
  work, `tsc`-visible `undefined` indexing in two stores, `scrub()` returning `unknown` into
  `string | undefined` fields, the removed `lazy` option in `@nuxtjs/i18n` v10, and an h3 v2
  `setHeader` called with the v1 signature.
- The a11y scanner's own false positives (bound `:for=`, slot-supplied controls) — fixed in the scanner,
  not by weakening the check.

Verified: lint **0 errors / 60 warnings**, typecheck **0 errors**, check:a11y **107 templates OK**,
vitest **186/186**, build **exit 0**.

### 39. `/agent-skills` notify-me — parked until there is a checkout

`app/data/agentSkills.json` still has `"marketplaceUrl": "#"`, and there is nowhere to store an address (no
Nitro route plus KV/D1 on that path). Decided 2026-12-07: the enquiry CTA ships as a mailto; notify-me waits
for a real checkout rather than collecting addresses into nowhere.

**Parked deliberately.** Unblocking needs a payment path (Stripe/Checkout) and somewhere durable to store the
list — a decision to make when the skill pack goes on sale, not before.
