import { useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { setSEO } from '../lib/seo'
import { CHALLENGE_LIST } from '../lib/challengeSpecs'
import SEOFooter from '../components/SEOFooter'

// #rrggbb -> rgba(), so one accent per challenge drives every tint on the card.
function rgba(hex, alpha) {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

const CHALLENGE_PATHS = {
  '1k': '/1000-shot-rookie-challenge/',
  '2_5k': '/2500-shot-pro-challenge/',
  '5k': '/5000-shot-elite-challenge/',
  '10k': '/10000-shot-hall-of-famer-challenge/',
}

export default function ChallengeSelector() {
  const nav = useNavigate()

  useEffect(() => {
    setSEO({
      title: 'Hockey Shot Challenges: 1,000 to 10,000 Shots',
      description: 'Rookie, Pro, Elite, or Hall of Famer — pick your hockey shot challenge, track your progress, and join the leaderboard.',
      url: 'https://hockeyshotchallenge.com/challenges/',
    })
  }, [])

  const challenges = CHALLENGE_LIST.map((s) => ({
    id: s.id,
    title: `${s.total.toLocaleString()} Shot Challenge`,
    subtitle: s.label,
    shots: s.total,
    weeks: s.weeks,
    description: s.blurb,
    pace: `${s.perDay} a day`,
    accent: s.badge,
    label_color: { '1k': '#9db07a', '2_5k': '#e08a4f', '5k': '#d9784a', '10k': '#d4af6a' }[s.id],
    path: CHALLENGE_PATHS[s.id],
  }))

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', color: 'var(--text)', fontFamily: 'var(--font-body)' }}>
      {/* NAV */}
      <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 16px', maxWidth: '1200px', margin: '0 auto' }}>
        <button
          style={{ fontSize: 'clamp(15px, 4vw, 18px)', fontWeight: 700, background: 'transparent', cursor: 'pointer', color: 'white', border: 'none', padding: 0, textAlign: 'left', lineHeight: 1.15 }}
          onClick={() => nav('/')}
        >
          🏒 Hockey Shot Challenge
        </button>
        <button
          style={{ background: 'var(--accent)', color: 'white', padding: '10px 16px', borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: 'pointer', border: 'none', whiteSpace: 'nowrap', flexShrink: 0 }}
          onClick={() => nav('/hockey-shot-counter/?src=challenges')}
        >
          Start →
        </button>
      </nav>

      {/* HERO */}
      <section style={{ maxWidth: '1000px', margin: '0 auto', padding: '28px 16px 24px', textAlign: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 2, color: 'var(--accent)', marginBottom: 12 }}>
          PICK YOUR CHALLENGE
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(26px, 7vw, 52px)', fontWeight: 800, color: 'white', lineHeight: 1.12, marginBottom: 12 }}>
          Choose Your Shot Challenge
        </h1>
        <p style={{ fontSize: 15, lineHeight: 1.5, color: 'var(--text-soft)', marginBottom: 0, maxWidth: 560, marginLeft: 'auto', marginRight: 'auto' }}>
          Pick a challenge level, track your progress, and join the leaderboard.
        </p>
      </section>

      {/* CHALLENGE CARDS */}
      <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 16px 48px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 16 }}>
        {challenges.map((c) => (
          <Link
            key={c.id}
            to={c.path}
            style={{
              background: `linear-gradient(135deg, ${rgba(c.accent, 0.1)} 0%, ${rgba(c.accent, 0.05)} 100%)`,
              border: `1.5px solid ${rgba(c.accent, 0.3)}`,
              borderRadius: 16,
              padding: 'clamp(18px, 5vw, 28px)',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              textAlign: 'left',
              textDecoration: 'none',
              color: 'white',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)'
              e.currentTarget.style.borderColor = `${rgba(c.accent, 0.6)}`
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.borderColor = `${rgba(c.accent, 0.3)}`
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, color: c.label_color, marginBottom: 8, textTransform: 'uppercase' }}>
              {c.subtitle}
            </div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(20px, 5.5vw, 24px)', fontWeight: 800, marginBottom: 8 }}>
              {c.title}
            </h3>
            <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--text-soft)', marginBottom: 16 }}>
              {c.description}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <div>
                <div style={{ fontSize: 11, letterSpacing: 0.6, color: 'var(--text-mute)' }}>TARGET</div>
                <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--ice)' }}>{c.shots.toLocaleString()}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, letterSpacing: 0.6, color: 'var(--text-mute)' }}>PACE</div>
                <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--ice)' }}>{c.pace}</div>
              </div>
            </div>
            <div
              style={{
                marginTop: 24,
                width: '100%',
                background: `${rgba(c.accent, 0.9)}`,
                color: 'white',
                borderRadius: 10,
                padding: '14px 20px',
                fontWeight: 800,
                fontSize: 15,
                textAlign: 'center',
              }}
            >
              See the challenge
            </div>
          </Link>
        ))}
      </section>

      {/* FOOTER CTA */}
      <section style={{ maxWidth: '1000px', margin: '0 auto', padding: '60px 20px', textAlign: 'center', background: 'rgba(61, 214, 140, 0.05)', borderRadius: 16, marginBottom: 60 }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(24px, 6vw, 36px)', fontWeight: 800, color: 'white', marginBottom: 16 }}>
          Running a League Challenge?
        </h2>
        <p style={{ fontSize: 16, color: 'var(--text-soft)', marginBottom: 24, maxWidth: 600, marginLeft: 'auto', marginRight: 'auto' }}>
          Associations and leagues can set up branded leaderboards for their members — completely free. We handle the tech, you keep the community.
        </p>
        <button
          onClick={() => nav('/association-partnership')}
          style={{
            background: 'var(--accent)',
            color: 'white',
            border: 'none',
            borderRadius: 10,
            padding: '14px 28px',
            fontWeight: 700,
            fontFamily: 'var(--font-display)',
            fontSize: 16,
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)'
            e.currentTarget.style.boxShadow = '0 8px 16px rgba(41, 121, 255, 0.3)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = 'none'
          }}
        >
          Set Up Your League Challenge
        </button>
      </section>

      <section style={{ borderTop: '1px solid var(--border-dim)', padding: '40px 20px' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 20, marginBottom: 32 }}>
            <div>
              <h3 style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--text-mute)', marginBottom: 12 }}>Learn</h3>
              <button onClick={() => nav('/blog')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left', marginBottom: 8 }}>Guides & Tips</button>
              <button onClick={() => nav('/about')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left' }}>About</button>
            </div>
            <div>
              <h3 style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--text-mute)', marginBottom: 12 }}>For Players</h3>
              <button onClick={() => nav('/player')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left', marginBottom: 8 }}>Player Guide</button>
              <button onClick={() => nav('/')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left' }}>Home</button>
            </div>
            <div>
              <h3 style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--text-mute)', marginBottom: 12 }}>Organizations</h3>
              <button onClick={() => nav('/for-clubs')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left', marginBottom: 8 }}>For Clubs</button>
              <button onClick={() => nav('/coach')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--ice)', fontSize: 14, cursor: 'pointer', textAlign: 'left' }}>For Coaches</button>
            </div>
          </div>
        </div>
      </section>

      <SEOFooter />
    </div>
  )
}
