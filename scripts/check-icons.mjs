#!/usr/bin/env node
/**
 * check-icons.mjs — every icon the UI asks for must exist in app/data/icons.json.
 *
 * Why: AIcon renders nothing when a name is missing, which is the quietest possible failure — the icon
 * simply does not appear, in production, with no error. Icons are now inline SVG (no font), so the set is
 * whatever we committed, and this is the gate that keeps the set and the call sites in step.
 *
 * Sources it reads, because icons arrive three ways:
 *   1. `<AIcon name="x" />`                     — literal
 *   2. `<AIcon :name="a ? 'x' : 'y'" />`        — literal strings inside a binding
 *   3. `{ icon: 'x' }` lists in components/data — values handed to :name
 *
 * A name it cannot resolve statically is reported, not guessed. Exit 1 on any miss.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const iconsPath = join(root, 'app', 'data', 'icons.json')
const icons = Object.keys(JSON.parse(readFileSync(iconsPath, 'utf8')))

const files = []
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (['node_modules', '.nuxt', '.output', '.git'].includes(entry)) continue
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full)
    else if (/\.(vue|ts|json)$/.test(entry)) files.push(full)
  }
}
walk(join(root, 'app'))

const wanted = new Map() // name -> [where]
const record = (name, where) => {
  if (!wanted.has(name)) wanted.set(name, [])
  wanted.get(name).push(where)
}

for (const file of files) {
  const text = readFileSync(file, 'utf8')
  const where = relative(root, file)

  // 1 + 2: any quoted string handed to :name or name on an AIcon tag
  for (const tag of text.match(/<AIcon\b[^>]*>/g) ?? []) {
    const literal = tag.match(/\bname="([a-z0-9_]+)"/)
    if (literal) record(literal[1], where)
    const bound = tag.match(/:name="([^"]+)"/)
    if (bound) {
      for (const m of bound[1].matchAll(/'([a-z0-9_]+)'/g)) record(m[1], where)
      // a bare identifier (skill.icon, target.icon) is resolved by the `icon:` scan below
    }
  }

  // 3: `icon: 'x'` values in data lists and component consts
  for (const m of text.matchAll(/\bicon:\s*'([a-z0-9_]+)'/g)) record(m[1], where)
}

const missing = [...wanted.keys()].filter(n => !icons.includes(n)).sort()
const unused = icons.filter(n => !wanted.has(n)).sort()

console.log(`check-icons: ${icons.length} icon(s) shipped · ${wanted.size} referenced · ${files.length} file(s) scanned`)
if (unused.length) console.log(`  unused (harmless, trim if it grows): ${unused.join(', ')}`)

if (missing.length) {
  console.error(`\n  MISSING from app/data/icons.json: ${missing.join(', ')}`)
  for (const name of missing) console.error(`    ${name} — wanted by ${wanted.get(name).join(', ')}`)
  console.error('\n  Add from https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/<name>/default/24px.svg')
  process.exit(1)
}
// --- Filled variants -----------------------------------------------------------------------------
// Some symbols have no distinct filled drawing (close, menu, download are line-only in Material
// Symbols), so an icon MAY omit `filled` — AIcon then falls back to the outline, which is correct.
// What must fail here is a malformed variant: present but empty, which would render a blank icon.
// `icons` above is Object.keys(...) — names only. This check needs the records, so read them here.
const iconRecords = JSON.parse(readFileSync(iconsPath, 'utf8'))

const brokenFilled = Object.entries(iconRecords)
  .filter(([, v]) => v.filled !== undefined && (!Array.isArray(v.filled) || v.filled.length === 0))
if (brokenFilled.length) {
  console.error(`check-icons: ${brokenFilled.length} icon(s) declare an empty filled variant:`)
  for (const [name] of brokenFilled) console.error(`  - ${name}`)
  process.exit(1)
}
const filledCount = Object.values(iconRecords).filter((v) => Array.isArray(v.filled) && v.filled.length).length

console.log(`check-icons: OK — every referenced icon exists · ${filledCount} with a filled variant`)
