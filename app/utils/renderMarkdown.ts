/**
 * Minimal, dependency-free markdown renderer for the case-study bodies.
 * Handles exactly the subset used in `app/data/case-studies/*.md`: headings, paragraphs, fenced code
 * blocks, inline code, bold, lists, links, tables, horizontal rules — and, since 2026-12-12, images.
 * HTML is escaped first, so it is safe to use with v-html on static content.
 */
import imageVariants from '~/data/image-variants.json'

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const VARIANTS = imageVariants as Record<string, { w: number; src: string }[]>

/**
 * `![alt](path)` → an <img>, or a link when the target is not a local image.
 *
 * Only root-relative paths under the site's image directory are rendered as images. This output goes
 * through v-html, so accepting an arbitrary URL from a markdown body would let a body inject a
 * third-party <img> — a tracking pixel with no review step. An absolute http(s) target degrades to a
 * link, which is the same content and a decision the reader makes rather than one the page makes for
 * them.
 *
 * (The example above is written without a real path on purpose: `scripts/check-images.mjs` scans this
 * file for image references and fails the build on a path that does not exist on disk.)
 *
 * srcset comes from app/data/image-variants.json when a ladder exists, so a body does not have to
 * know which sizes were generated. `sizes` assumes the prose column, which is every current use.
 */
function imageTag(alt: string, src: string, title?: string): string {
  if (!src.startsWith('/img/')) {
    return `<a href="${src}" rel="noopener noreferrer">${alt || src}</a>`
  }
  const ladder = (VARIANTS[src] || []).filter((v) => v && v.src && v.w)
  const srcset = ladder.length > 1
    ? ` srcset="${ladder.map((v) => `${v.src} ${v.w}w`).join(', ')}" sizes="(max-width: 768px) 100vw, 768px"`
    : ''
  const titleAttr = title ? ` title="${title}"` : ''
  return `<img src="${src}" alt="${alt}" loading="lazy" decoding="async"${srcset}${titleAttr}>`
}

function inline(s: string): string {
  // inline code first (so backticks inside bold/code don't clash)
  let out = s.replace(/`([^`]+)`/g, (_, c) => `<code>${c}</code>`)
  out = out.replace(/\*\*([^*]+)\*\*/g, (_, b) => `<strong>${b}</strong>`)
  // Images BEFORE links: the link rule below matches the `[alt](src)` tail of `![alt](src)` and would
  // leave a stray "!" in front of an anchor. That is the whole reason this branch is ordered here.
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_m, alt, src, title) =>
    imageTag(alt, src, title),
  )
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, href) => `<a href="${href}" rel="noopener noreferrer">${t}</a>`)
  return out
}

export function renderMarkdown(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const html: string[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim()
      const code: string[] = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        code.push(lines[i])
        i++
      }
      i++ // skip closing fence
      const cls = lang ? ` class="language-${escapeHtml(lang)}"` : ''
      html.push(`<pre><code${cls}>${escapeHtml(code.join('\n'))}</code></pre>`)
      continue
    }

    const trimmed = line.trim()

    if (trimmed === '') {
      i++
      continue
    }

    // Horizontal rule — a bare --- line. Without this it renders as three literal dashes, which is what a
    // "Related:" separator looked like before anyone checked.
    if (/^-{3,}$/.test(trimmed)) {
      html.push('<hr>')
      i++
      continue
    }

    // Headings
    const h = /^(#{1,4})\s+(.*)$/.exec(trimmed)
    if (h) {
      const level = h[1].length
      html.push(`<h${level}>${inline(escapeHtml(h[2]))}</h${level}>`)
      i++
      continue
    }

    // GFM pipe table: a header row followed by a separator row made of dashes and pipes.
    const following = (lines[i + 1] ?? '').trim()
    if (trimmed.includes('|') && following.includes('-') && /^\|?[\s:|-]+\|?$/.test(following)) {
      const splitRow = (row: string) =>
        row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
      const head = splitRow(trimmed)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim() !== '' && lines[i].trim().includes('|')) {
        rows.push(splitRow(lines[i].trim()))
        i++
      }
      html.push(
        '<div class="md-table"><table><thead><tr>'
        + head.map((c) => `<th>${inline(escapeHtml(c))}</th>`).join('')
        + '</tr></thead><tbody>'
        + rows.map((r) => `<tr>${r.map((c) => `<td>${inline(escapeHtml(c))}</td>`).join('')}</tr>`).join('')
        + '</tbody></table></div>',
      )
      continue
    }

    // Ordered list items
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${inline(escapeHtml(lines[i].trim().replace(/^\d+\.\s+/, '')))}</li>`)
        i++
      }
      html.push(`<ol>${items.join('')}</ol>`)
      continue
    }

    // Unordered list items
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(`<li>${inline(escapeHtml(lines[i].trim().replace(/^[-*]\s+/, '')))}</li>`)
        i++
      }
      html.push(`<ul>${items.join('')}</ul>`)
      continue
    }

    // A line that is ONLY an image becomes a <figure> with the alt text as a visible caption.
    // Case-study bodies discuss measured screenshots, so the caption is usually the point ("the hero
    // image, 6,000 px wide, served to a phone") — burying it in an attribute would hide the most
    // useful sentence on the page from everyone who can see the picture.
    const imageOnly = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/)
    if (imageOnly) {
      const alt = escapeHtml(imageOnly[1])
      html.push(
        `<figure>${imageTag(alt, escapeHtml(imageOnly[2]), imageOnly[3] ? escapeHtml(imageOnly[3]) : undefined)}`
          + (alt ? `<figcaption>${alt}</figcaption>` : '')
          + '</figure>',
      )
      i++
      continue
    }

    // Paragraph (collect until blank / heading / list / fence)
    const para: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('|')
    ) {
      para.push(lines[i])
      i++
    }
    html.push(`<p>${inline(escapeHtml(para.join(' ')))}</p>`)
  }

  return html.join('\n')
}
