import posthog from 'posthog-js'

// The one place events are sent from. gtag (GA4) is loaded in index.html and
// PostHog is set up in App.jsx.
//
// Players here are often children, so never pass names, emails, usernames or
// typed text. Ids, counts and page names only.
export function track(name, params = {}) {
  if (typeof window === 'undefined') return
  const clean = {}
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') clean[k] = v
  }
  if (typeof window.gtag === 'function') window.gtag('event', name, clean)
  if (posthog.__loaded) posthog.capture(name, clean)
}

// Pages whose buttons and links have fixed text that we wrote. Every click on
// them is counted. Signed-in screens, player cards, rankings and club pages are
// left out because their buttons can contain a player's name.
const CLICK_PAGES = new Set([
  '/', '/start', '/hockey-shot-counter', '/challenges', '/player', '/coach', '/for-clubs',
  '/about', '/blog', '/printable-hockey-shot-tracker', '/association-partnership',
  '/province-wide-challenge', '/1000-shot-rookie-challenge', '/2500-shot-pro-challenge',
  '/5000-shot-elite-challenge', '/10000-shot-hall-of-famer-challenge',
])

export function installClickTracking() {
  const onClick = (e) => {
    const page = window.location.pathname.replace(/\/+$/, '') || '/'
    if (!CLICK_PAGES.has(page) && !page.startsWith('/blog/')) return
    const el = e.target.closest?.('a, button')
    // data-no-track: controls that already send a better event of their own
    if (!el || el.closest('[data-no-track]')) return
    track('button_click', {
      button_text: (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60),
      button_url: el.getAttribute('href'),
      page,
    })
  }
  document.addEventListener('click', onClick, true)
  return () => document.removeEventListener('click', onClick, true)
}
