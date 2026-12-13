This site is the ninth case study, and it is here because the most useful thing I learned this year happened while fixing it.

**The short version**

- One font file weighed **3,939 KB — 89% of the page's 4,410 KB** — to draw **thirteen** icons.
- Replacing it with inline SVG took the page from **4,410 KB to 479 KB** and mobile Lighthouse from **37 to 55**.
- Measuring further raised the lab score to **~70**; measuring the *field* showed the site was already at **LCP 0.36 s, CLS 0.0001**.
- Three fixes aimed at the lab's largest bottleneck changed LCP by **nothing**. The number was describing a phone nobody owns.

## What the audit said, and what it cost to believe it

The first Lighthouse run on this site returned **37** on mobile, with a 23.8 s largest paint and a 0.16 s first byte (measured 2026-12-12). The biggest single asset was a variable font from `fonts.gstatic.com`, requested with four axes and downloaded in full so the page could render `share`, `menu` and eleven other symbols.

| | Before | After inline SVG |
|---|---|---|
| Page weight | 4,410 KB | **479 KB** |
| Font payload | 3,939 KB | **4.9 KB** (gzipped) |
| Third-party requests | 4 | **0** |
| Mobile Lighthouse | 37 | **55** |

Every icon now comes from Google's own Apache-2.0 path data, committed to the repository and compiled in at build time. Nothing is fetched at runtime, so there is no CDN to wait for and no flash of invisible text. A build gate fails if any component asks for a symbol that is not in the set — the failure mode of inline SVG is a silently blank icon, which is worse than a missing font.

## The part worth publishing: the lab and the field disagreed

The score kept climbing — 55, then 61 when the motion was gated by device capability, then **72** when off-screen sections stopped being laid out up front. Mobile time-to-blocking-interaction had been **6,910 ms**; it finished at **830 ms**.

Then the site started reporting its own field data, which is when the story changed:

| | Lighthouse (4× CPU, slow 4G) | Real browser |
|---|---|---|
| Largest paint | **3.3 s** | **0.36 s** |
| Layout shift | 0 | **0.0001** |

Three separate fixes had been aimed at the 3.3 s: the hero's blurred glow layers, the size of the consent notice, and the moment that notice paints. **Not one of them moved LCP in production.** The element was a hero image at 0.36 s the whole time.

That is not an argument against auditing. It is an argument for knowing what an audit is: a model of a slow phone, useful as a floor and a poor description of the median visitor. The defects it found were real — 3.9 MB of font and an animating blur are real. The ranking it produced afterwards was about a device almost nobody was using.

## What is still wrong

- **The lab score is ~70, not 90+.** The remaining cost is paint on a 121 KB document with ten sections. Closing it means a lighter mobile home page, which is a design decision this project has not taken.
- **Two changes were neutral and are recorded as neutral.** Deferring hydration of below-fold sections and shortening the consent copy each made no measurable difference; they are kept because they do no harm, not because they worked.
- **Weight beyond fill is not restored.** The font offered four variable axes; the SVG set offers fill and outline. Weight would double the payload for an effect the design has not asked for.

---

**How this was measured:** [The number that lied to us](/blog/the-number-that-lied-to-us) — the reasoning behind the numbers on this page.
