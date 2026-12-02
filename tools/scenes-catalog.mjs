#!/usr/bin/env node
// Regenerate catalog/scenes.json (what the planner reads) from the SCENES registry in src/video/scenes.
//   node tools/scenes-catalog.mjs   → then copy it to content-hq backend/supabase/functions/_shared/scenecatalog.json
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const { SCENES } = await vite.ssrLoadModule('/src/video/scenes/index.tsx')
  const scenes = SCENES.map(({ id, kind, use, props, min, max, room, fx, hideCaps, sfx }) => ({ id, kind, use, props, min, max, ...(room != null ? { room } : {}), ...(fx ? { fx } : {}), ...(hideCaps ? { hideCaps } : {}), ...(sfx ? { sfx } : {}) }))
  writeFileSync('catalog/scenes.json', JSON.stringify({ version: 2, scenes }, null, 1) + '\n')
  console.log(`catalog/scenes.json: ${scenes.length} scenes`)
} finally { await vite.close() }
