// Cloudflare Pages Function for /clubs/:slug/:challenge-tracker
//
// A club-branded printable sheet, generated at request time from the same
// static tracker HTML gen-trackers.mjs already builds — no per-club files,
// so this scales to all ~3,000 clubs (and any added later) with zero build
// step. Same edge-templating trick as functions/clubs/[slug].js: fetch the
// built asset, rewrite it with HTMLRewriter before it leaves the edge.
//
// The QR code is regenerated (not just relinked) so a scan carries the club
// slug (?club=<slug>). The counter doesn't use it yet: players pick their club
// from the dashboard after signing in.
import qrcode from 'qrcode-generator'

const SITE = 'https://hockeyshotchallenge.com'

const CHALLENGE_META = {
  '1k': { label: 'Rookie', total: 1000, step: 50 },
  '2_5k': { label: 'Pro', total: 2500, step: 50 },
  '5k': { label: 'Elite', total: 5000, step: 100 },
  '10k': { label: 'Hall of Famer', total: 10000, step: 200 },
}

// Same heuristic as functions/clubs/[slug].js — keep the two in sync, this is
// the only place a club's display name comes from for either page.
function titleFromSlug(slug) {
  const tokens = slug.split('-').filter(Boolean)
  if (tokens.length === 0) return 'Hockey Club'

  const last = tokens[tokens.length - 1]
  const looksLikeCode = /^[a-z0-9]{2,5}$/.test(last) && tokens.length > 1

  const nameTokens = looksLikeCode ? tokens.slice(0, -1) : tokens
  const name = nameTokens
    .map((t) => t.charAt(0).toUpperCase() + t.slice(1))
    .join(' ')

  return looksLikeCode ? `${name} (${last.toUpperCase()})` : name
}

function qrSvg(url) {
  const qr = qrcode(0, 'M')
  qr.addData(url)
  qr.make()
  return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })
}

class TextRewriter {
  constructor(value) { this.value = value }
  element(el) { el.setInnerContent(this.value) }
}

class HtmlRewriterEl {
  constructor(value) { this.value = value }
  element(el) { el.setInnerContent(this.value, { html: true }) }
}

class SetAttr {
  constructor(attr, value) { this.attr = attr; this.value = value }
  element(el) { el.setAttribute(this.attr, this.value) }
}

export async function onRequest(context) {
  const { request, params, env } = context
  const { slug, challenge } = params
  const meta = CHALLENGE_META[challenge]
  if (!meta) return new Response('Not found', { status: 404 })

  const response = await env.ASSETS.fetch(new URL(`/printables/${challenge}/`, request.url))
  const contentType = response.headers.get('content-type') || ''
  if (!response.ok || !contentType.includes('text/html')) return response

  const clubName = titleFromSlug(slug)
  const totalStr = meta.total.toLocaleString()
  const canonical = `${SITE}/clubs/${slug}/${challenge}-tracker`
  const title = `${clubName} — ${totalStr} Shot Challenge Printable Tracker`
  const description = `Free printable ${totalStr}-shot (${meta.label}) tracker for ${clubName} players. Print it, color a box every practice, or scan the QR code to keep counting on your phone.`
  const trackerUrl = `hockeyshotchallenge.com/hockey-shot-counter/?challenge=${challenge}&club=${slug}&src=clubprint`
  const qr = qrSvg(`https://${trackerUrl}`)

  // The static sheet already carries description / canonical / OG / Twitter
  // tags (scripts/gen-trackers.mjs); override them in place so there is exactly
  // one of each, self-canonical to this club's URL.
  const ogTitle = `${clubName} — ${totalStr} Shot Challenge Printable Tracker`
  const rewritten = new HTMLRewriter()
    // ~3,000 clubs x 4 sheets differing only by club name = near-duplicate pages.
    // Keep them usable but out of the index; /printables/<id>/ stays indexable.
    .on('meta[name="robots"]', new SetAttr('content', 'noindex, follow'))
    .on('meta[name="description"]', new SetAttr('content', description))
    .on('link[rel="canonical"]', new SetAttr('href', canonical))
    .on('meta[property="og:title"]', new SetAttr('content', ogTitle))
    .on('meta[property="og:description"]', new SetAttr('content', description))
    .on('meta[property="og:url"]', new SetAttr('content', canonical))
    .on('meta[name="twitter:title"]', new SetAttr('content', ogTitle))
    .on('meta[name="twitter:description"]', new SetAttr('content', description))
    .on('title', new TextRewriter(title))
    .on('.banner-sub', new TextRewriter(
      `Color in one box for every ${meta.step} shots. Printed for ${clubName}.`
    ))
    .on('.qrbox', new HtmlRewriterEl(qr))
    .on('.footbar a', new SetAttr('href', `https://${trackerUrl}`))
    // The PDF has no club name on it, so don't offer it on a club's sheet.
    .on('#sheet-pdf', { element(el) { el.remove() } })
    .transform(response)
  const out = new Response(rewritten.body, rewritten)
  out.headers.set('X-Robots-Tag', 'noindex, follow')
  return out
}
