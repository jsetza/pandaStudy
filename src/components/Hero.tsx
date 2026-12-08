import { MockBrowser } from './MockBrowser'
import { Reveal } from './Reveal'
import { ZIP_URL } from '../lib/download'

export function Hero() {
  return (
    <section id="top" className="relative mx-auto max-w-6xl px-4 pb-16 pt-28 sm:px-6 sm:pt-32 lg:pb-24">
      <div className="grid items-center gap-12 md:grid-cols-[1.02fr_1fr] md:gap-8 lg:gap-10">
        <div>
          <Reveal>
            <span className="section-kicker">
              <span className="h-2 w-2 animate-pulse rounded-full bg-bamboo-deep" />
              Chrome extension + iPad app · free during beta
            </span>
          </Reveal>
          <Reveal delay={90}>
            <h1 className="mt-5 font-display text-[38px] font-extrabold leading-[1.06] tracking-tight sm:text-[46px] lg:text-[56px]">
              Your study buddy,{' '}
              <span className="bg-gradient-to-r from-bamboo-deep via-bamboo to-sky bg-clip-text text-transparent">
                right on your screen.
              </span>
            </h1>
          </Reveal>
          <Reveal delay={180}>
            <p className="mt-5 max-w-xl text-[17px] font-semibold leading-relaxed text-inkSoft sm:text-[18.5px]">
              Stuck in Google Docs or your notes? Click the panda, circle the problem, and pandaStudy
              teaches you step by step, without switching tabs.
            </p>
          </Reveal>
          <Reveal delay={260}>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href={ZIP_URL} download className="btn-primary !px-5 !py-3 !text-[15.5px]">
                ⬇ Get it for Chrome
              </a>
              <a href="#ipad" className="btn !border-2 !border-sky/60 !bg-sky-mist !px-5 !py-3 !text-[15.5px] !text-ink hover:!border-sky hover:!bg-sky/20">
                📱 Get it for iPad
              </a>
            </div>
            <a href="#how" className="mt-3 inline-block text-[13.5px] font-extrabold text-bamboo-deep underline decoration-bamboo/50 decoration-2 underline-offset-4 hover:text-bamboo-dark">
              See how it works ↓
            </a>
          </Reveal>
          <Reveal delay={340}>
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[13.5px] font-extrabold text-inkSoft">
              {['Works in Google Docs', 'Apple Pencil on iPad', 'Demo mode built in'].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
                    <circle cx="8" cy="8" r="7" fill="#E7F5E4" stroke="#7BC67B" strokeWidth="1.4" />
                    <path d="M5 8.2l2.1 2.1L11 6" stroke="#25603A" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={200} className="md:pl-2">
          <MockBrowser />
        </Reveal>
      </div>
    </section>
  )
}