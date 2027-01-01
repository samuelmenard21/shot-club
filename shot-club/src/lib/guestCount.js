// Counting before signing in. Shots live in this browser until the player signs
// in, then applyGuestCount() moves them into the account.
import { getSpec } from './challengeSpecs'
import { logShots, setLifetimeShots } from './shots'

const KEY = 'guestCount'
export const GUEST_TYPES = ['Wrist', 'Snap', 'Slap', 'Backhand']

export function emptyGuest(challenge = '1k') {
  return { challenge, paper: 0, shots: { Wrist: 0, Snap: 0, Slap: 0, Backhand: 0 }, history: [] }
}

const whole = (n) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0)

export function readGuest() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY))
    if (!raw) return null
    const g = emptyGuest(getSpec(raw.challenge) ? raw.challenge : '1k')
    g.paper = whole(raw.paper)
    GUEST_TYPES.forEach((t) => { g.shots[t] = whole(raw.shots?.[t]) })
    g.history = Array.isArray(raw.history) ? raw.history.slice(-20) : []
    return g
  } catch { return null }
}

// Returns false when the browser refuses to store it (private mode, full disk).
export function saveGuest(g) {
  try { localStorage.setItem(KEY, JSON.stringify(g)); return true } catch { return false }
}

export function clearGuest() {
  try { localStorage.removeItem(KEY) } catch {}
}

export function guestTotal(g) {
  return g ? g.paper + GUEST_TYPES.reduce((s, t) => s + g.shots[t], 0) : 0
}

let inFlight = null

// Each part is cleared from the browser as soon as it is saved, so a dropped
// connection half way can be retried without counting anything twice.
export function applyGuestCount(playerId) {
  if (!playerId) return Promise.resolve(0)
  if (!inFlight) inFlight = move(playerId).finally(() => { inFlight = null })
  return inFlight
}

async function move(playerId) {
  const g = readGuest()
  const total = guestTotal(g)
  if (!total) return 0
  g.history = []
  if (g.paper) {
    await setLifetimeShots(playerId, g.paper)
    g.paper = 0
    saveGuest(g)
  }
  for (const t of GUEST_TYPES) {
    if (!g.shots[t]) continue
    await logShots({ playerId, shotType: t, count: g.shots[t] })
    g.shots[t] = 0
    saveGuest(g)
  }
  clearGuest()
  return total
}
