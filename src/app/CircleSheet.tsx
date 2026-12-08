import { useEffect, useRef, useState } from 'react'

type Pt = { x: number; y: number }

// A notes page with a separate drawing layer on top. In circle mode the layer
// takes every pen/finger/mouse event, so the student's notes underneath are never
// touched. The stroke disappears the moment they lift the pen; only the crop of
// the page (without the stroke) is sent to the panda.
export function CircleSheet({ src, onCircle, busy }: { src: string; onCircle: (crop: string) => void; busy: boolean }) {
  const imgRef = useRef<HTMLImageElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pts = useRef<Pt[]>([])
  const drawing = useRef(false)
  const [circling, setCircling] = useState(false)
  const [scan, setScan] = useState<null | { x: number; y: number; w: number; h: number; id: number }>(null)
  const [tip, setTip] = useState<string | null>(null)

  const size = () => {
    const c = canvasRef.current
    const img = imgRef.current
    if (!c || !img) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.round(img.clientWidth * dpr)
    c.height = Math.round(img.clientHeight * dpr)
    c.getContext('2d')!.setTransform(dpr, 0, 0, dpr, 0, 0)
    draw()
  }
  useEffect(() => {
    window.addEventListener('resize', size)
    return () => window.removeEventListener('resize', size)
  })

  const draw = () => {
    const c = canvasRef.current
    if (!c) return
    const g = c.getContext('2d')!
    g.clearRect(0, 0, c.width, c.height)
    const p = pts.current
    if (p.length < 2) return
    g.save()
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.shadowColor = 'rgba(123,198,123,.95)'
    g.shadowBlur = 14
    g.strokeStyle = '#7BC67B'
    g.lineWidth = 5
    g.beginPath()
    g.moveTo(p[0].x, p[0].y)
    p.slice(1).forEach((q) => g.lineTo(q.x, q.y))
    g.stroke()
    g.restore()
  }

  const local = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!circling) return
    e.preventDefault()
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* synthetic pointer */
    }
    drawing.current = true
    pts.current = [local(e)]
    draw()
  }
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    e.preventDefault()
    const native = e.nativeEvent as PointerEvent
    const evs = native.getCoalescedEvents ? native.getCoalescedEvents() : []
    const r = canvasRef.current!.getBoundingClientRect()
    if (evs.length) evs.forEach((ev) => pts.current.push({ x: ev.clientX - r.left, y: ev.clientY - r.top }))
    else pts.current.push(local(e))
    draw()
  }
  const up = () => {
    if (!drawing.current) return
    drawing.current = false
    const p = pts.current
    pts.current = []
    draw() // the stroke vanishes as soon as the pen lifts
    const xs = p.map((q) => q.x)
    const ys = p.map((q) => q.y)
    const w = Math.max(...xs) - Math.min(...xs)
    const h = Math.max(...ys) - Math.min(...ys)
    if (p.length < 3 || Math.max(w, h) < 24) {
      setTip('Draw a loop around the problem.')
      window.setTimeout(() => setTip(null), 1600)
      return
    }
    const img = imgRef.current!
    const pad = 14
    const x = Math.max(0, Math.min(...xs) - pad)
    const y = Math.max(0, Math.min(...ys) - pad)
    const cw = Math.min(img.clientWidth - x, Math.max(w, 40) + pad * 2)
    const ch = Math.min(img.clientHeight - y, Math.max(h, 40) + pad * 2)
    setScan({ x, y, w: cw, h: ch, id: Date.now() })
    setCircling(false)
    const k = img.naturalWidth / img.clientWidth
    const out = document.createElement('canvas')
    const os = Math.min(1, 1400 / Math.max(cw * k, ch * k))
    out.width = Math.round(cw * k * os)
    out.height = Math.round(ch * k * os)
    const g = out.getContext('2d')!
    g.fillStyle = '#fff'
    g.fillRect(0, 0, out.width, out.height)
    g.drawImage(img, x * k, y * k, cw * k, ch * k, 0, 0, out.width, out.height)
    onCircle(out.toDataURL('image/jpeg', 0.92))
  }
  const cancel = () => {
    drawing.current = false
    pts.current = []
    draw()
  }

  return (
    <div className="card p-3 sm:p-4">
      <div className="mb-2 flex items-center gap-2">
        <p className="label-mini">Your notes</p>
        <button
          className={`ml-auto ${circling ? 'btn-ghost' : 'btn-primary'} !py-2 !text-[14px]`}
          disabled={busy}
          onClick={() => {
            setCircling((c) => !c)
            cancel()
          }}
        >
          {circling ? 'Cancel' : busy ? 'Panda is thinking…' : '✏️ Circle a problem'}
        </button>
      </div>
      <div className="relative select-none overflow-hidden rounded-xl border border-panda-gray/60 bg-white">
        <img ref={imgRef} src={src} alt="Notes page" className="block w-full" draggable={false} onLoad={size} />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          style={{ touchAction: circling ? 'none' : 'auto', pointerEvents: circling ? 'auto' : 'none', background: circling ? 'rgba(30,27,24,.04)' : 'transparent', cursor: 'crosshair' }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
        />
        {scan && (
          <div
            key={scan.id}
            className="ps-scan pointer-events-none absolute rounded-2xl border-[2.5px] border-bamboo"
            style={{ left: scan.x, top: scan.y, width: scan.w, height: scan.h }}
            onAnimationEnd={() => setScan(null)}
          />
        )}
        {circling && (
          <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-bamboo-dark px-4 py-2 text-[13px] font-extrabold text-white shadow-lg">
            {tip || 'Circle the problem with your pencil or finger'}
          </div>
        )}
      </div>
    </div>
  )
}
