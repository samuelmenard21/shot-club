// Dynamic SEO meta tag management for the SPA

const CANONICAL_URL = 'https://hockeyshotchallenge.com'
const DEFAULT_TITLE = 'Hockey Shot Challenge — Track every shot. Climb the rankings.'
const DEFAULT_DESCRIPTION = 'Off-ice hockey practice tracking for kids ages 6-18. Log your shots, climb team and global leaderboards, earn ranks, and get better every day.'
const DEFAULT_IMAGE = `${CANONICAL_URL}/og-image.png`

function setMeta(attr, key, content) {
  let tag = document.querySelector(`meta[${attr}="${key}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, key)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function setLink(rel, href) {
  let link = document.querySelector(`link[rel="${rel}"]`)
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', rel)
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

// Prerendered pages are served (and declared canonical by scripts/prerender.js)
// WITH a trailing slash, but screens pass slashless URLs. Without this the
// client rewrites the canonical to the slashless form after load, and Google
// (which renders JS) reports canonical_mismatch on every prerendered page.
// Only paths that are really prerendered get the slash: /start, /coach/join,
// /j/<code>, /clubs/<slug>, /card/* etc. are served by the SPA and stay as-is.
// KEEP IN SYNC with PAGES in scripts/prerender.js.
const PRERENDERED = new Set([
  '/for-clubs', '/player', '/coach', '/challenges', '/association-partnership',
  '/province-wide-challenge', '/blog', '/about', '/clubs', '/find-club', '/privacy',
  '/printable-hockey-shot-tracker', '/hockey-shot-counter',
  '/1000-shot-rookie-challenge', '/2500-shot-pro-challenge',
  '/5000-shot-elite-challenge', '/10000-shot-hall-of-famer-challenge',
])

export function normalizeCanonical(u) {
  try {
    const x = new URL(u)
    const p = x.pathname
    if (!PRERENDERED.has(p) && !/^\/blog\/[^/]+$/.test(p)) return u
    return `${x.origin}${p}/${x.search}${x.hash}`
  } catch {
    return u
  }
}

export function setSEO({
  title,
  description,
  image,
  url,
  type = 'website',
  noindex = false,
} = {}) {
  // Don't say the name twice, or push a full-length title past what Google shows.
  const fullTitle = !title ? DEFAULT_TITLE
    : title.includes('Hockey Shot Challenge') || title.length > 45 ? title
    : `${title} · Hockey Shot Challenge`
  const fullDesc = description || DEFAULT_DESCRIPTION
  const fullImage = image || DEFAULT_IMAGE
  const fullUrl = normalizeCanonical(url || `${CANONICAL_URL}${typeof window !== 'undefined' ? window.location.pathname : ''}`)

  document.title = fullTitle

  setMeta('name', 'description', fullDesc)
  setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')

  // Open Graph
  setMeta('property', 'og:title', fullTitle)
  setMeta('property', 'og:description', fullDesc)
  setMeta('property', 'og:image', fullImage)
  setMeta('property', 'og:url', fullUrl)
  setMeta('property', 'og:type', type)
  setMeta('property', 'og:site_name', 'Hockey Shot Challenge')

  // Twitter
  setMeta('name', 'twitter:card', 'summary_large_image')
  setMeta('name', 'twitter:title', fullTitle)
  setMeta('name', 'twitter:description', fullDesc)
  setMeta('name', 'twitter:image', fullImage)

  // Canonical
  setLink('canonical', fullUrl)
}

// Accepts a single schema object or array of schema objects
export function addStructuredData(data) {
  document.querySelectorAll('script[data-seo-jsonld]').forEach(el => el.remove())
  const schemas = Array.isArray(data) ? data : [data]
  schemas.forEach((schema, i) => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.setAttribute('data-seo-jsonld', String(i))
    script.textContent = JSON.stringify(schema)
    document.head.appendChild(script)
  })
}

export { CANONICAL_URL, DEFAULT_TITLE, DEFAULT_DESCRIPTION }
