A single font file was 89% of this page. Deleting it was worth eighteen Lighthouse points — and the more useful question is why it took an audit to notice, because the same trap is in most projects that use an icon font.

The page needed **thirteen** icons. It shipped a variable font containing several thousand, downloaded in full, with four axes requested (`opsz`, `wght`, `FILL`, `GRAD`). The browser paid for the entire catalogue to draw `share` ten times.

| | Before | After |
|---|---|---|
| Icon payload | **3,939 KB** | **4.9 KB** gzipped |
| Page weight | 4,410 KB | **479 KB** |
| Third-party requests | 4 | **0** |
| Mobile Lighthouse | 37 | **55** |

Eighteen points, and the page is 89% lighter. Both numbers describe the same change, and only one of them is about icons.

## The four options, honestly compared

**A subset font.** Keep the font, strip it to the glyphs in use. `pyftsubset` with the twelve-to-twenty names the interface references typically lands in single-digit kilobytes. Cheapest change; keeps `font-feature-settings` and the CSS you already have. The cost is a build step that must know every icon the app uses — and if it misses one, you ship a blank glyph with no error anywhere.

**An icon module** (`@nuxt/icon`, `unplugin-icons`, and similar). Convention over configuration, tree-shaken per icon, and it will fetch from an icon CDN at runtime unless you configure it not to. That last default is the problem: it reintroduces the third-party request you were trying to remove, and it is rarely obvious from the config.

**Inline SVG from a name-to-path map.** Every icon is a `<path>` in the document, coloured with `currentColor`, sized in `em`. No request, no flash of invisible text, no CDN, and the icons respond to CSS like text does. Costs a little HTML per icon and gives up the variable axes.

**Do nothing and defer.** Serve the font but mark it non-blocking, or render a skeleton first. This is the tempting one because it looks like progress and fixes neither defect: the bytes still download, and — in this case — a 5.2 s long task still blocked the main thread.

## Why thirteen is the threshold

Inline SVG wins outright below roughly twenty icons and loses above roughly fifty. The crossover is simple arithmetic: each symbol is 50–900 bytes of path data, so twenty icons is a handful of kilobytes, while the font starts at several hundred kilobytes *before* anyone has drawn anything. A storefront with 60 icons should subset the font. A marketing site with fifteen should not own a font at all.

## The failure mode you have to design against

The reason icon fonts survive is not that they are good — it is that they fail loudly. A missing glyph shows a box, and someone notices.

Inline SVG fails silently. A name that is not in the map renders **nothing**: no box, no error, no console warning. The element collapses and the layout looks intentional. This site shipped two icons that were not in the set and only found them because a build gate caught them:

```
check-icons: 2 icon(s) requested but missing from icons.json
```

So the change is not "replace the font". It is "replace the font and add the gate that the font was giving you for free".

## What you lose, and what is worth buying back

The font offered four variable axes; a static path offers one drawing. Filled state — the axis that actually communicates something, active versus inactive — was worth restoring, so every icon that has a distinct filled form carries a second path. Twenty-one of twenty-eight did. The seven that did not (`close`, `menu`, `download`) have no filled drawing in Material Symbols at all, so storing a duplicate would have been bytes for nothing.

Weight was not worth restoring: a second path per icon doubles the payload for an effect this design never asks for.

Total cost of the whole set, filled variants included: **19.3 KB raw, 4.9 KB gzipped**. The font was 3,939 KB.

## The rule

Before adding an icon font, count the icons. Under twenty, inline them. Over fifty, subset the font. And whichever you choose, add the check that the font used to perform for you — because the expensive mistake was never the download. It was that nothing ever told anyone it was happening.
