import { useEffect, useState } from 'react'
import { PandaMark } from './Panda'
import { ZIP_URL } from '../lib/download'

const LINKS = [
  { id: 'features', label: 'Features' },
  { id: 'how', label: 'How it works' },
  { id: 'install', label: 'Install' },
  { id: 'ipad', label: 'iPad' },
]

export function Nav() {
  const [active, setActive] = useState('')
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 8)
        let current = ''
        for (const { id } of LINKS) {
          const el = document.getElementById(id)
          if (el && el.getBoundingClientRect().top <= 140) current = id
        }
        setActive(current)
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-paper/85 shadow-card backdrop-blur-md' : 'bg-paper/40 backdrop-blur-sm'
      } border-b border-panda-gray/40`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6" aria-label="Main">
        <a href="#top" className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-bamboo/30">
          <PandaMark size={34} />
          <span className="font-display text-[21px] font-extrabold tracking-tight">
            panda<span className="text-bamboo-deep">Study</span>
          </span>
        </a>

        <div className="ml-auto hidden items-center gap-1 md:flex">
          {LINKS.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={active === id ? 'true' : undefined}
              className={`rounded-xl px-3.5 py-2 text-[14.5px] font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-bamboo/30 ${
                active === id ? 'bg-bamboo-mist text-bamboo-dark' : 'text-inkSoft hover:bg-bamboo-mist/60 hover:text-bamboo-dark'
              }`}
            >
              {label}
            </a>
          ))}
          <a href={ZIP_URL} download className="btn-primary ml-2 !px-4 !py-2 !text-[14px]">
            ⬇ Download
          </a>
        </div>

        <button
          className="ml-auto grid h-10 w-10 place-items-center rounded-xl border border-panda-gray/70 bg-white text-ink shadow-pill md:hidden"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden>
            {open ? (
              <path d="M2 2l14 10M16 2L2 12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            ) : (
              <path d="M1 1h16M1 7h16M1 13h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </nav>

      {open && (
        <div className="animate-riseIn border-t border-panda-gray/40 bg-paper/95 px-4 pb-4 pt-2 backdrop-blur-md md:hidden">
          {LINKS.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={() => setOpen(false)}
              className={`block rounded-xl px-3 py-2.5 text-[15px] font-extrabold ${
                active === id ? 'bg-bamboo-mist text-bamboo-dark' : 'text-inkSoft'
              }`}
            >
              {label}
            </a>
          ))}
          <a href={ZIP_URL} download onClick={() => setOpen(false)} className="btn-primary mt-2 w-full">
            ⬇ Download for Chrome
          </a>
        </div>
      )}
    </header>
  )
}