import { Panda } from './Panda'
import { Reveal } from './Reveal'
import { Math as TeX } from './Math'

const STEPS = [
  {
    n: 1,
    title: 'Click the panda',
    copy: 'A small panda lives in the corner of every page. One click opens its menu — no setup, no new tab.',
    art: (
      <div className="relative flex h-36 items-center justify-center gap-2 px-2">
        <div className="relative flex-none">
          <Panda size={64} />
          <span className="absolute -right-2 -top-2 grid h-7 w-7 animate-pulseRing place-items-center rounded-full border-2 border-bamboo bg-white/90 text-[12px]" aria-hidden>👆</span>
        </div>
        <div className="w-36 flex-none animate-pop rounded-xl border border-bamboo/40 bg-white p-1.5 shadow-card" style={{ animationDelay: '.4s' }}>
          <p className="rounded-lg bg-bamboo-mist px-2 py-1 text-[10.5px] font-black text-bamboo-dark">✏️ Circle a problem</p>
          <p className="px-2 py-1 text-[10.5px] font-black text-inkSoft">📝 Improve my writing</p>
        </div>
      </div>
    ),
  },
  {
    n: 2,
    title: 'Circle or highlight',
    copy: 'Drag a glowing circle around a problem, or highlight a sentence you want to sharpen. Panda sees only what you point at.',
    art: (
      <div className="grid h-36 place-items-center px-2">
        <div className="w-full space-y-3">
          <div className="relative rounded-lg border border-panda-gray/60 bg-paper px-3 py-2 text-center text-[15px]">
            <TeX tex={'\\int x\\,e^{x}\\,dx'} />
            <svg className="pointer-events-none absolute -inset-1.5 h-[calc(100%+12px)] w-[calc(100%+12px)]" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden>
              <ellipse className="circle-draw" cx="100" cy="30" rx="94" ry="26" pathLength={100} fill="none" stroke="#7BC67B" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <div className="space-y-1.5 px-1" aria-hidden>
            <div className="h-2 w-11/12 rounded-full bg-panda-gray/50" />
            <div className="h-2.5 w-4/5 rounded-full bg-bamboo/45 shadow-[0_0_0_2px_rgba(123,198,123,.3)]" />
            <div className="h-2 w-3/5 rounded-full bg-panda-gray/40" />
          </div>
        </div>
      </div>
    ),
  },
  {
    n: 3,
    title: 'Learn step by step',
    copy: 'Panda restates the problem, asks what you’re stuck on, then reveals one step at a time — ending with the answer and the key idea.',
    art: (
      <div className="grid h-36 place-items-center">
        <div className="w-44 space-y-1.5">
          {[
            { t: 'Step 1 · pick u = x', d: '0s', strong: false },
            { t: 'Step 2 · du = dx, dv = eˣdx', d: '.18s', strong: false },
            { t: '✓ eˣ(x − 1) + C', d: '.36s', strong: true },
          ].map((s) => (
            <div key={s.t} className={`animate-riseIn rounded-lg border px-2.5 py-1.5 text-[10.5px] font-black shadow-pill ${s.strong ? 'border-bamboo/60 bg-bamboo-mist text-bamboo-dark' : 'border-panda-gray/50 bg-white text-inkSoft'}`} style={{ animationDelay: s.d }}>
              {s.t}
            </div>
          ))}
        </div>
      </div>
    ),
  },
]

export function HowItWorks() {
  return (
    <section id="how" className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Reveal className="text-center">
        <span className="section-kicker">🐾 How it works</span>
        <h2 className="section-title mt-4">Stuck to unstuck in three moves</h2>
      </Reveal>
      <div className="relative mt-12 grid gap-6 md:grid-cols-3">
        <div className="absolute left-[16%] right-[16%] top-7 hidden border-t-2 border-dashed border-bamboo/50 md:block" aria-hidden />
        {STEPS.map((s, i) => (
          <Reveal key={s.n} delay={i * 140}>
            <article className="card relative h-full p-5 pt-6 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
              <span className="relative z-10 mx-auto grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-bamboo to-bamboo-deep font-display text-[20px] font-extrabold text-white shadow-glow">
                {s.n}
              </span>
              <h3 className="mt-3 font-display text-[20px] font-extrabold">{s.title}</h3>
              <p className="mt-1.5 text-[14px] font-semibold leading-relaxed text-inkSoft">{s.copy}</p>
              <div className="mt-4 rounded-xl border border-panda-gray/40 bg-paper/60">{s.art}</div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  )
}