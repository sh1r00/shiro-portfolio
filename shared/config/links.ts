/**
 * links — the single registry of internal paths (linkHub.json).
 *
 * Every internal link reads its path from here; `link-hygiene` (verification-gates) fails a literal
 * `to="/..."` or `localePath('/...')` so a moved route is a one-line change in the hub.
 */
import hub from '../../../linkHub.json'

export const links = hub as Record<string, string>
