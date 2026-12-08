import { useEffect, useRef, useState } from 'react'
import { drawPage } from './render'
import { PAGE_H, PAGE_W, type Page, type Paper } from './store'

type Props = {
  pages: Page[]
  paper: Paper
  onJump: (index: number) => void
  onReorder: (from: number, to: number) => void
  onClose: () => void
}

// Page thumbnails: tap to jump, drag (or use the arrows) to reorder.
export function PageRail({ pages, paper, onJump, onReorder, onClose }: Props) {
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null)
  const gesture = useRef<{ idx: number; y: number; moved: boolean } | null>(null)

  function down(e: React.PointerEvent, idx: number) {
    if ((e.target as HTMLElement).closest('button')) return
    gesture.current = { idx, y: e.clientY, moved: false }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* synthetic */
    }
  }
  function move(e: React.PointerEvent) {
    const g = gesture.current
    if (!g) return
    if (!g.moved && Math.abs(e.clientY - g.y) < 10) return
    g.moved = true
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-rail-idx]') as HTMLElement | null
    const over = el ? Number(el.dataset.railIdx) : g.idx
    setDrag({ from: g.idx, over })
  }
  function up(idx: number) {
    const g = gesture.current
    gesture.current = null
    if (g?.moved && drag && drag.from !== drag.over) onReorder(drag.from, drag.over)
    else if (g && !g.moved) onJump(idx)
    setDrag(null)
  }

  return (
    <aside className="notes-rail animate-slideIn fixed bottom-3 left-2 top-[62px] z-30 flex w-[136px] flex-col rounded-2xl border border-panda-gray/60 bg-white/95 shadow-lift backdrop-blur" aria-label="Page thumbnails">
      <div className="flex items-center gap-1 border-b border-panda-gray/40 px-2.5 py-2">
        <p className="label-mini flex-1">Pages</p>
        <button className="text-[13px] font-extrabold text-inkSoft hover:text-berry" onClick={onClose} aria-label="Close thumbnails">
          ✕
        </button>
      </div>
      <div className="notes-scroll-thin flex-1 overflow-y-auto p-2">
        {pages.map((p, i) => (
          <div
            key={p.id}
            data-rail-idx={i}
            className={`group relative mb-2 cursor-grab touch-none rounded-lg border-2 p-0.5 transition-colors ${drag?.over === i && drag.from !== i ? 'border-bamboo bg-bamboo-mist' : 'border-transparent hover:border-panda-gray/60'}`}
            onPointerDown={(e) => down(e, i)}
            onPointerMove={move}
            onPointerUp={() => up(i)}
            onPointerCancel={() => {
              gesture.current = null
              setDrag(null)
            }}
          >
            <RailThumb page={p} paper={paper} />
            <span className="pointer-events-none absolute bottom-1 right-1.5 rounded bg-white/85 px-1 text-[10px] font-black text-inkSoft">{i + 1}</span>
            <span className="absolute left-0.5 top-0.5 flex flex-col gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                className="grid h-5 w-5 place-items-center rounded bg-white/90 text-[10px] font-black text-inkSoft shadow-pill hover:text-bamboo-dark disabled:opacity-30"
                disabled={i === 0}
                onClick={() => onReorder(i, i - 1)}
                aria-label={`Move page ${i + 1} up`}
              >
                ▲
              </button>
              <button
                className="grid h-5 w-5 place-items-center rounded bg-white/90 text-[10px] font-black text-inkSoft shadow-pill hover:text-bamboo-dark disabled:opacity-30"
                disabled={i === pages.length - 1}
                onClick={() => onReorder(i, i + 1)}
                aria-label={`Move page ${i + 1} down`}
              >
                ▼
              </button>
            </span>
          </div>
        ))}
      </div>
      <p className="border-t border-panda-gray/40 px-2.5 py-1.5 text-[10px] font-bold leading-snug text-inkSoft">tap to jump · drag to reorder</p>
    </aside>
  )
}

function RailThumb({ page, paper }: { page: Page; paper: Paper }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const w = 116
    c.width = w
    c.height = Math.round((w * PAGE_H) / PAGE_W)
    const g = c.getContext('2d')!
    const draw = () => {
      g.setTransform(w / PAGE_W, 0, 0, w / PAGE_W, 0, 0)
      drawPage(g, page, paper, { texts: true })
    }
    draw()
    const id = window.setTimeout(draw, 300)
    return () => window.clearTimeout(id)
  }, [page, paper])
  return <canvas ref={ref} className="w-full rounded-md bg-white shadow-card" />
}