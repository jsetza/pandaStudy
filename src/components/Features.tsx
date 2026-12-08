import { Reveal } from './Reveal'

const FEATURES = [
  {
    emoji: '✏️',
    title: 'Circle any problem',
    copy: 'No screenshots, no uploads, no tab-switching. Drag a glowing green circle around anything on your page — Panda reads just that region and teaches it back to you, one step at a time.',
    tint: 'bg-bamboo-mist border-bamboo/40',
    art: (
      <svg viewBox="0 0 120 44" className="h-11 w-full" aria-hidden>
        <rect x="14" y="10" width="92" height="24" rx="7" fill="#FBF7EF" stroke="#D9D3C9" strokeWidth="1.5" />
        <text x="60" y="27" textAnchor="middle" fontSize="13" fontWeight="800" fill="#5B534A" fontFamily="Nunito, sans-serif">∫ x·eˣ dx</text>
        <ellipse className="circle-draw" cx="60" cy="22" rx="52" ry="18" pathLength={100} fill="none" stroke="#7BC67B" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    emoji: '📝',
    title: 'Improve your writing',
    copy: 'Highlight a sentence in Google Docs and get 2–3 stronger versions, each with the writing move explained. Copy it, or replace it in the page with one click. Your ideas stay yours.',
    tint: 'bg-sky-mist border-sky/40',
    art: (
      <svg viewBox="0 0 120 44" className="h-11 w-full" aria-hidden>
        <defs>
          <clipPath id="ps-hl-clip"><rect x="10" y="19" width="86" height="7" rx="3.5" /></clipPath>
        </defs>
        <rect x="10" y="8" width="100" height="6" rx="3" fill="#D9D3C9" opacity=".7" />
        <rect x="10" y="19" width="86" height="7" rx="3.5" fill="#A8E6A1" opacity=".65" />
        <g clipPath="url(#ps-hl-clip)">
          <rect x="10" y="19" width="26" height="7" fill="#3F8F52" opacity=".55">
            <animate attributeName="x" values="-16;96;-16" dur="3.4s" repeatCount="indefinite" />
          </rect>
        </g>
        <rect x="10" y="31" width="64" height="6" rx="3" fill="#D9D3C9" opacity=".55" />
      </svg>
    ),
  },
  {
    emoji: '⏱',
    title: 'Focus timer',
    copy: 'A quiet timer rides along with the panda. Click to start or pause; every 25 minutes it nudges you to stretch, so long study sessions stay kind to your brain and your back.',
    tint: 'bg-amber-mist border-amber/40',
    art: (
      <svg viewBox="0 0 120 44" className="h-11 w-full" aria-hidden>
        <circle cx="60" cy="22" r="16" fill="#fff" stroke="#F2B23E" strokeWidth="2.4" />
        <circle className="timer-ring" cx="60" cy="22" r="16" pathLength={100} fill="none" stroke="#3F8F52" strokeWidth="2.6" strokeLinecap="round" transform="rotate(-90 60 22)" />
        <path d="M60 14v8l5 4" stroke="#1E1B18" strokeWidth="2" fill="none" strokeLinecap="round" />
        <text x="92" y="26" fontSize="10" fontWeight="800" fill="#5B534A" fontFamily="Nunito, sans-serif">25:00</text>
        <text x="14" y="26" fontSize="12" aria-hidden>🎋</text>
      </svg>
    ),
  },
]

const MATRIX: { feature: string; chrome: boolean | string; app: boolean | string; ipad: boolean | string }[] = [
  { feature: 'Circle a problem right on the page', chrome: true, app: 'type or paste', ipad: true },
  { feature: 'Step-by-step tutor, hints & “explain it easier”', chrome: true, app: true, ipad: true },
  { feature: 'Writing coach with requests & rewrite', chrome: true, app: true, ipad: true },
  { feature: 'Focus timer + 25-min stretch nudges', chrome: true, app: true, ipad: true },
  { feature: 'Panda Life: bamboo, streak & health', chrome: true, app: true, ipad: true },
  { feature: 'Streak freeze (5 🎋)', chrome: true, app: true, ipad: true },
  { feature: 'Spaced review (1/3/7/14 days) + weak-spot drills', chrome: true, app: true, ipad: true },
  { feature: 'Handwriting notebooks with Apple Pencil', chrome: false, app: false, ipad: true },
  { feature: 'PDF import, page thumbnails & shape snap', chrome: false, app: false, ipad: true },
  { feature: 'Export / import backup with undo', chrome: true, app: true, ipad: true },
  { feature: 'Shareable progress card', chrome: true, app: true, ipad: true },
  { feature: 'Customize your panda', chrome: false, app: true, ipad: true },
  { feature: 'Demo mode — no key, no internet', chrome: true, app: true, ipad: true },
]

function Cell({ v }: { v: boolean | string }) {
  if (v === true)
    return (
      <span className="inline-grid h-6 w-6 place-items-center rounded-full bg-bamboo-mist text-[13px] font-black text-bamboo-dark" aria-label="Included">
        ✓
      </span>
    )
  if (v === false)
    return <span className="text-[14px] font-bold text-panda-gray" aria-label="Not included">—</span>
  return <span className="text-[11.5px] font-extrabold text-inkSoft">{v}</span>
}

export function Features() {
  return (
    <section id="features" className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Reveal className="text-center">
        <span className="section-kicker">✨ Features</span>
        <h2 className="section-title mt-4">Three things Panda does really well</h2>
      </Reveal>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={i * 120}>
            <article className="feature-card card h-full p-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lift">
              <div className={`feature-icon grid h-14 w-14 place-items-center rounded-2xl border text-[26px] shadow-pill ${f.tint}`}>
                <span aria-hidden>{f.emoji}</span>
              </div>
              <h3 className="mt-4 font-display text-[21px] font-extrabold">{f.title}</h3>
              <p className="mt-2 text-[14.5px] font-semibold leading-relaxed text-inkSoft">{f.copy}</p>
              <div className="mt-5 rounded-xl border border-panda-gray/40 bg-paper/60 px-3 py-2">{f.art}</div>
            </article>
          </Reveal>
        ))}
      </div>

      <Reveal delay={100}>
        <div className="mt-12">
          <h3 className="text-center font-display text-[24px] font-extrabold">Which product has what?</h3>
          <p className="mx-auto mt-2 max-w-xl text-center text-[14.5px] font-semibold text-inkSoft">
            One panda, three homes. Pick the one that matches how you study — your progress can travel between them with Export / Import.
          </p>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-panda-gray/50 bg-white shadow-card">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-b border-panda-gray/50 bg-paper/70">
                  <th scope="col" className="px-4 py-3 text-[13px] font-black uppercase tracking-wide text-inkSoft">Feature</th>
                  <th scope="col" className="px-3 py-3 text-center text-[13px] font-black text-ink">🧩 Chrome<br /><span className="text-[11px] font-extrabold text-inkSoft">extension</span></th>
                  <th scope="col" className="px-3 py-3 text-center text-[13px] font-black text-ink">🌐 Web app<br /><span className="text-[11px] font-extrabold text-inkSoft">study dashboard</span></th>
                  <th scope="col" className="px-3 py-3 text-center text-[13px] font-black text-bamboo-dark">📱 iPad<br /><span className="text-[11px] font-extrabold text-inkSoft">Notes + Pencil</span></th>
                </tr>
              </thead>
              <tbody>
                {MATRIX.map((r, i) => (
                  <tr key={r.feature} className={i % 2 ? 'bg-paper/40' : ''}>
                    <th scope="row" className="px-4 py-2.5 text-[13.5px] font-bold text-ink">{r.feature}</th>
                    <td className="px-3 py-2.5 text-center"><Cell v={r.chrome} /></td>
                    <td className="px-3 py-2.5 text-center"><Cell v={r.app} /></td>
                    <td className="px-3 py-2.5 text-center"><Cell v={r.ipad} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Reveal>
    </section>
  )
}