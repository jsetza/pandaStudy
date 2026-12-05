import { PandaMark } from './Panda'
import { Reveal } from './Reveal'

const OTHER = ['Switch tabs', 'Copy-paste', 'Get the answer']
const PANDA = ['Stays on your page', 'You just circle', 'It teaches you how']

export function Why() {
  return (
    <section id="why" className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Reveal className="text-center">
        <span className="section-kicker">🎋 Why pandaStudy</span>
        <h2 className="section-title mt-4">An answer is not the same as learning</h2>
      </Reveal>

      <div className="mt-10 grid items-stretch gap-5 md:grid-cols-[1fr_auto_1fr]">
        <Reveal>
          <div className="h-full rounded-2xl border border-berry/30 bg-berry-mist/50 p-6 shadow-card">
            <p className="label-mini text-berry">Other AI tools</p>
            <ul className="mt-4 space-y-3">
              {OTHER.map((t) => (
                <li key={t} className="flex items-center gap-3 text-[16px] font-extrabold text-inkSoft">
                  <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-white text-berry shadow-pill" aria-hidden>
                    <svg width="11" height="11" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-5 rounded-xl bg-white/70 px-4 py-3 text-[13.5px] font-bold leading-relaxed text-inkSoft">
              You leave your work, hand over the problem, and come back with a result you can’t reproduce on the exam.
            </p>
          </div>
        </Reveal>

        <Reveal delay={120} className="grid place-items-center">
          <span className="grid h-12 w-12 rotate-90 place-items-center rounded-full border border-bamboo/50 bg-white font-display text-[18px] font-extrabold text-bamboo-deep shadow-glow md:rotate-0" aria-hidden>
            →
          </span>
        </Reveal>

        <Reveal delay={200}>
          <div className="relative h-full overflow-hidden rounded-2xl border-2 border-bamboo/60 bg-bamboo-mist/70 p-6 shadow-lift">
            <div className="absolute -right-6 -top-6 opacity-20" aria-hidden><PandaMark size={110} /></div>
            <p className="label-mini text-bamboo-dark">pandaStudy</p>
            <ul className="mt-4 space-y-3">
              {PANDA.map((t) => (
                <li key={t} className="flex items-center gap-3 text-[16px] font-extrabold text-bamboo-dark">
                  <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-white text-bamboo-deep shadow-pill" aria-hidden>
                    <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 6.2l2.6 2.6L10 3.4" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-5 rounded-xl bg-white/80 px-4 py-3 text-[13.5px] font-bold leading-relaxed text-inkSoft">
              The panda sits on the page you’re already on, reveals one step at a time, and ends with the key idea — so next time, you can do it yourself.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  )
}