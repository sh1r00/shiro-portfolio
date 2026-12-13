A consent banner is a legal obligation that arrives as a performance decision. It is also, on many sites, the largest thing the browser paints — and almost nobody measures it, because it is not the content anyone was hired to build.

On this site the banner measured as the **largest contentful paint at 2,888 ms**. Not the hero image, not the headline. A paragraph of legal copy appearing two seconds after the page looked ready.

## How a banner becomes the slowest paint

Three properties combine, and each is normal on its own:

1. **It mounts after hydration.** The banner's visibility depends on a stored decision, so the component waits for the client to read storage before rendering. Server-rendered content is on screen in a few hundred milliseconds; the banner arrives after the JavaScript that could hide it.
2. **It is bottom-anchored and full-width.** Its painted area competes directly with the hero, and wins on many viewports.
3. **It appears late, so it is the last large paint** — and the largest paint by time is the one that counts.

The usual fix is a third-party consent manager, which resolves this by adding 80–150 KB of JavaScript, a network round trip to a domain your visitor has never heard of, and a second copy of the same delay.

## What this site does instead

**A first-party cookie, readable by the server.** The decision lives in a non-HttpOnly cookie, which means the server can decide whether to render the banner — the requirement that makes server rendering possible at all. No vendor, no script tag, no extra origin.

**An honest fallback for the first paint.** The interactive banner stays behind `<ClientOnly>`, because its logic is genuinely client-side; the *notice* is server-rendered as that component's fallback slot. A visitor with JavaScript disabled now reads the notice instead of nothing, and a visitor with JavaScript sees it immediately rather than after hydration.

**Nothing to track until they say yes.** The beacon is first-party, sends no identifier, and records a daily-rotating hash rather than an IP. Necessary storage is described as necessary; analytics is optional; declining still counts the visit anonymously. A refusal is a real refusal, not a dark pattern with a smaller "no" button.

## Three attempts that produced nothing

The habit that cost this project the most time was trusting a plausible theory over a measurement.

**Shortening the copy.** The paragraph's painted area dropped from 25,110 px² to 20,725 px², which flipped the largest paint to the hero image in a development build. In production, nothing changed.

**Server-rendering the banner outright.** Every prerendered route returned 500. The cause was never identified — dev SSR rendered all four routes fine — so the change was reverted rather than guessed at further.

**The fallback approach, which shipped.** It put the notice in the first paint, verified by finding it in the prerendered HTML with zero hydration warnings. And the largest paint did not move, because **the banner had never been the production LCP**. The element was a hero image at 0.36 s the whole time.

That is the part worth publishing: three fixes, all reasonable, none of them the answer, and the counter-evidence only available after the fact.

## What actually holds

- **No third-party consent code.** The category exists to solve a problem it partially creates: it adds the bytes and the origin that a banner then has to compete with.
- **The server knows the decision.** A cookie readable server-side turns a client-only concern into a rendering decision, which is the only way the notice can be in the first frame.
- **The notice is readable without JavaScript**, and the buttons arrive with hydration. Degrading to text is better than degrading to nothing — including legally, since the information is what the obligation is about.
- **Refusing is as easy as accepting.** Equal weight, equal size, no colour trickery. A consent dialog that makes "no" hard to find is not consent.

## The rule

If you are adding a consent banner, measure it the same afternoon you build it, and treat its painted area as a performance budget line. Ask whether the notice is in the server-rendered HTML, whether a refusal is one click, and whether anything loads before the visitor has agreed.

And if you are auditing a site, look for the banner before you look at the hero. On this page it was the largest paint for as long as nobody checked.
