import { useEffect, useState } from 'react'
import { Panda } from './Panda'
import { Math as TeX } from './Math'

const SCENES = [
  {
    label: '✏️ Circle a problem',
    url: 'docs.google.com/document/d/ps4-calculus',
    caption: 'Draw around any math on the page — panda crops just your circle and teaches it back one step at a time.'
  },
  {
    label: '📝 Highlight a sentence',
    url: 'docs.google.com/document/d/essay-draft',
    caption: 'Select your own sentence, pick a move, and get rewrites with word-level diffs — green added, struck removed.'
  },
  {
    label: '⏱ Feed the streak',
    url: 'classroom.google.com/c/ps4-materials',
    caption: 'The focus timer banks bamboo every 25 minutes and keeps your streak and panda health alive.'
  }
]
const SCENE_MS = 9000

export function LiveDemo() {
  const [scene, setScene] = useState(0)
  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(
    () => !(typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  )

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => setProgress((p) => Math.min(1, p + 100 / SCENE_MS)), 100)
    return () => window.clearInterval(id)
  }, [playing])
  useEffect(() => {
    if (progress >= 1 && playing) {
      setScene((s) => (s + 1) % SCENES.length)
      setProgress(0)
    }
  }, [progress, playing])

  const jump = (i: number) => {
    setScene(i)
    setProgress(0)
  }
  const p = progress
  const timerSec = Math.min(1500, 1470 + Math.floor(p * 60))
  const clock = `${String(Math.floor(timerSec / 60)).padStart(2, '0')}:${String(timerSec % 60).padStart(2, '0')}`

  return (
    <div className="card overflow-hidden shadow-lift">
      {/* browser chrome */}
      <div className="flex items-center gap-3 border-b border-panda-gray/50 bg-paperDeep/80 px-4 py-2.5">
        <div className="flex gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-berry/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-bamboo/80" />
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-panda-gray/60 bg-white px-3 py-1 text-[11.5px] font-bold text-inkSoft">
          <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden>
            <rect x="1" y="5" width="8" height="6" rx="1.5" fill="#3F8F52" />
            <path d="M3 5V3.5a2 2 0 014 0V5" stroke="#3F8F52" strokeWidth="1.4" fill="none" />
          </svg>
          <span className="truncate">{SCENES[scene].url}</span>
        </div>
        <span className="hidden rounded-full border border-bamboo/50 bg-bamboo-mist px-2 py-0.5 text-[10px] font-black text-bamboo-dark sm:block">
          🐼 pandaStudy · live demo
        </span>
      </div>

      {/* stage */}
      <div className="relative bg-paperDeep/50 px-4 pb-4 pt-8 sm:px-6" aria-label="Interactive product demo">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="relative mx-auto w-full max-w-[430px] flex-1 rounded-lg bg-white px-5 pb-6 pt-24 shadow-card sm:px-7">
          <div className="absolute -left-2 -top-6 z-10 flex flex-col items-center gap-1 sm:-left-4">
            <Panda size={58} />
            <span className="tabular rounded-full border border-bamboo/60 bg-bamboo-mist px-2.5 py-0.5 text-[11px] font-black text-bamboo-dark shadow-pill">
              {scene === 2 ? (p > 0.5 ? '❚❚ ' : '▶ ') : '❚❚ '}
              {scene === 2 ? clock : '12:34'}
            </span>
            {scene === 2 && (
              <span className="flex gap-1 text-[10px] font-black text-inkSoft">
                <span className="rounded-full border border-amber/50 bg-amber-mist px-2 py-0.5">🔥 9</span>
                <span className="rounded-full border border-bamboo/50 bg-bamboo-mist px-2 py-0.5">🎋 {p > 0.62 ? 78 : 75}</span>
              </span>
            )}
          </div>

          {scene === 0 && (
            <>
              <p className="font-display text-[17px] font-extrabold text-ink">Calculus — Problem Set 4</p>
              <div className="mt-2 space-y-1.5" aria-hidden>
                <div className="h-2 w-11/12 rounded-full bg-panda-gray/60" />
                <div className="h-2 w-4/5 rounded-full bg-panda-gray/50" />
              </div>
              <div className="relative mt-4 rounded-xl border border-panda-gray/60 bg-paper/70 px-4 py-3">
                <p className="text-[12px] font-extrabold text-inkSoft">3. Evaluate the integral.</p>
                <div className="mt-1 text-[19px] text-ink">
                  <TeX tex={'\\int x\\,e^{x}\\,dx'} display />
                </div>
                <svg className="pointer-events-none absolute -inset-2 h-[calc(100%+16px)] w-[calc(100%+16px)]" viewBox="0 0 200 90" preserveAspectRatio="none" aria-hidden>
                  <ellipse className="demo-circle" cx="100" cy="45" rx="95" ry="40" pathLength={100} fill="none" stroke="#7BC67B" strokeWidth="3.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" transform="rotate(-1.5 100 45)" />
                </svg>
                <span className="pen-dot absolute -right-3 -top-3 text-[18px]" style={{ animationDuration: '2.8s', animationIterationCount: 1 }} aria-hidden>
                  ✏️
                </span>
              </div>
            </>
          )}

          {scene === 1 && (
            <>
              <p className="font-display text-[17px] font-extrabold text-ink">Lab report — draft 2</p>
              <p className="mt-3 text-[13.5px] font-semibold leading-relaxed text-ink">
                Our hypothesis held across all three trials.{' '}
                <span className={p > 0.15 ? 'highlight-sweep' : undefined}>
                  The experiment was done by us in a way that was quick.
                </span>{' '}
                We repeated it twice to check the timing.
              </p>
              <div className="mt-3 space-y-1.5" aria-hidden>
                <div className="h-2 w-3/4 rounded-full bg-panda-gray/45" />
                <div className="h-2 w-1/2 rounded-full bg-panda-gray/35" />
              </div>
            </>
          )}

          {scene === 2 && (
            <>
              <p className="font-display text-[17px] font-extrabold text-ink">Today's plan</p>
              <ul className="mt-3 space-y-2 text-[13px] font-bold text-ink">
                <li className="flex items-center gap-2">
                  <span className="grid h-5 w-5 place-items-center rounded-md bg-bamboo-mist text-[11px] text-bamboo-dark">✓</span>
                  Related rates — 4 problems
                </li>
                <li className="flex items-center gap-2">
                  <span className="grid h-5 w-5 place-items-center rounded-md bg-bamboo-mist text-[11px] text-bamboo-dark">✓</span>
                  Essay intro — coached rewrite
                </li>
                <li className="flex items-center gap-2">
                  <span className={`grid h-5 w-5 place-items-center rounded-md text-[11px] ${p > 0.5 ? 'bg-bamboo-mist text-bamboo-dark' : 'border border-panda-gray/60 text-transparent'}`}>✓</span>
                  25-minute focus block
                </li>
              </ul>
              {p > 0.62 && (
                <div className="mt-4 animate-pop rounded-xl border border-bamboo/40 bg-bamboo-mist/80 px-3 py-2.5">
                  <p className="label-mini !text-[9.5px] text-bamboo-dark">Session recap</p>
                  <p className="mt-1 text-[12px] font-extrabold text-ink">Today: 1h 12m focused · 4 problems · 🎋 +3 bamboo</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* coaching panel */}
        <div key={scene} className="z-10 w-full animate-pop rounded-2xl border border-bamboo/40 bg-white/95 p-3 shadow-lift backdrop-blur-sm sm:mb-1 sm:w-[240px] sm:flex-none">
          {scene === 0 && (
            <>
              <p className="label-mini !text-[9.5px] text-bamboo-dark">Panda tutor · step {p > 0.75 ? 3 : p > 0.55 ? 2 : 1} of 3</p>
              {p > 0.35 && (
                <p className="mt-1 animate-riseIn text-[11.5px] font-bold leading-snug text-ink">
                  Products of two functions? Try <span className="text-bamboo-deep">integration by parts</span> — pick u = x.
                </p>
              )}
              {p > 0.55 && (
                <p className="mt-1.5 animate-riseIn text-[11.5px] font-bold leading-snug text-ink">
                  du = dx, dv = eˣ dx → v = eˣ. So ∫u dv = uv − ∫v du.
                </p>
              )}
              {p > 0.75 && (
                <div className="mt-2 animate-pop rounded-lg border-2 border-bamboo/60 bg-bamboo-mist px-2 py-1.5 text-center text-[13px] text-ink">
                  <TeX tex={'x\\,e^{x} - e^{x} + C'} />
                </div>
              )}
            </>
          )}
          {scene === 1 && (
            <>
              <p className="label-mini !text-[9.5px] text-bamboo-dark">Writing coach · your move</p>
              {p > 0.3 && (
                <span className="mt-1 inline-block animate-pop rounded-lg bg-sky-mist px-2 py-1 text-[10.5px] font-black text-[#2b6a94]">
                  Make it clearer →
                </span>
              )}
              {p > 0.5 && (
                <div className="mt-2 animate-riseIn rounded-lg bg-paper px-2 py-1.5 text-[11.5px] font-bold leading-snug text-ink">
                  <span className="rounded bg-bamboo-mist px-0.5 text-bamboo-deep">We</span>{' '}
                  <span className="rounded bg-bamboo-mist px-0.5 text-bamboo-deep">ran</span> the experiment{' '}
                  <span className="rounded bg-bamboo-mist px-0.5 text-bamboo-deep">quickly.</span>
                  <p className="mt-1 text-[10px] font-bold text-inkSoft line-through">The experiment was done by us in a way that was quick.</p>
                </div>
              )}
              {p > 0.68 && (
                <p className="mt-1.5 animate-riseIn text-[10.5px] font-bold leading-snug text-inkSoft">
                  💡 Active voice cuts 9 words and keeps the actor up front.
                </p>
              )}
            </>
          )}
          {scene === 2 && (
            <>
              <p className="label-mini !text-[9.5px] text-bamboo-dark">Focus timer</p>
              <p className="tabular mt-1 font-display text-[26px] font-extrabold leading-none text-bamboo-dark">{clock}</p>
              <p className="mt-1 text-[10.5px] font-bold text-inkSoft">
                {p > 0.5 ? '25 min done! Stretch break? 🎋' : 'Deep work — panda is munching quietly.'}
              </p>
              {p > 0.62 && (
                <span className="mt-2 inline-block animate-pop rounded-lg bg-amber-mist px-2 py-1 text-[10.5px] font-black text-[#8a6116]">
                  🎋 +3 banked · 🔥 streak kept
                </span>
              )}
            </>
          )}
        </div>
        </div>

        {scene === 2 && p > 0.62 && (
          <span className="demo-fly pointer-events-none absolute bottom-24 right-40 z-10 text-[16px]" aria-hidden>🎋</span>
        )}
        {scene === 2 && p > 0.66 && (
          <span className="demo-fly pointer-events-none absolute bottom-20 right-32 z-10 text-[16px]" style={{ animationDelay: '.15s' }} aria-hidden>🎋</span>
        )}
      </div>

      {/* player controls */}
      <div className="flex flex-wrap items-center gap-2 border-t border-panda-gray/50 bg-paper px-3 py-2.5 sm:px-4">
        <button
          type="button"
          onClick={() => setPlaying((v) => !v)}
          aria-label={playing ? 'Pause demo' : 'Play demo'}
          className="grid h-9 w-9 flex-none place-items-center rounded-full border border-bamboo/60 bg-bamboo text-white shadow-pill transition-transform hover:scale-105"
        >
          {playing ? (
            <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden>
              <rect x="0" y="0" width="3.4" height="12" rx="1.2" fill="currentColor" />
              <rect x="6.6" y="0" width="3.4" height="12" rx="1.2" fill="currentColor" />
            </svg>
          ) : (
            <svg width="11" height="12" viewBox="0 0 11 12" aria-hidden>
              <path d="M1 1.2v9.6a1 1 0 001.53.85l7.6-4.8a1 1 0 000-1.7L2.53.35A1 1 0 001 1.2z" fill="currentColor" />
            </svg>
          )}
        </button>
        <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {SCENES.map((s, i) => (
            <button
              key={s.label}
              type="button"
              onClick={() => jump(i)}
              aria-current={i === scene}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-black transition-colors ${
                i === scene ? 'border-bamboo/60 bg-bamboo-mist text-bamboo-dark' : 'border-panda-gray/60 bg-white text-inkSoft hover:border-bamboo/50 hover:text-bamboo-dark'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <span className="relative h-1.5 w-full overflow-hidden rounded-full bg-panda-gray/40 sm:w-28" aria-hidden>
          <span className="absolute inset-y-0 left-0 rounded-full bg-bamboo" style={{ width: `${p * 100}%` }} />
        </span>
      </div>
      <p key={scene} className="animate-riseIn border-t border-panda-gray/40 bg-paperDeep/60 px-4 py-2.5 text-[12.5px] font-bold text-inkSoft">
        {SCENES[scene].caption}
      </p>
    </div>
  )
}