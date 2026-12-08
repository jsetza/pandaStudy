import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { PAGE_H, PAGE_W, blankPage, newNotebook, putNotebook, uid, type Notebook } from './store'

// Bundled locally (worker included) so PDF import works offline in the home-screen app.
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export async function pdfToNotebook(file: File, onProgress?: (done: number, total: number) => void): Promise<Notebook> {
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const nb = newNotebook(file.name.replace(/\.pdf$/i, ''), '#9B7FD1', 'blank')
  nb.pages = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const base = page.getViewport({ scale: 1 })
    const vp = page.getViewport({ scale: Math.min(2, 1400 / base.width) })
    const c = document.createElement('canvas')
    c.width = Math.round(vp.width)
    c.height = Math.round(vp.height)
    await page.render({ canvasContext: c.getContext('2d')!, viewport: vp }).promise
    const k = Math.min(PAGE_W / vp.width, PAGE_H / vp.height)
    const w = vp.width * k
    const h = vp.height * k
    nb.pages.push({
      id: uid(),
      strokes: [],
      images: [{ id: uid(), x: (PAGE_W - w) / 2, y: 0, w, h, src: c.toDataURL('image/jpeg', 0.85) }],
      texts: [],
    })
    onProgress?.(i, doc.numPages)
  }
  if (!nb.pages.length) nb.pages.push(blankPage())
  await putNotebook(nb)
  return nb
}