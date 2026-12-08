// Notebooks live in IndexedDB on this device (ink and photos are too big for localStorage).
// Page content uses a fixed logical size so it looks the same at any zoom.

export const PAGE_W = 1000
export const PAGE_H = 1294 // US Letter ratio

export type Paper = 'blank' | 'ruled' | 'grid' | 'dotted'
export type Tool = 'pen' | 'highlighter'

export type Stroke = { id: string; tool: Tool; color: string; size: number; pts: number[] } // x,y,pressure triplets
export type PageImage = { id: string; x: number; y: number; w: number; h: number; src: string }
export type PageText = { id: string; x: number; y: number; w: number; text: string; size: number; color: string }
export type Page = { id: string; strokes: Stroke[]; images: PageImage[]; texts: PageText[] }
export type Notebook = {
  id: string
  title: string
  cover: string
  paper: Paper
  folder?: string
  created: number
  updated: number
  pages: Page[]
}

export const COVERS = ['#7BC67B', '#5FA8D3', '#E4658A', '#F2B23E', '#9B7FD1', '#221F1D']

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
export const blankPage = (): Page => ({ id: uid(), strokes: [], images: [], texts: [] })

const DB = 'pandastudy_notes'
const STORE = 'notebooks'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const req = fn(t.objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function listNotebooks(): Promise<Notebook[]> {
  const all = await tx<Notebook[]>('readonly', (s) => s.getAll())
  return all.sort((a, b) => b.updated - a.updated)
}
export const getNotebook = (id: string) => tx<Notebook | undefined>('readonly', (s) => s.get(id))
export const putNotebook = (nb: Notebook) => tx('readwrite', (s) => s.put(nb))
export const deleteNotebook = (id: string) => tx('readwrite', (s) => s.delete(id))

export function newNotebook(title: string, cover: string, paper: Paper, folder = ''): Notebook {
  const now = Date.now()
  return { id: uid(), title: title.trim() || 'Untitled', cover, paper, folder: folder.trim(), created: now, updated: now, pages: [blankPage()] }
}

// First launch: a ready-made notebook with the calculus worksheet on page 1, so the
// panda has something to circle straight away.
let seeding: Promise<void> | null = null
export function seedIfEmpty(worksheetSrc: string): Promise<void> {
  // one run per page load, even if React mounts twice
  return (seeding ||= seed(worksheetSrc))
}
async function seed(worksheetSrc: string): Promise<void> {
  if (localStorage.getItem('pandastudy_notes_seeded')) return
  localStorage.setItem('pandastudy_notes_seeded', '1')
  const all = await listNotebooks()
  if (all.length) return
  const src = await toDataUrl(worksheetSrc)
  const nb = newNotebook('Calculus', '#7BC67B', 'ruled')
  nb.pages[0].images.push({ id: uid(), x: 0, y: 0, w: PAGE_W, h: PAGE_H, src })
  nb.pages.push(blankPage())
  await putNotebook(nb)
  const essay = newNotebook('English 1A', '#5FA8D3', 'ruled')
  await putNotebook(essay)
}

// A judge pass also brings two ready-to-demo notebooks (math + English), once per device,
// so real AI can be shown right away. Pages are images, like the worksheet above.
export type LiveDemoPages = { calc: string; practice: string; quiz: string; gatsby: string }
let liveSeeding: Promise<void> | null = null
export function seedLiveDemo(pages: LiveDemoPages): Promise<void> {
  return (liveSeeding ||= seedLive(pages))
}
async function seedLive(pages: LiveDemoPages): Promise<void> {
  const FLAG = 'pandastudy_live_demo_v1'
  if (localStorage.getItem(FLAG)) return
  localStorage.setItem(FLAG, '1')
  localStorage.setItem('pandastudy_notes_seeded', '1') // the live demo replaces the usual starter notebooks
  const imagePage = async (src: string): Promise<Page> => ({ ...blankPage(), images: [{ id: uid(), x: 0, y: 0, w: PAGE_W, h: PAGE_H, src: await toDataUrl(src) }] })
  const now = Date.now()

  const english = newNotebook('English (live demo)', '#5FA8D3', 'ruled', 'Live demo')
  const typed: Page = blankPage()
  const box = (y: number, text: string): PageText => ({ id: uid(), x: 100, y, w: 800, text, size: 30, color: '#1E1B18' })
  typed.texts.push(
    box(130, 'Fitzgerald uses a lot of symbols in The Great Gatsby and they are all very important to the story.'),
    box(400, "Daisy is careless. She hurts people like Myrtle and Gatsby and then she just leaves with Tom and doesn't care, which is bad."),
    box(700, 'In conclusion, the American Dream is a big theme in the book and Fitzgerald shows it in many ways.'),
  )
  english.pages = [await imagePage(pages.gatsby), typed, blankPage()]
  english.updated = now + 1
  await putNotebook(english)

  const math = newNotebook('Math (live demo)', '#7BC67B', 'ruled', 'Live demo')
  math.pages = [await imagePage(pages.practice), await imagePage(pages.quiz), await imagePage(pages.calc), blankPage()]
  math.updated = now + 2
  await putNotebook(math)
}

export async function toDataUrl(src: string): Promise<string> {
  if (src.startsWith('data:')) return src
  const blob = await (await fetch(src)).blob()
  return new Promise((resolve) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.readAsDataURL(blob)
  })
}

// Downscale big photos so a notebook stays light.
export function fileToImage(file: File, max = 1600): Promise<{ src: string; w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
      const c = document.createElement('canvas')
      c.width = Math.round(img.naturalWidth * k)
      c.height = Math.round(img.naturalHeight * k)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve({ src: c.toDataURL('image/jpeg', 0.88), w: c.width, h: c.height })
    }
    img.onerror = () => reject(new Error('Could not read that image'))
    img.src = url
  })
}
