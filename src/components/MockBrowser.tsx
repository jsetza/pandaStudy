import { useEffect, useState } from 'react'
import { Panda } from './Panda'
import { Math as TeX } from './Math'

function useMockTimer(startSeconds: number) {
  const [s, setS] = useState(startSeconds)
  useEffect(() => {
    const id = window.setInterval(() => setS((v) => v + 1), 1000)
    return () => window.clearInterval(id)
  }, [])
  const m = Math.floor(s / 60)
  const ss = String(s % 60).padStart(2, '0')
  return `${String(m).padStart(2, '0')}:${ss}`
}

export function MockBrowser() {
  const time = useMockTimer(754)
  return (
    <div className="relative">
      <div className="card overflow-hidden shadow-lift transition-transform duration-500 lg:rotate-[1.1deg] lg:hover:rotate-0">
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
            <span className="truncate">docs.google.com/document/d/ps4-calculus</span>
          </div>
          <div className="hidden items-center gap-1 rounded-full border border-bamboo/50 bg-bamboo-mist px-2 py-0.5 text-[10px] font-black text-bamboo-dark sm:flex">
            <PandaMarkTiny /> pandaStudy
          </div>
        </div>

        {/* docs toolbar */}
        <div className="flex items-center gap-2 border-b border-panda-gray/40 bg-white px-4 py-2 text-inkSoft" aria-hidden>
          {['B', 'I', 'U'].map((t) => (
            <span key={t} className="grid h-6 w-6 place-items-center rounded-md text-[11px] font-black hover:bg-bamboo-mist" style={{ fontStyle: t === 'I' ? 'italic' : undefined, textDecoration: t === 'U' ? 'underline' : undefined, fontWeight: t === 'B' ? 900 : 700 }}>
              {t}
            </span>
          ))}
          <span className="mx-1 h-4 w-px bg-panda-gray/70" />
          <span className="rounded-md px-2 py-0.5 text-[11px] font-bold">Normal text</span>
          <span className="rounded-md px-2 py-0.5 text-[11px] font-bold">Nunito</span>
          <span className="ml-auto hidden text-[11px] font-bold text-bamboo-deep sm:block">Saving…</span>
        </div>

        {/* document */}
        <div className="relative bg-paperDeep/50 px-4 pb-28 pt-4 sm:px-6 sm:pb-24">
          <div className="relative mx-auto max-w-[430px] rounded-lg bg-white px-5 pb-5 pt-20 shadow-card sm:px-7">
            {/* panda + timer riding on the page */}
            <div className="absolute -left-2 -top-6 z-10 flex flex-col items-center gap-1 sm:-left-4">
              <Panda size={62} />
              <span className="tabular rounded-full border border-bamboo/60 bg-bamboo-mist px-2.5 py-0.5 text-[11px] font-black text-bamboo-dark shadow-pill">
                ❚❚ {time}
              </span>
            </div>

            <p className="font-display text-[17px] font-extrabold text-ink">Calculus — Problem Set 4</p>
            <div className="mt-2 space-y-1.5" aria-hidden>
              <div className="h-2 w-11/12 rounded-full bg-panda-gray/60" />
              <div className="h-2 w-4/5 rounded-full bg-panda-gray/50" />
              <div className="h-2 w-2/3 rounded-full bg-panda-gray/40" />
            </div>

            <div className="relative mt-4 rounded-xl border border-panda-gray/60 bg-paper/70 px-4 py-3">
              <p className="text-[12px] font-extrabold text-inkSoft">3. Evaluate the integral.</p>
              <div className="mt-1 text-[19px] text-ink">
                <TeX tex={'\\int x\\,e^{x}\\,dx'} display />
              </div>
              {/* the looping green circle */}
              <svg className="pointer-events-none absolute -inset-2 h-[calc(100%+16px)] w-[calc(100%+16px)]" viewBox="0 0 200 90" preserveAspectRatio="none" aria-hidden>
                <ellipse className="circle-draw" cx="100" cy="45" rx="95" ry="40" pathLength={100} fill="none" stroke="#7BC67B" strokeWidth="3.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" transform="rotate(-1.5 100 45)" />
              </svg>
              <span className="pen-dot absolute -right-3 -top-3 text-[18px]" aria-hidden>✏️</span>
            </div>

            <div className="mt-3 space-y-1.5" aria-hidden>
              <div className="h-2 w-3/4 rounded-full bg-panda-gray/45" />
              <div className="h-2 w-1/2 rounded-full bg-panda-gray/35" />
            </div>
          </div>

          {/* mini tutor panel */}
          <div className="absolute bottom-2 right-2 z-10 w-[190px] animate-pop rounded-2xl border border-bamboo/40 bg-white/95 p-3 shadow-lift backdrop-blur-sm sm:right-4 sm:w-[210px]" style={{ animationDelay: '.5s' }}>
            <p className="label-mini !text-[9.5px] text-bamboo-dark">Panda tutor · step 1 of 5</p>
            <p className="mt-1 text-[12px] font-bold leading-snug text-ink">
              Products of two functions? Try <span className="text-bamboo-deep">integration by parts</span> — pick u = x.
            </p>
            <span className="mt-2 inline-block rounded-lg bg-bamboo-mist px-2.5 py-1 text-[11px] font-black text-bamboo-dark">Next step →</span>
          </div>
        </div>
      </div>

      {/* floating badges */}
      <div className="absolute -left-3 bottom-10 hidden animate-bob rounded-full border border-amber/50 bg-amber-mist px-3.5 py-1.5 text-[12px] font-black text-inkSoft shadow-pill lg:block" style={{ animationDelay: '-1.4s' }}>
        25 min done! Stretch break? 🎋
      </div>
      <div className="absolute -right-2 -top-4 hidden animate-bob rounded-full border border-sky/40 bg-sky-mist px-3.5 py-1.5 text-[12px] font-black text-inkSoft shadow-pill lg:block" style={{ animationDelay: '-2.6s' }}>
        No tab switching ✨
      </div>
    </div>
  )
}

function PandaMarkTiny() {
  return (
    <svg width="12" height="12" viewBox="0 0 100 100" aria-hidden>
      <circle cx="26" cy="24" r="15" fill="#221f1d" />
      <circle cx="74" cy="24" r="15" fill="#221f1d" />
      <circle cx="50" cy="54" r="38" fill="#fff" stroke="#221f1d" strokeWidth="4" />
      <ellipse cx="35" cy="48" rx="11" ry="13" fill="#221f1d" />
      <ellipse cx="65" cy="48" rx="11" ry="13" fill="#221f1d" />
      <circle cx="36" cy="46" r="4" fill="#fff" />
      <circle cx="64" cy="46" r="4" fill="#fff" />
    </svg>
  )
}