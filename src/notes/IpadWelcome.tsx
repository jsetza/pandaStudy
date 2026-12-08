import { useEffect, useRef, useState } from 'react'
import { MyPanda } from '../components/Panda'
import { useLook } from '../components/pandaLook'
import { isNativeApp } from '../components/nativeApp'

const SEEN_KEY = 'pandastudy_welcome_v2'
const passNow = () =>
  typeof location !== 'undefined' ? (location.hash.match(/[#&]pass=([A-Za-z0-9-]{4,64})/)?.[1] ?? '') : ''
// Captured at module load: initCfg() strips #pass= from the URL before React mounts.
const URL_PASS = passNow()

const seen = () => {
  try {
    return localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return true
  }
}

function eligible() {
  if (typeof window === 'undefined') return false
  if (window.top !== window.self) return false // inside the iPad-view / Chrome-demo frame
  if (isNativeApp) return false
  if (navigator.maxTouchPoints > 1) return false // real iPad / phone, incl. "MacIntel" iPads
  return true
}

const shouldShow = () => eligible() && (!!URL_PASS || !seen())

const CHOICES = [
  {
    art: '💻',
    title: 'Chrome extension',
    desc: 'The real extension on a pretend homework page — circle math, coach a sentence, feed the panda.',
    href: 'chrome.html',
  },
  {
    art: '📱',
    title: 'iPad notes',
    desc: 'Our notebook app in an iPad frame — write with your mouse as the Apple Pencil.',
    href: 'ipad.html',
  },
]

export function IpadWelcome({ onDone }: { onDone: () => void }) {
  const [show, setShow] = useState(shouldShow)
  const look = useLook()
  const primaryRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    // A pass link pasted into the address bar is a same-document hash jump: no reload, no remount.
    const onHash = () => {
      if (passNow() && eligible()) setShow(true)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!show) {
      onDone()
      return
    }
    primaryRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [show])

  const finish = () => {
    try {
      localStorage.setItem(SEEN_KEY, '1')
    } catch {
      /* ignore */
    }
    setShow(false)
    onDone()
  }

  if (!show) return null
  const pass = URL_PASS || passNow()
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm">
      <div
        className="animate-pop max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white bg-paper p-6 text-center shadow-lift sm:p-7"
        role="dialog"
        aria-modal="true"
        aria-label="How do you want to try pandaStudy?"
      >
        <div className="panda-m-bob mx-auto grid h-20 w-20 place-items-center rounded-full bg-bamboo-mist" aria-hidden="true">
          <MyPanda look={look} mood="happy" size={64} />
        </div>
        <h1 className="mt-3 font-display text-[25px] font-extrabold leading-tight text-ink sm:text-[28px]">
          How do you want to try pandaStudy? 🐼
        </h1>
        <p className="mt-1.5 text-[13.5px] font-bold leading-relaxed text-inkSoft">
          {pass ? 'Your judge pass works in both — real AI is on.' : 'Both run right here in your browser, nothing to install.'}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {CHOICES.map((c, i) => (
            <button
              key={c.href}
              ref={i === 0 ? primaryRef : undefined}
              className="group rounded-2xl border-2 border-panda-gray/50 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-bamboo hover:shadow-lift focus-visible:border-bamboo"
              onClick={() => {
                finish()
                location.assign(c.href + (pass ? `#pass=${pass}` : ''))
              }}
            >
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-bamboo-mist text-[26px]" aria-hidden="true">
                {c.art}
              </span>
              <span className="mt-2.5 block font-display text-[17px] font-extrabold text-ink">
                {c.title} <span className="text-bamboo-deep transition group-hover:translate-x-0.5 inline-block">→</span>
              </span>
              <span className="mt-1 block text-[12.5px] font-bold leading-snug text-inkSoft">{c.desc}</span>
            </button>
          ))}
        </div>
        <button className="mt-4 text-[12.5px] font-bold text-inkSoft underline underline-offset-2 hover:text-ink" onClick={finish}>
          Use full screen
        </button>
        <p className="mt-2 text-[11px] font-bold text-inkSoft/70">
          Full screen is the same notes app, edge to edge. You can switch views any time from the corner pill.
        </p>
      </div>
    </div>
  )
}