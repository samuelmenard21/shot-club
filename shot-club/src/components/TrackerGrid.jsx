import { useState, useEffect, useRef } from 'react'
import { logShots, getStats, setLifetimeShots, logStickhandlingSession, getStickhandlingCount } from '../lib/shots'
import { setPlayerChallenge } from '../lib/challenges'
import { useNotifications } from '../hooks/useNotifications'
import { CHALLENGE_LIST, getSpec, milestonesFor } from '../lib/challengeSpecs'
import { track } from '../lib/analytics'
import ShotGrid from './ShotGrid'
import ConnectClubPrompt from './ConnectClubPrompt'

// The digital version of the printed sheet.
//
// One box = one chunk of shots (NOT one day) — a big Saturday fills several
// boxes here just like it would with a marker on paper. Box geometry always
// comes from lib/challengeSpecs, so this can never drift from the printable.
//
// Logging is session-based, matching the paper mental model: +1/+5/+10 per shot
// type accumulate locally, "Log session" commits them all at once — nothing
// touches the real total until that tap, same as nothing's true on paper
// until you actually color the box in.

const SHOT_TYPES = [
  { name: 'Wrist', emoji: '🎯' },
  { name: 'Snap', emoji: '⚡' },
  { name: 'Slap', emoji: '💥' },
  { name: 'Backhand', emoji: '🔄' },
]
const EMPTY_SESSION = { Wrist: 0, Snap: 0, Slap: 0, Backhand: 0 }

export default function TrackerGrid({ player, playerChallenge, playerChallengeProgress, onShotLogged, onClubConnected }) {
  const { toast } = useNotifications()
  const [session, setSession] = useState(EMPTY_SESSION)
  const [saving, setSaving] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [todayByType, setTodayByType] = useState({})
  const [celebrating, setCelebrating] = useState(null)
  const [paperInput, setPaperInput] = useState('')
  const [settingPaper, setSettingPaper] = useState(false)
  const [stickCount, setStickCount] = useState(0)
  const [loggingStick, setLoggingStick] = useState(false)

  const spec = getSpec(playerChallenge?.challenge_type)

  useEffect(() => {
    if (!player) return
    getStats(player.id)
      .then((s) => setTodayByType(s.todayByType || {}))
      .catch(() => {})
    getStickhandlingCount(player.id)
      .then(setStickCount)
      .catch(() => {})
  }, [player, playerChallengeProgress])

  // Real club/team, not a free-text field — reuses the existing club → team
  // (age division + tier) join instead of re-inventing that data entry.
  const team = player?.team
  const teamLine = team
    ? [team.club?.name, team.name, [team.age_division, team.tier].filter(Boolean).join('')]
        .filter(Boolean)
        .join(' · ')
    : null

  if (!player || !playerChallenge || !playerChallengeProgress) return null
  // Custom challenges have no printed sheet, so there's no grid to mirror.
  if (!spec) return null

  const currentShots = playerChallengeProgress.current_shots || 0
  const total = spec.total
  const step = spec.step
  const milestones = milestonesFor(spec)
  const progressPct = Math.min(100, (currentShots / total) * 100)
  const sessionTotal = SHOT_TYPES.reduce((s, t) => s + session[t.name], 0)
  const stickDots = stickCount > 0 && stickCount % 10 === 0 ? 10 : stickCount % 10

  const bump = (name, amt) =>
    setSession((s) => ({ ...s, [name]: Math.max(0, s[name] + amt) }))

  const handleSwitchTier = async (newId) => {
    if (newId === spec.id || switching) return
    setSwitching(true)
    try {
      // Switching tiers changes the goal, not the player's progress — a kid
      // previewing a bigger challenge doesn't lose what they've already shot.
      await setPlayerChallenge(player.id, newId, getSpec(newId).total)
      track('challenge_picked', { challenge_id: newId, location: 'dashboard' })
      onShotLogged?.()
    } catch (e) {
      console.error('Failed to switch challenge:', e)
      toast('Could not switch challenges — try again')
    } finally {
      setSwitching(false)
    }
  }

  const handleSetPaperTotal = async () => {
    const n = parseInt(paperInput, 10)
    if (Number.isNaN(n) || n < 0 || settingPaper) return
    setSettingPaper(true)
    try {
      await setLifetimeShots(player.id, n)
      track('paper_shots_added', { shot_count: n, challenge_id: spec.id, src: 'dashboard' })
      setPaperInput('')
      onShotLogged?.()
      toast(`Set your total to ${n.toLocaleString()} shots`)
    } catch (e) {
      console.error('Failed to set starting total:', e)
      toast('Could not save that total — try again')
    } finally {
      setSettingPaper(false)
    }
  }

  const handleLogStick = async () => {
    if (loggingStick) return
    setLoggingStick(true)
    try {
      await logStickhandlingSession(player.id)
      track('stickhandling_logged')
      setStickCount((n) => n + 1)
      toast('Stickhandling session logged 🏒')
      if (navigator.vibrate) navigator.vibrate(12)
      onShotLogged?.()
    } catch (e) {
      console.error('Stickhandling log failed:', e)
      toast('Could not save that session — try again')
    } finally {
      setLoggingStick(false)
    }
  }

  const handleLogSession = async () => {
    if (sessionTotal <= 0 || saving) return
    setSaving(true)
    try {
      const before = currentShots
      const after = before + sessionTotal
      const crossed = milestones.find((m) => before < m.at && after >= m.at)

      for (const t of SHOT_TYPES) {
        if (session[t.name] > 0) {
          await logShots({ playerId: player.id, shotType: t.name, count: session[t.name] })
          // Take each saved type out of the session, so a retry after a dropped
          // connection can't log it a second time.
          setSession((s) => ({ ...s, [t.name]: 0 }))
          track('shots_logged', { shot_count: session[t.name], shot_type: t.name, challenge_id: spec.id, mode: 'account' })
        }
      }

      if (before === 0) track('count_started', { challenge_id: spec.id, mode: 'account' })
      if (crossed) {
        track(crossed.at >= total ? 'challenge_completed' : 'checkpoint_reached', {
          challenge_id: spec.id, checkpoint: crossed.name, mode: 'account',
        })
        setCelebrating(crossed)
        if (navigator.vibrate) navigator.vibrate([100, 50, 100, 50, 200])
      } else {
        const boxesFilled = Math.floor(after / step) - Math.floor(before / step)
        toast(
          boxesFilled > 0
            ? `${sessionTotal} shots logged — ${boxesFilled} box${boxesFilled > 1 ? 'es' : ''} filled!`
            : `${sessionTotal} shots logged`
        )
        if (navigator.vibrate) navigator.vibrate(12)
      }

      setSession(EMPTY_SESSION)
      onShotLogged?.()
    } catch (e) {
      console.error('Failed to log session:', e)
      toast('Could not save that session — try again')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="tg" style={{ '--tg-badge': spec.badge }}>
      {/* HERO — tinted to the tier, same badge language as the printable */}
      <div className="tg-hero">
        <div className="tg-hero-main">
          <div className="tg-kicker">Your challenge</div>
          <div className="tg-title">{spec.label} Shot Challenge</div>
          {teamLine
            ? <div className="tg-team">{teamLine}</div>
            : <ConnectClubPrompt playerId={player.id} onConnected={onClubConnected} />}
          <div className="tg-progress-note">
            {Math.max(0, total - currentShots).toLocaleString()} shots left to finish.
          </div>
          <div className="tg-seg">
            {CHALLENGE_LIST.map((s) => (
              <button
                key={s.id}
                className={`tg-seg-opt${s.id === spec.id ? ' tg-seg-opt--on' : ''}`}
                disabled={switching}
                onClick={() => handleSwitchTier(s.id)}
              >
                <span className="tg-seg-name">{s.label}</span>
                <span className="tg-seg-shots">{s.total.toLocaleString()} shots</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* PAPER -> DIGITAL BRIDGE */}
      <div className="tg-paper">
        <span>Already tracking on paper? Enter your shots so far:</span>
        <input
          type="number"
          min="0"
          className="tg-paper-input"
          placeholder="e.g. 300"
          value={paperInput}
          onChange={(e) => setPaperInput(e.target.value)}
        />
        <button className="tg-paper-btn" disabled={!paperInput || settingPaper} onClick={handleSetPaperTotal}>
          Set as my total
        </button>
      </div>

      {/* TRACK */}
      <div className="tg-track-head">
        <div className="tg-track-title">Track today's practice</div>
        <div className="tg-track-stat">
          {currentShots.toLocaleString()} of {total.toLocaleString()} shots · {Math.round(progressPct)}%
          {currentShots >= total ? ' · challenge complete' : ''}
        </div>
      </div>

      <div className="tg-bar"><div className="tg-bar-fill" style={{ width: `${progressPct}%` }} /></div>

      <div className="tg-rows">
        {SHOT_TYPES.map((t) => (
          <div key={t.name} className="tg-row">
            <span className="tg-row-label">
              {t.emoji} {t.name}
              <span className="tg-row-today">{(todayByType[t.name] || 0).toLocaleString()} today</span>
            </span>
            <span className="tg-row-count">{session[t.name]}</span>
            {[1, 5, 10].map((n) => (
              <button key={n} className="tg-row-btn" aria-label={`Add ${n} ${t.name}`} onClick={() => bump(t.name, n)}>+{n}</button>
            ))}
          </div>
        ))}
      </div>

      <div className="tg-session-bar">
        <span>Session total: <strong>{sessionTotal}</strong> shots</span>
        <button className="tg-log" disabled={sessionTotal === 0 || saving} onClick={handleLogSession}>
          Log session
        </button>
      </div>

      {/* Separate from shot tracking — stickhandling doesn't count toward
          the challenge total, so it gets its own log button rather than
          riding along with (and silently failing without) a shot session. */}
      <div className="tg-stick">
        <div className="tg-stick-top">
          <span className="tg-stick-label">🏒 Stickhandling — do 10</span>
          <span className="tg-stick-count">{stickDots} of 10 done</span>
        </div>
        <div className="tg-stick-dots">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className={`tg-dot${i < stickDots ? ' tg-dot--on' : ''}`} />
          ))}
        </div>
        <button className="tg-stick-btn" disabled={loggingStick} onClick={handleLogStick}>
          {loggingStick ? 'Saving…' : '+ Log 15 min session'}
        </button>
      </div>

      {/* THE GRID — same box count and checkpoint column as the printable */}
      <div className="tg-fill-note">Every {step} shots logged fills in a box below.</div>
      <ShotGrid spec={spec} shots={currentShots} />

      {/* MILESTONE CELEBRATION */}
      {celebrating && (
        <div className="tg-cel" onClick={() => setCelebrating(null)}>
          <div className="tg-cel-card" onClick={(e) => e.stopPropagation()}>
            <div className="tg-cel-emoji">{celebrating.emoji}</div>
            <div className="tg-cel-name">{celebrating.name}</div>
            <div className="tg-cel-sub">{celebrating.at.toLocaleString()} shots — color it in on your sheet too.</div>
            <button className="tg-cel-btn" onClick={() => setCelebrating(null)}>Keep going →</button>
          </div>
        </div>
      )}

      <style>{gridStyles}</style>
    </div>
  )
}

const gridStyles = `
.tg { margin: 16px 14px; padding: 18px; border-radius: var(--radius-lg); background: var(--surface); color: var(--text);
  border: 0.5px solid var(--border-dim);
  --tg-divider: var(--border-dim); --tg-accent2-100: var(--surface-raised); --tg-accent2-400: var(--border); }

.tg-hero { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px;
  background: var(--surface-raised); border: 0.5px solid var(--tg-badge); border-radius: 16px; padding: 16px 18px; margin-bottom: 14px; flex-wrap: wrap; }
.tg-kicker { font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; font-weight: 700; color: var(--tg-badge); margin-bottom: 4px; }
.tg-title { font-family: var(--font-display); font-weight: 700; font-size: 21px; margin-bottom: 6px; color: white; }
.tg-team { font-size: 12.5px; font-weight: 600; color: var(--text-soft); margin-bottom: 4px; }
.tg-progress-note { font-size: 13px; color: var(--text-soft); margin-bottom: 12px; }
.tg-seg { display: inline-flex; flex-wrap: wrap; overflow: hidden; border: 1px solid var(--tg-divider); border-radius: 12px; }
.tg-seg-opt { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; background: transparent;
  border: none; border-right: 1px solid var(--tg-divider); padding: 7px 12px; font-size: 12px; cursor: pointer; color: var(--text-soft);
  font-family: inherit; }
.tg-seg-opt:last-child { border-right: none; }
.tg-seg-opt--on { background: var(--tg-badge); color: white; }
.tg-seg-opt:disabled { cursor: default; opacity: .7; }
.tg-seg-name { font-weight: 700; }
.tg-seg-shots { font-size: 10px; opacity: .8; }
.tg-badge { text-align: center; flex: none; background: var(--tg-badge); color: white;
  border-radius: 12px; padding: 9px 15px; white-space: nowrap; }
.tg-badge-name { font-family: var(--font-display); font-weight: 700; font-size: 14px; }
.tg-badge-level { font-size: 10px; opacity: .85; }

.tg-paper { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 12.5px; color: var(--text-soft); margin-bottom: 18px; }
.tg-paper-input { width: 110px; min-height: 32px; padding: 5px 10px; font-size: 13px; color: var(--text);
  background: var(--bg); border: 1px solid var(--tg-divider); border-radius: 999px; }
.tg-paper-btn { font-family: inherit; font-size: 12.5px; font-weight: 700; border-radius: 999px; padding: 7px 14px;
  cursor: pointer; background: transparent; border: 1px solid var(--tg-divider); color: var(--text); }
.tg-paper-btn:disabled { opacity: .5; cursor: default; }

.tg-track-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.tg-track-title { font-family: var(--font-display); font-weight: 700; font-size: 17px; color: white; }
.tg-track-stat { font-size: 13px; color: var(--text-soft); }
.tg-bar { width: 100%; height: 8px; border-radius: 999px; background: var(--bg); overflow: hidden; margin-bottom: 14px; }
.tg-bar-fill { height: 100%; border-radius: 999px; background: var(--accent); transition: width .3s ease; }

.tg-rows { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }

.tg-stick { background: var(--tg-accent2-100); border-radius: 12px; padding: 12px 14px; margin-bottom: 14px; }
.tg-stick-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
.tg-stick-label { font-weight: 700; font-size: 13px; color: var(--ice); }
.tg-stick-dots { display: flex; gap: 4px; margin-bottom: 10px; }
.tg-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--tg-accent2-400); }
.tg-dot--on { background: var(--accent); }
.tg-stick-count { font-size: 12px; color: var(--text-soft); }
.tg-stick-btn { width: 100%; font-family: inherit; font-weight: 700; font-size: 13px; border-radius: 999px;
  padding: 10px; cursor: pointer; background: var(--accent); color: white; border: none; min-height: 40px; }
.tg-stick-btn:disabled { opacity: .5; cursor: default; }
.tg-row { display: flex; align-items: center; gap: 8px; }
.tg-row-label { width: 104px; flex: none; font-weight: 700; font-size: 13.5px; }
.tg-row-count { font-family: var(--font-display); font-weight: 700; font-size: 20px; width: 34px; flex: none; }
.tg-row-btn { font-family: inherit; font-weight: 700; font-size: 15px; border-radius: 999px; padding: 8px 4px; flex: 1; max-width: 96px;
  cursor: pointer; background: transparent; border: 1px solid var(--tg-divider); color: var(--text); min-height: 44px; }
.tg-row-btn:hover { background: rgba(255,255,255,0.06); }
.tg-row-today { display: block; font-size: 11.5px; font-weight: 500; color: var(--text-soft); }

.tg-session-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 12px 0; border-top: 1px solid var(--tg-divider); border-bottom: 1px solid var(--tg-divider); margin-bottom: 16px; font-size: 13.5px; }
.tg-log { font-family: var(--font-display); font-weight: 700; font-size: 14px; border: none; border-radius: 999px;
  padding: 10px 20px; cursor: pointer; background: var(--accent); color: white; }
.tg-log:disabled { opacity: .45; cursor: default; }

.tg-fill-note { font-size: 13px; color: var(--text-soft); margin-bottom: 10px; }
.tg-cel { position: fixed; inset: 0; background: rgba(0,0,0,.72); display: flex;
  align-items: center; justify-content: center; z-index: 70; padding: 20px; }
.tg-cel-card { background: var(--surface); color: var(--text); border: 0.5px solid var(--border-dim); border-radius: 20px; padding: 34px 28px;
  text-align: center; max-width: 340px; animation: tgPop .55s cubic-bezier(.34,1.56,.64,1); }
@keyframes tgPop { 0% { transform: scale(.6); opacity: 0 } 60% { transform: scale(1.06) } 100% { transform: scale(1); opacity: 1 } }
.tg-cel-emoji { font-size: 60px; margin-bottom: 14px; }
.tg-cel-name { font-family: var(--font-display); font-weight: 700; font-size: 21px; margin-bottom: 6px; color: white; }
.tg-cel-sub { font-size: 13px; color: var(--text-soft); margin-bottom: 20px; line-height: 1.45; }
.tg-cel-btn { font-family: var(--font-display); font-weight: 700; border: none; border-radius: 999px;
  padding: 12px 24px; color: white; background: var(--accent); font-size: 15px; cursor: pointer; }
`
