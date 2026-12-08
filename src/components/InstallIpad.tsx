import { useState } from 'react'
import { Reveal } from './Reveal'

const NOTES_URL = 'https://jsetza.github.io/pandaStudy/notes/'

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

function CopyUrl() {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle')
  return (
    <div className="flex items-center gap-2 rounded-xl border border-panda-gray/70 bg-white px-3 py-2 shadow-pill">
      <svg width="11" height="13" viewBox="0 0 10 12" aria-hidden>
        <rect x="1" y="5" width="8" height="6" rx="1.5" fill="#3F8F52" />
        <path d="M3 5V3.5a2 2 0 014 0V5" stroke="#3F8F52" strokeWidth="1.4" fill="none" />
      </svg>
      <code className="flex-1 truncate text-[12.5px] font-extrabold text-ink">jsetza.github.io/pandaStudy/notes/</code>
      <button
        type="button"
        className={`btn !rounded-lg !px-3 !py-1.5 !text-[12px] ${status === 'idle' ? 'btn-primary' : 'btn-soft'}`}
        onClick={async (e) => {
          const ok = await copyText(NOTES_URL)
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

/* Picture 1 — Safari with the Notes address typed in */
function SafariArt() {
  return (
    <svg viewBox="0 0 300 170" className="w-full" role="img" aria-label="Safari on iPad showing the pandaStudy Notes address in the toolbar">
      <rect x="8" y="6" width="284" height="158" rx="14" fill="#fff" stroke="#D9D3C9" strokeWidth="2" />
      <rect x="8" y="6" width="284" height="34" rx="14" fill="#F3EDE1" />
      <rect x="8" y="26" width="284" height="14" fill="#F3EDE1" />
      <circle cx="26" cy="23" r="7" fill="#fff" stroke="#D9D3C9" strokeWidth="1.5" />
      <path d="M23 23l6-3-3 6z" fill="#5FA8D3" />
      <rect x="44" y="13" width="212" height="20" rx="9" fill="#fff" stroke="#7BC67B" strokeWidth="2" />
      <text x="150" y="27" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#1E1B18" fontFamily="Nunito, sans-serif">jsetza.github.io/pandaStudy/notes/</text>
      <path d="M270 19a6 6 0 11-2 4" stroke="#5B534A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M268 17v6h6" stroke="#5B534A" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" transform="translate(-2 -2)" />
      {/* mini notebook preview */}
      <rect x="26" y="52" width="70" height="94" rx="6" fill="#7BC67B" />
      <rect x="34" y="60" width="56" height="78" rx="3" fill="#FBF7EF" />
      <g stroke="#D9D3C9" strokeWidth="1.4">
        <path d="M40 74h44M40 86h44M40 98h44M40 110h44M40 122h44" />
      </g>
      <path d="M42 78q6-8 12 0t12 0" stroke="#1E1B18" strokeWidth="2" fill="none" strokeLinecap="round" />
      <rect x="108" y="52" width="70" height="94" rx="6" fill="#5FA8D3" />
      <rect x="116" y="60" width="56" height="78" rx="3" fill="#FBF7EF" />
      <g stroke="#D9D3C9" strokeWidth="1.4">
        <path d="M122 74h44M122 86h44M122 98h44M122 110h44M122 122h44" />
      </g>
      {/* panda */}
      <g transform="translate(212 78)">
        <circle cx="14" cy="10" r="8" fill="#221f1d" />
        <circle cx="46" cy="10" r="8" fill="#221f1d" />
        <circle cx="30" cy="28" r="22" fill="#fff" stroke="#221f1d" strokeWidth="2.4" />
        <ellipse cx="21" cy="24" rx="6.5" ry="8" fill="#221f1d" />
        <ellipse cx="39" cy="24" rx="6.5" ry="8" fill="#221f1d" />
        <circle cx="22" cy="23" r="2.4" fill="#fff" />
        <circle cx="38" cy="23" r="2.4" fill="#fff" />
        <ellipse cx="30" cy="34" rx="3.4" ry="2.6" fill="#221f1d" />
      </g>
      <text x="242" y="140" textAnchor="middle" fontSize="10" fontWeight="800" fill="#5B534A" fontFamily="Nunito, sans-serif">Notes 🎋</text>
    </svg>
  )
}

/* Picture 2 — the Safari share sheet with Add to Home Screen highlighted */
function ShareArt() {
  return (
    <svg viewBox="0 0 300 170" className="w-full" role="img" aria-label="Safari share sheet with the Add to Home Screen row highlighted">
      <rect x="8" y="6" width="284" height="158" rx="14" fill="#EFEAE0" stroke="#D9D3C9" strokeWidth="2" />
      {/* share button in toolbar */}
      <rect x="8" y="6" width="284" height="28" rx="14" fill="#F3EDE1" />
      <rect x="8" y="22" width="284" height="12" fill="#F3EDE1" />
      <g transform="translate(142 10)">
        <rect x="0" y="6" width="14" height="12" rx="2.5" fill="none" stroke="#3F8F52" strokeWidth="2" />
        <path d="M7 12V-2M3 2l4-4 4 4" stroke="#3F8F52" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="7" cy="8" r="15" fill="none" stroke="#7BC67B" strokeWidth="1.6" strokeDasharray="3 3" />
      </g>
      {/* sheet */}
      <rect x="52" y="44" width="196" height="112" rx="12" fill="#fff" stroke="#D9D3C9" strokeWidth="1.6" />
      <rect x="64" y="54" width="172" height="18" rx="5" fill="#FBF7EF" />
      <text x="72" y="66" fontSize="9.5" fontWeight="800" fill="#5B534A" fontFamily="Nunito, sans-serif">pandaStudy Notes</text>
      <text x="72" y="88" fontSize="10" fontWeight="700" fill="#8B8378" fontFamily="Nunito, sans-serif">Copy</text>
      <text x="72" y="104" fontSize="10" fontWeight="700" fill="#8B8378" fontFamily="Nunito, sans-serif">Add to Reading List</text>
      <rect x="60" y="110" width="180" height="20" rx="6" fill="#E7F5E4" stroke="#7BC67B" strokeWidth="1.8" />
      <text x="72" y="124" fontSize="10.5" fontWeight="900" fill="#25603A" fontFamily="Nunito, sans-serif">Add to Home Screen</text>
      <rect x="216" y="114" width="12" height="12" rx="3" fill="none" stroke="#25603A" strokeWidth="1.8" />
      <path d="M222 117v6M219 120h6" stroke="#25603A" strokeWidth="1.8" strokeLinecap="round" />
      <text x="72" y="146" fontSize="10" fontWeight="700" fill="#8B8378" fontFamily="Nunito, sans-serif">Find on Page</text>
      <text x="252" y="128" fontSize="17" aria-hidden>👆</text>
    </svg>
  )
}

/* Picture 3 — the panda icon on the iPad home screen */
function HomeArt() {
  return (
    <svg viewBox="0 0 300 170" className="w-full" role="img" aria-label="iPad home screen with the pandaStudy icon; tapping it opens Notes full screen">
      <defs>
        <linearGradient id="ps-ipad-wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DCEFE3" />
          <stop offset="55%" stopColor="#F6F1E7" />
          <stop offset="100%" stopColor="#D8E9F5" />
        </linearGradient>
      </defs>
      <rect x="8" y="6" width="284" height="158" rx="14" fill="url(#ps-ipad-wall)" stroke="#D9D3C9" strokeWidth="2" />
      {[
        { x: 34, y: 30, c: '#F2B23E' },
        { x: 96, y: 30, c: '#5FA8D3' },
        { x: 158, y: 30, c: '#E86A8A' },
        { x: 34, y: 96, c: '#9B7FD1' },
        { x: 96, y: 96, c: '#8B8378' },
      ].map((a, i) => (
        <g key={i}>
          <rect x={a.x} y={a.y} width="40" height="40" rx="10" fill={a.c} opacity=".85" />
          <rect x={a.x + 8} y={a.y + 46} width="24" height="4" rx="2" fill="#5B534A" opacity=".35" />
        </g>
      ))}
      {/* panda app icon */}
      <g transform="translate(158 96)">
        <rect x="-4" y="-4" width="48" height="48" rx="13" fill="none" stroke="#3F8F52" strokeWidth="2" strokeDasharray="4 3" />
        <rect x="0" y="0" width="40" height="40" rx="10" fill="#fff" stroke="#7BC67B" strokeWidth="2" />
        <circle cx="11" cy="10" r="5.5" fill="#221f1d" />
        <circle cx="29" cy="10" r="5.5" fill="#221f1d" />
        <circle cx="20" cy="22" r="13.5" fill="#fff" stroke="#221f1d" strokeWidth="1.8" />
        <ellipse cx="14.5" cy="20" rx="4" ry="5" fill="#221f1d" />
        <ellipse cx="25.5" cy="20" rx="4" ry="5" fill="#221f1d" />
        <circle cx="15" cy="19.4" r="1.5" fill="#fff" />
        <circle cx="25" cy="19.4" r="1.5" fill="#fff" />
        <ellipse cx="20" cy="26.5" rx="2.2" ry="1.7" fill="#221f1d" />
        <rect x="4" y="46" width="32" height="4" rx="2" fill="#25603A" opacity=".55" />
        <text x="46" y="26" fontSize="16" aria-hidden>👆</text>
      </g>
      <text x="248" y="60" textAnchor="middle" fontSize="10" fontWeight="800" fill="#25603A" fontFamily="Nunito, sans-serif">full screen,</text>
      <text x="248" y="74" textAnchor="middle" fontSize="10" fontWeight="800" fill="#25603A" fontFamily="Nunito, sans-serif">works offline</text>
      <path d="M226 84q10 10 4 22" stroke="#3F8F52" strokeWidth="1.8" fill="none" strokeDasharray="3 3" />
    </svg>
  )
}

export function InstallIpad() {
  return (
    <section id="ipad" className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Reveal className="text-center">
        <span className="section-kicker">📱 iPad</span>
        <h2 className="section-title mt-4">Get pandaStudy Notes on your iPad</h2>
        <p className="mx-auto mt-3 max-w-xl text-[15.5px] font-semibold text-inkSoft">
          No App Store, no account. Add it to your Home Screen from Safari and it behaves like a real app —
          full screen, offline, Apple Pencil ready. Your notebooks never leave the iPad.
        </p>
      </Reveal>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        <Reveal>
          <article className="card h-full p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-gradient-to-br from-sky to-[#3D7EA8] font-display text-[16px] font-extrabold text-white shadow-glow">1</span>
              <h3 className="font-display text-[18px] font-extrabold leading-tight">Open it in Safari</h3>
            </div>
            <p className="mt-2 text-[14px] font-semibold leading-relaxed text-inkSoft">
              On the iPad, open <b>Safari</b> (not Chrome — only Safari can add to the Home Screen) and go to this address:
            </p>
            <div className="mt-3"><CopyUrl /></div>
            <div className="mt-4 overflow-hidden rounded-xl border border-panda-gray/50 bg-paperDeep/60 p-3"><SafariArt /></div>
            <a href={NOTES_URL} target="_blank" rel="noreferrer" className="mt-3 inline-block text-[13px] font-extrabold text-bamboo-deep underline decoration-bamboo/50 decoration-2 underline-offset-4 hover:text-bamboo-dark">
              Preview Notes in this browser →
            </a>
          </article>
        </Reveal>

        <Reveal delay={120}>
          <article className="card h-full p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-gradient-to-br from-sky to-[#3D7EA8] font-display text-[16px] font-extrabold text-white shadow-glow">2</span>
              <h3 className="font-display text-[18px] font-extrabold leading-tight">Share → Add to Home Screen</h3>
            </div>
            <p className="mt-2 text-[14px] font-semibold leading-relaxed text-inkSoft">
              Tap the <b>Share</b> button (the square with an arrow pointing up), scroll the list a little, and tap{' '}
              <b>Add to Home Screen</b>. Then tap <b>Add</b>.
            </p>
            <div className="mt-4 overflow-hidden rounded-xl border border-panda-gray/50 bg-paperDeep/60 p-3"><ShareArt /></div>
          </article>
        </Reveal>

        <Reveal delay={240}>
          <article className="card h-full p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-gradient-to-br from-sky to-[#3D7EA8] font-display text-[16px] font-extrabold text-white shadow-glow">3</span>
              <h3 className="font-display text-[18px] font-extrabold leading-tight">Tap the panda, start writing</h3>
            </div>
            <p className="mt-2 text-[14px] font-semibold leading-relaxed text-inkSoft">
              The panda icon lands on your Home Screen. Tap it: Notes opens full screen and keeps working{' '}
              <b>offline</b>. Pencil draws, finger scrolls, and the panda teaches whatever you circle.
            </p>
            <div className="mt-4 overflow-hidden rounded-xl border border-panda-gray/50 bg-paperDeep/60 p-3"><HomeArt /></div>
          </article>
        </Reveal>
      </div>

      <Reveal delay={120}>
        <div className="mt-6 rounded-2xl border border-sky/45 bg-sky-mist/60 p-5 shadow-card">
          <p className="font-display text-[17px] font-extrabold text-ink">Good to know 🎋</p>
          <ul className="mt-3 grid gap-2.5 text-[13.5px] font-semibold leading-relaxed text-inkSoft md:grid-cols-2">
            <li className="flex gap-2"><span aria-hidden>✏️</span><span><b className="text-ink">Apple Pencil writes, finger scrolls.</b> Only the Pencil draws by default — resting your palm on the screen won’t leave marks.</span></li>
            <li className="flex gap-2"><span aria-hidden>📴</span><span><b className="text-ink">Offline first.</b> Notebooks, progress and demo-mode teaching all work with Wi-Fi off. A real AI key is optional.</span></li>
            <li className="flex gap-2"><span aria-hidden>🔒</span><span><b className="text-ink">Everything stays on the iPad.</b> No accounts, no uploads. Use Export in the panda menu to move notebooks to another device.</span></li>
            <li className="flex gap-2"><span aria-hidden>🧭</span><span><b className="text-ink">A 4-step tour greets you</b> on first launch, and you can replay it any time from the panda menu.</span></li>
          </ul>
        </div>
      </Reveal>
    </section>
  )
}