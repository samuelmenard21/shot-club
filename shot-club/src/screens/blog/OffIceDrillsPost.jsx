import { useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { setSEO, addStructuredData, CANONICAL_URL } from '../../lib/seo'
import AuthorBio from '../../components/AuthorBio'
import SEOFooter from '../../components/SEOFooter'

const GROUPS = [
  { id: 'shoot', title: 'Shooting drills' },
  { id: 'hands', title: 'Stickhandling and passing drills' },
  { id: 'feet', title: 'Footwork and strength drills' },
  { id: 'fun', title: 'Fun hockey games for kids' },
]

const DRILLS = [
  { group: 'shoot', name: 'Four corners', builds: 'Accuracy', time: '10 minutes', need: 'Net or wall, tape',
    how: 'Tape a target in each corner of the net. Take 10 wrist shots at each one from about 10 feet and count your hits. Write the score down so you can try to beat it next time.',
    harder: 'step back 5 feet, or move to the next corner only after two hits in a row.' },
  { group: 'shoot', name: 'Quick release', builds: 'Fast shots', time: '5 minutes', need: '10 pucks',
    how: 'Line up 10 pucks. Shoot them one after another without stopping to settle each one. Rest for a minute and go again, three times in all.',
    harder: 'pull the puck in toward your feet before each shot to change the angle.' },
  { group: 'shoot', name: 'Backhand set', builds: 'Backhand', time: '5 minutes', need: 'Net or wall',
    how: 'Take 25 backhand shots from close in. Start low and slow, and follow through toward the target.',
    harder: 'aim above a strip of tape one foot off the ground.' },
  { group: 'hands', name: 'Figure eight', builds: 'Soft hands', time: '5 minutes', need: 'Ball, 2 objects',
    how: 'Put two gloves or cups about two feet apart. Move the ball around them in a figure eight for 30 seconds, rest for 30, and repeat five times.',
    harder: 'keep your eyes up and read a sign across the room.' },
  { group: 'hands', name: 'Obstacle stickhandling', builds: 'Puck control', time: '5 minutes', need: 'Ball, 6 objects',
    how: 'Scatter six objects on the floor and move the ball through them any way you like. Change direction often and use both sides of the blade.',
    harder: 'use only your top hand for 20 seconds at a time.' },
  { group: 'hands', name: 'Wall passing', builds: 'Passing and catching', time: '5 minutes', need: 'Solid wall, ball',
    how: 'Stand 6 feet from the wall. Pass, catch the rebound softly, and pass again. Do 20 on your forehand and 20 on your backhand.',
    harder: 'pass it back in one touch without stopping the ball.' },
  { group: 'feet', name: 'Quick feet', builds: 'Foot speed', time: '5 minutes', need: 'Tape or chalk',
    how: 'Mark a line on the ground. Hop or step over it and back as fast as you can for 20 seconds, then rest for 40. Do five rounds.',
    harder: 'go side to side on one foot.' },
  { group: 'feet', name: 'Skater jumps', builds: 'Leg power and balance', time: '5 minutes', need: 'Flat, dry ground',
    how: 'Push off one foot and land softly on the other, like a skating stride. Hold each landing for one second. Do 10 on each side, three times.',
    harder: 'jump wider, but only if you can still hold the landing.' },
  { group: 'fun', name: 'Knockout', builds: 'Accuracy under pressure', time: '10 minutes', need: 'Plastic bottles',
    how: 'Stand six empty plastic bottles in the net. Take turns shooting, and the player who knocks down the most wins.',
    harder: 'call which bottle you are aiming at before you shoot.' },
  { group: 'fun', name: 'Beat the clock', builds: 'Speed and hands', time: '10 minutes', need: 'Timer, 3 objects',
    how: 'Stickhandle around three objects, then shoot. Time each run and try to beat your best.',
    harder: 'a missed shot adds five seconds.' },
]

// Same questions as the FAQ schema in scripts/prerender.js. Keep the two the same.
const FAQ = [
  { q: 'Can you practice hockey without ice?', a: 'Yes. Shooting, stickhandling, passing and footwork can all be practiced at home. Skating is the main thing you still need ice for.' },
  { q: 'How long should an off-ice hockey session be?', a: '20 to 30 minutes is plenty for most kids. Three or four short sessions a week are easier to keep up than one long one.' },
  { q: 'What do you need for off-ice hockey drills?', a: 'A stick, a ball or a few pucks, and something safe to shoot at. A smooth board or shooting pad helps pucks slide, but it is not required. A ball works on rough ground.' },
]

export default function OffIceDrillsPost() {
  const nav = useNavigate()

  useEffect(() => {
    setSEO({
      title: 'Off-Ice Hockey Drills: 10 You Can Do at Home',
      description: 'Ten off-ice hockey drills for a driveway, garage or basement. Shooting, stickhandling, passing and footwork, with times, gear and a simple weekly plan.',
      url: `${CANONICAL_URL}/blog/off-ice-drills`,
      type: 'article',
    })
    addStructuredData({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'Off-Ice Hockey Drills: 10 You Can Do at Home',
      description: 'Ten off-ice hockey drills for a driveway, garage or basement, with times, gear and a weekly plan.',
      datePublished: '2026-08-01',
      dateModified: '2027-01-01',
      author: { '@type': 'Person', name: 'Sam Menard', url: 'https://www.linkedin.com/in/sammenard/' },
      publisher: { '@type': 'Organization', name: 'Hockey Shot Challenge', url: 'https://hockeyshotchallenge.com' },
      keywords: 'hockey drills, off-ice hockey training, stickhandling drills, hockey practice at home, youth hockey training',
    })
  }, [])

  return (
    <div className="post-wrap">
      <nav className="post-nav">
        <button className="post-back" onClick={() => nav('/blog')}>← All guides</button>
        <button className="post-nav-cta" onClick={() => nav('/hockey-shot-counter/?src=blog')}>Start free →</button>
      </nav>

      <article className="post-article">
        <header className="post-header">
          <div className="post-eyebrow">HOCKEY DRILLS</div>
          <h1 className="post-title">Off-Ice Hockey Drills You Can Do at Home</h1>
          <p className="post-subtitle">Ten drills for a driveway, garage or basement</p>
          <p className="post-date">Updated January 2027</p>
        </header>

        <div className="post-body">
          <p><strong>The most useful off-ice hockey drills at home are target shooting, stickhandling around objects, wall passing, and short footwork and strength work.</strong> A good session takes 20 to 30 minutes. You need a stick, a ball or a few pucks, and something safe to shoot at.</p>

          <h2>All ten drills at a glance</h2>
          <div className="drill-table">
            <table>
              <thead><tr><th>Drill</th><th>Builds</th><th>Time</th><th>You need</th></tr></thead>
              <tbody>
                {DRILLS.map((d, i) => (
                  <tr key={d.name}><td><a href={`#drill-${i + 1}`}>{d.name}</a></td><td>{d.builds}</td><td>{d.time}</td><td>{d.need}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          {GROUPS.map((g) => (
            <section key={g.title}>
              <h2>{g.title}</h2>
              {DRILLS.map((d, i) => d.group === g.id && (
                <div key={d.name} id={`drill-${i + 1}`}>
                  <h3>{i + 1}. {d.name}</h3>
                  <p>{d.how}</p>
                  <p><strong>Make it harder:</strong> {d.harder}</p>
                </div>
              ))}
            </section>
          ))}

          <h2>A simple week of off-ice practice</h2>
          <ul>
            <li><strong>Monday:</strong> 50 shots at a target, then 5 minutes of stickhandling.</li>
            <li><strong>Wednesday:</strong> wall passing, then quick feet.</li>
            <li><strong>Friday:</strong> 50 shots, half of them backhands.</li>
            <li><strong>Weekend:</strong> play shootout or knockout with a friend.</li>
          </ul>
          <p>Rest on the other days, or any day something hurts. Not sure how many shots is right? See <a href="/how-many-shots-per-day/">how many shots a day to take at each age</a>.</p>

          <h2>Keep count of your shots</h2>
          <p>Counting gives each session a goal. Use the free <Link to="/hockey-shot-counter/?src=drills">hockey shot counter</Link> on your phone, with no sign-up, or <Link to="/printable-hockey-shot-tracker/">print a tracker sheet</Link> and color in a box for every 50 shots. A first goal many players pick is the <Link to="/1000-shot-rookie-challenge/">1,000 shot challenge</Link>, which takes about three weeks at 50 shots a day.</p>

          <h2>Questions</h2>
          {FAQ.map((f) => (<div key={f.q}><h3>{f.q}</h3><p>{f.a}</p></div>))}

          <p>For shooting only, read <Link to="/blog/7-off-ice-drills/">7 drills for shot accuracy</Link>.</p>
        </div>

        <AuthorBio />

      <SEOFooter />


        <div className="post-footer">
          <button className="post-foot-link" onClick={() => nav('/blog')}>← All guides</button>
          <button className="post-foot-cta" onClick={() => nav('/hockey-shot-counter/?src=blog')}>Start counting shots →</button>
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
.post-date { font-size: 13px; color: #4a6080; }
.post-body { font-size: 16px; line-height: 1.7; color: #d0dce8; }
.post-body p { margin-bottom: 18px; }
.post-body h2 { font-family: var(--font-display); font-size: 24px; font-weight: 700; color: white; margin: 28px 0 16px; }
.post-body h3 { font-family: var(--font-display); font-size: 20px; font-weight: 700; color: white; margin: 22px 0 6px; scroll-margin-top: 16px; }
.post-body a { color: #7fb2ff; }
.post-body ul { margin: 0 0 18px 20px; }
.drill-table { overflow-x: auto; border: 1px solid var(--border-dim); border-radius: 12px; margin-bottom: 24px; }
.drill-table table { width: 100%; min-width: 520px; border-collapse: collapse; font-size: 15px; }
.drill-table th, .drill-table td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--border-dim); }
.drill-table tr:last-child td { border-bottom: none; }
.post-body strong { font-weight: 600; color: white; }
.post-footer { border-top: 1px solid #1a2035; padding: 24px 0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-top: 40px; }
.post-foot-link { color: #4a6080; font-size: 14px; background: transparent; cursor: pointer; }
.post-foot-link:hover { color: white; }
.post-foot-cta { background: var(--accent); color: white; padding: 12px 20px; border-radius: 10px; font-family: var(--font-display); font-size: 15px; font-weight: 700; cursor: pointer; }
`
