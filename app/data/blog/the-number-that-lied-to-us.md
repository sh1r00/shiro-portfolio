Three fixes in a row made a page faster in a lab and changed nothing for the people using it. The page was already fast. The number was describing a phone nobody owns.

This site scored **37** on mobile Lighthouse. Its largest paint was reported at **23.8 seconds**, its total blocking time at **6.9 seconds**. Those are numbers worth panicking about, so I panicked, and spent a day fixing what they pointed at.

Some of it was real. One font file was **3,939 KB** — 89% of the page — downloaded in full to draw thirteen icons. Replacing it with inline SVG took the page from **4,410 KB to 479 KB** and the score from **37 to 55**. Gating two infinite blur animations behind a capability check added six more points. This is the good case: a lab finding that survives contact with reality, because a 3.9 MB font is 3.9 MB on any device.

Then the numbers stopped agreeing with the world.

## What the field said

The site reports its own vitals the way it reports page views — first-party, no third party, no identifiers. The first real readings:

| | Lighthouse (4× CPU, slow 4G) | Real browser |
|---|---|---|
| Largest paint | **3.3 s** | **0.36 s** |
| Layout shift | 0 | **0.0001** |
| Blocking time | 830 ms | **62–121 ms** |

The page in the lab was eight times slower to paint than the page in the field. Not because the lab was wrong about anything it measured — it was measuring faithfully — but because it was measuring a phone on a connection and a CPU that few of the visitors own.

## Three fixes, three misses

I did not believe the field at first, which is the mistake worth recording. I had a number, so I tried to move it.

**The hero's blurred layers.** Two `filter: blur(80px)` blobs animating on infinite loops. Clearly the culprit. Changing them moved the production largest paint by nothing.

**The consent notice.** PerformanceObserver said the notice was the largest paint on the page. I shortened its copy until the paragraph was smaller than the hero image. The largest paint did not move.

**The moment the notice appears.** So I made it render on the server, in the first frame. It shipped, it works, and the largest paint did not move — because it had never been the notice.

Three plausible theories, three null results. The thing I had not done in any of the three rounds was measure **which element** was being painted. Lighthouse would not name it. So the site started reporting it:

```
lcp_element  img.hero-visual-primary
lcp         360
```

The largest paint had been a hero image at 0.36 s the whole time. Every fix aimed at 3.3 s was aimed at a number that only existed inside a simulation.

The silent part: that instrumentation threw an exception on load for six releases — an undefined variable — so it never once reported. The measurement I trusted to correct me was broken, and nothing alerted, because a metric that never arrives looks exactly like a metric with nothing to say.

## What an audit is for

None of this argues against auditing. Lighthouse found the 3.9 MB font, and that finding was worth more than everything after it. What it argues against is treating a score as a description of your users when it is a description of a model of one.

**A throttle profile is a floor, not a median.** A 4× CPU slowdown with slow 4G is a defensible worst case for a cheap phone on a train. It is a poor estimate of what most people experience, and a terrible ranking of what to fix next once the real defects are gone.

**Rank findings by whether they survive translation.** "3.9 MB of font" is a true statement about every device. "The largest paint is 3.3 s" is a true statement about one emulated device. Fix the first kind first, and confirm the second kind with real data before spending a day on it.

**Instrument what you intend to argue about.** The answer to "which element?" cost one PerformanceObserver and a column in an existing table. Three rounds of guessing cost a day.

And when a fix makes no difference, say so. Two changes on this site — deferring below-fold hydration, and shortening that consent copy — are kept because they do no harm, not because they worked. Recording them as wins would have made the next decision worse.

## The short version

Measure the lab for defects. Measure the field for priorities. When they disagree, the field is right about your users and the lab is right about your worst case — and it is worth knowing which one you are optimising for before you spend the day.
