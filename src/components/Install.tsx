import { useState, type ReactNode } from 'react'
import { Reveal } from './Reveal'
import { ZIP_URL } from '../lib/download'

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.cssText = 'position:fixed;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    let ok = false
    try { ok = document.execCommand('copy') } catch { ok = false }
    ta.remove()
    return ok
  }
}

function CopyAddress() {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle')
  return (
    <div className="flex items-center gap-2 rounded-xl border border-panda-gray/70 bg-white px-3 py-2 shadow-pill">
      <svg width="11" height="13" viewBox="0 0 10 12" aria-hidden>
        <rect x="1" y="5" width="8" height="6" rx="1.5" fill="#3F8F52" />
        <path d="M3 5V3.5a2 2 0 014 0V5" stroke="#3F8F52" strokeWidth="1.4" fill="none" />
      </svg>
      <code className="flex-1 truncate text-[13.5px] font-extrabold text-ink">chrome://extensions</code>
      <button
        type="button"
        className={`btn !rounded-lg !px-3 !py-1.5 !text-[12px] ${status === 'idle' ? 'btn-primary' : 'btn-soft'}`}
        onClick={async (e) => {
          const ok = await copyText('chrome://extensions')
          if (ok) {
            setStatus('copied')
            window.setTimeout(() => setStatus('idle'), 2000)
          } else {
            const code = e.currentTarget.parentElement?.querySelector('code')
            if (code) {
              const range = document.createRange()
              range.selectNodeContents(code)
              const sel = window.getSelection()
              sel?.removeAllRanges()
              sel?.addRange(range)
            }
            setStatus('manual')
            window.setTimeout(() => setStatus('idle'), 2600)
          }
        }}
        aria-live="polite"
      >
        {status === 'copied' ? 'Copied ✓' : status === 'manual' ? 'Press ⌘C' : '⧉ Copy'}
      </button>
    </div>
  )
}

function Mock({ children, label }: { children: ReactNode; label: string }) {
  return (
    <figure className="mt-4 overflow-hidden rounded-xl border border-panda-gray/50 bg-paperDeep/60">
      <div className="flex items-center gap-1.5 border-b border-panda-gray/40 bg-white/70 px-3 py-1.5" aria-hidden>
        <span className="h-2 w-2 rounded-full bg-berry/60" />
        <span className="h-2 w-2 rounded-full bg-amber/70" />
        <span className="h-2 w-2 rounded-full bg-bamboo/70" />
        <span className="ml-2 text-[10px] font-black uppercase tracking-wider text-inkSoft/60">{label}</span>
      </div>
      <div className="p-4">{children}</div>
    </figure>
  )
}

export function Install() {
  return (
    <section id="install" className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Reveal className="text-center">
        <span className="section-kicker">⬇ Install</span>
        <h2 className="section-title mt-4">Install in under a minute</h2>
        <p className="mx-auto mt-3 max-w-xl text-[15.5px] font-semibold text-inkSoft">
          pandaStudy isn’t on the Chrome Web Store yet — you’ll load it unpacked. Five small steps, no terminal needed.
        </p>
      </Reveal>

      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {/* 1 */}
        <Reveal>
          <article className="card h-full p-5">
            <StepHead n={1} title="Download and unzip" />
            <p className="mt-2 text-[14px] font-semibold leading-relaxed text-inkSoft">
              Grab <code className="rounded-md bg-bamboo-mist px-1.5 py-0.5 text-[12.5px] font-extrabold text-bamboo-dark">pandastudy-extension.zip</code> and unzip it. You’ll get a folder named <b>pandastudy-extension</b>.
            </p>
            <Mock label="your downloads">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 flex-none place-items-center rounded-xl border border-bamboo/40 bg-bamboo-mist text-[20px]" aria-hidden>🗜️</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-extrabold">pandastudy-extension.zip</p>
                  <p className="text-[11px] font-bold text-inkSoft">1.4 MB · just now</p>
                </div>
                <span className="text-[16px] text-bamboo-deep" aria-hidden>→</span>
                <div className="grid h-11 w-11 flex-none place-items-center rounded-xl border border-amber/40 bg-amber-mist text-[20px]" aria-hidden>📁</div>
              </div>
            </Mock>
          </article>
        </Reveal>

        {/* 2 */}
        <Reveal delay={100}>
          <article className="card h-full p-5">
            <StepHead n={2} title="Open chrome://extensions" />
            <p className="mt-2 text-[14px] font-semibold leading-relaxed text-inkSoft">
              Paste this into Chrome’s address bar and hit Enter. Copy it with the button — Chrome blocks clickable links to internal pages.
            </p>
            <Mock label="chrome address bar">
              <CopyAddress />
            </Mock>
          </article>
        </Reveal>

        {/* 3 */}
        <Reveal delay={200}>
          <article className="card h-full p-5">
            <StepHead n={3} title="Turn on Developer mode" />
            <p className="mt-2 text-[14px] font-semibold leading-relaxed text-inkSoft">
              Flip the <b>Developer mode</b> switch in the top-right corner of the extensions page. Three new buttons appear.
            </p>
            <Mock label="extensions page · top right">
              <div className="flex items-center justify-between rounded-xl border border-panda-gray/50 bg-white px-3 py-2.5">
                <span className="text-[13px] font-extrabold text-ink">Developer mode</span>
                <span className="relative h-6 w-11 rounded-full bg-bamboo shadow-pill" aria-hidden>
                  <span className="absolute right-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow" />
                </span>
              </div>
            </Mock>
          </article>
        </Reveal>

        {/* 4 */}
        <Reveal delay={100}>
          <article className="card h-full p-5">
            <StepHead n={4} title="Click “Load unpacked”" />
            <p className="mt-2 text-[14px] font-semibold leading-relaxed text-inkSoft">
              Choose the unzipped <b>pandastudy-extension</b> folder (the one with <code className="rounded-md bg-paperDeep px-1 text-[12px] font-extrabold">manifest.json</code> inside). Panda moves in immediately.
            </p>
            <Mock label="extensions page · toolbar">
              <div className="flex flex-wrap items-center gap-2">
                <span className="relative rounded-lg bg-gradient-to-br from-bamboo to-bamboo-deep px-3 py-1.5 text-[12px] font-black text-white shadow-glow">
                  Load unpacked
                  <span className="absolute -bottom-2.5 -right-2 text-[15px]" aria-hidden>👆</span>
                </span>
                <span className="rounded-lg border border-panda-gray/70 bg-white px-3 py-1.5 text-[12px] font-bold text-inkSoft">Pack extension</span>
                <span className="rounded-lg border border-panda-gray/70 bg-white px-3 py-1.5 text-[12px] font-bold text-inkSoft">Update</span>
              </div>
            </Mock>
          </article>
        </Reveal>

        {/* 5 */}
        <Reveal delay={200}>
          <article className="card h-full p-5">
            <StepHead n={5} title="Pin it, then say hi 🐼" />
            <p className="mt-2 text-[14px] font-semibold leading-relaxed text-inkSoft">
              Pin pandaStudy from the puzzle-piece menu, open Google Docs (or any page), and click the panda in the corner. That’s it — you’re studying.
            </p>
            <Mock label="chrome toolbar → your page">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-lg border border-panda-gray/60 bg-white text-[15px]" aria-hidden>🧩</span>
                <span className="text-[14px] text-bamboo-deep" aria-hidden>→</span>
                <span className="flex items-center gap-1.5 rounded-full border border-bamboo/50 bg-bamboo-mist px-2.5 py-1 text-[11.5px] font-black text-bamboo-dark">
                  <svg width="14" height="14" viewBox="0 0 100 100" aria-hidden>
                    <circle cx="26" cy="24" r="15" fill="#221f1d" /><circle cx="74" cy="24" r="15" fill="#221f1d" />
                    <circle cx="50" cy="54" r="38" fill="#fff" stroke="#221f1d" strokeWidth="4" />
                    <ellipse cx="35" cy="48" rx="11" ry="13" fill="#221f1d" /><ellipse cx="65" cy="48" rx="11" ry="13" fill="#221f1d" />
                    <circle cx="36" cy="46" r="4" fill="#fff" /><circle cx="64" cy="46" r="4" fill="#fff" />
                  </svg>
                  pinned ✓
                </span>
                <span className="ml-auto animate-bob text-[22px]" aria-hidden>🐼</span>
              </div>
            </Mock>
          </article>
        </Reveal>

        {/* repeat download */}
        <Reveal delay={300}>
          <div className="flex h-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-bamboo/60 bg-bamboo-mist/50 p-6 text-center">
            <p className="font-display text-[20px] font-extrabold text-bamboo-dark">Ready when you are</p>
            <p className="mt-1 text-[13.5px] font-bold text-inkSoft">Free during beta · demo mode on by default</p>
            <a href={ZIP_URL} download className="btn-primary mt-4 !px-6 !py-3 !text-[15.5px]">
              ⬇ Download for Chrome
            </a>
            <a href={`${import.meta.env.BASE_URL}practice.html`} target="_blank" rel="noreferrer" className="mt-3 text-[13px] font-extrabold text-bamboo-deep underline decoration-bamboo/50 decoration-2 underline-offset-4 hover:text-bamboo-dark">
              Open the practice page → circle & highlight seeded content
            </a>
          </div>
        </Reveal>
      </div>

      <Reveal delay={120}>
        <div className="mt-6 rounded-2xl border border-amber/45 bg-amber-mist/60 p-5 shadow-card">
          <p className="font-display text-[17px] font-extrabold text-ink">If Chrome says no 🚧</p>
          <ul className="mt-3 grid gap-2.5 text-[13.5px] font-semibold leading-relaxed text-inkSoft md:grid-cols-2">
            <li className="flex gap-2"><span aria-hidden>🔘</span><span><b className="text-ink">No “Load unpacked” button?</b> Developer mode (step 3) is still off — it’s the switch in the top-right of chrome://extensions.</span></li>
            <li className="flex gap-2"><span aria-hidden>📁</span><span><b className="text-ink">“Manifest file is missing or unreadable”?</b> You selected the .zip or a file inside it. Select the unzipped <b>pandastudy-extension</b> folder itself.</span></li>
            <li className="flex gap-2"><span aria-hidden>🍎</span><span><b className="text-ink">macOS privacy block?</b> Chrome can be denied access to Documents/Downloads. Move the folder to your home folder and load it from there.</span></li>
            <li className="flex gap-2"><span aria-hidden>🏫</span><span><b className="text-ink">“Disabled by administrator”?</b> A managed work/school profile blocks developer extensions — use a personal Chrome profile.</span></li>
          </ul>
        </div>
      </Reveal>
    </section>
  )
}

function StepHead({ n, title }: { n: number; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-gradient-to-br from-bamboo to-bamboo-deep font-display text-[16px] font-extrabold text-white shadow-glow">
        {n}
      </span>
      <h3 className="font-display text-[18px] font-extrabold leading-tight">{title}</h3>
    </div>
  )
}