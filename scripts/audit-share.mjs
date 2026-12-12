#!/usr/bin/env node
/**
 * probe-hybrid-desktop.mjs — the device class that reports touch AND a mouse.
 *
 * Chrome on a touchscreen laptop (or Windows "tablet mode" off) reports `pointer: coarse` while `hover: hover`
 * is also true. Sending those to `navigator.share()` is what produced "I click Share on desktop and nothing
 * happens, and then the card link doesn't work either": the sheet never settles, so the promise stays pending,
 * nothing is logged, and the interaction keeps the click.
 *
 * Two devices, both with the share API present:
 *   A. touch laptop  → hasTouch true, isMobile false (pointer coarse + hover hover) — must NOT use the sheet
 *   B. phone         → iPhone 13 (coarse + hover none) — may use the sheet
 *
 * Both must leave the page responsive: after the share click, the card link must still open.
 */
import { devices } from 'playwright'
import { launch } from './lib/browser.mjs'

const URL = process.env.PROBE_URL || 'https://shiro-portfolio.rasisg.workers.dev/'
const browser = await launch()

async function run(label, contextOptions, media) {
  const ctx = await browser.newContext(contextOptions)
  const page = await ctx.newPage()

  // Reaching the hybrid class (pointer: coarse AND hover: hover) needs a different trick, and two
  // obvious ones were measured and rejected on 2026-12-12:
  //
  //   - `newContext({ hasTouch: true })` does not emulate hover at all; the run reported hover:none.
  //   - CDP `Emulation.setEmulatedMedia({ features: [{name:'hover',value:'hover'}] })` is overridden by
  //     the touch emulation, whether that touch comes from the context option or from
  //     `Emulation.setTouchEmulationEnabled`. Headless Chromium cannot report coarse+hover, because in
  //     the browser that combination comes from the OS saying "touchscreen AND a mouse exists".
  //
  // So the audit presents the profile a touch laptop *answers* rather than a fake device: the app's
  // branch is decided entirely through matchMedia, so answering those queries honestly is what makes
  // the second device class real instead of a copy of the first.
  if (media) {
    await page.addInitScript((profile) => {
      const original = window.matchMedia.bind(window)
      window.matchMedia = (query) => {
        const mql = original(query)
        if (profile[query] !== undefined) {
          Object.defineProperty(mql, 'matches', { get: () => profile[query], configurable: true })
        }
        return mql
      }
    }, media)
  }

  await page.goto(URL, { waitUntil: 'networkidle' })

  const env = await page.evaluate(() => ({
    coarse: matchMedia('(pointer: coarse)').matches,
    noHover: matchMedia('(hover: none)').matches,
    hasShare: typeof navigator.share === 'function',
  }))

  // make a pending-but-never-settling share() the worst case: the race must still hand control back
  await page.evaluate(() => {
    try {
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: () => new Promise(() => {}), // never resolves — exactly the reported failure
      })
    } catch {}
    try {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    } catch {}
  })

  await page.locator('.project-card-share').first().scrollIntoViewIfNeeded()
  await page.locator('.project-card-share').first().click({ timeout: 5000 })
  await page.waitForTimeout(2200) // longer than the 1500ms race
  // The panel is its own molecule (MSharePanel) and its classes moved when the share targets were added —
  // `.share-close` is the current one. A test naming a stale class reports a working control as dead.
  const panel = await page.locator('[role="dialog"].share-panel, .project-card-share-slot [role="dialog"]').count()

  // The panel legitimately covers the card, so close it before testing the link — otherwise the click is
  // obscured and the probe reports a dead link that is really a dialog doing its job.
  let closed = 'n/a'
  if (panel > 0) {
    try {
      await page.locator('.share-close').first().click({ timeout: 3000 })
      await page.waitForTimeout(300)
      closed = (await page.locator('.share-panel').count()) === 0 ? 'closed' : 'STILL OPEN'
    } catch (e) {
      closed = `close failed: ${e.message.split('\n')[0].slice(0, 40)}`
    }
  }

  // the page must still be interactive afterwards
  let stillWorks
  try {
    const popup = page.waitForEvent('popup', { timeout: 5000 }).catch(() => null)
    await page.locator('.project-card-hit').first().click({ timeout: 5000 })
    const p = await popup
    stillWorks = p ? 'link opened' : 'LINK STILL DEAD'
  } catch (e) {
    stillWorks = `LINK STILL DEAD (${e.message.split('\n')[0].slice(0, 40)})`
  }

  await ctx.close()

  // Judged, not just printed: the caller retries on a failure, so `ok` has to be a decision rather
  // than something a reader infers from three separate columns.
  const ok = panel > 0 && closed === 'closed' && stillWorks === 'link opened'
  return { label, env, panel, closed, stillWorks, ok }
}

// Two attempts, 10 s apart, then fail (decided 2026-12-11, ledger #12). One slow third-party response
// used to be reported as a dead control, which is the expensive kind of false positive: it invites a
// fix to code that works. The attempt count is printed so a retried success stays visible — a silent
// retry hides an instability that will bite again.
const ATTEMPTS = 2
const RETRY_DELAY_MS = 10_000
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const CLASSES = [
  // A touchscreen laptop: coarse pointer, but a real mouse, so hover works. This is the case that
  // produced "I click Share on desktop and nothing happens". No hasTouch here — it would force the
  // pointer/hover media back to coarse/none and collapse this class into the phone's.
  ['touch laptop', { viewport: { width: 1536, height: 900 }, isMobile: false },
    { '(pointer: coarse)': true, '(hover: none)': false, '(hover: hover)': true }],
  // A phone: coarse pointer, no hover at all.
  ['phone', { ...devices['iPhone 13'] },
    { '(pointer: coarse)': true, '(hover: none)': true, '(hover: hover)': false }],
]

let failed = 0
const seen = new Map()
for (const [label, options, media] of CLASSES) {
  let result
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    result = await run(label, options, media).catch((error) => ({
      label,
      ok: false,
      error: String(error?.message || error).split('\n')[0].slice(0, 80),
    }))
    if (result.ok) break
    if (attempt < ATTEMPTS) {
      const why = result.error || `panel=${result.panel} ${result.closed} · ${result.stillWorks}`
      console.log(`${label.padEnd(14)} attempt ${attempt} failed (${why}) — retrying in ${RETRY_DELAY_MS / 1000}s`)
      await sleep(RETRY_DELAY_MS)
    }
  }

  const tried = result.ok ? '' : ` · FAILED after ${ATTEMPTS} attempts`
  if (result.error) {
    console.log(`${label.padEnd(14)} ERROR ${result.error}${tried}`)
  } else {
    console.log(
      `${label.padEnd(14)} coarse=${String(result.env.coarse).padEnd(5)} hover:none=${String(result.env.noHover).padEnd(5)} ` +
        `share=${String(result.env.hasShare).padEnd(5)} → panel=${result.panel} ${result.panel > 0 ? 'RESPONDED' : 'NOTHING'} · ` +
        `panel ${result.closed} · ${result.stillWorks}${tried}`,
    )
  }
  if (result.env) seen.set(label, { coarse: result.env.coarse, noHover: result.env.noHover })
  if (!result.ok) failed++
}

await browser.close()

// The audit is only meaningful if the classes differ. Without this, a future change that drops the media
// emulation would silently go back to testing one device class twice — which is exactly how the original
// bug survived a green run.
const distinct = new Set([...seen.values()].map((v) => `${v.coarse}|${v.noHover}`))
if (seen.size > 1 && distinct.size < 2) {
  console.error(`\naudit-share: the device classes did not diverge (${[...distinct].join(' and ')}) — the media emulation is not taking effect`)
  failed++
}

if (failed) {
  console.error(`\naudit-share: ${failed} device class(es) failed after ${ATTEMPTS} attempts`)
  process.exitCode = 1
}
