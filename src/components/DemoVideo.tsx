import { Reveal } from './Reveal'
import { LiveDemo } from './LiveDemo'

/**
 * Drop a file at public/demo.mp4 and pass src="/demo.mp4" (or any URL) —
 * the live player swaps itself for a real video.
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
            <LiveDemo />
          )}
          <p className="mt-3 text-center text-[13px] font-bold text-inkSoft/80">
            {src
              ? 'Recorded with the real extension — demo mode on.'
              : 'Playing live in your browser — the same moves the extension makes. Pause it, or jump straight to a move.'}
          </p>
        </div>
      </Reveal>
    </section>
  )
}