// Submit site URLs to IndexNow (Bing, Yandex, Seznam, Naver, etc.).
//
// Usage:
//   npm run indexnow                 # submit every URL in dist/sitemap.xml
//   npm run indexnow -- /blog/foo /player   # submit specific paths/URLs
//
// Run AFTER the new build is live, so crawlers fetch the updated pages.
// The key file public/${KEY}.txt must be deployed at the site root.

import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HOST = 'hockeyshotchallenge.com'
const SITE_URL = `https://${HOST}`
const KEY = '435c62783f0282f09cf5aa50ef006fad'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function urlsFromSitemap() {
  const path = [join(root, 'dist/sitemap.xml'), join(root, 'public/sitemap.xml')].find(existsSync)
  if (!path) throw new Error('No sitemap.xml found. Run "npm run build" first, or pass URLs as arguments.')
  return [...readFileSync(path, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim())
}

const args = process.argv.slice(2)
const urlList = (args.length
  ? args.map(a => (a.startsWith('http') ? a : SITE_URL + (a.startsWith('/') ? a : '/' + a)))
  : urlsFromSitemap())

if (!urlList.length) throw new Error('No URLs to submit.')

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE_URL}/${KEY}.txt`, urlList }),
})

console.log(`IndexNow: submitted ${urlList.length} URL(s) -> HTTP ${res.status} ${res.statusText}`)
if (res.status !== 200 && res.status !== 202) {
  console.error(await res.text())
  process.exit(1)
}
