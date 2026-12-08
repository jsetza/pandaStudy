import { Reveal } from './Reveal'
import { LiveDemo } from './LiveDemo'

/**
 * Pass src (and optionally poster) to show a recorded video; without src the live player runs.
 * The site's video lives at public/demo.mp4 with public/demo-poster.jpg.
 */
export function DemoVideo({ src, poster }: { src?: string; poster?: string }) {
  return (
    <section id="demo" className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Reveal className="text-center">
        <span className="section-kicker">🎬 Demo</span>
        <h2 className="section-title mt-4">See pandaStudy in action</h2>
        <p className="mx-auto mt-3 max-w-lg text-[16px] font-semibold text-inkSoft">
          {src
            ? 'Write, circle what you are stuck on, and the panda walks you through it, right on the page.'
            : 'From a stuck moment in Google Docs to a step-by-step walkthrough — without leaving the page.'}
        </p>
      </Reveal>

      <Reveal delay={140}>
        <div className="mx-auto mt-8 max-w-4xl">
          {src ? (
            <video
              src={src}
              poster={poster}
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
              ? 'pandaStudy Notes on iPad, recorded in demo mode. Sound on 🎵'
              : 'Playing live in your browser — the same moves the extension makes. Pause it, or jump straight to a move.'}
          </p>
        </div>
      </Reveal>
    </section>
  )
}