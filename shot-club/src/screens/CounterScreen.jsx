import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { setSEO, CANONICAL_URL } from '../lib/seo'
import { CHALLENGE_LIST, getSpec, milestonesFor, printableHref } from '../lib/challengeSpecs'
import { GUEST_TYPES, emptyGuest, readGuest, saveGuest, clearGuest, guestTotal } from '../lib/guestCount'
import { stashPendingChallenge } from '../lib/challenges'
import { signInWithGooglePlayer } from '../lib/auth'
import { track } from '../lib/analytics'
import { useAuth } from '../hooks/useAuth'
import ShotGrid from '../components/ShotGrid'
import SEOFooter from '../components/SEOFooter'

const STEPS = [1, 5, 10, 25]

// Shown on the page and used for its FAQ schema (scripts/prerender.js). Keep the two the same.
const FAQ = [
  { q: 'Is the hockey shot counter free?', a: 'Yes. Counting, saving your shots and printing the sheets are all free. There is no app to install.' },
  { q: 'Do I need an account to count shots?', a: 'No. You can start counting right away and your shots stay in that browser. Sign in with Google when you want to save them to an account and open them on another device.' },
  { q: 'Can I add shots I already counted on paper?', a: 'Yes. Open "Add shots from a paper sheet", type the number you have so far, and the boxes fill in to match your sheet.' },
  { q: 'How do I count hockey shots at home?', a: 'Shoot in small sets, like 10 or 25 pucks. Count each set as you pick the pucks up, then tap that number. It is easier than counting every shot one by one.' },
]

export default function CounterScreen() {
  const [params] = useSearchParams()
  const { player } = useAuth()
  const wanted = params.get('challenge')
  const src = params.get('src') || 'direct'
  const fromPaper = /print/.test(src)

  const [guest, setGuest] = useState(() => {
    const saved = readGuest()
    if (!saved) return emptyGuest(getSpec(wanted) ? wanted : '1k')
    return getSpec(wanted) ? { ...saved, challenge: wanted } : saved
  })
  const [type, setType] = useState('Wrist')
  const [paper, setPaper] = useState('')
  const [medal, setMedal] = useState(null)
  const [canStore, setCanStore] = useState(true)
  const [signingIn, setSigningIn] = useState(false)
  const [error, setError] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)

  const spec = getSpec(guest.challenge)
  const total = guestTotal(guest)
  const percent = Math.min(100, Math.floor((total / spec.total) * 100))

  useEffect(() => {
    setSEO({
      title: 'Hockey Shot Counter: Free, Online, No Sign-Up',
      description: 'Count hockey shots on your phone for free. Tap to add shots, watch the boxes fill in, and work toward 1,000 to 10,000 shots. No sign-up and no app needed.',
      url: `${CANONICAL_URL}/hockey-shot-counter`,
    })
    track('counter_opened', { challenge_id: guest.challenge, src, has_shots: total > 0 ? 'yes' : 'no' })
    if (fromPaper) track('sheet_scanned', { challenge_id: guest.challenge, src })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Taps are added up and sent as one event, so 10 quick taps are not 10 events.
  const pending = useRef({ count: 0, type: null, challenge: null, timer: null })
  const flush = () => {
    const p = pending.current
    clearTimeout(p.timer)
    if (p.count > 0) track('shots_logged', { shot_count: p.count, shot_type: p.type, challenge_id: p.challenge, mode: 'guest' })
    p.count = 0
  }
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') flush() }
    document.addEventListener('visibilitychange', onHide)
    return () => { document.removeEventListener('visibilitychange', onHide); flush() }
  }, [])

  // Signed-in players count on their dashboard. Anything tapped here moves across.
  if (player) return <Navigate to="/home" replace />

  const commit = (next) => {
    const before = total
    const after = guestTotal(next)
    setGuest(next)
    setCanStore(saveGuest(next))
    const hit = milestonesFor(spec).filter((m) => before < m.at && after >= m.at).pop()
    if (hit) {
      setMedal(hit)
      track(hit.at >= spec.total ? 'challenge_completed' : 'checkpoint_reached', {
        challenge_id: spec.id, checkpoint: hit.name, mode: 'guest',
      })
    } else if (after !== before) {
      setMedal(null)
    }
  }

  const add = (n) => {
    if (total === 0) track('count_started', { challenge_id: spec.id, src, mode: 'guest' })
    const p = pending.current
    if (p.type !== type || p.challenge !== spec.id) flush()
    p.type = type; p.challenge = spec.id; p.count += n
    clearTimeout(p.timer); p.timer = setTimeout(flush, 3000)
    commit({
      ...guest,
      shots: { ...guest.shots, [type]: guest.shots[type] + n },
      history: [...guest.history, { type, n }].slice(-20),
    })
    if (navigator.vibrate) navigator.vibrate(12)
  }

  const undo = () => {
    const last = guest.history[guest.history.length - 1]
    if (!last) return
    const p = pending.current
    if (p.type === last.type) p.count = Math.max(0, p.count - last.n)
    commit({
      ...guest,
      shots: { ...guest.shots, [last.type]: Math.max(0, guest.shots[last.type] - last.n) },
      history: guest.history.slice(0, -1),
    })
  }

  const addPaper = (e) => {
    e.preventDefault()
    const n = parseInt(paper, 10)
    if (!(n > 0) || n > 100000) return
    track('paper_shots_added', { shot_count: n, challenge_id: spec.id, src })
    commit({ ...guest, paper: n })
    setPaper('')
  }

  const reset = () => {
    if (!confirmReset) { setConfirmReset(true); return }
    clearGuest()
    setGuest(emptyGuest(spec.id))
    setMedal(null)
    setConfirmReset(false)
  }

  const save = async () => {
    flush()
    setError('')
    setSigningIn(true)
    track('sign_in_clicked', { location: 'counter', shot_count: total })
    stashPendingChallenge(spec.id)
    try {
      await signInWithGooglePlayer()
    } catch (e) {
      console.error('Google sign-in failed:', e)
      track('sign_in_failed', { location: 'counter' })
      setError("Google sign-in didn't open. Your shots are still here. Please try again.")
      setSigningIn(false)
    }
  }

  const last = guest.history[guest.history.length - 1]

  return (
    <div className="ct">
      <nav className="ct-nav">
        <Link to="/" className="ct-brand">Hockey Shot Challenge</Link>
        <Link to="/start" className="ct-signin">Sign in</Link>
      </nav>

      <main className="ct-main">
        <h1 className="ct-h1">Hockey shot counter</h1>
        <p className="ct-lede">Tap to count. No sign-up needed.</p>

        <div className="ct-levels" role="group" aria-label="Pick your goal">
          {CHALLENGE_LIST.map((c) => (
            <button
              key={c.id}
              className="ct-level"
              aria-pressed={c.id === spec.id}
              onClick={() => { flush(); track('challenge_picked', { challenge_id: c.id, location: 'counter' }); commit({ ...guest, challenge: c.id }) }}
              data-no-track
            >
              {c.total.toLocaleString()}
            </button>
          ))}
        </div>

        <section className="ct-card" aria-label="Count your shots">
          <div className="ct-score">
            <div aria-live="polite">
              <span className="ct-total">{total.toLocaleString()}</span>
              <span className="ct-of"> of {spec.total.toLocaleString()}</span>
            </div>
            <span className="ct-pct">{percent}%</span>
          </div>
          <div className="ct-bar"><div style={{ width: `${percent}%` }} /></div>

          <div className="ct-types" role="group" aria-label="Shot type">
            {GUEST_TYPES.map((t) => (
              <button key={t} className="ct-type" aria-pressed={t === type} onClick={() => setType(t)} data-no-track>
                {t}<small>{guest.shots[t].toLocaleString()}</small>
              </button>
            ))}
          </div>

          <div className="ct-adds">
            {STEPS.map((n) => (
              <button key={n} className="ct-add" onClick={() => add(n)} aria-label={`Add ${n} ${type.toLowerCase()} ${n === 1 ? 'shot' : 'shots'}`} data-no-track>
                +{n}
              </button>
            ))}
          </div>

          <div className="ct-under">
            {last
              ? <button onClick={undo}>Undo +{last.n} {last.type.toLowerCase()}</button>
              : <span>Shoot a set, then tap how many.</span>}
          </div>

          {medal && (
            <div className="ct-medal" role="status">
              <span>{medal.emoji}</span>
              <div>
                <strong>{medal.at >= spec.total ? 'You finished the challenge!' : `${medal.name} checkpoint!`}</strong>
                <div>{medal.at.toLocaleString()} shots done.</div>
              </div>
            </div>
          )}

          <ShotGrid spec={spec} shots={total} />
          <p className="ct-note">Every {spec.step} shots fills one box.</p>

          <details className="ct-paper" open={(fromPaper || params.get('paper') === '1') && guest.paper === 0 ? true : undefined}>
            <summary>Add shots from a paper sheet</summary>
            <form onSubmit={addPaper}>
              <label htmlFor="ct-paper">Shots on your sheet so far</label>
              <div>
                <input id="ct-paper" type="number" inputMode="numeric" min="1" max="100000" value={paper} onChange={(e) => setPaper(e.target.value)} />
                <button type="submit" disabled={!paper}>Add them</button>
              </div>
              {guest.paper > 0 && <p>{guest.paper.toLocaleString()} shots from paper are counted. A new number replaces them.</p>}
            </form>
          </details>
        </section>

        {total > 0 && (
          <section className="ct-save" aria-label="Save your shots">
            <h2>Save your {total.toLocaleString()} {total === 1 ? 'shot' : 'shots'}</h2>
            <p>
              {canStore
                ? 'Right now they are only in this browser. Sign in to keep them and start a streak.'
                : 'This browser is blocking storage, so your shots will be gone when you close the page. Sign in on a normal window to keep count.'}
            </p>
            <button className="ct-google" onClick={save} disabled={signingIn || !canStore} data-no-track>
              {signingIn ? 'Opening Google…' : 'Save with Google'}
            </button>
            {error && <p className="ct-error" role="alert">{error}</p>}
            <button className="ct-reset" onClick={reset} onBlur={() => setConfirmReset(false)}>
              {confirmReset ? `Tap again to erase ${total.toLocaleString()} shots` : 'Start over'}
            </button>
          </section>
        )}

        <section className="ct-info">
          <h2>How the shot counter works</h2>
          <p>
            <strong>This is a free online counter for hockey shots you take at home.</strong> Pick a goal from 1,000 to
            10,000 shots, choose your shot type, and tap how many you just took. Each box you fill matches a box on
            our printed sheet, so you can use paper, your phone, or both.
          </p>
          <div className="ct-table">
            <table>
              <thead><tr><th>Goal</th><th>Shots a day</th><th>How long</th><th>One box is</th></tr></thead>
              <tbody>
                {CHALLENGE_LIST.map((c) => (
                  <tr key={c.id}>
                    <td><Link to={c.landingPath}>{c.label}, {c.total.toLocaleString()}</Link></td>
                    <td>About {c.perDay}</td><td>{c.weeks} weeks</td><td>{c.step} shots</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Like paper better? <a href={printableHref(spec.id, { src: 'counter' })}>Print the {spec.total.toLocaleString()} shot sheet</a>.
            Need ideas for what to shoot? Try these <Link to="/blog/off-ice-drills/">off-ice hockey drills</Link>, or see{' '}
            <a href="/how-many-shots-per-day/">how many shots a day to take at each age</a>.
          </p>

          <h2>Questions</h2>
          {FAQ.map((f) => (<div key={f.q}><h3>{f.q}</h3><p>{f.a}</p></div>))}
        </section>
      </main>

      <SEOFooter />
      <style>{styles}</style>
    </div>
  )
}

const styles = `
.ct { width: 100%; min-height: 100dvh; background: var(--bg); color: var(--text); }
.ct-nav { display: flex; justify-content: space-between; align-items: center; max-width: 560px; margin: 0 auto; padding: 10px 16px; }
.ct-brand { color: white; text-decoration: none; font-family: var(--font-display); font-weight: 700; font-size: 18px; }
.ct-signin { color: var(--ice); text-decoration: none; font-weight: 600; font-size: 15px; padding: 10px 0 10px 16px; }
.ct-main { max-width: 560px; margin: 0 auto; padding: 4px 16px 32px; }
.ct-h1 { font-family: var(--font-display); font-weight: 800; font-size: 32px; line-height: 1.05; color: white; margin: 0; }
.ct-lede { color: var(--text-soft); font-size: 16px; margin: 4px 0 14px; }
.ct button { font-family: inherit; }
.ct button:focus-visible, .ct a:focus-visible, .ct input:focus-visible, .ct summary:focus-visible { outline: 3px solid var(--ice); outline-offset: 2px; }

.ct-levels { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 12px; }
.ct-level { min-height: 44px; border-radius: 10px; border: 1px solid var(--border); background: transparent; color: var(--text-soft); font-weight: 700; font-size: 15px; cursor: pointer; }
.ct-level[aria-pressed="true"] { background: var(--ice); border-color: var(--ice); color: #0a0e1a; }

.ct-card { background: var(--surface); border: 1px solid var(--border-dim); border-radius: 18px; padding: 16px; }
.ct-score { display: flex; justify-content: space-between; align-items: baseline; }
.ct-total { font-family: var(--font-display); font-weight: 800; font-size: 60px; line-height: 1; color: white; font-variant-numeric: tabular-nums; }
.ct-of { color: var(--text-soft); font-size: 17px; }
.ct-pct { color: var(--ice); font-weight: 700; font-size: 17px; }
.ct-bar { height: 8px; border-radius: 99px; background: var(--bg); overflow: hidden; margin: 8px 0 14px; }
.ct-bar div { height: 100%; background: var(--accent); border-radius: 99px; transition: width .25s ease; }

.ct-types { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 10px; }
.ct-type { min-height: 50px; padding: 4px 2px; border-radius: 10px; border: 1px solid var(--border-dim); background: transparent; color: var(--text-soft); font-weight: 600; font-size: 14px; cursor: pointer; }
.ct-type small { display: block; font-size: 12px; font-weight: 500; opacity: .85; font-variant-numeric: tabular-nums; }
.ct-type[aria-pressed="true"] { border-color: var(--ice); color: white; background: var(--accent-bg); }

.ct-adds { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.ct-add { min-height: 76px; border: none; border-radius: 14px; background: #1f66e5; color: white; font-family: var(--font-display) !important; font-weight: 800; font-size: 30px; cursor: pointer; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
.ct-add:hover { background: #2a74f5; }
.ct-add:active { transform: scale(.96); }
.ct-under { min-height: 44px; display: flex; align-items: center; justify-content: center; color: var(--text-soft); font-size: 14px; margin: 4px 0 8px; }
.ct-under button { min-height: 44px; padding: 0 16px; background: none; border: none; color: var(--ice); font-weight: 600; cursor: pointer; }

.ct-medal { display: flex; align-items: center; gap: 12px; padding: 12px 14px; margin-bottom: 14px; border-radius: 12px; background: var(--gold-bg); border: 1px solid var(--gold); }
.ct-medal > span { font-size: 30px; }
.ct-medal strong { color: white; font-size: 17px; }
.ct-note { text-align: center; color: var(--text-soft); font-size: 14px; margin: 0 0 4px; }

.ct-paper { border-top: 1px solid var(--border-dim); margin-top: 12px; padding-top: 4px; }
.ct-paper summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; color: var(--ice); font-weight: 600; font-size: 15px; }
.ct-paper summary::before { content: '+'; margin-right: 8px; font-size: 20px; }
.ct-paper[open] summary::before { content: '−'; }
.ct-paper label { display: block; font-size: 14px; color: var(--text-soft); margin-bottom: 6px; }
.ct-paper form > div { display: flex; gap: 8px; }
.ct-paper input { flex: 1; min-width: 0; min-height: 48px; border-radius: 10px; border: 1px solid var(--border); background: var(--bg); color: white; padding: 0 14px; font-size: 18px; }
.ct-paper form button { min-height: 48px; padding: 0 18px; border-radius: 10px; border: none; background: var(--ice); color: #0a0e1a; font-weight: 700; cursor: pointer; }
.ct-paper form button:disabled { opacity: .45; cursor: default; }
.ct-paper p { font-size: 14px; color: var(--text-soft); margin: 8px 0 0; }

.ct-save { margin-top: 14px; padding: 18px 16px; border-radius: 18px; background: var(--accent-bg); text-align: center; }
.ct-save h2 { font-family: var(--font-display); font-weight: 800; font-size: 24px; color: white; margin: 0 0 4px; }
.ct-save p { color: var(--text-soft); font-size: 15px; margin: 0 0 14px; }
.ct-google { width: 100%; min-height: 52px; border: none; border-radius: 12px; background: white; color: #1f2937; font-weight: 700; font-size: 17px; cursor: pointer; }
.ct-google:disabled { opacity: .6; cursor: default; }
.ct-save .ct-error { color: #ff9a9a; margin: 10px 0 0; }
.ct-reset { min-height: 44px; margin-top: 6px; background: none; border: none; color: var(--text-soft); font-size: 14px; cursor: pointer; text-decoration: underline; }

.ct-info { margin-top: 44px; }
.ct-info h2 { font-family: var(--font-display); font-weight: 700; font-size: 26px; color: white; margin: 32px 0 10px; }
.ct-info h3 { font-weight: 700; font-size: 17px; color: white; margin: 18px 0 4px; }
.ct-info p { font-size: 16px; line-height: 1.6; color: var(--text-soft); margin: 0 0 12px; }
.ct-info a { color: #7fb2ff; }
.ct-table { overflow-x: auto; border: 1px solid var(--border-dim); border-radius: 12px; margin: 0 0 16px; }
.ct-table table { width: 100%; border-collapse: collapse; font-size: 15px; }
.ct-table th, .ct-table td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--border-dim); }
.ct-table th { color: var(--ice); font-size: 13px; }
.ct-table tr:last-child td { border-bottom: none; }
@media (max-width: 480px) { .ct-table table { font-size: 14px; } .ct-table th, .ct-table td { padding: 9px 7px; } }
@media (prefers-reduced-motion: reduce) { .ct-bar div { transition: none; } .ct-add:active { transform: none; } }
`
