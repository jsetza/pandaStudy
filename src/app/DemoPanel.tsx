import { useEffect, useRef, useState } from 'react'

type Props = { onSeed: () => void; onSkip: () => void; onReset: () => void; onClose: () => void }
type Pos = { x: number; y: number }

const POS_KEY = 'pandastudy_demo_pos'

export function DemoPanel({ onSeed, onSkip, onReset, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null)
  const [pos, setPos] = useState<Pos | null>(() => {
    try {
      const raw = localStorage.getItem(POS_KEY)
      const p = raw ? (JSON.parse(raw) as Pos) : null
      return p && typeof p.x === 'number' && typeof p.y === 'number' ? p : null
    } catch {
      return null
    }
  })
  const [dragging, setDragging] = useState(false)

  const clamp = (p: Pos): Pos => {
    const el = ref.current
    const w = el?.offsetWidth || 248
    const h = el?.offsetHeight || 210
    return {
      x: Math.max(8, Math.min(window.innerWidth - w - 8, p.x)),
      y: Math.max(8, Math.min(window.innerHeight - h - 8, p.y)),
    }
  }

  useEffect(() => {
    const onResize = () => setPos((p) => (p ? clamp(p) : p))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    const r = ref.current!.getBoundingClientRect()
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, moved: false }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* synthetic pointer */
    }
  }
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    const dx = e.clientX - d.sx
    const dy = e.clientY - d.sy
    if (!d.moved && Math.hypot(dx, dy) < 4) return
    d.moved = true
    setDragging(true)
    setPos(clamp({ x: d.ox + dx, y: d.oy + dy }))
  }
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    drag.current = null
    setDragging(false)
    if (d.moved && pos) localStorage.setItem(POS_KEY, JSON.stringify(pos))
  }

  return (
    <div
      ref={ref}
      className={`animate-pop fixed bottom-4 right-4 z-50 w-[248px] rounded-2xl border border-amber/50 bg-white p-3 shadow-lift ${dragging ? 'shadow-2xl' : ''}`}
      style={pos ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto' } : undefined}
    >
      <div
        className={`flex touch-none select-none items-center gap-1.5 ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        title="Drag to move"
      >
        <span aria-hidden="true" className="text-[11px] tracking-[2px] text-inkSoft/50">⠿</span>
        <p className="label-mini flex-1">🎋 Demo panel</p>
        <button className="text-[13px] font-extrabold text-inkSoft hover:text-berry" onClick={onClose} aria-label="Close demo panel">
          ✕
        </button>
      </div>
      <div className="mt-2 flex flex-col gap-1.5">
        <button className="btn-soft w-full !py-2 !text-[13px]" onClick={onSeed}>
          Seed 2 weeks of history
        </button>
        <button className="btn-ghost w-full !py-2 !text-[13px]" onClick={onSkip}>
          Skip 1 day
        </button>
        <button className="btn-ghost w-full !py-2 !text-[13px] hover:!border-berry hover:!text-berry" onClick={onReset}>
          Reset
        </button>
      </div>
      <p className="mt-2 text-[11px] font-bold leading-snug text-inkSoft">
        Drag the header to move me. Open again with <kbd className="rounded border border-panda-gray/70 bg-paper px-1">d</kbd> or by holding the timer 3s.
      </p>
    </div>
  )
}