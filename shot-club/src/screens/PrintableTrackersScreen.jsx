import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { setSEO, CANONICAL_URL } from '../lib/seo'
import SEOFooter from '../components/SEOFooter'
import { usePostHog } from '../hooks/usePostHog'
import { CHALLENGE_LIST, boxCount, weeklyPace, pdfHref, previewHref } from '../lib/challengeSpecs'

// Ages mirror the per-challenge FAQs (scripts/prerender.js) so the site never
// gives two different answers to "what age is this for".
const AGES = { '1k': 'U7-U11', '2_5k': 'U9-U13', '5k': 'U11-U15', '10k': 'U13-U18' }

export const PRINTABLE_FAQ = [
  { q: 'Is the printable hockey shot tracker free?', a: 'Yes. All four sheets are free to print, and the online tracker they link to is free too.' },
  { q: 'How do I print the tracker?', a: 'Open the sheet for your level and press Print this sheet, or open the PDF to save it or email it to your team. It fits on one page, US Letter or A4, and prints clearly in color or black and white.' },
  { q: 'Which printable tracker should my player start with?', a: 'Most first-timers start with the 1,000 shot Rookie sheet (built for U7-U11). Older or more experienced players can start higher: Pro for U9-U13, Elite for U11-U15, Hall of Famer for U13-U18.' },
  { q: 'Can I track online instead of on paper?', a: 'Yes. Every sheet has a QR code that opens that exact challenge online, where you can count by shot type without signing up. Sign in with Google to save your shots and keep a streak.' },
]

export default function PrintableTrackersScreen() {
  const nav = useNavigate()
  const { trackEvent } = usePostHog()

  useEffect(() => {
    setSEO({
      title: 'Free Printable Hockey Shot Tracker (4 PDF Sheets)',
      description: 'Free printable hockey shot trackers for the 1,000, 2,500, 5,000 and 10,000 shot challenges. Print a one-page sheet or save the PDF, or scan the QR code to track online.',
      url: `${CANONICAL_URL}/printable-hockey-shot-tracker`,
      type: 'article',
    })
  }, [])

  return (
    <div className="post-wrap">
      <nav className="post-nav">
        <button className="post-back" onClick={() => nav('/challenges')}>← All challenges</button>
        <button className="post-nav-cta" onClick={() => nav('/hockey-shot-counter/?src=printables')}>Track online →</button>
      </nav>

      <article className="post-article">
        <header className="post-header">
          <div className="post-eyebrow">FREE · PRINT AT HOME</div>
          <h1 className="post-title">Free Printable Hockey Shot Tracker</h1>
          <p className="post-subtitle">Four levels, one page each</p>
        </header>

        <div className="post-body">
          <p><strong>A printable hockey shot tracker is a one-page sheet where a player colors in a box every time they finish a set number of shots.</strong> Ours come in four levels, from 1,000 to 10,000 shots. They work for a puck challenge too: one puck is one shot. Pick a level, print it or save the PDF, and stick it on the fridge. Each sheet also has a QR code, so you can switch to the free online tracker at any point.</p>

          <h2>Pick your level</h2>
          <div className="pt-grid">
            {CHALLENGE_LIST.map((c) => (
              <div key={c.id} className="pt-card">
                <a className="pt-pic" href={`/printables/${c.id}/`}>
                  <img src={previewHref(c.id)} width="816" height="1047" loading="lazy" alt={`${c.total.toLocaleString()} shot hockey tracker sheet, one page to print`} />
                </a>
                <div className="pt-label">{c.label}</div>
                <div className="pt-total">{c.total.toLocaleString()} shots</div>
                <ul className="pt-facts">
                  <li>{boxCount(c)} boxes, one every {c.step} shots</li>
                  <li>{weeklyPace(c)} shots a week over {c.weeks} weeks</li>
                  <li>Built for {AGES[c.id]}</li>
                </ul>
                <a className="pt-btn" href={`/printables/${c.id}/`}>Open the {c.label} sheet</a>
                <a className="pt-btn pt-btn--pdf" href={pdfHref(c.id)} target="_blank" rel="noopener" onClick={() => trackEvent('sheet_pdf_opened', { challenge_id: c.id, src: 'printables' })}>{c.total.toLocaleString()} shot PDF</a>
                <a className="pt-link" href={c.landingPath}>About the {c.label} challenge</a>
              </div>
            ))}
          </div>

          <h2>What is on each sheet</h2>
          <ul>
            <li>Lines for name, number, team and start date.</li>
            <li>A grid of boxes to color in. Stars mark the bronze, silver, gold and finish boxes.</li>
            <li>A goal for each week, with space to write how many shots you took.</li>
            <li>The four shot types to mix in: wrist, snap, slap and backhand.</li>
            <li>A finish line with the date and a coach or parent signature.</li>
            <li>A QR code that opens the same challenge online.</li>
          </ul>

          <h2>How to use it</h2>
          <ol>
            <li>Print the sheet for your level (one page, US Letter or A4).</li>
            <li>After each practice, count your shots and color in a box for every full set.</li>
            <li>Mix all four shot types, and aim at a target, not just the net.</li>
            <li>When the last box is colored, get a coach or parent to sign it.</li>
          </ol>
          <p>New to this? Read the <a href="/blog/getting-started/">getting started guide</a>, or the <a href="/blog/parents-guide-youth-hockey/">parent's guide to youth hockey training</a> for what to work on at each age.</p>

          <h2>Printable tracker FAQ</h2>
          {PRINTABLE_FAQ.map((f) => (
            <div key={f.q}>
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </div>

        <SEOFooter />

        <div className="post-footer">
          <button className="post-foot-link" onClick={() => nav('/challenges')}>← All challenges</button>
          <button className="post-foot-cta" onClick={() => nav('/hockey-shot-counter/?src=printables')}>Start tracking free →</button>
        </div>
      </article>

      <style>{styles}</style>
    </div>
  )
}

const styles = `
.post-wrap { min-height: 100dvh; background: var(--bg); color: var(--text); font-family: var(--font-body); overflow-x: hidden; }
body:has(.post-wrap) { background: var(--bg) !important; }
.post-nav { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; max-width: 720px; margin: 0 auto; }
.post-back { color: #8899b4; font-size: 15px; background: transparent; cursor: pointer; }
.post-back:hover { color: white; }
.post-nav-cta { background: var(--accent); color: white; padding: 10px 18px; border-radius: 10px; font-family: var(--font-display); font-size: 14px; font-weight: 700; cursor: pointer; }
.post-article { max-width: 680px; margin: 0 auto; padding: 0 20px 60px; }
.post-header { padding: 40px 0 30px; }
.post-eyebrow { font-size: 12px; font-weight: 700; letter-spacing: 2px; color: #60a5fa; margin-bottom: 14px; }
.post-title { font-family: var(--font-display); font-size: clamp(28px, 6vw, 42px); font-weight: 800; color: white; line-height: 1.1; margin-bottom: 8px; letter-spacing: -0.3px; }
.post-subtitle { font-size: 18px; color: #a8b8d0; margin-bottom: 12px; }
.post-body { font-size: 16px; line-height: 1.7; color: #d0dce8; }
.post-body p { margin-bottom: 18px; }
.post-body h2 { font-family: var(--font-display); font-size: 24px; font-weight: 700; color: white; margin: 28px 0 16px; }
.post-body h3 { font-family: var(--font-display); font-size: 18px; font-weight: 700; color: #a8b8d0; margin: 20px 0 12px; }
.post-body strong { font-weight: 600; color: white; }
.post-body ul, .post-body ol { margin: 0 0 18px 22px; }
.post-body li { margin-bottom: 8px; }
.post-body a { color: #60a5fa; }
.pt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; margin-bottom: 24px; }
.pt-card { border: 1px solid #1a2035; border-radius: 14px; padding: 18px; background: rgba(255,255,255,0.02); }
.pt-label { font-size: 12px; font-weight: 700; letter-spacing: 1.5px; color: #60a5fa; text-transform: uppercase; }
.pt-total { font-family: var(--font-display); font-size: 24px; font-weight: 800; color: white; margin: 4px 0 10px; }
.pt-facts { list-style: none; margin: 0 0 14px !important; padding: 0; font-size: 14px; color: #a8b8d0; }
.pt-facts li { margin-bottom: 4px; }
.pt-btn { display: block; text-align: center; background: var(--accent); color: white !important; padding: 11px 14px; border-radius: 10px; font-weight: 700; font-size: 14px; text-decoration: none; margin-bottom: 10px; }
.pt-btn--pdf { background: transparent; box-shadow: inset 0 0 0 2px var(--accent); }
.pt-pic { display: block; margin-bottom: 14px; border-radius: 6px; overflow: hidden; background: white; }
.pt-pic img { display: block; width: 100%; height: auto; }
.pt-link { display: block; text-align: center; font-size: 13px; }
.post-footer { border-top: 1px solid #1a2035; padding: 24px 0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-top: 40px; }
.post-foot-link { color: #4a6080; font-size: 14px; background: transparent; cursor: pointer; }
.post-foot-link:hover { color: white; }
.post-foot-cta { background: var(--accent); color: white; padding: 12px 20px; border-radius: 10px; font-family: var(--font-display); font-size: 15px; font-weight: 700; cursor: pointer; }
`
