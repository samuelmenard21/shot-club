// Fails if a React route or sitemap URL would be treated as a 404 by
// functions/_middleware.js. Run in the build (see package.json).
import fs from 'node:fs'
import { isKnownPath } from '../functions/_middleware.js'

const bad = []
const app = fs.readFileSync('src/App.jsx', 'utf8')
for (const m of app.matchAll(/<Route\s+path="([^"]+)"/g)) {
  const path = m[1]
  if (path === '*' || path.includes(':')) continue // dynamic: covered by prefixes below
  if (!isKnownPath(path)) bad.push(`route ${path}`)
}
// dynamic routes must sit under a pass-through prefix
for (const m of app.matchAll(/<Route\s+path="([^"]*:[^"]+)"/g)) {
  const sample = m[1].replace(/:[A-Za-z]+/g, 'x')
  if (!isKnownPath(sample)) bad.push(`dynamic route ${m[1]}`)
}
if (fs.existsSync('public/sitemap.xml')) {
  for (const m of fs.readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/hockeyshotchallenge\.com([^<]*)<\/loc>/g)) {
    if (!isKnownPath(m[1] || '/')) bad.push(`sitemap ${m[1]}`)
  }
}
if (bad.length) {
  console.error('❌ Not in functions/_middleware.js KNOWN_PATHS (would 404):\n  ' + bad.join('\n  '))
  process.exit(1)
}
console.log('✅ All routes and sitemap URLs are known to the 404 middleware')
