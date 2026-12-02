#!/usr/bin/env node
// Regenerate catalog/scenes.json (what the planner reads): the base scene library (src/video/scenes, family "library") plus
// every style family in src/video/families/<id>/ (each scene tagged with its family id), and the families' planner notes.
//   node tools/scenes-catalog.mjs   → then copy it to content-hq backend/supabase/functions/_shared/scenecatalog.json
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const { SCENES } = await vite.ssrLoadModule('/src/video/scenes/index.tsx')
  const { FAMILIES } = await vite.ssrLoadModule('/src/video/families/index.ts')
  const base = SCENES.map(({ id, kind, use, props, min, max, room, fx, hideCaps, sfx }) => ({ id, family: 'library', kind, use, props, min, max, ...(room != null ? { room } : {}), ...(fx ? { fx } : {}), ...(hideCaps ? { hideCaps } : {}), ...(sfx ? { sfx } : {}) }))
  const fam = Object.values(FAMILIES).flatMap(f => f.scenes.map(({ id, kind, use, props, min, max, hideCaps, keepCaps, wide, sfx }) => ({ id, family: f.id, kind, use, props, min, max, ...(hideCaps ? { hideCaps } : {}), ...(keepCaps ? { keepCaps } : {}), ...(wide ? { wide } : {}), ...(sfx ? { sfx } : {}) })))
  const families = Object.values(FAMILIES).map(f => ({ id: f.id, name: f.name, about: f.about, captions: f.captions.look, density: f.density, planner: f.planner, scenes: f.scenes.map(s => s.id) }))
  const scenes = [...base, ...fam]
  writeFileSync('catalog/scenes.json', JSON.stringify({ version: 3, note: 'plan.style = a family id → use ONLY scenes with that family (and that family\'s planner text). No style = family "library".', families, scenes }, null, 1) + '\n')
  console.log(`catalog/scenes.json: ${base.length} library scenes + ${fam.length} family scenes (${families.map(f => f.id).join(', ')})`)
} finally { await vite.close() }
