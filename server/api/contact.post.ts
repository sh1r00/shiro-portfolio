import { run } from '../utils/db'
import { requireString } from '../utils/validate'

// Contact form — persists to SQLite (surfaces in the admin "Inquiries" list).
export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const name = requireString(body?.name, 100, 'name')
  const email = requireString(body?.email, 254, 'email')
  const message = requireString(body?.message, 2000, 'message')

  // Optional qualifiers. Whitelisted rather than free text: the column is read by a human deciding
  // whether to reply, and an unexpected value is more likely a mistake than a useful signal.
  const BUDGETS = new Set(['300-1200', '1200-3000', '3000+', 'unsure'])
  const TIMELINES = new Set(['lt2', '2-4', '4plus', 'unsure'])
  const budget = BUDGETS.has(body?.budget) ? body.budget : null
  const timeline = TIMELINES.has(body?.timeline) ? body.timeline : null

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid email address' })
  }

  await run(
    event,
    'INSERT INTO contact_inquiries (name, email, message, budget, timeline, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [name, email, message, budget, timeline, Date.now()],
  )
  return { ok: true }
})
