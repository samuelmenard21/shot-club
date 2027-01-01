import { boxCount, milestonesFor } from '../lib/challengeSpecs'

const ROWS = 5 // same row count as the printed sheet, whatever the level

// The boxes that fill in as shots are counted. Used by the signed-in tracker and
// the no-sign-up counter, and laid out like the printed sheet.
export default function ShotGrid({ spec, shots }) {
  const { total, step } = spec
  const boxes = boxCount(spec)
  const cols = boxes / ROWS
  const medals = milestonesFor(spec)
  const filled = Math.min(boxes, Math.floor(shots / step))
  const into = shots % step

  return (
    <div className="sg" role="img" aria-label={`${filled} of ${boxes} boxes filled`}>
      {Array.from({ length: ROWS }, (_, r) => (
        <div key={r} className="sg-row">
          <div className="sg-target">{Math.round((total * (r + 1)) / ROWS).toLocaleString()}</div>
          <div className="sg-boxes" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
            {Array.from({ length: cols }, (_, c) => {
              const n = r * cols + c + 1
              const isFilled = n <= filled
              const isCheckpoint = c === cols - 1
              const medal = medals.find((m) => m.box === n)
              return (
                <div
                  key={n}
                  className={`sg-box${cols < 10 ? ' sg-box--wide' : ''}`}
                  style={{
                    borderColor: isFilled ? spec.badge : isCheckpoint ? 'var(--border)' : 'var(--border-dim)',
                    background: isFilled ? spec.badge : isCheckpoint ? 'var(--surface-raised)' : 'var(--bg)',
                  }}
                  title={`${(n * step).toLocaleString()} shots`}
                >
                  {isFilled && <span className="sg-check">✓</span>}
                  {medal && !isFilled && <span className="sg-medal">{medal.emoji}</span>}
                  {n === filled + 1 && into > 0 && (
                    <span className="sg-partial" style={{ height: `${(into / step) * 100}%`, background: spec.badge }} />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ))}
      <style>{styles}</style>
    </div>
  )
}

const styles = `
.sg { display: flex; flex-direction: column; gap: 9px; margin-bottom: 14px; }
.sg-row { display: flex; align-items: center; gap: 10px; }
.sg-target { width: 44px; font-size: 11px; color: var(--text-soft); text-align: right; flex: none; }
.sg-boxes { display: grid; gap: 6px; flex: 1; min-width: 0; }
.sg-box { position: relative; aspect-ratio: 1; border-radius: 8px; border: 2px solid; overflow: hidden;
  display: flex; align-items: center; justify-content: center; transition: background .2s ease, border-color .2s ease; }
.sg-box--wide { aspect-ratio: auto; height: 46px; }
.sg-check { color: white; font-weight: 800; font-size: 15px; z-index: 2; position: relative; }
.sg-medal { font-size: 13px; line-height: 1; z-index: 2; position: relative; }
.sg-partial { position: absolute; left: 0; right: 0; bottom: 0; opacity: .55; }
@media (max-width: 480px) {
  .sg-boxes { gap: 4px; }
  .sg-box { border-radius: 6px; border-width: 1.5px; }
  .sg-target { width: 38px; }
  .sg-row { gap: 8px; }
}
@media (prefers-reduced-motion: reduce) { .sg-box { transition: none; } }
`
