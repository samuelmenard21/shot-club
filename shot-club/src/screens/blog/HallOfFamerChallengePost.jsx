import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { setSEO, addStructuredData, CANONICAL_URL } from '../../lib/seo'
import AuthorBio from '../../components/AuthorBio'
import SEOFooter from '../../components/SEOFooter'

export default function HallOfFamerChallengePost() {
  const nav = useNavigate()

  useEffect(() => {
    setSEO({
      title: 'After 10,000 Hockey Shots: What to Work On Next',
      description: 'Finished 10,000 shots? How to rest, test your shot, find your weak spots and pick a next goal that is more than a bigger number.',
      url: `${CANONICAL_URL}/blog/hall-of-famer-challenge`,
      type: 'article',
    })
    addStructuredData([
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: 'After 10,000 Hockey Shots: What to Work On Next',
        description: 'Finished 10,000 shots? How to rest, test your shot, find your weak spots and pick a next goal that is more than a bigger number.',
        datePublished: '2026-08-02',
        dateModified: '2027-01-01',
        author: { '@type': 'Organization', name: 'Hockey Shot Challenge' },
        publisher: { '@type': 'Organization', name: 'Hockey Shot Challenge', url: 'https://hockeyshotchallenge.com' },
        url: `${CANONICAL_URL}/blog/hall-of-famer-challenge`,
        mainEntityOfPage: `${CANONICAL_URL}/blog/hall-of-famer-challenge`,
        articleSection: 'Training Challenges',
        keywords: 'after 10000 shots, hockey shooting practice plan, shot accuracy test',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://hockeyshotchallenge.com' },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${CANONICAL_URL}/blog` },
          { '@type': 'ListItem', position: 3, name: 'After 10,000 Shots', item: `${CANONICAL_URL}/blog/hall-of-famer-challenge` },
        ],
      },
    ])
  }, [])

  return (
    <div className="post-wrap">
      <nav className="post-nav">
        <button className="post-back" onClick={() => nav('/blog')}>← All guides</button>
        <button className="post-nav-cta" onClick={() => nav('/hockey-shot-counter/?challenge=10k&src=blog')}>Count shots →</button>
      </nav>

      <article className="post-article">
        <header className="post-header">
          <div className="post-eyebrow">CHALLENGES · FOR PLAYERS</div>
          <h1 className="post-title">After 10,000 Hockey Shots: What to Work On Next</h1>
          <p className="post-subtitle">You filled in every box. Here is how to keep getting better without just doubling the number.</p>
          <p className="post-date">Updated January 2027</p>
        </header>

        <div className="post-body">
          <p><strong>After 10,000 shots, take a few easy days, test your shot, then pick one weak spot and work on that.</strong> A smaller goal you aim at is more useful than another 10,000 shots taken the same way.</p>
          <p>Still working toward it? The <a href="/10000-shot-hall-of-famer-challenge/">10,000 shot challenge page</a> has the weekly plan, the printable PDF sheet and the counter.</p>

          <h2>Take a few easy days first</h2>
          <p>Shooting about 200 pucks a day for 7 weeks is a lot of the same motion. Put the stick down for a few days, or just stickhandle for fun. If a wrist, shoulder or back hurts, stop and get it checked before you start again.</p>

          <h2>Test your shot with 40 pucks</h2>
          <p>You know how many shots you took. Now find out how many go where you want. Pick one corner of the net, stand in the same spot, and take 10 of each:</p>
          <ul>
            <li>10 wrist shots</li>
            <li>10 snap shots</li>
            <li>10 backhands</li>
            <li>10 slap shots, or 10 more snap shots if slap shots aren't used at your age</li>
          </ul>
          <p>Write down how many out of 10 hit the corner. The lowest score is what you work on next. Keep the paper, because you will do the same test again in four weeks.</p>

          <h2>Pick your next goal</h2>
          <div style={{ overflowX: 'auto', marginBottom: 20 }}>
            <table className="post-table">
              <thead><tr><th>What the test showed</th><th>What to do for four weeks</th></tr></thead>
              <tbody>
                <tr><td>Backhand is the lowest</td><td>Start every session with 20 backhands, before your arms are tired.</td></tr>
                <tr><td>You miss the corner a lot</td><td>Move closer until you hit 6 out of 10, then take one step back.</td></tr>
                <tr><td>Good standing still, not when moving</td><td>Take two steps or a quick stickhandle before every shot.</td></tr>
                <tr><td>Accurate but slow to shoot</td><td>Have someone pass to you, and shoot without stopping the puck.</td></tr>
              </tbody>
            </table>
          </div>

          <h2>Use a smaller number</h2>
          <p>Try the <a href="/2500-shot-pro-challenge/">2,500 shot challenge</a>, and only color in a box when the shots were aimed at a target. It takes about four weeks, which is just right for your second test. Count only the shots that hit if you want it harder.</p>

          <h2>For parents</h2>
          <p>Mark the finish. Sign the sheet, take a photo and put it on the fridge. Then let your player choose what comes next, even if that is a break or another sport. Nobody has to roll straight into the next challenge.</p>

          <h2>Keep reading</h2>
          <ul>
            <li><a href="/blog/7-off-ice-drills/">7 off-ice drills for shot accuracy</a></li>
            <li><a href="/blog/burnout-prevention/">Signs your kid is doing too much</a></li>
            <li><a href="/how-many-shots-per-day/">How many shots to take per day, by age</a></li>
          </ul>

          <div className="post-cta-block">
            <p>Ready for the next one?</p>
            <button className="post-cta" onClick={() => nav('/hockey-shot-counter/?challenge=2_5k&src=blog')}>Start a 2,500 shot count →</button>
            <p className="post-cta-hint">Free, with no sign-up. Or <a href="/printable-hockey-shot-tracker/">print a sheet</a>.</p>
          </div>
        </div>
      </article>

      <AuthorBio />

      <SEOFooter />

      <footer className="post-footer">
        <button className="post-foot-link" onClick={() => nav('/blog')}>← All guides</button>
        <button className="post-foot-link" onClick={() => nav('/')}>Home</button>
      </footer>

      <style>{styles}</style>
    </div>
  )
}

const styles = `
.post-wrap {
  min-height: 100dvh;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-body);
  overflow-x: hidden;
}
body:has(.post-wrap) { background: var(--bg) !important; }

.post-nav {
  display: flex; justify-content: space-between; align-items: center;
  padding: 16px 20px; max-width: 720px; margin: 0 auto;
}
.post-back { color: #8899b4; font-size: 15px; background: transparent; }
.post-back:hover { color: white; }
.post-nav-cta {
  background: var(--accent); color: white;
  padding: 10px 18px; border-radius: 10px;
  font-family: var(--font-display); font-size: 14px; font-weight: 700;
}

.post-article {
  max-width: 680px; margin: 0 auto; padding: 0 20px 60px;
}
.post-header { text-align: center; padding: 32px 0 40px; }
.post-eyebrow {
  font-size: 12px; font-weight: 700; letter-spacing: 2px;
  color: #60a5fa; margin-bottom: 16px;
}
.post-title {
  font-family: var(--font-display);
  font-size: clamp(26px, 5vw, 40px);
  font-weight: 800; color: white;
  line-height: 1.1; letter-spacing: -0.3px;
  margin-bottom: 10px;
}
.post-subtitle {
  font-size: 18px; color: #8899b4; margin-bottom: 10px;
}
.post-date { font-size: 13px; color: #4a6080; }

.post-body p {
  font-size: 17px; line-height: 1.7; color: #c8d8f0;
  margin-bottom: 20px;
}
.post-body em { color: #e8f0ff; }
.post-body h2 {
  font-family: var(--font-display);
  font-size: clamp(20px, 3vw, 26px);
  font-weight: 800; color: white;
  margin: 36px 0 14px; letter-spacing: 0.1px;
}
.post-body ul {
  margin: 0 0 24px 0; padding-left: 20px;
}
.post-body li {
  font-size: 17px; line-height: 1.7; color: #c8d8f0;
  margin-bottom: 10px;
}
.post-body strong { color: white; font-weight: 600; }

.post-body a { color: #60a5fa; }
.post-table { width: 100%; border-collapse: collapse; font-size: 16px; line-height: 1.5; color: #c8d8f0; }
.post-table th, .post-table td { text-align: left; vertical-align: top; padding: 12px 14px; border: 1px solid #1e3a6a; }
.post-table th { color: white; background: #0f1624; }

.post-callout {
  background: #0f1624;
  border: 1px solid #1e3a6a;
  border-left: 3px solid var(--accent);
  border-radius: 12px;
  padding: 20px 22px;
  margin: 28px 0;
}
.post-callout-title {
  font-family: var(--font-display);
  font-size: 18px; font-weight: 800; color: white;
  margin-bottom: 8px;
}
.post-callout p { margin: 0; }

.post-inline-link {
  background: transparent; color: var(--accent);
  font-size: inherit; font-family: inherit;
  text-decoration: underline; text-underline-offset: 3px;
  cursor: pointer; padding: 0;
}
.post-inline-link:hover { color: white; }

.post-cta-block {
  background: #0a1220;
  border: 1px solid #1a2847;
  border-radius: 16px;
  padding: 28px 24px;
  text-align: center;
  margin-top: 40px;
}
.post-cta-block p { color: #a8b8d0; margin-bottom: 16px; }
.post-cta {
  display: inline-block;
  background: var(--accent); color: white;
  padding: 16px 28px; border-radius: 12px;
  font-family: var(--font-display);
  font-size: 17px; font-weight: 700;
  margin-bottom: 16px;
  transition: transform 0.1s;
}
.post-cta:active { transform: scale(0.98); }
.post-cta-hint { font-size: 14px; color: #6b7fa8; margin: 0; }

.post-footer {
  border-top: 1px solid #1a2035;
  padding: 24px 20px;
  max-width: 680px; margin: 0 auto;
  display: flex; justify-content: space-between;
}
.post-foot-link { color: #4a6080; font-size: 14px; background: transparent; }
.post-foot-link:hover { color: white; }
`
