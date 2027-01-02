// Generates the four printable shot-challenge sheets as self-contained static
// HTML (QR embedded inline — no external requests, prints cleanly, and
// Save-as-PDF works offline). Run: node scripts/gen-trackers.mjs
// Uses the site's own fonts (Barlow Condensed + Barlow) and rink red and blue,
// with every mark dark enough to read on a black and white printer. Geometry (box count, shots/box, medal placement) comes
// from lib/challengeSpecs.js — the single source of truth shared with the
// in-app TrackerGrid — so the two can never drift apart.
import fs from 'node:fs'
import qrcode from 'qrcode-generator'
import { CHALLENGE_SPECS, CHALLENGE_ORDER, milestonesFor, boxCount, pdfHref, previewHref } from '../src/lib/challengeSpecs.js'

const RED = '#c8102e'
const BLUE = '#14499c'

function qrSvg(url) {
  const qr = qrcode(0, 'M')
  qr.addData(url)
  qr.make()
  return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })
}

// Every sheet is 5 rows whatever the level, so all four share one layout: Rookie is
// 5 rows of 4 boxes, the others 5 rows of 10. Medals sit on the same boxes as in the
// app (milestonesFor), so paper and phone always agree.
const ROWS = 5
function gridHtml(spec) {
  const cols = boxCount(spec) / ROWS
  const medals = milestonesFor(spec)
  let out = ''
  for (let n = 1; n <= cols * ROWS; n++) {
    const medal = medals.find((m) => m.box === n)
    const name = medal && (medal.at === spec.total ? 'Finish' : medal.name)
    out += `<div class="box${medal ? ' box--medal' : ''}">${medal ? `<span class="tag">★ ${name}</span>` : ''}<span class="num">${(n * spec.step).toLocaleString()}</span></div>`
  }
  return `<div class="grid${cols > 5 ? ' grid--dense' : ''}" style="grid-template-columns:repeat(${cols},1fr)">${out}</div>`
}

for (const spec of Object.values(CHALLENGE_SPECS)) {
  const sum = spec.weekPlan.reduce((a, b) => a + b, 0)
  if (sum !== spec.total || spec.weekPlan.length !== spec.weeks || spec.weekPlan.some((w) => w % spec.step)) {
    throw new Error(`${spec.id}: weekPlan must have ${spec.weeks} weeks of whole boxes adding up to ${spec.total}`)
  }
}
const weeksHtml = (spec) => spec.weekPlan.map((goal, i) => `<div><span>Week ${i + 1}</span><span class="of">of ${goal.toLocaleString()}</span></div>`).join('')

// A net with a puck on the way in. Line art, so it costs almost no ink.
const NET = `<svg class="net" viewBox="0 0 190 120" aria-hidden="true">
  <defs><pattern id="mesh" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H10M0 0V10" stroke="#8a93a0" stroke-width="1.1" fill="none"/></pattern></defs>
  <path d="M34 108V18q0-6 6-6h128q6 0 6 6v90z" fill="url(#mesh)"/>
  <path d="M31 110V18q0-9 9-9h128q9 0 9 9v92" fill="none" stroke="${RED}" stroke-width="7" stroke-linecap="round"/>
  <path d="M4 112H188" stroke="${BLUE}" stroke-width="3" stroke-linecap="round"/>
  <path d="M6 88L62 62M10 100L66 74" stroke="#111" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="14 7"/>
  <g transform="rotate(-24 92 54)"><path d="M72 50v10c0 5 9 9 20 9s20-4 20-9V50z" fill="#111"/><ellipse cx="92" cy="50" rx="20" ry="9" fill="#fff" stroke="#111" stroke-width="3"/></g>
</svg>`

function page(spec) {
  const total = spec.total
  const totalStr = total.toLocaleString()
  const step = spec.step
  const level = CHALLENGE_ORDER.indexOf(spec.id) + 1
  // Opens the counter, which works without signing in. Sheets printed before
  // January 2027 open /start instead, so that page must keep handling these too.
  const trackerUrl = `hockeyshotchallenge.com/hockey-shot-counter/?challenge=${spec.id}&src=print${spec.id}`
  const qr = qrSvg(`https://${trackerUrl}`)
  const canonicalUrl = `https://hockeyshotchallenge.com/printables/${spec.id}/`
  const description = `Free printable ${totalStr}-shot hockey ${spec.label} challenge tracker. Print the sheet, color a box every ${step} shots, and scan the QR code to keep counting on your phone. Fits one page.`

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${totalStr} Shot Hockey Challenge: Free Printable Tracker Sheet</title>
<meta name="description" content="${description}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${canonicalUrl}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Hockey Shot Challenge">
<meta property="og:title" content="${spec.label} ${totalStr} Shot Challenge — Free Printable Hockey Shot Tracker">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonicalUrl}">
<meta property="og:image" content="https://hockeyshotchallenge.com${previewHref(spec.id)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${spec.label} ${totalStr} Shot Challenge — Free Printable Hockey Shot Tracker">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="https://hockeyshotchallenge.com${previewHref(spec.id)}">
<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'WebPage', name: `${spec.label} ${totalStr} Shot Challenge — Printable Tracker`,
  description, url: canonicalUrl, isPartOf: { '@type': 'WebSite', name: 'Hockey Shot Challenge', url: 'https://hockeyshotchallenge.com/' },
})}</script>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600;700&display=swap">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Barlow', Arial, sans-serif; background: #e9edf2; color: #111; line-height: 1.3; }

  .actions { position: sticky; top: 0; z-index: 2; background: #0a0e1a; padding: 12px 16px; display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
  .btn { font: 700 16px 'Barlow', Arial, sans-serif; min-height: 48px; padding: 0 20px; border-radius: 10px; border: 2px solid #55688c; background: transparent; color: #fff; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }
  .btn--print { background: #1f66e5; border-color: #1f66e5; }
  .btn:focus-visible { outline: 3px solid #a8d4f5; outline-offset: 2px; }

  /* The sheet is one letter page on screen too, so what you see is what prints. */
  .sheet { width: 7.7in; max-width: 100%; height: 10.1in; margin: 24px auto; background: #fff; box-sizing: content-box; padding: .4in; display: flex; flex-direction: column; gap: .15in; box-shadow: 0 6px 24px rgba(10,14,26,.16); }

  .banner { display: flex; align-items: flex-end; justify-content: space-between; gap: .2in; }
  .banner h1 { font-family: 'Barlow Condensed', Impact, sans-serif; font-weight: 800; font-size: 1.28in; line-height: .78; letter-spacing: -.02em; padding-top: .04in; }
  .banner h1 .sub { display: block; font-size: .38in; line-height: 1; letter-spacing: 0; margin-top: .17in; color: ${RED}; }
  .banner-sub { font-size: 12.5pt; margin-top: .05in; max-width: 4.9in; }
  .side { flex: none; text-align: center; }
  .net { display: block; width: 1.95in; height: auto; }
  .level { font-family: 'Barlow Condensed', Impact, sans-serif; font-weight: 700; font-size: 14pt; margin-top: .03in; white-space: nowrap; }

  .who { display: grid; grid-template-columns: 2.2fr .8fr 1.8fr 1.2fr; gap: .2in; }
  .who div { border-bottom: 1.5px solid #111; height: .36in; font-size: 9.5pt; font-weight: 600; }

  .grid { flex: 1; min-height: 0; display: grid; grid-template-rows: repeat(5, 1fr); gap: .07in; padding: .13in; border: 3px solid ${BLUE}; border-radius: .34in; }
  .box { position: relative; min-width: 0; border: 1.5px solid #111; border-radius: .09in; display: flex; align-items: center; justify-content: center; background: #fff; }
  .grid > :nth-child(1) { border-top-left-radius: .22in; }
  .grid > :last-child { border-bottom-right-radius: .22in; }
  .num { font-family: 'Barlow Condensed', Impact, sans-serif; font-weight: 600; font-size: 30pt; color: #767e8a; }
  .grid--dense .num { font-size: 15pt; }
  .box--medal { border: 3px solid ${RED}; }
  .box--medal .num { color: #111; font-weight: 800; }
  .tag { position: absolute; top: .05in; left: 0; right: 0; text-align: center; font-weight: 700; font-size: 11pt; color: ${RED}; white-space: nowrap; }
  .grid--dense .tag { font-size: 7.5pt; top: .07in; }

  .types { font-size: 11pt; }
  .types b { font-weight: 700; }
  .weeks { display: flex; gap: .08in; align-items: stretch; }
  .weeks p { flex: none; width: 1.35in; font-size: 10.5pt; }
  .weeks p b { display: block; }
  .weeks div { display: flex; flex-direction: column; justify-content: space-between; flex: 1; height: .58in; border: 1.25px solid #111; border-radius: .07in; padding: .03in .06in; font-size: 8.5pt; font-weight: 600; }

  .weeks .of { text-align: right; font-weight: 500; }

  .foot { display: flex; align-items: center; gap: .18in; border-top: 3px solid ${BLUE}; padding-top: .13in; }
  .qrbox { width: .98in; height: .98in; flex: none; }
  .qrbox svg { width: 100%; height: 100%; display: block; }
  .qrtxt { flex: 1; min-width: 0; }
  .qrtxt h3 { font-family: 'Barlow Condensed', Impact, sans-serif; font-weight: 700; font-size: 17pt; line-height: 1.05; }
  .qrtxt p { font-size: 10pt; margin-top: .03in; }
  .qrtxt .footbar { font-weight: 700; }
  .qrtxt a { color: inherit; text-decoration: none; }
  .signoff { flex: none; width: 2.75in; }
  .signoff b { font-family: 'Barlow Condensed', Impact, sans-serif; font-weight: 700; font-size: 17pt; line-height: 1; }
  .signoff div { border-bottom: 1.5px solid #111; height: .33in; font-size: 9pt; font-weight: 600; display: flex; align-items: flex-end; padding-bottom: 2px; }

  /* Phones: show the real page, scaled to fit, instead of a squashed copy. */
  @media screen and (max-width: 850px) {
    .sheet { zoom: var(--fit, .45); max-width: none; margin: 24px auto; }
    .btn { flex: 1; padding: 0 12px; font-size: 15px; white-space: nowrap; }
    .btn--print { flex: 1 0 100%; }
  }

  /* No fixed paper size, so it fits US Letter and A4. */
  @page { size: portrait; margin: .4in; }
  @media print {
    body { background: #fff; }
    .actions { display: none; }
    .sheet { zoom: 1; width: 100%; max-width: 100%; margin: 0; padding: 0 .04in; box-sizing: border-box; box-shadow: none; break-inside: avoid; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
  <div class="actions">
    <button class="btn btn--print" type="button" onclick="window.print()">Print this sheet</button>
    <a class="btn" id="sheet-pdf" href="${pdfHref(spec.id)}" target="_blank" rel="noopener">Open PDF</a>
    <button class="btn" id="share-sheet" type="button">Share</button>
    <a class="btn" id="count-online" href="/hockey-shot-counter/?challenge=${spec.id}&amp;src=sheet">Count online</a>
  </div>

  <main class="sheet">
    <div class="banner">
      <div>
        <h1>${totalStr} <span class="sub">Shot Hockey Challenge</span></h1>
        <p class="banner-sub">Color in one box for every ${step} shots. Fill them all to finish.</p>
      </div>
      <div class="side">${NET}<div class="level">${spec.label}, level ${level} of 4</div></div>
    </div>

    <div class="who"><div>Name</div><div>Number</div><div>Team</div><div>Start date</div></div>

    ${gridHtml(spec)}

    <p class="types"><b>Mix your shots:</b> wrist, snap, slap and backhand. Aim for about ${spec.perDay} shots a day.</p>

    <div class="weeks"><p><b>Shots each week</b>Write your total</p>${weeksHtml(spec)}</div>

    <div class="foot">
      <div class="qrbox">${qr}</div>
      <div class="qrtxt">
        <h3>Scan to count on your phone</h3>
        <p>Free. No app and no sign-up to start.</p>
        <p class="footbar"><a href="https://${trackerUrl.replace(/&/g, '&amp;')}">HockeyShotChallenge.com</a></p>
      </div>
      <div class="signoff"><b>I finished!</b><div>Date</div><div>Coach or parent</div></div>
    </div>
  </main>
  <script>
    // Fit the page to narrow screens.
    (function () {
      function fit() { document.documentElement.style.setProperty('--fit', Math.min(1, (document.documentElement.clientWidth - 20) / 816).toFixed(4)); }
      fit(); window.addEventListener('resize', fit);
    })();
  </script>
  <script>
    // Auto-print only when explicitly asked (?print=1), which is what the app's
    // own "get the printable" links pass. These pages are in the sitemap, so a
    // visitor arriving from search must get a readable page — not an immediate
    // print dialog.
    // Wait for the fonts first (3 seconds at most), or the sheet prints in a fallback font.
    if (new URLSearchParams(location.search).get('print') === '1') window.addEventListener('load', function () {
      var ready = document.fonts ? document.fonts.ready : Promise.resolve();
      Promise.race([ready, new Promise(function (r) { setTimeout(r, 3000); })]).then(function () { window.print(); });
    });
  </script>
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-6NMNS8TQFK"></script>
  <script>
    // Analytics: GA4 + PostHog (public ingest key; sent by beacon so no SDK is
    // needed). tracker_sheet_viewed on load, tracker_printed on every print
    // (button, Ctrl/Cmd+P, or ?print=1). src comes from ?src= on the inbound
    // link (landing/footer/blog/clubpage); club from /clubs/<slug>/ URLs.
    (function () {
      window.dataLayer = window.dataLayer || [];
      function gtag() { dataLayer.push(arguments); }
      gtag('js', new Date());
      gtag('config', 'G-6NMNS8TQFK', { anonymize_ip: true, allow_google_signals: false, allow_ad_personalization_signals: false });
      var q = new URLSearchParams(location.search);
      var m = location.pathname.match(/^\\/clubs\\/([^/]+)\\//);
      var props = { challenge_id: '${spec.id}', club: m ? m[1] : null, src: q.get('src') || 'direct' };
      var did;
      try { did = localStorage.getItem('sheet_did') || (Math.random().toString(36).slice(2) + Date.now().toString(36)); localStorage.setItem('sheet_did', did); } catch (e) { did = 'anon'; }
      function track(name) {
        try { gtag('event', name, props); } catch (e) {}
        try {
          var body = JSON.stringify({ api_key: 'phc_zSRXrRyFXThYjywd3zTY4V9mHYvfH5SVG7FnrZvW3FqP', event: name, distinct_id: did, properties: Object.assign({ $process_person_profile: false }, props) });
          navigator.sendBeacon('https://us.i.posthog.com/capture/', new Blob([body], { type: 'text/plain' }));
        } catch (e) {}
      }
      track('tracker_sheet_viewed');
      window.addEventListener('beforeprint', function () { track('tracker_printed'); });
      var online = document.getElementById('count-online');
      if (online) online.addEventListener('click', function () { track('track_live_clicked'); });
      var pdf = document.getElementById('sheet-pdf');
      if (pdf) pdf.addEventListener('click', function () { track('sheet_pdf_opened'); });
      // Share: native share sheet on phones, copy-link elsewhere. The link is
      // this exact page (so a club-branded sheet keeps its club name), with
      // src=share so we can see how much traffic sharing brings back.
      var shareBtn = document.getElementById('share-sheet');
      if (shareBtn) shareBtn.addEventListener('click', function () {
        var url = location.origin + location.pathname + '?src=share';
        var label = shareBtn.textContent;
        track('tracker_shared');
        function done(msg) { shareBtn.textContent = msg; setTimeout(function () { shareBtn.textContent = label; }, 2200); }
        function copy() {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () { done('Link copied'); }, function () { window.prompt('Copy this link:', url); });
          } else { window.prompt('Copy this link:', url); }
        }
        if (navigator.share) {
          navigator.share({ title: document.title, text: 'Free printable hockey shot tracker. Print it and color a box every practice, or track it online.', url: url }).catch(function (e) { if (e && e.name !== 'AbortError') copy(); });
        } else { copy(); }
      });
    })();
  </script>
</body>
</html>
`
}

for (const id of CHALLENGE_ORDER) {
  const spec = CHALLENGE_SPECS[id]
  // Served at /printables/<id>/ (directory index). NOT /<id>-tracker.html:
  // Pages redirects *.html -> /<id>-tracker, and _redirects 301s that to the
  // challenge landing page, so the sheet was unreachable.
  fs.mkdirSync(`public/printables/${id}`, { recursive: true })
  fs.writeFileSync(`public/printables/${id}/index.html`, page(spec))
}
console.log(`✅ Wrote ${CHALLENGE_ORDER.map((id) => `public/printables/${id}/index.html`).join(', ')}`)
