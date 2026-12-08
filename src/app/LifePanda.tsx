import { useEffect, useRef, useState } from 'react'
import { MyPanda } from '../components/Panda'
import { isNativeApp, pageHref } from '../components/nativeApp'
import { useLook } from '../components/pandaLook'
import type { Mood } from './life'

const POS_KEY = 'pandastudy_panda_pos'
const HIDE_KEY = 'pandastudy_panda_hidden'

type Props = {
  mood: Mood
  munch: boolean
  running: boolean
  onToggleTimer: () => void
  onStudyTime: () => void
  onStartStudy: () => void
}

export function LifePanda({ mood, munch, running, onToggleTimer, onStudyTime, onStartStudy }: Props) {
  const [pos, setPos] = useState(() => {
    try {
      const raw = localStorage.getItem(POS_KEY)
      if (raw) {
        const p = JSON.parse(raw)
        if (typeof p.x === 'number' && typeof p.y === 'number') return p as { x: number; y: number }
      }
    } catch {
      /* default below */
    }
    return { x: 16, y: Math.max(8, window.innerHeight - (window.innerWidth < 640 ? 190 : 240)) }
  })
  const look = useLook()
  const [menuOpen, setMenuOpen] = useState(false)
  const [bubbleDismissed, setBubbleDismissed] = useState(false)
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(HIDE_KEY) === '1'
    } catch {
      return false
    }
  })
  const [dragging, setDragging] = useState(false)
  const drag = useRef<null | { id: number; sx: number; sy: number; ox: number; oy: number; moved: boolean }>(null)
  const suppressClick = useRef(false)

  const clamp = (p: { x: number; y: number }) => ({
    x: Math.max(8, Math.min(window.innerWidth - 118, p.x)),
    y: Math.max(8, Math.min(window.innerHeight - 190, p.y)),
  })

  useEffect(() => {
    const onResize = () => setPos((p) => clamp(p))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (mood === 'happy') setBubbleDismissed(false)
  }, [mood])

  const flip = pos.y > window.innerHeight * 0.5
  const alignRight = pos.x > window.innerWidth - 250
  const popPos = `${flip ? 'bottom-[calc(100%+8px)]' : 'top-[calc(100%+6px)]'} ${alignRight ? 'right-0' : 'left-0'}`

  function down(e: React.PointerEvent<HTMLButtonElement>) {
    suppressClick.current = false
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* synthetic or already-released pointer */
    }
  }
  function move(e: React.PointerEvent<HTMLButtonElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.sx
    const dy = e.clientY - d.sy
    if (!d.moved && Math.hypot(dx, dy) < 6) return
    d.moved = true
    setDragging(true)
    setPos(clamp({ x: d.ox + dx, y: d.oy + dy }))
  }
  function up(e: React.PointerEvent<HTMLButtonElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    setDragging(false)
    if (d.moved) {
      suppressClick.current = true
      setPos((p) => {
        try {
          localStorage.setItem(POS_KEY, JSON.stringify(p))
        } catch {
          /* ignore */
        }
        return p
      })
    }
  }

  const bubbleText =
    mood === 'hungry' ? "I'm hungry… study with me? 🎋" : 'zzz… wake me up with a study session 💤'

  if (hidden) {
    return (
      <button
        className="fixed bottom-3 left-3 z-40 flex items-center gap-1.5 rounded-full border border-panda-gray/50 bg-white/95 px-3 py-1.5 text-[12.5px] font-extrabold text-inkSoft shadow-pill hover:border-bamboo/60 hover:bg-bamboo-mist hover:text-bamboo-dark"
        onClick={() => {
          setHidden(false)
          try {
            localStorage.setItem(HIDE_KEY, '0')
          } catch {
            /* ignore */
          }
        }}
        title="Show the panda again"
      >
        🐼 show panda
      </button>
    )
  }

  return (
    <div
      id="life-panda"
      className="fixed z-40 flex w-[110px] flex-col items-center gap-2"
      style={{ left: pos.x, top: pos.y }}
    >
      {(menuOpen || (!bubbleDismissed && mood !== 'happy')) && (
        <div className={`absolute w-[210px] ${popPos}`}>
          {menuOpen ? (
            <div className="animate-pop rounded-2xl border border-panda-gray/60 bg-white p-1.5 shadow-lift">
              <p className="label-mini px-2.5 pb-1 pt-1.5">Panda, help me…</p>
              <button
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-[14px] font-extrabold hover:bg-bamboo-mist hover:text-bamboo-dark"
                onClick={() => {
                  setMenuOpen(false)
                  onStudyTime()
                }}
              >
                📊 My study time
              </button>
              <button
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-[14px] font-extrabold hover:bg-bamboo-mist hover:text-bamboo-dark"
                onClick={() => {
                  setMenuOpen(false)
                  onToggleTimer()
                }}
              >
                {running ? '⏸ Pause focus' : '▶ Start focus'}
              </button>
              {typeof location !== 'undefined' && location.protocol !== 'chrome-extension:' && (
                <button
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-[14px] font-extrabold hover:bg-bamboo-mist hover:text-bamboo-dark"
                  onClick={() => {
                    window.location.href = pageHref('home')
                  }}
                >
                  {isNativeApp ? '📓 My notes' : '🌐 My study site'}
                </button>
              )}
              <button
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-[14px] font-extrabold hover:bg-bamboo-mist hover:text-bamboo-dark"
                onClick={() => {
                  setMenuOpen(false)
                  setHidden(true)
                  try {
                    localStorage.setItem(HIDE_KEY, '1')
                  } catch {
                    /* ignore */
                  }
                }}
              >
                🙈 Hide panda
              </button>
            </div>
          ) : (
            <div className="animate-pop rounded-2xl border border-bamboo/50 bg-white p-3 shadow-lift">
              <p className="text-[13.5px] font-extrabold leading-snug">{bubbleText}</p>
              <div className="mt-2 flex gap-1.5">
                <button
                  className="rounded-lg border border-bamboo/50 bg-bamboo-mist px-2.5 py-1 text-[12px] font-extrabold text-bamboo-dark hover:bg-bamboo/25"
                  onClick={() => {
                    setBubbleDismissed(true)
                    onStartStudy()
                  }}
                >
                  Study with me
                </button>
                <button
                  className="rounded-lg border border-panda-gray/60 bg-white px-2.5 py-1 text-[12px] font-extrabold text-inkSoft hover:text-berry"
                  onClick={() => setBubbleDismissed(true)}
                  aria-label="Dismiss panda message"
                >
                  ✕
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <button
        className={`relative h-[92px] w-[92px] rounded-full border-0 bg-transparent p-0 ${dragging ? 'cursor-grabbing' : 'cursor-grab'} focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-bamboo/40`}
        style={{ touchAction: 'none' }}
        aria-label="Panda study buddy — drag to move, click for menu"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false
            return
          }
          setMenuOpen((v) => !v)
          setBubbleDismissed(true)
        }}
      >
        <span className={`block ${munch ? 'life-munch' : mood === 'sleepy' ? 'life-sleepy' : ''}`}>
          <MyPanda look={look} mood={munch ? 'happy' : 'idle'} size={92} />
        </span>
        {mood === 'sleepy' && !munch && (
          <>
            <span className="life-zzz" style={{ animationDelay: '0s' }}>z</span>
            <span className="life-zzz" style={{ animationDelay: '.9s', left: -14 }}>z</span>
            <span className="life-zzz" style={{ animationDelay: '1.8s', left: -22, top: -14 }}>Z</span>
          </>
        )}
        {munch && (
          <>
            <span className="life-heart" style={{ left: 6, top: 10 }}>💚</span>
            <span className="life-heart" style={{ left: 62, top: 4, animationDelay: '.35s' }}>🎋</span>
            <span className="life-heart" style={{ left: 34, top: -6, animationDelay: '.7s' }}>💚</span>
            <span className="absolute left-[38px] top-[62px] text-[18px]" aria-hidden="true">🎋</span>
          </>
        )}
      </button>
      <span className="rounded-full border border-panda-gray/50 bg-white/90 px-2.5 py-0.5 text-[10.5px] font-black uppercase tracking-[0.12em] text-inkSoft shadow-pill">
        {munch ? 'nom nom' : mood === 'happy' ? 'happy' : mood === 'hungry' ? 'hungry' : 'sleepy'}
      </span>
    </div>
  )
}