// Soft-404 guard.
//
// public/_redirects ends with `/* /index.html 200` so the React router can own
// client-side routes. The side effect: every made-up URL (/asdf, /blog/nope)
// also returns 200 + the app shell, which search engines file as a "soft 404".
//
// Here, any HTML navigation to a path that is NOT a real route/page is answered
// with status 404 (same body, so visitors still land in the app, whose catch-all
// route sends them home). Real routes are listed below — KEEP IN SYNC with the
// <Route> list in src/App.jsx and the static dirs in public/.
// scripts/check-routes.mjs fails the build if a route or sitemap URL is missing.
// Dynamic areas (/clubs/*, /join/*, /card/*, /printables/*, /api/*) pass through.

export const KNOWN_PATHS = new Set([
  '/', '/for-clubs', '/clubs', '/start', '/find-club', '/rankings', '/auth',
  '/coach', '/coach/start', '/coach/dashboard', '/coach/challenge', '/association',
  '/home', '/videos', '/card', '/rank', '/teams', '/more', '/account', '/notifications',
  '/parent-dashboard', '/add-player', '/privacy', '/about', '/player', '/blog',
  '/blog/7-off-ice-drills', '/blog/5-week-progression', '/blog/hockey-iq-vs-skill',
  '/blog/burnout-prevention', '/blog/80-20-finishers', '/blog/rookie-challenge',
  '/blog/pro-challenge', '/blog/elite-challenge', '/blog/hall-of-famer-challenge',
  '/blog/getting-started', '/blog/how-squad-battles-work', '/blog/off-ice-drills',
  '/blog/building-practice-routine', '/blog/parents-guide-youth-hockey',
  '/hockey-shot-counter', '/challenges', '/challenges/custom', '/printable-hockey-shot-tracker',
  '/1000-shot-rookie-challenge', '/2500-shot-pro-challenge',
  '/5000-shot-elite-challenge', '/10000-shot-hall-of-famer-challenge',
  '/association-partnership', '/province-wide-challenge',
  // static pages shipped from public/
  '/10000-shots-app-alternative', '/how-many-shots-per-day',
  // old tracker short URLs — 301ed by _redirects before this runs, listed for safety
  '/1k-tracker', '/2_5k-tracker', '/5k-tracker', '/10k-tracker',
])

const DYNAMIC_PREFIXES = ['/clubs/', '/join/', '/card/', '/printables/', '/api/', '/challenges/']

export function isKnownPath(pathname) {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  if (KNOWN_PATHS.has(p)) return true
  return DYNAMIC_PREFIXES.some((prefix) => p.startsWith(prefix))
}

export async function onRequest(context) {
  const { request, next } = context
  const url = new URL(request.url)
  const response = await next()

  // Only police page navigations. Anything with a file extension (assets,
  // sitemap.xml, robots.txt, the IndexNow key file) is left alone.
  const last = url.pathname.split('/').pop()
  if ((request.method !== 'GET' && request.method !== 'HEAD') || last.includes('.')) return response
  if (response.status !== 200) return response
  if (!(response.headers.get('content-type') || '').includes('text/html')) return response
  if (isKnownPath(url.pathname)) return response

  return new Response(response.body, {
    status: 404,
    statusText: 'Not Found',
    headers: response.headers,
  })
}
