import type { H3Event } from 'h3'

// Reading a binding used to look in exactly one place: `event.req.runtime.cloudflare.env`. Nothing sets
// that. Nitro 2.13.5's Cloudflare presets put the context on `event.context.cloudflare` (see
// nitropack/dist/presets/cloudflare/runtime/plugin.dev.mjs), and the module-worker entry does the same.
//
// So every lookup fell through to `process.env`, which under `nodejs_compat` v1 happens to be populated
// from the Worker's bindings in production — which is exactly why this was invisible: the site worked,
// for a reason the code did not describe. Two consequences, both found on 2026-12-12:
//
//   1. A local `wrangler dev` run has the bindings bound but `process.env` empty, so every DB route
//      answered 500 (`[unenv] fs.mkdirSync is not implemented yet!` — it had fallen back to the local
//      SQLite file path meant for `nuxi dev`). That made the real runtime look broken when only the
//      reader was wrong, and it is what blocked a faithful e2e host.
//   2. Anything that changes the compat flags silently takes the database with it.
//
// Both shapes are read now, context first, with `process.env` last for the plain Node case.

type CloudflareContext = { env?: Record<string, unknown> }
type CloudflareRequest = H3Event['req'] & { runtime?: { cloudflare?: CloudflareContext } }

function cloudflareEnv(event: H3Event): CloudflareContext | undefined {
  const fromContext = (event.context as { cloudflare?: CloudflareContext }).cloudflare
  if (fromContext) return fromContext
  const fromRequest = (event.req as CloudflareRequest).runtime?.cloudflare
  return fromRequest
}

export function getRequestEnvironmentValue(event: H3Event, name: string): string | undefined {
  const value = cloudflareEnv(event)?.env?.[name]
  return typeof value === 'string' ? value : process.env[name]
}

export function isCloudflareRuntime(event: H3Event): boolean {
  return cloudflareEnv(event) !== undefined
}
