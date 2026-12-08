import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { bbox, drawPage, drawStroke, pointInPoly, snapShape, strokeHit } from './render'
import { PAGE_H, PAGE_W, uid, type Page, type Paper, type Stroke } from './store'

export type EditTool = 'pen' | 'highlighter' | 'eraser' | 'lasso' | 'text' | 'circle'
export type Box = { x: number; y: number; w: number; h: number }
export type Selection = { pageId: string; ids: string[]; box: Box }

type Props = {
  page: Page
  index: number
  paper: Paper
  width: number
  tool: EditTool
  color: string
  size: number
  fingerDraw: boolean
  shapeSnap: boolean
  selection: Selection | null
  onCommit: (next: Page, kind?: 'text') => void
  onSelect: (sel: Selection | null) => void
  onCircle: (pageId: string, box: Box) => void
}

export function PageView({ page, index, paper, width, tool, color, size, fingerDraw, shapeSnap, selection, onCommit, onSelect, onCircle }: Props) {
  const baseRef = useRef<HTMLCanvasElement>(null)
  const liveRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const scale = width / PAGE_W
  const height = Math.round(PAGE_H * scale)
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const sel = selection && selection.pageId === page.id ? selection : null
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null)
  const [scan, setScan] = useState<(Box & { k: number }) | null>(null)
  const [, force] = useState(0)

  // live gesture state (refs so pointermove doesn't re-render React)
  const g = useRef<null | { kind: 'ink' | 'erase' | 'lasso' | 'move'; id: number; pts: number[]; erased: Set<string>; sx: number; sy: number; snapped?: number[] }>(null)
  const snapTimer = useRef<number | null>(null)
  const clearSnap = () => {
    if (snapTimer.current) window.clearTimeout(snapTimer.current)
    snapTimer.current = null
  }
  // holding the pen still at the end of a stroke snaps it to a line / circle / rectangle
  const armSnap = () => {
    clearSnap()
    if (!shapeSnap || tool !== 'pen') return
    snapTimer.current = window.setTimeout(() => {
      const s = g.current
      if (s?.kind !== 'ink' || s.pts.length < 18) return
      const snapped = snapShape(s.pts)
      if (snapped) {
        s.snapped = snapped
        paintLive()
      }
    }, 550)
  }

  const hidden = new Set(drag && sel ? sel.ids : [])

  useLayoutEffect(() => {
    const c = baseRef.current
    if (!c) return
    c.width = Math.round(width * dpr)
    c.height = Math.round(height * dpr)
    const ctx = c.getContext('2d')!
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0)
    drawPage(ctx, page, paper, { skipIds: hidden }, () => force((n) => n + 1))
    const l = liveRef.current!
    if (l.width !== c.width || l.height !== c.height) {
      l.width = c.width
      l.height = c.height
    }
  })

  // Pencil must not scroll the page; fingers still scroll (unless finger drawing is on).
  useEffect(() => {
    const el = liveRef.current
    if (!el) return
    const onStart = (e: TouchEvent) => {
      const stylus = Array.from(e.touches).some((t) => (t as any).touchType === 'stylus')
      if (stylus || (fingerDraw && e.touches.length === 1)) e.preventDefault()
    }
    el.addEventListener('touchstart', onStart, { passive: false })
    return () => el.removeEventListener('touchstart', onStart)
  }, [fingerDraw])

  const live = () => {
    const c = liveRef.current!
    const ctx = c.getContext('2d')!
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0)
    ctx.clearRect(0, 0, PAGE_W, PAGE_H)
    return ctx
  }

  const toPage = (e: { clientX: number; clientY: number }) => {
    const r = liveRef.current!.getBoundingClientRect()
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }
  }

  const drawsHere = (e: React.PointerEvent) => e.pointerType !== 'touch' || fingerDraw

  function paintLive() {
    const s = g.current
    if (!s) return
    const ctx = live()
    if (s.kind === 'ink') {
      if (s.snapped) {
        ctx.save()
        ctx.shadowColor = 'rgba(123,198,123,.9)'
        ctx.shadowBlur = 10
        drawStroke(ctx, { id: 'live', tool: 'pen', color, size, pts: s.snapped })
        ctx.restore()
      } else {
        drawStroke(ctx, { id: 'live', tool: tool === 'highlighter' ? 'highlighter' : 'pen', color, size, pts: s.pts })
      }
    }
    if (s.kind === 'lasso') {
      ctx.save()
      ctx.lineWidth = 3 / scale
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      if (tool === 'circle') {
        ctx.shadowColor = 'rgba(123,198,123,.95)'
        ctx.shadowBlur = 12
        ctx.strokeStyle = '#7BC67B'
        ctx.lineWidth = 5 / scale
      } else {
        ctx.setLineDash([10 / scale, 8 / scale])
        ctx.strokeStyle = '#3F8F52'
      }
      ctx.beginPath()
      for (let i = 0; i < s.pts.length; i += 3) (i ? ctx.lineTo : ctx.moveTo).call(ctx, s.pts[i], s.pts[i + 1])
      ctx.stroke()
      ctx.restore()
    }
    if (s.kind === 'move' && sel && drag) {
      ctx.save()
      ctx.translate(drag.dx, drag.dy)
      const ids = new Set(sel.ids)
      for (const im of page.images) if (ids.has(im.id)) {
        const img = new Image()
        img.src = im.src
        if (img.complete) ctx.drawImage(img, im.x, im.y, im.w, im.h)
      }
      for (const st of page.strokes) if (ids.has(st.id)) drawStroke(ctx, st)
      ctx.restore()
    }
    if (s.kind === 'erase') {
      const n = s.pts.length
      ctx.save()
      ctx.strokeStyle = 'rgba(91,83,74,.5)'
      ctx.lineWidth = 2 / scale
      ctx.beginPath()
      ctx.arc(s.pts[n - 3], s.pts[n - 2], eraserR, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
  }
  const eraserR = 16

  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawsHere(e) || e.button > 0) return
    e.preventDefault()
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* synthetic */
    }
    const p = toPage(e)
    const pr = e.pressure || 0.5
    if (sel && tool === 'lasso' && p.x >= sel.box.x && p.x <= sel.box.x + sel.box.w && p.y >= sel.box.y && p.y <= sel.box.y + sel.box.h) {
      g.current = { kind: 'move', id: e.pointerId, pts: [], erased: new Set(), sx: p.x, sy: p.y }
      setDrag({ dx: 0, dy: 0 })
      return
    }
    if (sel) onSelect(null)
    if (tool === 'text') {
      const t = { id: uid(), x: Math.min(p.x, PAGE_W - 360), y: p.y - 14, w: 340, text: '', size: 26, color: color === '#FFFFFF' ? '#1E1B18' : color }
      onCommit({ ...page, texts: [...page.texts, t] })
      window.setTimeout(() => (document.querySelector(`[data-text="${t.id}"]`) as HTMLTextAreaElement | null)?.focus(), 30)
      return
    }
    const kind = tool === 'eraser' ? 'erase' : tool === 'lasso' || tool === 'circle' ? 'lasso' : 'ink'
    g.current = { kind, id: e.pointerId, pts: [p.x, p.y, pr], erased: new Set(), sx: p.x, sy: p.y }
    if (kind === 'erase') eraseAt(p.x, p.y)
    if (kind === 'ink') armSnap()
    paintLive()
  }

  function eraseAt(x: number, y: number) {
    const s = g.current!
    for (const st of page.strokes) if (!s.erased.has(st.id) && strokeHit(st, x, y, eraserR)) s.erased.add(st.id)
    if (s.erased.size) {
      const c = baseRef.current!.getContext('2d')!
      c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0)
      drawPage(c, { ...page, strokes: page.strokes.filter((st) => !s.erased.has(st.id)) }, paper)
    }
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    const s = g.current
    if (!s || s.id !== e.pointerId) return
    e.preventDefault()
    const native = e.nativeEvent as PointerEvent
    const evs = native.getCoalescedEvents?.() || []
    for (const ev of evs.length ? evs : [native]) {
      const p = toPage(ev)
      if (s.kind === 'move') {
        s.pts = [p.x - s.sx, p.y - s.sy]
        setDrag({ dx: s.pts[0], dy: s.pts[1] })
        continue
      }
      const n = s.pts.length
      if (n && Math.hypot(p.x - s.pts[n - 3], p.y - s.pts[n - 2]) < 1.2) continue
      s.pts.push(p.x, p.y, ev.pressure || 0.5)
      if (s.kind === 'erase') eraseAt(p.x, p.y)
      if (s.kind === 'ink') {
        s.snapped = undefined
        armSnap()
      }
    }
    paintLive()
  }

  function up(e: React.PointerEvent<HTMLCanvasElement>) {
    const s = g.current
    if (!s || s.id !== e.pointerId) return
    g.current = null
    clearSnap()
    live() // clear the live layer: strokes land on the page, lasso/circle lines vanish
    if (s.kind === 'ink') {
      const st: Stroke = { id: uid(), tool: tool === 'highlighter' ? 'highlighter' : 'pen', color, size, pts: s.snapped || s.pts }
      onCommit({ ...page, strokes: [...page.strokes, st] })
      return
    }
    if (s.kind === 'erase') {
      if (s.erased.size) onCommit({ ...page, strokes: page.strokes.filter((st) => !s.erased.has(st.id)) })
      return
    }
    if (s.kind === 'move' && sel) {
      const d = { dx: s.pts[0] || 0, dy: s.pts[1] || 0 }
      setDrag(null)
      if (Math.abs(d.dx) + Math.abs(d.dy) < 1) return
      const ids = new Set(sel.ids)
      onCommit({
        ...page,
        strokes: page.strokes.map((st) => (ids.has(st.id) ? { ...st, pts: st.pts.map((v, i) => (i % 3 === 0 ? v + d.dx : i % 3 === 1 ? v + d.dy : v)) } : st)),
        images: page.images.map((im) => (ids.has(im.id) ? { ...im, x: im.x + d.dx, y: im.y + d.dy } : im)),
        texts: page.texts.map((t) => (ids.has(t.id) ? { ...t, x: t.x + d.dx, y: t.y + d.dy } : t)),
      })
      onSelect({ ...sel, box: { ...sel.box, x: sel.box.x + d.dx, y: sel.box.y + d.dy } })
      return
    }
    if (s.kind === 'lasso') {
      const xs: number[] = [], ys: number[] = [], poly: number[] = []
      for (let i = 0; i < s.pts.length; i += 3) {
        xs.push(s.pts[i]); ys.push(s.pts[i + 1]); poly.push(s.pts[i], s.pts[i + 1])
      }
      const b = bbox(xs, ys)
      if (xs.length < 3 || Math.max(b.w, b.h) < 24 / scale) return
      const pad = 12
      const box = clampBox({ x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 })
      if (tool === 'circle') {
        setScan({ ...box, k: Date.now() })
        onCircle(page.id, box)
        return
      }
      const ids: string[] = []
      for (const st of page.strokes) {
        let inside = 0
        for (let i = 0; i < st.pts.length; i += 3) if (pointInPoly(st.pts[i], st.pts[i + 1], poly)) inside++
        if (inside / (st.pts.length / 3) > 0.6) ids.push(st.id)
      }
      for (const im of page.images) if (im.w < PAGE_W * 0.98 && pointInPoly(im.x + im.w / 2, im.y + im.h / 2, poly)) ids.push(im.id)
      for (const t of page.texts) if (pointInPoly(t.x + 20, t.y + 20, poly)) ids.push(t.id)
      onSelect({ pageId: page.id, ids, box })
    }
  }

  function cancel() {
    g.current = null
    clearSnap()
    setDrag(null)
    live()
  }

  const setText = (id: string, text: string) => onCommit({ ...page, texts: page.texts.map((t) => (t.id === id ? { ...t, text } : t)) }, 'text')
  const dropEmptyText = (id: string) => {
    const t = page.texts.find((x) => x.id === id)
    if (t && !t.text.trim()) onCommit({ ...page, texts: page.texts.filter((x) => x.id !== id) })
  }

  const textOnTop = tool === 'text'
  return (
    <div ref={wrapRef} className="relative mx-auto select-none rounded-[6px] bg-white shadow-card" style={{ width, height }} data-page={page.id}>
      <canvas ref={baseRef} className="absolute inset-0 rounded-[6px]" style={{ width, height }} />
      {page.texts.map((t) => (
        <textarea
          key={t.id}
          data-text={t.id}
          value={t.text}
          spellCheck
          autoCapitalize="sentences"
          placeholder="Type, or write with Apple Pencil…"
          onChange={(e) => setText(t.id, e.target.value)}
          onBlur={() => dropEmptyText(t.id)}
          className={`notes-text absolute resize-none overflow-hidden bg-transparent outline-none ${textOnTop ? 'rounded-md ring-1 ring-bamboo/40 focus:ring-2 focus:ring-bamboo' : ''}`}
          style={{
            left: t.x * scale,
            top: t.y * scale,
            width: (t.w + 12) * scale,
            height: Math.max(1, t.text.split('\n').length + Math.floor(t.text.length / 26)) * t.size * 1.35 * scale + 12 * scale,
            fontSize: t.size * scale,
            lineHeight: 1.35,
            padding: 6 * scale,
            color: t.color,
            zIndex: textOnTop ? 3 : 1,
            pointerEvents: textOnTop ? 'auto' : 'none',
            opacity: drag && sel?.ids.includes(t.id) ? 0.3 : 1,
          }}
        />
      ))}
      <canvas
        ref={liveRef}
        className="absolute inset-0"
        style={{ width, height, zIndex: 2, touchAction: fingerDraw ? 'none' : 'pan-x pan-y', cursor: tool === 'eraser' ? 'cell' : tool === 'text' ? 'text' : 'crosshair' }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
      />
      {sel && !drag && (
        <div
          className="pointer-events-none absolute rounded-lg border-2 border-dashed border-bamboo-deep bg-bamboo/5"
          style={{ left: sel.box.x * scale, top: sel.box.y * scale, width: sel.box.w * scale, height: sel.box.h * scale, zIndex: 4 }}
        />
      )}
      {scan && (
        <div
          key={scan.k}
          className="ps-scan pointer-events-none absolute rounded-2xl border-[2.5px] border-bamboo"
          style={{ left: scan.x * scale, top: scan.y * scale, width: scan.w * scale, height: scan.h * scale, zIndex: 4 }}
          onAnimationEnd={() => setScan(null)}
        />
      )}
      <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] font-bold text-inkSoft/50" style={{ zIndex: 4 }}>
        {index + 1}
      </span>
    </div>
  )
}

const clampBox = (b: Box): Box => {
  const x = Math.max(0, b.x), y = Math.max(0, b.y)
  return { x, y, w: Math.min(PAGE_W - x, b.w - (x - b.x)), h: Math.min(PAGE_H - y, b.h - (y - b.y)) }
}
