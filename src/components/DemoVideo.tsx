import { Reveal } from './Reveal'

/**
 * Drop a file at public/demo.mp4 and pass src="/demo.mp4" (or any URL) —
 * the placeholder swaps itself for a real player.
 */
export function DemoVideo({ src }: { src?: string }) {
  return (
    <section id="demo" className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Reveal className="text-center">
        <span className="section-kicker">🎬 Demo</span>
        <h2 className="section-title mt-4">See pandaStudy in action</h2>
        <p className="mx-auto mt-3 max-w-lg text-[16px] font-semibold text-inkSoft">
          From a stuck moment in Google Docs to a step-by-step walkthrough — without leaving the page.
        </p>
      </Reveal>

      <Reveal delay={140}>
        <div className="mx-auto mt-8 max-w-4xl">
          {src ? (
            <video
              src={src}
              controls
              playsInline
              preload="metadata"
              className="aspect-video w-full rounded-2xl border border-white bg-panda-black shadow-lift"
            />
          ) : (
            <div className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-white shadow-lift">
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(700px 380px at 22% 18%, rgba(123,198,123,.4), transparent 60%), radial-gradient(620px 360px at 84% 86%, rgba(95,168,211,.32), transparent 62%), radial-gradient(500px 300px at 70% 12%, rgba(242,178,62,.24), transparent 60%), linear-gradient(150deg, #2a2622 0%, #1E1B18 55%, #232a22 100%)',
                }}
                aria-hidden
              />
              <div className="absolute inset-0 opacity-40" aria-hidden style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.14) 1px, transparent 1.4px)', backgroundSize: '22px 22px' }} />
              <div className="absolute inset-0 grid place-items-center">
                <div className="flex flex-col items-center gap-4 px-6 text-center">
                  <button
                    type="button"
                    aria-label="Play demo (coming soon)"
                    className="grid h-20 w-20 animate-pulseRing place-items-center rounded-full border border-bamboo/60 bg-bamboo/90 text-white shadow-glow transition-transform duration-200 group-hover:scale-105"
                    onClick={(e) => {
                      const cap = (e.currentTarget.parentElement?.querySelector('[data-caption]') as HTMLElement | null)
                      if (cap) {
                        cap.textContent = 'The full walkthrough is being filmed — check back soon! 🐼'
                        window.setTimeout(() => { cap.textContent = 'Demo video coming soon' }, 2600)
                      }
                    }}
                  >
                    <svg width="26" height="30" viewBox="0 0 26 30" aria-hidden>
                      <path d="M3 3.5v23a1.6 1.6 0 002.45 1.35l18.4-11.5a1.6 1.6 0 000-2.7L5.45 2.15A1.6 1.6 0 003 3.5z" fill="currentColor" />
                    </svg>
                  </button>
                  <p data-caption className="text-[15px] font-extrabold text-white/90">Demo video coming soon</p>
                </div>
              </div>
              <div className="absolute inset-x-5 bottom-4 flex items-center gap-3 text-white/70" aria-hidden>
                <span className="text-[11px] font-black tabular">0:00</span>
                <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
                  <span className="absolute inset-y-0 left-0 w-1/4 rounded-full bg-bamboo" />
                </span>
                <span className="text-[11px] font-black tabular">2:14</span>
              </div>
            </div>
          )}
          <p className="mt-3 text-center text-[13px] font-bold text-inkSoft/80">
            {src ? 'Recorded with the real extension — demo mode on.' : 'A full walkthrough is on the way. Meanwhile, the mock above is live — the circle really does loop.'}
          </p>
        </div>
      </Reveal>
    </section>
  )
}