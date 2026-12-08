import { PAGE_H, PAGE_W, type Page, type Paper, type PageText, type Stroke } from './store'

const imgCache = new Map<string, HTMLImageElement>()
export function cachedImage(src: string, onReady?: () => void): HTMLImageElement {
  let img = imgCache.get(src)
  if (!img) {
    img = new Image()
    img.src = src
    imgCache.set(src, img)
  }
  if (!img.complete && onReady) img.addEventListener('load', onReady, { once: true })
  return img
}

export function drawPaper(g: CanvasRenderingContext2D, paper: Paper) {
  g.fillStyle = '#FFFDF8'
  g.fillRect(0, 0, PAGE_W, PAGE_H)
  g.save()
  if (paper === 'ruled') {
    g.strokeStyle = '#DCE6F1'
    g.lineWidth = 1.4
    for (let y = 120; y < PAGE_H - 30; y += 40) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(PAGE_W, y); g.stroke()
    }
    g.strokeStyle = '#F2B8B8'
    g.beginPath(); g.moveTo(90, 0); g.lineTo(90, PAGE_H); g.stroke()
  } else if (paper === 'grid') {
    g.strokeStyle = '#E3EAF2'
    g.lineWidth = 1.1
    for (let x = 40; x < PAGE_W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, PAGE_H); g.stroke() }
    for (let y = 40; y < PAGE_H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(PAGE_W, y); g.stroke() }
  } else if (paper === 'dotted') {
    g.fillStyle = '#C9D3DE'
    for (let x = 40; x < PAGE_W; x += 40) for (let y = 40; y < PAGE_H; y += 40) { g.beginPath(); g.arc(x, y, 1.8, 0, Math.PI * 2); g.fill() }
  }
  g.restore()
}

// Pen: width follows Pencil pressure; highlighter: flat, see-through, drawn under ink.
export function drawStroke(g: CanvasRenderingContext2D, s: Stroke) {
  const p = s.pts
  const n = p.length / 3
  if (!n) return
  g.save()
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.strokeStyle = s.color
  if (s.tool === 'highlighter') {
    g.globalAlpha = 0.32
    g.globalCompositeOperation = 'multiply'
    g.lineCap = 'butt'
    g.lineWidth = s.size
    g.beginPath()
    g.moveTo(p[0], p[1])
    for (let i = 1; i < n; i++) g.lineTo(p[i * 3], p[i * 3 + 1])
    g.stroke()
    g.restore()
    return
  }
  if (n === 1) {
    g.fillStyle = s.color
    g.beginPath(); g.arc(p[0], p[1], s.size * widthFor(p[2]) / 2, 0, Math.PI * 2); g.fill()
    g.restore()
    return
  }
  // Smooth with midpoints, varying width per segment.
  let px = p[0], py = p[1]
  for (let i = 1; i < n; i++) {
    const x = p[i * 3], y = p[i * 3 + 1]
    const mx = (px + x) / 2, my = (py + y) / 2
    g.lineWidth = s.size * widthFor((p[(i - 1) * 3 + 2] + p[i * 3 + 2]) / 2)
    g.beginPath()
    if (i === 1) g.moveTo(px, py)
    else g.moveTo((p[(i - 2) * 3] + px) / 2, (p[(i - 2) * 3 + 1] + py) / 2)
    g.quadraticCurveTo(px, py, mx, my)
    if (i === n - 1) g.lineTo(x, y)
    g.stroke()
    px = x; py = y
  }
  g.restore()
}
const widthFor = (pressure: number) => 0.45 + 0.85 * Math.max(0, Math.min(1, pressure || 0.5))

export function wrapLines(g: CanvasRenderingContext2D, t: PageText): string[] {
  g.font = `600 ${t.size}px Nunito, ui-rounded, system-ui, sans-serif`
  const out: string[] = []
  for (const para of t.text.split('\n')) {
    let line = ''
    for (const word of para.split(' ')) {
      const test = line ? line + ' ' + word : word
      if (g.measureText(test).width > t.w && line) { out.push(line); line = word } else line = test
    }
    out.push(line)
  }
  return out
}

export function drawText(g: CanvasRenderingContext2D, t: PageText) {
  g.save()
  g.fillStyle = t.color
  g.textBaseline = 'top'
  wrapLines(g, t).forEach((l, i) => g.fillText(l, t.x + 6, t.y + 6 + i * t.size * 1.35))
  g.restore()
}

// Full page render: paper, photos, highlighter, ink, typed text.
export function drawPage(g: CanvasRenderingContext2D, page: Page, paper: Paper, opts: { skipIds?: Set<string>; texts?: boolean } = {}, onImg?: () => void) {
  drawPaper(g, paper)
  for (const im of page.images) {
    if (opts.skipIds?.has(im.id)) continue
    const img = cachedImage(im.src, onImg)
    if (img.complete && img.naturalWidth) g.drawImage(img, im.x, im.y, im.w, im.h)
  }
  for (const s of page.strokes) if (s.tool === 'highlighter' && !opts.skipIds?.has(s.id)) drawStroke(g, s)
  for (const s of page.strokes) if (s.tool === 'pen' && !opts.skipIds?.has(s.id)) drawStroke(g, s)
  if (opts.texts) for (const t of page.texts) if (!opts.skipIds?.has(t.id)) drawText(g, t)
}

// A crop of the page (in page units) as a JPEG for the panda to read.
export async function cropPage(page: Page, paper: Paper, box: { x: number; y: number; w: number; h: number }): Promise<string> {
  await Promise.all(
    page.images.map((im) => {
      const img = cachedImage(im.src)
      return img.complete ? Promise.resolve() : new Promise<void>((r) => { img.onload = () => r(); img.onerror = () => r() })
    }),
  )
  const k = Math.min(2, 1400 / Math.max(box.w, box.h))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(box.w * k))
  c.height = Math.max(1, Math.round(box.h * k))
  const g = c.getContext('2d')!
  g.scale(k, k)
  g.translate(-box.x, -box.y)
  drawPage(g, page, paper, { texts: true })
  return c.toDataURL('image/jpeg', 0.92)
}

export function pointInPoly(x: number, y: number, poly: number[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length / 2 - 1; i < poly.length / 2; j = i++) {
    const xi = poly[i * 2], yi = poly[i * 2 + 1], xj = poly[j * 2], yj = poly[j * 2 + 1]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export function strokeHit(s: Stroke, x: number, y: number, r: number): boolean {
  const p = s.pts
  const rr = (r + s.size / 2) ** 2
  for (let i = 0; i < p.length; i += 3) if ((p[i] - x) ** 2 + (p[i + 1] - y) ** 2 < rr) return true
  // also check segment midpoints for fast strokes
  for (let i = 3; i < p.length; i += 3) {
    const mx = (p[i] + p[i - 3]) / 2, my = (p[i + 1] + p[i - 2]) / 2
    if ((mx - x) ** 2 + (my - y) ** 2 < rr) return true
  }
  return false
}

export function bbox(xs: number[], ys: number[], pad = 0) {
  const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad
  return { x, y, w: Math.max(...xs) - x + pad, h: Math.max(...ys) - y + pad }
}

// Hold the pen still at the end of a stroke and it snaps to a clean line, circle or rectangle.
export function snapShape(pts: number[]): number[] | null {
  const n = pts.length / 3
  if (n < 6) return null
  const xs: number[] = [], ys: number[] = []
  let pathLen = 0
  for (let i = 0; i < n; i++) {
    xs.push(pts[i * 3]); ys.push(pts[i * 3 + 1])
    if (i) pathLen += Math.hypot(pts[i * 3] - pts[(i - 1) * 3], pts[i * 3 + 1] - pts[(i - 1) * 3 + 1])
  }
  const b = bbox(xs, ys)
  if (Math.max(b.w, b.h) < 30 || pathLen < 30) return null
  const endDist = Math.hypot(xs[n - 1] - xs[0], ys[n - 1] - ys[0])
  const flat = (x: number, y: number) => [x, y, 0.5]
  if (endDist < Math.max(26, 0.28 * Math.max(b.w, b.h)) && n >= 10) {
    let area = 0
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      area += xs[i] * ys[j] - xs[j] * ys[i]
    }
    const ratio = Math.abs(area) / 2 / (b.w * b.h)
    if (ratio > 0.88) {
      return [...flat(b.x, b.y), ...flat(b.x + b.w, b.y), ...flat(b.x + b.w, b.y + b.h), ...flat(b.x, b.y + b.h), ...flat(b.x, b.y)]
    }
    if (ratio > 0.55) {
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2, out: number[] = []
      for (let k = 0; k <= 40; k++) {
        const a = (k / 40) * Math.PI * 2
        out.push(cx + (b.w / 2) * Math.cos(a), cy + (b.h / 2) * Math.sin(a), 0.5)
      }
      return out
    }
    return null
  }
  if (endDist / pathLen > 0.9) return [...flat(xs[0], ys[0]), ...flat(xs[n - 1], ys[n - 1])]
  return null
}

// A practice problem rendered as a page crop, so the agent panel can show it like a circle.
export function textCard(title: string, text: string): string {
  const c = document.createElement('canvas')
  c.width = 840
  c.height = 420
  const g = c.getContext('2d')!
  g.fillStyle = '#FFFDF8'
  g.fillRect(0, 0, 840, 420)
  g.strokeStyle = '#DCE6F1'
  g.lineWidth = 1.4
  for (let y = 120; y < 420; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(840, y); g.stroke() }
  g.fillStyle = '#3F8F52'
  g.font = '800 26px Nunito, ui-rounded, system-ui, sans-serif'
  g.fillText(title, 40, 66)
  g.fillStyle = '#1E1B18'
  g.font = '600 30px Nunito, ui-rounded, system-ui, sans-serif'
  let line = '', y = 150
  for (const word of text.split(' ')) {
    const test = line ? line + ' ' + word : word
    if (g.measureText(test).width > 760 && line) { g.fillText(line, 40, y); y += 44; line = word } else line = test
  }
  g.fillText(line, 40, y)
  return c.toDataURL('image/png')
}
