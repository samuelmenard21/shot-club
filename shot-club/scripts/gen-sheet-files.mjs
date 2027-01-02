// Makes the PDF and the picture of each printable sheet from the HTML that
// gen-trackers.mjs writes. Needs Chrome, which Cloudflare's build doesn't have,
// so run `npm run sheets` on your own computer after changing a sheet and commit
// the files. The build runs this with --check and stops if they are out of date.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { CHALLENGE_LIST, pdfHref, previewHref } from '../src/lib/challengeSpecs.js'

const RECORD = 'scripts/sheet-files.json'
const html = (spec) => fs.readFileSync(`public/printables/${spec.id}/index.html`, 'utf8')
// Only what shows on paper: the styles and the sheet itself, plus the title (the PDF's name).
const fingerprint = (spec) => {
  const h = html(spec)
  const part = (re) => (h.match(re) || [''])[0]
  return createHash('sha256').update(part(/<title>[\s\S]*?<\/title>/) + part(/<style>[\s\S]*?<\/style>/) + part(/<main[\s\S]*?<\/main>/)).digest('hex').slice(0, 16)
}

if (process.argv.includes('--check')) {
  const saved = fs.existsSync(RECORD) ? JSON.parse(fs.readFileSync(RECORD, 'utf8')) : {}
  const old = CHALLENGE_LIST.filter((s) => saved[s.id] !== fingerprint(s) || !fs.existsSync(`public${pdfHref(s.id)}`) || !fs.existsSync(`public${previewHref(s.id)}`))
  if (old.length) {
    console.error(`❌ The sheet PDFs are out of date (${old.map((s) => s.id).join(', ')}). Run: npm run sheets, then commit the files.`)
    process.exit(1)
  }
  console.log('✅ Sheet PDFs and pictures match the sheets')
} else {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch({ channel: 'chrome' })
  const record = {}
  await Promise.all(CHALLENGE_LIST.map(async (spec) => {
    const page = await browser.newPage({ viewport: { width: 1000, height: 1200 } })
    // No analytics from this script.
    await page.route(/google-analytics|googletagmanager|posthog/, (r) => r.abort())
    await page.goto(pathToFileURL(`public/printables/${spec.id}/index.html`).href)
    await page.evaluate(() => document.fonts.ready)
    const fonts = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').length)
    if (!fonts) throw new Error(`${spec.id}: fonts did not load`)
    await page.pdf({ path: `public${pdfHref(spec.id)}`, format: 'Letter', preferCSSPageSize: false, tagged: true })
    await page.addStyleTag({ content: '.actions{display:none!important}.sheet{box-shadow:none!important;margin:0 auto!important}body{background:#fff!important}' })
    await page.locator('.sheet').screenshot({ path: `public${previewHref(spec.id)}` })
    record[spec.id] = fingerprint(spec)
  }))
  await browser.close()
  fs.writeFileSync(RECORD, JSON.stringify(Object.fromEntries(CHALLENGE_LIST.map((s) => [s.id, record[s.id]])), null, 2) + '\n')
  console.log('✅ Wrote 4 PDFs and 4 pictures')
}
