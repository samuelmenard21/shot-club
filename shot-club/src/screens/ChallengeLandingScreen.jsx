import { useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { setSEO, CANONICAL_URL } from '../lib/seo'
import { getSpec, weeklyPace, printableHref, pdfHref, previewHref, boxCount, counterHref, CHALLENGE_ORDER, CHALLENGE_SPECS } from '../lib/challengeSpecs'
import { usePostHog } from '../hooks/usePostHog'
import { useAuth } from '../hooks/useAuth'
import SEOFooter from '../components/SEOFooter'

// One template drives all four challenge pages. Copy differs per tier (below)
// so the pages don't read as duplicate content to Google, but layout, CSS,
// and the paper/digital CTAs are shared — and everything numeric (targets,
// pace, weeks) comes from lib/challengeSpecs, so a page can't quote a stat
// that disagrees with the printable or the dashboard.
//
// SEO metadata (title/description) lives in scripts/prerender.js, which also
// bakes in the Article/FAQPage/BreadcrumbList schema at build time — this
// component only needs to set the client-side <title> for direct client
// navigations (a visitor clicking from one challenge page to the next never
// does a full reload, so prerendered <head> tags don't update on their own).

const CONTENT = {
  '1k': {
    sub: 'The perfect starter goal. You can finish it in about three weeks, so a young player gets the "I did it" feeling fast.',
    about: `The 1,000 Shot Challenge is the on-ramp: a goal small enough to finish in about three
      weeks, big enough to actually build a habit. It's the one we'd recommend to a 7-to-11-year-old
      taking their first real run at off-ice training, or anyone who's tried a bigger challenge before
      and never finished it. Every shot type counts — wrist, snap, slap, backhand.`,
    ageNote: "Built for U7–U11, or any first-timer. Once it's done, the natural next step is the 2,500 Shot Pro Challenge.",
    tips: [
      ['Shoot every day, even 10.', 'Small daily reps beat one big weekend session — and 10 shots takes two minutes.'],
      ['Leave your stick and a few pucks by the door.', 'The easier it is to start, the more you actually will.'],
      ['Track every shot — don’t guess.', 'A real count is what makes finishing feel real.'],
      ['Mix in all four shot types.', 'Wrist, snap, slap, backhand — a complete player, not just one move.'],
      ['Celebrate 250, 500, 750, and 1,000.', 'Four real milestones in a three-week goal — that’s often enough to build the habit.'],
    ],
  },
  '2_5k': {
    sub: 'A 4-week challenge for a player who finished the 1,000 and wants a real next target — or anyone who wants a solid month of work without a full summer commitment.',
    about: `The 2,500 Shot Challenge sits between a quick starter goal and the full 10,000-shot summer
      grind. Most players spread it across 4 weeks at 600 to 650 shots a week. It's popular with players
      who've already built the daily habit on the 1,000 Shot Challenge and are ready for something
      that actually challenges their consistency.`,
    ageNote: "A good fit for U9–U13, or any player ready to build on the Rookie habit. Ready for more? The 5,000 Shot Elite Challenge is next.",
    tips: [
      ['Set a weekly, not just a total, target.', '600 to 650 a week keeps you from cramming it all into one weekend.'],
      ['Track by shot type.', 'A month is long enough to notice which shot you’re avoiding — fix it now.'],
      ['Use the checkpoint boxes as mini-goals.', 'Four quarters feels a lot more doable than one 2,500.'],
      ['Pair it with a teammate.', 'A shared challenge is a lot easier to actually finish.'],
      ['Don’t skip a day two days in a row.', 'One missed day is fine. Two in a row is where challenges die.'],
    ],
  },
  '5k': {
    sub: 'The classic off-season goal for a player serious about their shot — free printable tracker plus a live app if you want the leaderboard.',
    about: `The 5,000 Shot Challenge is a full-summer commitment: 7 weeks at 700 to 800 shots a week,
      or about 100 a day. It's the challenge most youth players mean when they
      say they're "doing a shot challenge" this summer — enough volume to genuinely change your shot,
      not just fill a page.`,
    ageNote: "Popular with U11–U15. Younger players often start with the 1,000 or 2,500 Shot Challenge first and work up.",
    tips: [
      ['Shoot every day, even 50.', 'Consistency beats one giant weekend session.'],
      ['Leave your pad by the door.', 'The easier it is to start, the more you’ll shoot.'],
      ['Track every shot — don’t guess.', 'Guessing kills motivation; a real count fuels it.'],
      ['Mix all four shot types.', 'A complete player isn’t just a slapshot.'],
      ['Rest when your wrist is sore.', 'High-volume challenges are where overuse strains happen.'],
    ],
  },
  '10k': {
    sub: 'The original off-season benchmark — free printable tracking sheet plus a live app for real-time competition.',
    about: `The 10,000 Shot Challenge is a simple off-season goal: take 10,000 shots away from the rink
      — driveway, garage, or basement — over a summer. It became a staple of youth hockey development
      because it turns "practice more" into one concrete, countable target. Most players spread it
      across 7 weeks, 1,400 to 1,600 shots a week, or about 200 a day.`,
    ageNote: "It's popular with U13–U18 players. For U9–U11, the 5,000 Shot Elite Challenge is a better first target — clean mechanics matter more than volume.",
    tips: [
      ['Shoot every day, even 50.', 'Consistency beats one giant weekend session.'],
      ['Leave your pad by the door.', 'The easier it is to start, the more you’ll shoot.'],
      ['Track every shot — don’t guess.', 'Guessing kills motivation; a real count fuels it.'],
      ['Mix all four shot types.', 'A complete player isn’t just a slapshot.'],
      ['Rest when your wrist is sore.', 'High-volume challenges are where overuse strains happen.'],
    ],
  },
}

// One focus per week, so the schedule always has as many rows as the challenge has weeks.
const WEEK_FOCUS = {
  3: ['Clean form: weight transfer and follow-through', 'Quick release', 'Put it all together'],
  4: ['Clean form: weight transfer and follow-through', 'Quick release', 'Change your shooting angle', 'Put it all together'],
  7: ['Clean form: weight transfer and follow-through', 'Quick release', 'Change your shooting angle', 'Snap shot power',
    'Backhands', 'Shots while moving', 'Game-speed shots'],
}
const AGES = { '1k': 'U7 to U11', '2_5k': 'U9 to U13', '5k': 'U11 to U15', '10k': 'U13 to U18' }
// Many clubs say "puck challenge" for the same thing, so each page says so once.
const PUCK = {
  '1k': 'Some clubs call it the 1,000 puck challenge. One puck shot at a net or a target is one shot, so the sheet works for both.',
  '2_5k': 'If your club runs a 2,500 puck challenge, you can track it here too. Every puck you shoot counts as one shot.',
  '5k': 'Your club or association might call it the 5,000 puck challenge. The goal is the same: shoot 5,000 pucks and keep an honest count.',
  '10k': 'You may also hear it called the 10,000 puck challenge or 10K pucks. It is the same goal, so use this sheet or the counter for either one.',
}
const TITLES = {
  '1k': '1,000 Shot Hockey Challenge: Free Tracker & Printable PDF',
  '2_5k': '2,500 Shot Hockey Challenge: Free Tracker & Printable PDF',
  '5k': '5,000 Shot Hockey Challenge: Free Tracker & Printable PDF',
  '10k': '10,000 Shot Hockey Challenge: Free Tracker & Printable PDF',
}

export default function ChallengeLandingScreen({ challengeId }) {
  const nav = useNavigate()
  const { player } = useAuth()
  // A signed-out visitor who's played before still has activePlayerId in
  // localStorage (set on first sign-in, cleared on sign-out) — that's enough
  // to route them to "Sign in" instead of the full signup flow, without
  // waiting on a network round-trip to know they're a returning player.
  const isReturning = typeof localStorage !== 'undefined' && !!localStorage.getItem('activePlayerId')
  const { trackEvent, trackTrackerDownloaded, trackTrackLiveClicked } = usePostHog()
  const spec = getSpec(challengeId)
  const copy = CONTENT[challengeId]
  const pace = weeklyPace(spec)
  const total = spec.total.toLocaleString()
  const weekFocus = WEEK_FOCUS[spec.weeks]
  const idx = CHALLENGE_ORDER.indexOf(challengeId)
  const nextTier = idx < CHALLENGE_ORDER.length - 1 ? CHALLENGE_SPECS[CHALLENGE_ORDER[idx + 1]] : null
  const prevTier = idx > 0 ? CHALLENGE_SPECS[CHALLENGE_ORDER[idx - 1]] : null

  useEffect(() => {
    trackEvent('challenge_viewed', { challenge_id: challengeId })
    setSEO({
      title: TITLES[challengeId],
      description: `The ${spec.total.toLocaleString()} shot or puck challenge: ${spec.weeks} weeks, about ${spec.perDay} a day. Print the free PDF tracker sheet, or count online with no sign-up.`,
      url: `${CANONICAL_URL}${spec.landingPath}`,
    })
  }, [challengeId])

  const printUrl = printableHref(challengeId, { autoPrint: true })
  const countUrl = counterHref(challengeId, 'challenge')
  const onPrint = () => trackTrackerDownloaded(challengeId)
  const onPdf = () => trackEvent('sheet_pdf_opened', { challenge_id: challengeId, src: 'landing' })
  const onCount = () => trackTrackLiveClicked(challengeId)

  return (
    <div className="tenk-wrap">
      <nav className="tenk-nav">
        <button className="tenk-logo" onClick={() => nav('/')}>🏒 Hockey Shot Challenge</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="tenk-nav-link" onClick={() => nav('/find-club')}>Find your club</button>
          {player
            ? <Link className="tenk-start" to="/home">My Dashboard</Link>
            : isReturning
              ? <Link className="tenk-start" to={`/start?challenge=${challengeId}`}>Sign in</Link>
              : <Link className="tenk-start" to={countUrl} onClick={onCount}>Start counting</Link>}
        </div>
      </nav>

      {/* HERO: start counting or print, both on the first screen of a phone */}
      <section className="tenk-hero">
        <h1 className="tenk-title">{spec.total.toLocaleString()} Shot Hockey Challenge</h1>
        <p className="tenk-sub">{copy.sub}</p>

        <div className="cl-go">
          <Link className="cl-go-main" to={countUrl} onClick={onCount}>Start counting</Link>
          <a className="cl-go-print" href={printUrl} target="_blank" rel="noopener" onClick={onPrint}>Print the sheet</a>
        </div>
        <p className="cl-go-note">Free, with no sign-up needed. Use your phone, paper or both.</p>

        <dl className="cl-facts">
          <div><dt>Level</dt><dd>{spec.label}</dd></div>
          <div><dt>Pace</dt><dd>About {spec.perDay} a day</dd></div>
          <div><dt>Time</dt><dd>{spec.weeks} weeks</dd></div>
          <div><dt>Ages</dt><dd>{AGES[challengeId]}</dd></div>
        </dl>
      </section>

      {/* THE SHEET: picture, print button and PDF */}
      <section className="tenk-section cl-sheet">
        <a className="cl-sheet-pic" href={printableHref(challengeId)}>
          <img src={previewHref(challengeId)} width="816" height="1047" loading="lazy"
            alt={`Free printable ${total} shot hockey challenge tracker sheet with ${boxCount(spec)} boxes to color in, one for every ${spec.step} shots`} />
        </a>
        <div>
          <h2>Free Printable {total} Shot Tracker (PDF)</h2>
          <p>
            One page with {boxCount(spec)} boxes. Color in one for every {spec.step} shots. It prints clearly in color or black and white, on US Letter or A4.
          </p>
          <p>Scan the QR code any time to keep counting on your phone.</p>
          <div className="cl-sheet-btns">
            <a className="tenk-btn tenk-btn--primary" href={printUrl} target="_blank" rel="noopener" onClick={onPrint}>Print the sheet</a>
            <a className="tenk-btn tenk-btn--secondary" href={pdfHref(challengeId)} target="_blank" rel="noopener" onClick={onPdf}>Open the PDF</a>
          </div>
          <p className="cl-sheet-note">Free, no sign-up. Coaches can email the PDF or hand it out to the team. <a href="/printable-hockey-shot-tracker/">See all four sheets</a></p>
        </div>
      </section>

      {/* GUIDE / ARTICLE */}
      <section className="tenk-section">
        <h2>What Is the {spec.total.toLocaleString()} Shot Challenge?</h2>
        <p style={{ color: 'var(--text-soft)', fontSize: 16, lineHeight: 1.6, maxWidth: 720, margin: '0 auto 14px' }}>{copy.about}</p>
        <p style={{ color: 'var(--text-soft)', fontSize: 16, lineHeight: 1.6, maxWidth: 720, margin: '0 auto 14px' }}>{PUCK[challengeId]}</p>
        <p style={{ color: 'var(--text-soft)', fontSize: 15, lineHeight: 1.6, maxWidth: 720, margin: '0 auto', textAlign: 'center', fontStyle: 'italic' }}>{copy.ageNote}</p>

        <h3 style={{ textAlign: 'center', marginTop: 32 }}>The {spec.weeks}-Week {spec.label} Schedule</h3>
        <div style={{ overflowX: 'auto', maxWidth: 720, margin: '10px auto 0', borderRadius: 12, border: '1px solid var(--border-dim)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 480, fontSize: 14 }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--ice)' }}>
                <th style={{ textAlign: 'left', padding: '10px 14px' }}>Week</th>
                <th style={{ textAlign: 'left', padding: '10px 14px' }}>Shots this week</th>
                <th style={{ textAlign: 'left', padding: '10px 14px' }}>Running total</th>
                <th style={{ textAlign: 'left', padding: '10px 14px' }}>Focus</th>
              </tr>
            </thead>
            <tbody>
              {weekFocus.map((focus, i) => (
                <tr key={i} style={{ borderTop: '1px solid var(--border-dim)' }}>
                  <td style={{ padding: '10px 14px', fontWeight: 700, color: '#fff' }}>Week {i + 1}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--text-soft)' }}>{spec.weekPlan[i].toLocaleString()}</td>
                  <td style={{ padding: '10px 14px', fontWeight: 800, color: 'var(--ice)' }}>{spec.weekPlan.slice(0, i + 1).reduce((a, b) => a + b, 0).toLocaleString()}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--text-soft)' }}>{focus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 style={{ textAlign: 'center', marginTop: 32 }}>How Many Shots a Day?</h3>
        <p style={{ color: 'var(--text-soft)', fontSize: 16, lineHeight: 1.6, maxWidth: 720, margin: '0 auto 14px', textAlign: 'center' }}>
          About {spec.perDay} a day, or {pace} a week, however you split it.
          {nextTier && <> Finished this one? Step up to the <a href={nextTier.landingPath} style={{ color: 'var(--ice)', fontWeight: 700 }}>{nextTier.total.toLocaleString()} Shot {nextTier.label} Challenge</a>.</>}
          {prevTier && <> New to this? The <a href={prevTier.landingPath} style={{ color: 'var(--ice)', fontWeight: 700 }}>{prevTier.total.toLocaleString()} Shot {prevTier.label} Challenge</a> is a gentler first goal.</>}
        </p>

        <h3 style={{ textAlign: 'center', marginTop: 32 }}>5 Tips to Actually Finish</h3>
        <ul style={{ maxWidth: 720, margin: '10px auto 0', color: 'var(--text-soft)', fontSize: 15, lineHeight: 1.7, paddingLeft: 22 }}>
          {copy.tips.map(([bold, rest], i) => (
            <li key={i}><strong style={{ color: '#fff' }}>{bold}</strong> {rest}</li>
          ))}
        </ul>
      </section>

      {/* CHALLENGE COMPARISON */}
      {CHALLENGE_ORDER.length > 1 && (
        <section className="tenk-section">
          <h2>All {CHALLENGE_ORDER.length} Hockey Shot Challenges — Pick Your Level</h2>
          <p style={{ color: 'var(--text-soft)', fontSize: 16, lineHeight: 1.6, maxWidth: 720, margin: '0 auto 24px', textAlign: 'center' }}>
            Each challenge is designed to build skills progressively. Start wherever fits your current level — you can always move up.
          </p>
          <div style={{ overflowX: 'auto', maxWidth: 900, margin: '0 auto', borderRadius: 12, border: '1px solid var(--border-dim)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600, fontSize: 14 }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--ice)' }}>
                  <th style={{ textAlign: 'left', padding: '12px 16px' }}>Challenge</th>
                  <th style={{ textAlign: 'center', padding: '12px 16px' }}>Total Shots</th>
                  <th style={{ textAlign: 'center', padding: '12px 16px' }}>Weekly Pace</th>
                  <th style={{ textAlign: 'center', padding: '12px 16px' }}>Weeks</th>
                  <th style={{ textAlign: 'center', padding: '12px 16px' }}>Age Guide</th>
                </tr>
              </thead>
              <tbody>
                {CHALLENGE_ORDER.map((cid) => {
                  const s = CHALLENGE_SPECS[cid]
                  const wp = weeklyPace(s)
                  const ageGuide = cid === '1k' ? 'U7–U11' : cid === '2_5k' ? 'U9–U13' : cid === '5k' ? 'U11–U15' : 'U13–U18'
                  const isActive = cid === challengeId
                  return (
                    <tr key={cid} style={{ borderTop: '1px solid var(--border-dim)', background: isActive ? 'rgba(255,255,255,0.06)' : undefined }}>
                      <td style={{ padding: '12px 16px', fontWeight: isActive ? 800 : 700, color: isActive ? 'var(--ice)' : '#fff' }}>
                        <a href={s.landingPath} style={{ textDecoration: 'none', color: 'inherit' }}>
                          {s.label} · {s.total.toLocaleString()} shots{isActive ? ' ← You are here' : ''}
                        </a>
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'center', color: 'var(--text-soft)' }}>{s.total.toLocaleString()}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'center', color: 'var(--text-soft)' }}>{wp}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'center', color: 'var(--text-soft)' }}>{s.weeks}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'center', color: 'var(--text-soft)' }}>{ageGuide}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* WHY DIGITAL */}
      <section className="tenk-section">
        <h2>Why Track It Live Instead of Just Paper</h2>
        <div className="tenk-grid">
          <div className="tenk-card"><div className="tenk-card-icon">⚡</div><h3>Instant Updates</h3><p>Log shots in 5 seconds. Leaderboard updates live. No manually tallying marks.</p></div>
          <div className="tenk-card"><div className="tenk-card-icon">🏆</div><h3>Real Competition</h3><p>See your rank instantly. Compete with your team. The scoreboard effect actually works.</p></div>
          <div className="tenk-card"><div className="tenk-card-icon">📊</div><h3>See Your Progress</h3><p>Streaks, shots by type, weekly breakdowns — a paper sheet can't show this.</p></div>
          <div className="tenk-card"><div className="tenk-card-icon">📱</div><h3>Works Everywhere</h3><p>Phone, tablet, no app to download. Works on any device, instantly.</p></div>
          <div className="tenk-card"><div className="tenk-card-icon">🔗</div><h3>Share Your Progress</h3><p>Send your leaderboard link to parents and coaches. Everyone stays updated.</p></div>
          <div className="tenk-card"><div className="tenk-card-icon">🎯</div><h3>Milestone Celebrations</h3><p>Hit a checkpoint? Get a real celebration. Kids actually stay motivated.</p></div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="tenk-section tenk-section--how">
        <h2>How It Works</h2>
        <div className="tenk-steps">
          <div className="tenk-step"><div className="tenk-step-num">1</div><h3>Print or Tap</h3><p>Print the free sheet or open the counter on your phone. No sign-up needed.</p></div>
          <div className="tenk-step"><div className="tenk-step-num">2</div><h3>Log Shots After Practice</h3><p>Color a box on paper, or tap the app — takes seconds either way.</p></div>
          <div className="tenk-step"><div className="tenk-step-num">3</div><h3>Scan to Go Digital Anytime</h3><p>Every sheet has a QR code straight into this exact challenge — no starting over.</p></div>
          <div className="tenk-step"><div className="tenk-step-num">4</div><h3>Hit {spec.total.toLocaleString()}</h3><p>Celebrate. Then pick your next challenge.</p></div>
        </div>
      </section>

      {/* FOR ASSOCIATIONS */}
      <section className="tenk-section tenk-section--assoc">
        <h2>Running This Challenge for Your Association?</h2>
        <div className="tenk-assoc-content">
          <p className="tenk-assoc-sub">
            Hundreds of associations run shot challenges every summer. Most use paper sheets or outdated tools. We've built a better way — free for you, better experience for your families.
          </p>
          <div className="tenk-assoc-offer">
            <h3>Free Association Leaderboards</h3>
            <p>We set up a branded leaderboard for your association. Your families sign up, track shots, compete. No cost. No ads. You manage everything.</p>
            <button className="tenk-btn tenk-btn--secondary" onClick={() => nav('/association-partnership')}>Learn About Association Partnerships →</button>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="tenk-section">
        <h2>FAQ — {spec.total.toLocaleString()} Shot Challenge</h2>
        <div className="tenk-faq">
          <details className="tenk-faq-item">
            <summary>How long does the {spec.total.toLocaleString()} shot challenge take?</summary>
            <p>About {spec.weeks} weeks at {spec.perDay} shots a day, or {pace} a week. Shoot more each day and you finish sooner. Going slower is fine too.</p>
          </details>
          <details className="tenk-faq-item">
            <summary>What age group is the {spec.total.toLocaleString()} shot challenge designed for?</summary>
            <p>{copy.ageNote} Each tier builds on the previous challenge — younger players typically start with the Rookie 1,000 Shot Challenge or Pro 2,500 Shot Challenge and progress upward as they build their off-ice training habit and capacity.</p>
          </details>
          <details className="tenk-faq-item">
            <summary>Is this the same as the {total} puck challenge?</summary>
            <p>Yes, it is the same idea. One puck shot counts as one shot. Some clubs add their own rules, like weekly targets or where to aim, so check with your club if you are in theirs.</p>
          </details>
          <details className="tenk-faq-item">
            <summary>Is Hockey Shot Challenge really free?</summary>
            <p>Yes, completely free. Hockey Shot Challenge is free for individual players, parents managing multiple kids, coaches building team leaderboards, and entire minor hockey associations. There are no subscription tiers, no hidden costs, and no in-app purchases. Forever free.</p>
          </details>
          <details className="tenk-faq-item">
            <summary>Can I print the {spec.label} tracker sheet for free?</summary>
            <p>Yes. Print it from your browser or open the PDF. It fits on one page and prints clearly in color or black and white. The QR code on the sheet opens a counter where you can add the shots you already have.</p>
          </details>
          <details className="tenk-faq-item">
            <summary>What shot types count toward the challenge?</summary>
            <p>All four shot types count equally: wrist shots, snap shots, slap shots, and backhand shots. The Hockey Shot Challenge encourages mixing all four to develop a complete, versatile shot. Tracking by shot type helps players identify which shots they practice less and where they can improve.</p>
          </details>
          <details className="tenk-faq-item">
            <summary>Do kids need an app to track shots?</summary>
            <p>No. You can print the sheet and use a pen, or count in your phone's browser. There is nothing to download and no sign-up needed to start.</p>
          </details>
          <details className="tenk-faq-item">
            <summary>Can parents see their child's progress?</summary>
            <p>Yes. Parents can create an account, add their children as profiles, and view real-time leaderboards and shot statistics. Coaches and other family members can also view shared leaderboards via link if the parent grants permission.</p>
          </details>
          <details className="tenk-faq-item">
            <summary>Can I switch from paper to the live app without losing progress?</summary>
            <p>Yes. Scan the QR code on your sheet, type in the shots you have so far, and the boxes fill in to match. Sign in with Google to save them to an account.</p>
          </details>
          <details className="tenk-faq-item">
            <summary>Is the {spec.total.toLocaleString()} shot challenge part of Hockey Canada's training framework?</summary>
            <p>No. Hockey Shot Challenge is independent and is not run by Hockey Canada.</p>
          </details>
        </div>
      </section>

      {/* BLOG POST LINK */}
      <section className="tenk-section" style={{ background: 'rgba(96,165,250,0.05)', borderTop: '1px solid rgba(96,165,250,0.1)', borderBottom: '1px solid rgba(96,165,250,0.1)' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <h2 style={{ textAlign: 'center', marginBottom: 20 }}>Training Resources & Guides</h2>

          <div style={{ display: 'grid', gap: 12, marginBottom: 20 }}>
            <button
              onClick={() => {
                const blogMap = { '1k': 'rookie-challenge', '2_5k': 'pro-challenge', '5k': 'elite-challenge', '10k': 'hall-of-famer-challenge' }
                nav(`/blog/${blogMap[challengeId]}`)
              }}
              style={{
                display: 'block',
                background: 'transparent',
                border: '1px solid var(--accent)',
                color: 'var(--accent)',
                padding: '12px 16px',
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 14,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { e.target.style.background = 'rgba(96,165,250,0.1)'; e.target.style.color = '#fff'; }}
              onMouseLeave={(e) => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--accent)'; }}
            >
              {challengeId === '10k' ? '📖 What to Do After 10,000 Shots →' : `📖 What Happens During the ${spec.label} Challenge →`}
            </button>

            <button
              onClick={() => nav('/blog/7-off-ice-drills')}
              style={{
                display: 'block',
                background: 'transparent',
                border: '1px solid rgba(96,165,250,0.5)',
                color: 'var(--text-soft)',
                padding: '12px 16px',
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 14,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { e.target.style.borderColor = 'var(--accent)'; e.target.style.color = 'white'; }}
              onMouseLeave={(e) => { e.target.style.borderColor = 'rgba(96,165,250,0.5)'; e.target.style.color = 'var(--text-soft)'; }}
            >
              {"🎯 7 Off-Ice Drills That Actually Work →"}
            </button>

            <button
              onClick={() => nav('/blog/5-week-progression')}
              style={{
                display: 'block',
                background: 'transparent',
                border: '1px solid rgba(96,165,250,0.5)',
                color: 'var(--text-soft)',
                padding: '12px 16px',
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 14,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { e.target.style.borderColor = 'var(--accent)'; e.target.style.color = 'white'; }}
              onMouseLeave={(e) => { e.target.style.borderColor = 'rgba(96,165,250,0.5)'; e.target.style.color = 'var(--text-soft)'; }}
            >
              {"📈 The Week-By-Week Progression →"}
            </button>

            <button
              onClick={() => nav('/blog/burnout-prevention')}
              style={{
                display: 'block',
                background: 'transparent',
                border: '1px solid rgba(96,165,250,0.5)',
                color: 'var(--text-soft)',
                padding: '12px 16px',
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 14,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { e.target.style.borderColor = 'var(--accent)'; e.target.style.color = 'white'; }}
              onMouseLeave={(e) => { e.target.style.borderColor = 'rgba(96,165,250,0.5)'; e.target.style.color = 'var(--text-soft)'; }}
            >
              {"⚠️ How to Avoid Burnout →"}
            </button>

            <button
              onClick={() => nav('/blog/80-20-finishers')}
              style={{
                display: 'block',
                background: 'transparent',
                border: '1px solid rgba(96,165,250,0.5)',
                color: 'var(--text-soft)',
                padding: '12px 16px',
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 14,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { e.target.style.borderColor = 'var(--accent)'; e.target.style.color = 'white'; }}
              onMouseLeave={(e) => { e.target.style.borderColor = 'rgba(96,165,250,0.5)'; e.target.style.color = 'var(--text-soft)'; }}
            >
              {"🏆 Why 20% Finish (And How to Be One) →"}
            </button>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="tenk-section tenk-section--final">
        <h2>Start Your {spec.label} Challenge Today</h2>
        <p className="tenk-final-sub">Free. Takes 2 minutes to set up. No credit card required.</p>
        <div className="tenk-final-btns">
          <Link className="tenk-btn tenk-btn--primary" to={countUrl} onClick={onCount}>Start counting</Link>
          <a className="tenk-btn tenk-btn--outline" href={printUrl} target="_blank" rel="noopener" onClick={onPrint}>Print the sheet</a>
        </div>
      </section>

      <footer className="tenk-footer">
        <div style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: 32, borderBottom: '1px solid var(--border-dim)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 20, marginBottom: 32 }}>
            <div>
              <h4 style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--text-mute)', marginBottom: 12 }}>Learn</h4>
              <button onClick={() => nav('/blog')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left', marginBottom: 8 }}>Guides & Tips</button>
              <button onClick={() => nav('/challenges')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left' }}>All Challenges</button>
            </div>
            <div>
              <h4 style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--text-mute)', marginBottom: 12 }}>For Players</h4>
              <button onClick={() => nav('/player')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left', marginBottom: 8 }}>Player Guide</button>
              <button onClick={() => nav('/find-club')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left', marginBottom: 8 }}>Find Your Club</button>
              <button onClick={() => nav('/start')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left' }}>Get Started</button>
            </div>
            <div>
              <h4 style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--text-mute)', marginBottom: 12 }}>Help</h4>
              <button onClick={() => nav('/about')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left', marginBottom: 8 }}>About</button>
              <a href="#" onClick={(e) => { e.preventDefault(); window.location.href = 'mailto:samuelmenard@gmail.com' }} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left', textDecoration: 'none' }}>Contact</a>
            </div>
          </div>
        </div>
        <p style={{ fontSize: '12px', color: 'var(--text-mute)', marginTop: '24px' }}>Hockey Shot Challenge — free {spec.total.toLocaleString()} shot challenge tracker for players and associations</p>
      </footer>

      <SEOFooter />

      <style>{styles}</style>
    </div>
  )
}

const styles = `
.tenk-wrap { min-height: 100dvh; background: var(--bg); color: var(--text); font-family: var(--font-body); }
body:has(.tenk-wrap) { background: var(--bg) !important; }

.tenk-nav { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; max-width: 1200px; margin: 0 auto; }
.tenk-logo { font-size: 18px; font-weight: 700; background: transparent; cursor: pointer; color: white; }
.tenk-nav-link { background: transparent; color: var(--text-soft); font-size: 14px; cursor: pointer; border: none; }
.tenk-nav-link:hover { color: var(--ice); }
@media (max-width: 560px) { .tenk-nav-link { display: none; } }
.tenk-start { white-space: nowrap; text-decoration: none; background: var(--accent); color: white; padding: 10px 20px; border-radius: 8px; font-weight: 700; cursor: pointer; }

.tenk-hero { max-width: 1000px; margin: 0 auto; padding: 36px 20px 24px; text-align: center; }
.tenk-eyebrow { font-size: 12px; font-weight: 700; letter-spacing: 2px; color: var(--accent); margin-bottom: 16px; }
.tenk-title { font-family: var(--font-display); font-size: clamp(32px, 8vw, 56px); font-weight: 800; color: white; line-height: 1.1; margin-bottom: 16px; }
.tenk-sub { font-size: 18px; color: var(--text-soft); margin-bottom: 24px; max-width: 640px; margin-left: auto; margin-right: auto; }

.cl-go { display: flex; gap: 12px; justify-content: center; }
.cl-go a { display: flex; align-items: center; justify-content: center; min-height: 56px; padding: 0 28px; border-radius: 14px;
  font-family: var(--font-display); font-weight: 700; font-size: 20px; text-decoration: none; }
.cl-go-main { background: #1f66e5; color: white; }
.cl-go-main:hover { background: #2a74f5; }
.cl-go-print { border: 2px solid var(--border); color: white; }
.cl-go-print:hover { border-color: var(--ice); }
.cl-go-note { color: var(--text-soft); font-size: 15px; margin: 12px 0 0; }
.cl-facts { display: grid; grid-template-columns: repeat(4, 1fr); max-width: 640px; margin: 32px auto 0; border: 1px solid var(--border-dim); border-radius: 14px; background: var(--surface); }
.cl-facts div { padding: 14px 8px; }
.cl-facts dt { font-size: 14px; color: var(--text-soft); }
.cl-facts dd { margin: 2px 0 0; font-weight: 700; font-size: 17px; color: white; }
@media (max-width: 560px) {
  .cl-go { gap: 10px; }
  .cl-go a { flex: 1; padding: 0 8px; }
  .cl-facts { grid-template-columns: 1fr 1fr; }
}

.tenk-section.cl-sheet { display: grid; grid-template-columns: 300px 1fr; gap: 40px; align-items: center; max-width: 860px; }
.tenk-section.cl-sheet h2 { text-align: left; margin-bottom: 16px; font-size: clamp(26px, 5vw, 34px); line-height: 1.1; }
.cl-sheet p { color: var(--text-soft); font-size: 16px; line-height: 1.6; margin: 0 0 12px; }
.cl-sheet-pic { display: block; border-radius: 6px; overflow: hidden; background: white; }
.cl-sheet-pic img { display: block; width: 100%; height: auto; }
.cl-sheet-btns { display: flex; flex-wrap: wrap; gap: 12px; margin: 20px 0 16px; }
.cl-sheet-btns a { flex: 1 0 auto; text-align: center; }
.cl-sheet .cl-sheet-note { font-size: 14px; margin: 0; }
.cl-sheet-note a { color: var(--accent); white-space: nowrap; }
@media (max-width: 700px) {
  .tenk-section.cl-sheet { grid-template-columns: 1fr; gap: 24px; padding-top: 32px; }
  .cl-sheet-pic { max-width: 260px; margin: 0 auto; }
}

.tenk-section { max-width: 1000px; margin: 0 auto; padding: 60px 20px; }
.tenk-section h2 { font-family: var(--font-display); font-size: clamp(28px, 6vw, 42px); font-weight: 800; color: white; margin-bottom: 40px; text-align: center; }

.tenk-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px; }
.tenk-card { background: #0f1624; border: 1px solid #1a2847; border-radius: 12px; padding: 24px; }
.tenk-card-icon { font-size: 40px; margin-bottom: 12px; }
.tenk-card h3 { font-family: var(--font-display); font-size: 18px; font-weight: 700; color: white; margin-bottom: 8px; }
.tenk-card p { font-size: 14px; color: var(--text-soft); line-height: 1.5; }

.tenk-section--how { background: rgba(41, 121, 255, 0.05); }
.tenk-steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 24px; }
.tenk-step { text-align: center; }
.tenk-step-num { display: inline-flex; align-items: center; justify-content: center; width: 48px; height: 48px; background: var(--accent); color: white; border-radius: 50%; font-weight: 800; font-size: 20px; margin-bottom: 16px; }
.tenk-step h3 { font-family: var(--font-display); font-weight: 700; margin-bottom: 8px; }
.tenk-step p { font-size: 14px; color: var(--text-soft); }

.tenk-section--assoc { background: #0f1624; border-radius: 16px; }
.tenk-assoc-sub { font-size: 16px; color: var(--text-soft); margin-bottom: 24px; line-height: 1.6; }
.tenk-assoc-offer { background: rgba(41, 121, 255, 0.1); border: 1px solid rgba(41, 121, 255, 0.3); border-radius: 12px; padding: 24px; margin-top: 24px; }
.tenk-assoc-offer h3 { font-family: var(--font-display); font-weight: 700; margin-bottom: 8px; }
.tenk-assoc-offer p { margin-bottom: 16px; }

.tenk-faq { display: flex; flex-direction: column; gap: 12px; }
.tenk-faq-item { background: #0f1624; border: 1px solid #1a2847; border-radius: 10px; padding: 16px; cursor: pointer; }
.tenk-faq-item summary { font-weight: 700; color: white; outline: none; }
.tenk-faq-item p { margin-top: 12px; color: var(--text-soft); font-size: 14px; line-height: 1.6; }

.tenk-section--final { text-align: center; background: rgba(61, 214, 140, 0.05); border-radius: 16px; }
.tenk-final-sub { font-size: 16px; color: var(--text-soft); margin-bottom: 24px; }
.tenk-final-btns { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
.tenk-btn { display: inline-block; text-decoration: none; border: none; border-radius: 10px; padding: 14px 28px; font-weight: 700; font-family: var(--font-display); font-size: 16px; cursor: pointer; transition: all 0.2s; }
.tenk-btn--primary { background: var(--accent); color: white; }
.tenk-btn--primary:hover { transform: translateY(-2px); box-shadow: 0 8px 16px rgba(41, 121, 255, 0.3); }
.tenk-btn--secondary { background: transparent; color: white; border: 2px solid var(--accent); }
.tenk-btn--secondary:hover { background: rgba(41, 121, 255, 0.1); }
.tenk-btn--outline { background: transparent; color: var(--accent); border: 2px solid var(--accent); }

.tenk-footer { border-top: 1px solid #1a2035; padding: 40px 20px; text-align: center; max-width: 1200px; margin: 0 auto; font-size: 14px; color: var(--text-soft); }
`
