// Generates the four printable shot-challenge sheets as self-contained static
// HTML (QR embedded inline — no external requests, prints cleanly, and
// Save-as-PDF works offline). Run: node scripts/gen-trackers.mjs
// Visual language matches the "Organic" design handoff (cream/terracotta/sage,
// Caprasimo + Figtree) so the printed sheet and the in-app dashboard read as
// the same product. Geometry (box count, shots/box, medal placement) comes
// from lib/challengeSpecs.js — the single source of truth shared with the
// in-app TrackerGrid — so the two can never drift apart.
import fs from 'node:fs'
import qrcode from 'qrcode-generator'
import { CHALLENGE_SPECS, CHALLENGE_ORDER, milestonesFor, boxCount } from '../src/lib/challengeSpecs.js'

const TOK = {
  bg: '#ffffff', surface: '#ffffff', text: '#000000', divider: '#000000',
  accent: '#000000', accent2: '#000000',
  accent2100: '#f8f8f8', accent2400: '#000000',
  neutral500: '#000000',
  headingFont: "'Caprasimo', Georgia, serif", bodyFont: "'Figtree', system-ui, sans-serif",
}

function qrSvg(url) {
  const qr = qrcode(0, 'M')
  qr.addData(url)
  qr.make()
  return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })
}

// Every tracker sheet is exactly 5 rows regardless of tier, so the printed
// page height never changes — Rookie's 20 boxes just run 5 rows x 4 cols
// instead of 5 x 10. The last column of every row is the milestone "checkpoint",
// with thicker border and star marker for visual emphasis on print.
function gridRowsHtml(spec) {
  const total = boxCount(spec)
  const rowCount = 5
  const cols = total / rowCount
  let out = ''
  for (let r = 0; r < rowCount; r++) {
    const target = Math.round((spec.total * (r + 1)) / rowCount)
    let cells = ''
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c
      const value = (idx + 1) * spec.step
      const isCheckpoint = c === cols - 1
      const boxClass = (isCheckpoint ? 'box box--milestone' : 'box') + (cols > 5 ? ' box--dense' : '')
      cells += `<div class="${boxClass}">
        <span class="box-val">${value.toLocaleString()}</span>
        ${isCheckpoint ? '<span class="box-star">★</span>' : ''}
      </div>`
    }
    out += `<div class="grid-row"><div class="row-target">${target.toLocaleString()}</div><div class="row-boxes" style="grid-template-columns:repeat(${cols},1fr);">${cells}</div></div>`
  }
  return out
}

function page(spec) {
  const total = spec.total
  const totalStr = total.toLocaleString()
  const step = spec.step
  const level = CHALLENGE_ORDER.indexOf(spec.id) + 1
  const trackerUrl = `hockeyshotchallenge.com/start?challenge=${spec.id}&src=print${spec.id}`
  const qr = qrSvg(`https://${trackerUrl}`)
  const canonicalUrl = `https://hockeyshotchallenge.com/printables/${spec.id}/`
  const description = `Free printable ${totalStr}-shot hockey ${spec.label} challenge tracker. Print the sheet, color a box every ${step >= 1000 ? `${Math.round(step / 100) / 10}k` : step} shots, and scan the QR code to track online.`
  const unitLabel = step >= 1000 ? `${Math.round(step / 100) / 10}k` : `${step}`

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${spec.label} — ${totalStr} Shot Challenge — Printable Tracker</title>
<meta name="description" content="${description}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${canonicalUrl}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Hockey Shot Challenge">
<meta property="og:title" content="${spec.label} ${totalStr} Shot Challenge — Free Printable Hockey Shot Tracker">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonicalUrl}">
<meta property="og:image" content="https://hockeyshotchallenge.com/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${spec.label} ${totalStr} Shot Challenge — Free Printable Hockey Shot Tracker">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="https://hockeyshotchallenge.com/og-image.png">
<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'WebPage', name: `${spec.label} ${totalStr} Shot Challenge — Printable Tracker`,
  description, url: canonicalUrl, isPartOf: { '@type': 'WebSite', name: 'Hockey Shot Challenge', url: 'https://hockeyshotchallenge.com/' },
})}</script>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Caprasimo:wght@400&family=Figtree:wght@400;600;700&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: ${TOK.bodyFont}; background: #f5f5f5; color: ${TOK.text}; padding: 16px; }
  h1 { font-family: ${TOK.headingFont}; font-weight: 400; }
  .sheet { max-width: 780px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden;
    box-shadow: 0 4px 12px rgba(0,0,0,0.08); padding: 0.42in; }

  .banner { background: #ffffff; color: ${TOK.text}; border: 2px solid #000000; border-radius: 12px; padding: 20px 22px;
    display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
  .banner-kicker { font-family: ${TOK.headingFont}; font-weight: 400; font-size: 14px; letter-spacing: 0.03em; color: #000000; }
  .banner h1 { font-size: 34px; line-height: 1; margin: 6px 0; }
  .banner h1 .sub { font-size: 17px; font-weight: 400; font-family: ${TOK.bodyFont}; }
  .banner-sub { font-size: 12.5px; opacity: .85; max-width: 4.4in; }
  .badge { text-align: center; flex: none; background: #f0f0f0; color: #000000;
    border: 1.5px solid #000000; border-radius: 8px; padding: 12px 16px; white-space: nowrap; }
  .badge-name { font-family: ${TOK.headingFont}; font-weight: 400; font-size: 14px; }
  .badge-level { font-size: 10px; opacity: .85; }

  .who { display: flex; gap: 0.4in; margin-bottom: 14px; }
  .who .fld { flex: 1; }
  .who label { display: block; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; opacity: .55; margin-bottom: 6px; }
  .who .line { border-bottom: 1.5px solid ${TOK.divider}; height: 4px; }

  .how { font-size: 12px; opacity: .75; margin-bottom: 14px; }

  .grid { display: flex; flex-direction: column; gap: 0.14in; margin-bottom: 16px; }
  .grid-row { display: flex; align-items: center; gap: 0.14in; }
  .row-target { width: 0.55in; font-size: 11px; text-align: right; opacity: .7; flex: none; }
  .row-boxes { display: grid; gap: 0.12in; flex: 1; }
  .box { position: relative; height: 0.7in; min-width: 0; border-radius: 8px; border: 1.5px solid ${TOK.divider}; display: flex; overflow: hidden; }
  .box--milestone { border-width: 2.5px !important; }
  .box-val { position: absolute; bottom: 3px; right: 5px; font-size: 10px; font-weight: 600; color: ${TOK.text}; }
  .box--dense .box-val { font-size: 8.5px; right: 4px; bottom: 4px; letter-spacing: -0.02em; }
  .box--dense.box--milestone .box-val { right: 5px; bottom: 5px; }
  .box-star { position: absolute; top: 2px; left: 3px; font-size: 12px; color: ${TOK.text}; }

  .types { display: flex; align-items: center; gap: 0.12in; flex-wrap: wrap; font-size: 11.5px; margin-bottom: 20px; }
  .types .lbl { opacity: .65; }
  .pill { border: 1.5px solid ${TOK.divider}; border-radius: 999px; padding: 4px 12px; }

  .signoff { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.3in; margin-bottom: 20px; }
  .signoff-fld { }
  .signoff-label { display: block; font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; opacity: .55; margin-bottom: 8px; }
  .signoff-line { border-bottom: 1px solid ${TOK.divider}; height: 0.2in; }

  .qrband { display: flex; align-items: center; gap: 20px; background: #ffffff; color: #000000;
    border: 1.5px solid #000000; border-radius: 12px; padding: 18px 22px; margin-bottom: 12px; }
  .qrbox { width: 0.95in; height: 0.95in; flex: none; background: #ffffff; border: 1px solid #000000; border-radius: 8px; padding: 6px; }
  .qrbox svg { width: 100%; height: 100%; display: block; }
  .qrtxt h3 { font-family: ${TOK.bodyFont}; font-weight: 700; font-size: 13px; margin-bottom: 6px; color: #000000; }
  .benefits { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 0.2in; font-size: 10px; opacity: 1; margin-bottom: 6px; color: #000000; }
  .qrtxt .brand { font-family: ${TOK.headingFont}; font-weight: 600; font-size: 16px; color: #000000; }
  .qrtxt .path { font-size: 9px; opacity: 0.8; color: #000000; }

  .footbar { text-align: center; background: #f5f5f5; color: #000000; border: 1px solid #cccccc; border-radius: 8px;
    padding: 12px 0; font-size: 11px; font-weight: 600; }

  .actions { max-width: 780px; margin: 14px auto 30px; display: flex; gap: 10px;
    justify-content: center; flex-wrap: wrap; }
  .btn { font-family: ${TOK.bodyFont}; font-weight: 600; font-size: 14px; border-radius: 8px;
    padding: 12px 22px; cursor: pointer; text-decoration: none; display: inline-block; border: 1.5px solid #000000; }
  .btn--print { background: #000000; color: #ffffff; }
  .btn--live { background: #ffffff; color: #000000; border: 1.5px solid #000000; }
  .btn--share { background: #ffffff; color: #000000; border: 1.5px solid #000000; cursor: pointer; }

  /* Phones / narrow windows: tighten everything so 10-column sheets (10k)
     keep readable, unclipped box numbers instead of tall slivers. */
  @media (max-width: 640px) {
    body { padding: 8px; }
    .sheet { padding: 14px; border-radius: 14px; }
    .banner { flex-wrap: wrap; padding: 14px; }
    .banner h1 { font-size: 28px; }
    .who { gap: 12px; }
    .grid { gap: 8px; }
    .grid-row { gap: 6px; }
    .row-target { width: 30px; font-size: 9px; }
    .row-boxes { gap: 4px; }
    .box { height: 0.5in; border-radius: 5px; border-width: 1px; }
    .box--milestone { border-width: 2px !important; }
    .box-val { font-size: 7px; right: 2px; bottom: 2px; letter-spacing: -0.02em; }
    .box-star { font-size: 9px; top: 1px; left: 2px; }
    .signoff { gap: 12px; }
    .qrband { flex-wrap: wrap; padding: 14px; }
    .benefits { grid-template-columns: 1fr; }
  }

  @page { size: letter portrait; margin: 0.4in; }
  @media print {
    html, body { width: auto !important; height: auto !important; }
    .sheet { padding: 0 !important; break-inside: avoid; page-break-inside: avoid; }
    .grid-row, .qrband, .signoff, .banner { break-inside: avoid; page-break-inside: avoid; }
    .actions { display: none !important; }
    body { background: #ffffff !important; padding: 0 !important; }
    .sheet { box-shadow: none !important; border-radius: 0 !important; max-width: 100% !important; background: #ffffff !important; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    .box { border: 1.5px solid #000000 !important; border-color: #000000 !important; background: #ffffff !important; }
    .box--milestone { border-width: 2.5px !important; border-color: #000000 !important; }
    .box-val { color: #000000 !important; font-weight: 700 !important; }
    .box-star { color: #000000 !important; }
    .row-target { opacity: 1 !important; color: #000000 !important; font-weight: 600 !important; }
    .row-boxes { background: #ffffff !important; }
    .banner { background: #ffffff !important; color: #000000 !important; border: 1.5px solid #000000 !important; }
    .banner h1 { color: #000000 !important; }
    .banner-sub { opacity: 1 !important; color: #000000 !important; }
    .badge { background: #ffffff !important; color: #000000 !important; border: 1.5px solid #000000 !important; }
    .who { color: #000000 !important; }
    .who label { opacity: 1 !important; color: #000000 !important; }
    .who .line { border-color: #000000 !important; }
    .how { opacity: 1 !important; color: #000000 !important; }
    .pill { border-color: #000000 !important; color: #000000 !important; }
    .signoff { color: #000000 !important; }
    .signoff-label { opacity: 1 !important; color: #000000 !important; }
    .signoff-line { border-color: #000000 !important; }
    .types { color: #000000 !important; }
    .types .lbl { opacity: 1 !important; color: #000000 !important; }
    .qrband { background: #ffffff !important; border: 1.5px solid #000000 !important; color: #000000 !important; }
    .qrbox { background: #ffffff !important; border: 1px solid #000000 !important; }
    .qrtxt h3 { color: #000000 !important; }
    .benefits { color: #000000 !important; }
    .qrtxt .brand { color: #000000 !important; }
    .qrtxt .path { opacity: 1 !important; color: #000000 !important; }
    .footbar { background: #ffffff !important; color: #000000 !important; border: 1px solid #000000 !important; }
  }
</style>
</head>
<body>
  <div class="sheet">
    <div class="banner">
      <div>
        <div class="banner-kicker">HockeyShotChallenge<span style="opacity:.75">.com</span></div>
        <h1>${totalStr} <span class="sub">Shot Challenge</span></h1>
        <div class="banner-sub">Color a box every ${unitLabel} shots. Fill the whole sheet to become ${spec.label.match(/^[aeiou]/i) ? 'an' : 'a'} ${spec.label}.</div>
      </div>
      <div class="badge">
        <div class="badge-name">${spec.label}</div>
        <div class="badge-level">Level ${level} of 4</div>
      </div>
    </div>

    <div class="who">
      <div class="fld"><label>Name</label><div class="line"></div></div>
      <div class="fld"><label>Number</label><div class="line"></div></div>
      <div class="fld"><label>Team</label><div class="line"></div></div>
    </div>

    <div class="how">Every practice, count your shots. Each box = ${unitLabel} shots — watch the ${totalStr} fill up.</div>

    <div class="grid">${gridRowsHtml(spec)}</div>

    <div class="types">
      <span class="lbl">Mix in all four shot types:</span>
      <span class="pill">Wrist</span><span class="pill">Snap</span><span class="pill">Slap</span><span class="pill">Backhand</span>
    </div>

    <div class="signoff">
      <div class="signoff-fld">
        <span class="signoff-label">Coach/Parent Signature</span>
        <div class="signoff-line"></div>
      </div>
      <div class="signoff-fld">
        <span class="signoff-label">Date Completed</span>
        <div class="signoff-line"></div>
      </div>
      <div class="signoff-fld">
        <span class="signoff-label">Notes</span>
        <div class="signoff-line"></div>
      </div>
    </div>

    <div class="qrband">
      <div class="qrbox">${qr}</div>
      <div class="qrtxt">
        <h3>Scan, sign in with Google, and keep going online — free, no app to install</h3>
        <div class="benefits">
          <div>✓ Track every shot type</div><div>✓ Run multiple challenges</div>
          <div>✓ Keep your streak alive</div><div>✓ Team &amp; association leaderboards</div>
          <div>✓ Challenge other players</div><div>✓ Share your progress instantly</div>
        </div>
        <div class="brand">HockeyShotChallenge.com</div>
      </div>
    </div>

    <div class="footbar">HockeyShotChallenge.com — free printable shot tracker. Print it, stick it on the fridge, or track it live online.</div>
  </div>

  <div class="actions">
    <button class="btn btn--print" onclick="window.print()">Print this sheet</button>
    <button class="btn btn--share" id="share-sheet" type="button">Share this sheet</button>
    <a class="btn btn--live" href="https://${trackerUrl}">Track it live instead →</a>
  </div>
  <script>
    // Auto-print only when explicitly asked (?print=1), which is what the app's
    // own "get the printable" links pass. These pages are in the sitemap, so a
    // visitor arriving from search must get a readable page — not an immediate
    // print dialog.
    if (new URLSearchParams(location.search).get('print') === '1') window.print();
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
      gtag('config', 'G-6NMNS8TQFK', { anonymize_ip: true });
      var q = new URLSearchParams(location.search);
      var m = location.pathname.match(/^\\/clubs\\/([^/]+)\\//);
      var props = { challenge_id: '${spec.id}', club: m ? m[1] : null, src: q.get('src') || 'direct' };
      var did;
      try { did = localStorage.getItem('sheet_did') || (Math.random().toString(36).slice(2) + Date.now().toString(36)); localStorage.setItem('sheet_did', did); } catch (e) { did = 'anon'; }
      function track(name) {
        try { gtag('event', name, props); } catch (e) {}
        try {
          var body = JSON.stringify({ api_key: 'phc_0s8eEfCPEjJEIHZkRGNwXzNNZGI1OWUzYjUzZjE0MzgzMzJhMWQ1YzJjYmU4YWZhOQ', event: name, distinct_id: did, properties: Object.assign({ $process_person_profile: false }, props) });
          navigator.sendBeacon('https://us.i.posthog.com/capture/', new Blob([body], { type: 'text/plain' }));
        } catch (e) {}
      }
      track('tracker_sheet_viewed');
      window.addEventListener('beforeprint', function () { track('tracker_printed'); });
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
