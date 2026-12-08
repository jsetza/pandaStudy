import { useCallback, useEffect, useRef, useState } from 'react'
import { MyPanda } from '../components/Panda'
import { PandaCustomizer } from '../components/PandaCustomizer'
import { useLook } from '../components/pandaLook'
import * as L from '../app/life'
import { aiMode, askCheck, askEssay, askRead, askTutor, loadCfg, practiceProblem, saveCfg, type Cfg } from '../app/llm'
import { DemoPanel } from '../app/DemoPanel'
import { StudyTime } from '../app/StudyTime'
import { AgentPanel, type AgentState, type Intent } from './AgentPanel'
import { ImportButton, RecapCard, ReviewSheet, ShareSaveCard, UndoCard, useBackup, type Recap } from './PandaLife'
import { PageRail } from './PageRail'
import { PageView, type Box, type EditTool, type Selection } from './PageView'
import { cropPage, drawPage, textCard } from './render'
import { shareToday } from './shareCard'
import { PAGE_W, blankPage, fileToImage, getNotebook, putNotebook, uid, type Notebook, type Page, type Paper } from './store'

const COLORS = ['#1E1B18', '#2F5FD0', '#D64545', '#2E9E5B', '#8A4FD1']
const HIGHLIGHTS = ['#FFE14D', '#8EF0A0', '#7CD4FF', '#FF9EC7']
const SIZES: Record<'pen' | 'highlighter', number[]> = { pen: [2.5, 4, 7], highlighter: [18, 28, 40] }
const INTENT_HINT: Record<Intent, string> = {
  explain: 'Circle the problem you are stuck on',
  check: 'Circle your work and panda finds the first mistake',
  read: 'Circle your handwriting to turn it into text',
  coach: 'Circle the sentence you want to make stronger',
}
const HIDE_KEY = 'pandastudy_notes_panda_hidden'
const FAV_KEY = 'pandastudy_notes_favs'
const SNAP_KEY = 'pandastudy_notes_shape_snap'
const DAY = 86_400_000

type Fav = { tool: 'pen' | 'highlighter'; color: string; size: number }
const DEFAULT_FAVS: Fav[] = [
  { tool: 'pen', color: '#1E1B18', size: 4 },
  { tool: 'pen', color: '#2F5FD0', size: 4 },
  { tool: 'highlighter', color: '#FFE14D', size: 28 },
]
function loadFavs(): Fav[] {
  try {
    const raw = localStorage.getItem(FAV_KEY)
    const p = raw ? JSON.parse(raw) : null
    if (Array.isArray(p) && p.length === 3) return p
  } catch {
    /* defaults */
  }
  return DEFAULT_FAVS
}

type Hist = { pageId: string; before: Page; after: Page; kind?: 'text'; t: number }
type Ask =
  | { kind: 'circle'; intent: Intent; pageId: string; box: Box }
  | { kind: 'practice'; topic: string }
  | { kind: 'coach'; text: string; crop: string; demo: boolean; request: string }

export function Editor({ initial, onBack, onTour }: { initial: Notebook; onBack: () => void; onTour: () => void }) {
  const [nb, setNb] = useState<Notebook>(initial)
  const [tool, setTool] = useState<EditTool>('pen')
  const [penColor, setPenColor] = useState(COLORS[0])
  const [hiColor, setHiColor] = useState(HIGHLIGHTS[0])
  const [sizeIdx, setSizeIdx] = useState({ pen: 1, highlighter: 1 })
  const [fingerDraw, setFingerDraw] = useState(false)
  const [shapeSnap, setShapeSnap] = useState(() => localStorage.getItem(SNAP_KEY) !== '0')
  const [favs, setFavs] = useState<Fav[]>(loadFavs)
  const [zoom, setZoom] = useState(1)
  const [vw, setVw] = useState(window.innerWidth)
  const [sel, setSel] = useState<Selection | null>(null)
  const [intent, setIntent] = useState<Intent>('explain')
  const [agent, setAgent] = useState<AgentState | null>(null)
  const [menu, setMenu] = useState<null | 'panda' | 'more' | 'ai'>(null)
  const [cfg, setCfg] = useState<Cfg>(() => loadCfg())
  const [toast, setToast] = useState<string | null>(null)
  const [customizing, setCustomizing] = useState(false)
  const [showRail, setShowRail] = useState(false)
  const look = useLook()
  const undo = useRef<Hist[]>([])
  const redo = useRef<Hist[]>([])
  const [, bump] = useState(0)
  const prevTool = useRef<EditTool>('pen')
  const scroller = useRef<HTMLDivElement>(null)

  // panda life (shared with the pandaStudy app on this device)
  const [life, setLife] = useState<L.Life>(() => L.loadLife())
  const [running, setRunning] = useState(false)
  const [ms, setMs] = useState(0)
  const [problems, setProblems] = useState(0)
  const [topics, setTopics] = useState<Record<string, L.TopicStat>>({})
  const [munch, setMunch] = useState(false)
  const [recap, setRecap] = useState<Recap | null>(null)
  const [showTime, setShowTime] = useState(false)
  const [showDemo, setShowDemo] = useState(false)
  const [showReview, setShowReview] = useState(false)
  const [holding, setHolding] = useState(false)
  const [stretch, setStretch] = useState<string | null>(null)
  const [idleHint, setIdleHint] = useState(false)
  const [moodDismissed, setMoodDismissed] = useState(false)
  const [pandaHidden, setPandaHidden] = useState(() => localStorage.getItem(HIDE_KEY) === '1')
  const [fly, setFly] = useState<null | { id: number; n: number; x: number; y: number; tx: number; ty: number }>(null)
  const holdTimer = useRef<number | null>(null)
  const holdFired = useRef(false)
  const lastStretch = useRef(0)
  const lastWrite = useRef(Date.now())
  const lastAsk = useRef<Ask | null>(null)
  const lastBox = useRef<{ pageId: string; box: Box } | null>(null)
  const favHold = useRef<number | null>(null)
  const favFired = useRef(false)

  const mood = L.mood(life, running)

  const backup = useBackup(life, setLife, async () => {
    // the import may have replaced the notebook we are editing
    const fresh = await getNotebook(nb.id)
    if (fresh) setNb(fresh)
    else onBack()
  }, setToast)

  useEffect(() => L.saveLife(life), [life])
  useEffect(() => saveCfg(cfg), [cfg])
  useEffect(() => {
    try {
      localStorage.setItem(SNAP_KEY, shapeSnap ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [shapeSnap])
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setMs((v) => v + 1000), 1000)
    return () => window.clearInterval(id)
  }, [running])
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(id)
  }, [toast])
  useEffect(() => {
    const onResize = () => setVw(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // 25-minute stretch bubble
  useEffect(() => {
    if (!running) return
    const blocks = Math.floor(ms / L.FOCUS_BLOCK)
    if (blocks > lastStretch.current) {
      lastStretch.current = blocks
      setStretch(`🎋 ${blocks * 25}-minute stretch! +1 bamboo banked. Shake your hand out.`)
    }
  }, [ms, running])
  useEffect(() => {
    if (!stretch) return
    const id = window.setTimeout(() => setStretch(null), 8000)
    return () => window.clearTimeout(id)
  }, [stretch])

  // "Stuck? Want a hint?" after 2 minutes of no writing while the timer runs
  useEffect(() => {
    if (!running || agent || tool === 'circle') return
    const id = window.setInterval(() => {
      if (Date.now() - lastWrite.current > 120_000) setIdleHint(true)
    }, 5000)
    return () => window.clearInterval(id)
  }, [running, agent, tool])

  useEffect(() => {
    if (mood === 'happy') setMoodDismissed(false)
  }, [mood])

  useEffect(() => {
    if (!fly) return
    const id = window.setTimeout(() => {
      setFly(null)
      setMunch(true)
      window.setTimeout(() => setMunch(false), 1900)
    }, fly.n * 130 + 950)
    return () => window.clearTimeout(id)
  }, [fly])

  // autosave
  useEffect(() => {
    const id = window.setTimeout(() => putNotebook(nb), 400)
    return () => window.clearTimeout(id)
  }, [nb])

  // Pinch to zoom: Safari gesture events on iPad, ctrl/cmd + wheel or trackpad pinch elsewhere.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    let start = 1
    const gs = (e: any) => {
      e.preventDefault()
      start = zoomRef.current
    }
    const gc = (e: any) => {
      e.preventDefault()
      setZoom(clampZoom(start * e.scale))
    }
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      setZoom((z) => clampZoom(z * Math.exp(-e.deltaY / 300)))
    }
    el.addEventListener('gesturestart', gs as any, { passive: false } as any)
    el.addEventListener('gesturechange', gc as any, { passive: false } as any)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.removeEventListener('gesturestart', gs as any)
      el.removeEventListener('gesturechange', gc as any)
      el.removeEventListener('wheel', wheel)
    }
  }, [])
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom

  // keyboard: undo/redo, delete selection, Escape, demo panel
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        e.shiftKey ? doRedo() : doUndo()
      }
      if ((e.key === 'Backspace' || e.key === 'Delete') && sel) deleteSel()
      if (e.key === 'd' || e.key === 'D') setShowDemo((v) => !v)
      if (e.key === 'Escape') {
        setSel(null)
        setMenu(null)
        setShowDemo(false)
        setShowTime(false)
        setShowReview(false)
        if (tool === 'circle') setTool(prevTool.current)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // two-finger tap = undo, three-finger tap = redo (a pinch moves, so it never fires this)
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    let t0 = 0, n = 0, sx = 0, sy = 0, moved = false
    const start = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        t0 = Date.now()
        n = e.touches.length
        moved = false
        sx = e.touches[0].clientX
        sy = e.touches[0].clientY
      }
    }
    const move = (e: TouchEvent) => {
      if (n >= 2 && e.touches.length && Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 14) moved = true
    }
    const end = (e: TouchEvent) => {
      if (n >= 2 && e.touches.length === 0) {
        if (!moved && Date.now() - t0 < 300) (n === 2 ? doUndo : doRedo)()
        n = 0
      }
    }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: true })
    el.addEventListener('touchend', end)
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
    }
  })

  const pageW = Math.round(Math.min(vw - 24, 860) * zoom)
  const paper = nb.paper
  const dueCount = L.reviewDue(life).length

  const commit = useCallback((pageId: string, next: Page, kind?: 'text') => {
    lastWrite.current = Date.now()
    setIdleHint(false)
    setNb((cur) => {
      const before = cur.pages.find((p) => p.id === pageId)
      if (!before) return cur
      const last = undo.current[undo.current.length - 1]
      if (kind === 'text' && last && last.kind === 'text' && last.pageId === pageId && Date.now() - last.t < 1500) {
        last.after = next
        last.t = Date.now()
      } else {
        undo.current.push({ pageId, before, after: next, kind, t: Date.now() })
        if (undo.current.length > 200) undo.current.shift()
      }
      redo.current = []
      return { ...cur, updated: Date.now(), pages: cur.pages.map((p) => (p.id === pageId ? next : p)) }
    })
    bump((n) => n + 1)
  }, [])

  function applyHist(h: Hist, which: 'before' | 'after') {
    setNb((cur) => ({ ...cur, updated: Date.now(), pages: cur.pages.map((p) => (p.id === h.pageId ? h[which] : p)) }))
    setSel(null)
    bump((n) => n + 1)
  }
  function doUndo() {
    const h = undo.current.pop()
    if (!h) return
    redo.current.push(h)
    applyHist(h, 'before')
  }
  function doRedo() {
    const h = redo.current.pop()
    if (!h) return
    undo.current.push(h)
    applyHist(h, 'after')
  }

  function deleteSel() {
    if (!sel) return
    const page = nb.pages.find((p) => p.id === sel.pageId)
    if (!page) return
    const ids = new Set(sel.ids)
    commit(page.id, { ...page, strokes: page.strokes.filter((s) => !ids.has(s.id)), images: page.images.filter((i) => !ids.has(i.id)), texts: page.texts.filter((t) => !ids.has(t.id)) })
    setSel(null)
  }

  function visiblePage(): Page {
    const el = scroller.current
    if (!el) return nb.pages[0]
    const mid = el.getBoundingClientRect().top + el.clientHeight / 2
    let best = nb.pages[0]
    let bestD = Infinity
    for (const p of nb.pages) {
      const r = document.querySelector(`[data-page="${p.id}"]`)?.getBoundingClientRect()
      if (!r) continue
      const d = Math.abs(r.top + r.height / 2 - mid)
      if (d < bestD) {
        bestD = d
        best = p
      }
    }
    return best
  }

  async function insertImage(file: File) {
    try {
      const im = await fileToImage(file)
      const page = visiblePage()
      const w = Math.min(PAGE_W - 120, im.w)
      const h = (im.h / im.w) * w
      commit(page.id, { ...page, images: [...page.images, { id: uid(), x: (PAGE_W - w) / 2, y: 80, w, h, src: im.src }] })
      setTool('lasso')
      setToast('Photo added. Use the lasso to move it.')
    } catch (err) {
      setToast(String((err as Error).message))
    }
  }

  function addPage() {
    const p = blankPage()
    setNb((cur) => ({ ...cur, updated: Date.now(), pages: [...cur.pages, p] }))
    window.setTimeout(() => document.querySelector(`[data-page="${p.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }
  function deletePage() {
    if (nb.pages.length < 2) return setToast('A notebook needs at least one page.')
    const page = visiblePage()
    if (!window.confirm(`Delete page ${nb.pages.indexOf(page) + 1}? This can't be undone.`)) return
    setNb((cur) => ({ ...cur, updated: Date.now(), pages: cur.pages.filter((p) => p.id !== page.id) }))
    undo.current = undo.current.filter((h) => h.pageId !== page.id)
    redo.current = redo.current.filter((h) => h.pageId !== page.id)
  }
  function reorderPages(from: number, to: number) {
    if (from === to || to < 0 || to >= nb.pages.length) return
    setNb((cur) => {
      const pages = [...cur.pages]
      const [p] = pages.splice(from, 1)
      pages.splice(to, 0, p)
      return { ...cur, updated: Date.now(), pages }
    })
  }
  function jumpToPage(i: number) {
    const p = nb.pages[i]
    if (p) document.querySelector(`[data-page="${p.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  async function exportPage() {
    const page = visiblePage()
    const c = document.createElement('canvas')
    c.width = PAGE_W * 2
    c.height = Math.round((PAGE_W * 2 * 1294) / 1000)
    const g = c.getContext('2d')!
    g.scale(2, 2)
    await cropPage(page, paper, { x: 0, y: 0, w: 1, h: 1 }) // warm image cache
    drawPage(g, page, paper, { texts: true })
    const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'))
    const file = new File([blob], `${nb.title} p${nb.pages.indexOf(page) + 1}.png`, { type: 'image/png' })
    if ((navigator as any).canShare?.({ files: [file] })) {
      ;(navigator as any).share({ files: [file], title: nb.title }).catch(() => {})
    } else {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = file.name
      a.click()
    }
  }

  /* ---------- the panda agent ---------- */
  function startCircle(i: Intent) {
    if (tool !== 'circle') prevTool.current = tool
    setIntent(i)
    setTool('circle')
    setSel(null)
    setMenu(null)
    setIdleHint(false)
    lastWrite.current = Date.now()
  }

  async function runAgent(i: Intent, pageId: string, box: Box) {
    const page = nb.pages.find((p) => p.id === pageId)
    if (!page) return
    if (tool === 'circle') setTool(prevTool.current)
    const crop = await cropPage(page, paper, box)
    lastBox.current = { pageId, box }
    lastAsk.current = { kind: 'circle', intent: i, pageId, box }
    setAgent({ kind: 'loading', intent: i, crop })
    try {
      if (i === 'explain') {
        const r = await askTutor(cfg, { text: 'The problem circled in this image.', image: crop })
        setAgent({ kind: 'explain', crop, data: r.data, demo: r.demo })
      } else if (i === 'check') {
        const r = await askCheck(cfg, crop)
        setAgent({ kind: 'check', crop, data: r.data, demo: r.demo })
      } else if (i === 'read') {
        const r = await askRead(cfg, crop)
        setAgent({ kind: 'read', crop, text: r.text, demo: r.demo })
      } else {
        const r = await askRead(cfg, crop)
        await coach(r.text, crop, r.demo)
      }
    } catch (err) {
      setAgent({ kind: 'error', intent: i, crop, error: String((err as Error)?.message || err) })
    }
  }

  async function runPractice(topic: string) {
    setMenu(null)
    setShowReview(false)
    setRecap(null)
    lastAsk.current = { kind: 'practice', topic }
    const text = practiceProblem(topic)
    const crop = textCard(`Practice · ${topic}`, text)
    setAgent({ kind: 'loading', intent: 'explain', crop })
    try {
      const r = await askTutor(cfg, { text })
      setAgent({ kind: 'explain', crop, data: r.data, demo: r.demo })
    } catch (err) {
      setAgent({ kind: 'error', intent: 'explain', crop, error: String((err as Error)?.message || err) })
    }
  }

  // Re-ask the tutor about the same problem with a request ("Where do I start?", easier, …)
  async function askAgain(request: string) {
    if (!agent || (agent.kind !== 'explain' && agent.kind !== 'loading')) return
    const crop = agent.crop
    const a = lastAsk.current
    const text = a?.kind === 'practice' ? practiceProblem(a.topic) : 'The problem circled in this image.'
    const image = a?.kind === 'practice' ? null : crop
    setAgent({ kind: 'loading', intent: 'explain', crop })
    try {
      const r = await askTutor(cfg, { text, image, request })
      setAgent({ kind: 'explain', crop, data: r.data, demo: r.demo })
    } catch (err) {
      setAgent({ kind: 'error', intent: 'explain', crop, error: String((err as Error)?.message || err) })
    }
  }

  async function coach(text: string, crop: string, demoRead = false, request = 'Strengthen the analysis') {
    if (!text.trim()) return setAgent({ kind: 'error', intent: 'coach', crop, error: 'Panda could not read any writing there.' })
    lastAsk.current = { kind: 'coach', text, crop, demo: demoRead, request }
    setAgent({ kind: 'loading', intent: 'coach', crop })
    try {
      const r = await askEssay(cfg, { selection: text, context: text, request })
      setAgent({ kind: 'coach', crop, text, data: r.data, demo: r.demo || demoRead, request })
    } catch (err) {
      setAgent({ kind: 'error', intent: 'coach', crop, error: String((err as Error)?.message || err) })
    }
  }

  function retry() {
    const a = lastAsk.current
    if (!a) return setAgent(null)
    if (a.kind === 'circle') runAgent(a.intent, a.pageId, a.box)
    else if (a.kind === 'practice') runPractice(a.topic)
    else coach(a.text, a.crop, a.demo, a.request)
  }

  function insertText(text: string) {
    const at = lastBox.current
    const page = (at && nb.pages.find((p) => p.id === at.pageId)) || visiblePage()
    const y = at ? Math.min(at.box.y + at.box.h + 10, 1200) : 120
    commit(page.id, { ...page, texts: [...page.texts, { id: uid(), x: 100, y, w: 800, text, size: 26, color: '#2F5FD0' }] })
    setToast('Added to your page. Switch to Aa to edit it.')
  }

  // Swap the text box that was circled; if the circle covered handwriting, put the rewrite under it.
  function replaceOnPage(text: string) {
    const at = lastBox.current
    const page = at && nb.pages.find((p) => p.id === at.pageId)
    if (page && at) {
      const hit = page.texts.find((t) => t.x + 20 >= at.box.x && t.x <= at.box.x + at.box.w && t.y + 20 >= at.box.y && t.y <= at.box.y + at.box.h)
      if (hit) {
        commit(page.id, { ...page, texts: page.texts.map((t) => (t.id === hit.id ? { ...t, text } : t)) })
        setAgent(null)
        setToast('Replaced your text box ♻️')
        return
      }
    }
    insertText(text)
    setAgent(null)
  }

  const bumpTopic = useCallback((topic: string, key: keyof L.TopicStat, n = 1) => {
    setTopics((t) => {
      const cur = t[topic] || { solved: 0, hints: 0, mistakes: 0 }
      return { ...t, [topic]: { ...cur, [key]: cur[key] + n } }
    })
  }, [])
  const onSolved = useCallback(
    (topic: string, hints: number) => {
      bumpTopic(topic, 'solved')
      if (hints) bumpTopic(topic, 'hints', hints)
      setProblems((p) => p + 1)
      setLife((l) => L.scheduleReview(l, topic, hints ? 'hint' : 'solved'))
      setMunch(true)
      window.setTimeout(() => setMunch(false), 1800)
      launchFly(1, document.querySelector('.notes-panel'))
    },
    [bumpTopic],
  )
  const onMistake = useCallback(
    (topic: string) => {
      bumpTopic(topic, 'mistakes')
      setLife((l) => L.scheduleReview(l, topic, 'mistake'))
    },
    [bumpTopic],
  )

  function launchFly(n: number, fromEl: Element | null) {
    const panda = document.getElementById('notes-panda')
    if (!panda || n <= 0) return
    const pr = panda.getBoundingClientRect()
    const fr = fromEl?.getBoundingClientRect()
    setFly({
      id: Date.now(),
      n,
      x: (fr ? fr.left + fr.width / 2 : window.innerWidth / 2) - 13,
      y: (fr ? fr.top + fr.height / 2 : window.innerHeight - 140) - 13,
      tx: pr.left + pr.width / 2 - 13,
      ty: pr.top + pr.height / 2 - 13,
    })
  }

  function endSession(withRecap: boolean) {
    setRunning(false)
    const gained = Math.floor(ms / L.FOCUS_BLOCK) + problems
    const hadWork = ms > 0 || problems > 0
    const nextLife = L.logSession(life, ms, problems, topics)
    setLife(nextLife)
    setMs(0)
    setProblems(0)
    setTopics({})
    lastStretch.current = 0
    setIdleHint(false)
    if (withRecap && hadWork) {
      setRecap({ bamboo: gained, today: L.todayTotal(nextLife), next: L.practiceNext(nextLife) })
      if (gained > 0) window.setTimeout(() => launchFly(gained, document.getElementById('notes-recap')), 90)
    } else {
      setRecap(null)
    }
  }

  function toggleTimer() {
    if (holdFired.current) {
      holdFired.current = false
      return
    }
    if (running) endSession(true)
    else {
      setRunning(true)
      setRecap(null)
      lastWrite.current = Date.now()
      lastStretch.current = 0
    }
  }

  function hidePanda(v: boolean) {
    setPandaHidden(v)
    try {
      localStorage.setItem(HIDE_KEY, v ? '1' : '0')
    } catch {
      /* ignore */
    }
  }

  function applyFav(f: Fav) {
    setTool(f.tool)
    if (f.tool === 'pen') setPenColor(f.color)
    else setHiColor(f.color)
    const i = SIZES[f.tool].indexOf(f.size)
    setSizeIdx((s) => ({ ...s, [f.tool]: i >= 0 ? i : 1 }))
  }
  function saveFav(i: number) {
    if (tool !== 'pen' && tool !== 'highlighter') return setToast('Pick a pen or highlighter to save as a favorite.')
    const f: Fav = { tool, color: tool === 'pen' ? penColor : hiColor, size: SIZES[tool][sizeIdx[tool]] }
    setFavs((cur) => {
      const next = cur.map((x, k) => (k === i ? f : x))
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
    setToast(`Favorite ${i + 1} saved ⭐`)
  }

  async function share() {
    setMenu(null)
    const { file, result } = await shareToday(life, ms, problems)
    if (result === 'shared') setToast('Shared your day 📣')
    else if (result === 'downloaded') setToast('Share card downloaded 📣')
    else if (result === 'blocked') backup.offerShare({ file, label: 'Share card ready' })
    else if (result === 'unsupported') setToast('No share sheet here — open the website in Safari to share.')
    // cancelled: the user closed the sheet, nothing to report
  }

  const isInk = tool === 'pen' || tool === 'highlighter'
  const color = tool === 'highlighter' ? hiColor : penColor
  const size = tool === 'highlighter' ? SIZES.highlighter[sizeIdx.highlighter] : SIZES.pen[sizeIdx.pen]
  const bubble = idleHint ? 'idle' : stretch ? 'stretch' : !pandaHidden && mood !== 'happy' && !moodDismissed && menu !== 'panda' ? 'mood' : null

  return (
    <div className="notes-root fixed inset-0 flex flex-col bg-[#EEE9DF]">
      {/* toolbar */}
      <header className="notes-toolbar z-30 flex flex-wrap items-center gap-x-0.5 gap-y-1 border-b border-panda-gray/60 bg-white/95 px-2 py-1.5 backdrop-blur">
        <span className="flex shrink-0 items-center gap-1">
          <button className="tb whitespace-nowrap px-2" onClick={onBack} aria-label="Back to notebooks">
            ‹ <span className="hidden sm:inline">Notebooks</span>
          </button>
          <input
            className="mx-1 w-[120px] shrink-0 rounded-lg bg-transparent px-2 py-1 font-display text-[16px] font-extrabold outline-none focus:bg-paper sm:w-[150px]"
            value={nb.title}
            onChange={(e) => setNb({ ...nb, title: e.target.value, updated: Date.now() })}
            aria-label="Notebook title"
          />
          <button className="tb" onClick={doUndo} disabled={!undo.current.length} aria-label="Undo">
            ↶
          </button>
          <button className="tb" onClick={doRedo} disabled={!redo.current.length} aria-label="Redo">
            ↷
          </button>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <span className="tb-sep" />
          <ToolBtn on={tool === 'pen'} onClick={() => setTool('pen')} label="Pen">✒️</ToolBtn>
          <ToolBtn on={tool === 'highlighter'} onClick={() => setTool('highlighter')} label="Highlighter">🖍️</ToolBtn>
          <ToolBtn on={tool === 'eraser'} onClick={() => setTool('eraser')} label="Eraser">🩹</ToolBtn>
          <ToolBtn on={tool === 'lasso'} onClick={() => setTool('lasso')} label="Lasso: select, move, ask panda">➰</ToolBtn>
          <ToolBtn on={tool === 'text'} onClick={() => setTool('text')} label="Text box">
            <span className="font-black">Aa</span>
          </ToolBtn>
          <label className="tb cursor-pointer" aria-label="Insert photo">
            🖼️
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) insertImage(f); e.target.value = '' }} />
          </label>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <span className="tb-sep" />
          {isInk &&
            (tool === 'highlighter' ? HIGHLIGHTS : COLORS).map((c) => (
              <button
                key={c}
                className={`h-7 w-7 shrink-0 rounded-full border-2 ${color === c ? 'border-bamboo-deep ring-2 ring-bamboo/40' : 'border-white'}`}
                style={{ background: c }}
                onClick={() => (tool === 'highlighter' ? setHiColor(c) : setPenColor(c))}
                aria-label={`Color ${c}`}
              />
            ))}
          {isInk &&
            SIZES[tool].map((s, i) => (
              <button
                key={s}
                className={`tb !w-8 ${sizeIdx[tool] === i ? '!bg-bamboo-mist' : ''}`}
                onClick={() => setSizeIdx({ ...sizeIdx, [tool]: i })}
                aria-label={`Size ${i + 1}`}
              >
                <span className="rounded-full bg-ink" style={{ width: 4 + i * 4, height: 4 + i * 4, opacity: tool === 'highlighter' ? 0.5 : 1 }} />
              </button>
            ))}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <span className="tb-sep" />
          {favs.map((f, i) => (
          <button
            key={i}
            className="tb !w-8 flex-col !gap-0.5"
            title={`Favorite ${i + 1}: ${f.tool} ${f.color} · hold to save current pen`}
            aria-label={`Pen favorite ${i + 1} (hold to save current pen)`}
            onPointerDown={() => {
              favFired.current = false
              favHold.current = window.setTimeout(() => {
                favFired.current = true
                saveFav(i)
              }, 600)
            }}
            onPointerUp={() => favHold.current && window.clearTimeout(favHold.current)}
            onPointerLeave={() => favHold.current && window.clearTimeout(favHold.current)}
            onClick={() => {
              if (favFired.current) {
                favFired.current = false
                return
              }
              applyFav(f)
            }}
          >
            <span className="h-3.5 w-3.5 rounded-full border border-white shadow-pill" style={{ background: f.color, opacity: f.tool === 'highlighter' ? 0.6 : 1 }} />
            <span className="text-[9px] font-black leading-none text-inkSoft">{f.tool === 'pen' ? '✒️' : '🖍️'}{i + 1}</span>
          </button>
        ))}
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-1">
        <button className={`tb ${showRail ? '!bg-bamboo-mist' : ''}`} onClick={() => setShowRail((v) => !v)} aria-label="Page thumbnails" aria-pressed={showRail}>
          🗂
        </button>
        <button className="tb" onClick={() => setZoom((z) => clampZoom(z / 1.2))} aria-label="Zoom out">
          −
        </button>
        <button className="tb !w-auto px-1.5 text-[12px] font-extrabold tabular" onClick={() => setZoom(1)} aria-label="Reset zoom">
          {Math.round(zoom * 100)}%
        </button>
        <button className="tb" onClick={() => setZoom((z) => clampZoom(z * 1.2))} aria-label="Zoom in">
          +
        </button>
        <div className="relative">
          <button className="tb" onClick={() => setMenu(menu === 'more' ? null : 'more')} aria-label="More" aria-expanded={menu === 'more'}>
            ⋯
          </button>
          {menu === 'more' && (
            <div className="notes-pop notes-menu right-0">
              <p className="label-mini px-2">Paper</p>
              <div className="flex gap-1 px-1 pb-1">
                {(['blank', 'ruled', 'grid', 'dotted'] as Paper[]).map((p) => (
                  <button key={p} className={`chip !px-2.5 !py-1 !text-[12px] ${paper === p ? '!border-bamboo !bg-bamboo-mist' : ''}`} onClick={() => setNb({ ...nb, paper: p, updated: Date.now() })}>
                    {p}
                  </button>
                ))}
              </div>
              <button className="pop-item" onClick={() => { addPage(); setMenu(null) }}>➕ Add page</button>
              <button className="pop-item" onClick={() => { deletePage(); setMenu(null) }}>🗑 Delete this page</button>
              <button className="pop-item" onClick={() => { exportPage(); setMenu(null) }}>📤 Share / export this page</button>
              <button className="pop-item" onClick={() => { setShowRail((v) => !v); setMenu(null) }}>🗂 Page thumbnails</button>
              <label className="pop-item flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4 accent-[#3F8F52]" checked={shapeSnap} onChange={(e) => setShapeSnap(e.target.checked)} />
                ✨ Shape snap (hold pen still at stroke end)
              </label>
              <label className="pop-item flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4 accent-[#3F8F52]" checked={fingerDraw} onChange={(e) => setFingerDraw(e.target.checked)} />
                ☝️ Draw with finger (off = finger scrolls, Pencil draws)
              </label>
              <p className="label-mini mt-1 px-2">Panda AI</p>
              <label className="pop-item flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4 accent-[#3F8F52]" checked={cfg.demo} onChange={(e) => setCfg({ ...cfg, demo: e.target.checked })} />
                Demo mode (no key needed)
              </label>
              {!cfg.demo && (
                <div className="flex flex-col gap-1 px-2 pb-1">
                  <input className="rounded-lg border border-panda-gray/60 bg-paper px-2 py-1 text-[12.5px] font-bold" placeholder="Judge pass" autoCapitalize="characters" autoCorrect="off" spellCheck={false} value={cfg.pass} onChange={(e) => setCfg({ ...cfg, pass: e.target.value.trim() })} />
                  <p className="text-[11px] font-bold leading-snug text-inkSoft">{aiMode(cfg) === 'pass' ? '🎟️ Using your judge pass: 20 AI answers a day on this device.' : 'Have a judge pass? Paste it here. Or use your own key:'}</p>
                  <input type="password" className="rounded-lg border border-panda-gray/60 bg-paper px-2 py-1 text-[12.5px] font-bold" placeholder="Your own API key (optional, stays on this iPad)" value={cfg.apiKey} onChange={(e) => setCfg({ ...cfg, apiKey: e.target.value })} />
                  {cfg.apiKey && (
                    <>
                      <input className="rounded-lg border border-panda-gray/60 bg-paper px-2 py-1 text-[12.5px] font-bold" placeholder="model" value={cfg.model} onChange={(e) => setCfg({ ...cfg, model: e.target.value })} />
                      <input className="rounded-lg border border-panda-gray/60 bg-paper px-2 py-1 text-[12.5px] font-bold" placeholder="base URL" value={cfg.baseUrl} onChange={(e) => setCfg({ ...cfg, baseUrl: e.target.value })} />
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        </span>
      </header>

      {/* pages */}
      <div ref={scroller} className="notes-scroll flex-1 overflow-auto" onPointerDown={() => menu && setMenu(null)}>
        <div className="flex flex-col items-center gap-6 px-3 py-6" style={{ width: Math.max(pageW + 24, vw) }}>
          {nb.pages.map((p, i) => (
            <PageView
              key={p.id}
              page={p}
              index={i}
              paper={paper}
              width={pageW}
              tool={tool}
              color={color}
              size={size}
              fingerDraw={fingerDraw}
              shapeSnap={shapeSnap}
              selection={sel}
              onCommit={(next, kind) => commit(p.id, next, kind)}
              onSelect={setSel}
              onCircle={(pageId, box) => runAgent(intent, pageId, box)}
            />
          ))}
          <button className="btn-ghost mb-24" onClick={addPage}>
            ➕ Add page
          </button>
        </div>
      </div>

      {showRail && <PageRail pages={nb.pages} paper={paper} onJump={jumpToPage} onReorder={reorderPages} onClose={() => setShowRail(false)} />}

      {/* circle-mode banner */}
      {tool === 'circle' && (
        <div className="fixed left-1/2 top-[64px] z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-bamboo-dark px-4 py-2 text-[14px] font-extrabold text-white shadow-lift">
          🐼 {INTENT_HINT[intent]}
          <button className="rounded-full bg-white/20 px-2.5 py-0.5 text-[12px]" onClick={() => setTool(prevTool.current)}>
            Cancel
          </button>
        </div>
      )}

      {/* lasso selection actions */}
      {sel && tool === 'lasso' && (
        <div className="fixed left-1/2 top-[64px] z-30 flex -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-2xl border border-panda-gray/60 bg-white px-2 py-1.5 shadow-lift">
          <span className="px-1 text-[12px] font-extrabold text-inkSoft">{sel.ids.length ? `${sel.ids.length} selected · drag to move` : 'Area selected'}</span>
          <button className="sel-btn" onClick={() => runAgent('explain', sel.pageId, sel.box)}>🐼 Explain</button>
          <button className="sel-btn" onClick={() => runAgent('check', sel.pageId, sel.box)}>✅ Check</button>
          <button className="sel-btn" onClick={() => runAgent('read', sel.pageId, sel.box)}>Aa To text</button>
          <button className="sel-btn" onClick={() => runAgent('coach', sel.pageId, sel.box)}>✍️ Coach</button>
          {sel.ids.length > 0 && <button className="sel-btn !text-[#a03a5c]" onClick={deleteSel}>🗑</button>}
          <button className="sel-btn" onClick={() => setSel(null)} aria-label="Clear selection">✕</button>
        </div>
      )}

      {recap && <RecapCard recap={recap} onClose={() => setRecap(null)} onPractice={(t) => { setRecap(null); runPractice(t) }} />}

      {/* the panda dock */}
      <div className="fixed bottom-4 left-4 z-30 flex flex-col items-start gap-2">
        {bubble && (
          <div className="animate-pop w-[230px] rounded-2xl border border-bamboo/50 bg-white p-3 shadow-lift">
            {bubble === 'idle' && (
              <>
                <p className="text-[13.5px] font-extrabold leading-snug">Stuck? Want a hint? 🐼</p>
                <div className="mt-2 flex gap-1.5">
                  <button className="rounded-lg border border-bamboo/50 bg-bamboo-mist px-2.5 py-1 text-[12px] font-extrabold text-bamboo-dark hover:bg-bamboo/25" onClick={() => startCircle('explain')}>
                    ⭕ Circle it
                  </button>
                  <button className="rounded-lg border border-panda-gray/60 bg-white px-2.5 py-1 text-[12px] font-extrabold text-inkSoft hover:text-berry" onClick={() => { setIdleHint(false); lastWrite.current = Date.now() }} aria-label="Dismiss hint offer">
                    ✕
                  </button>
                </div>
              </>
            )}
            {bubble === 'stretch' && <p className="text-[13.5px] font-extrabold leading-snug text-bamboo-dark">{stretch}</p>}
            {bubble === 'mood' && (
              <>
                <p className="text-[13.5px] font-extrabold leading-snug">{mood === 'hungry' ? "I'm hungry… study with me? 🎋" : 'zzz… wake me up with a study session 💤'}</p>
                <div className="mt-2 flex gap-1.5">
                  <button className="rounded-lg border border-bamboo/50 bg-bamboo-mist px-2.5 py-1 text-[12px] font-extrabold text-bamboo-dark hover:bg-bamboo/25" onClick={() => { setMoodDismissed(true); if (!running) toggleTimer() }}>
                    Study with me
                  </button>
                  <button className="rounded-lg border border-panda-gray/60 bg-white px-2.5 py-1 text-[12px] font-extrabold text-inkSoft hover:text-berry" onClick={() => setMoodDismissed(true)} aria-label="Dismiss panda message">
                    ✕
                  </button>
                </div>
              </>
            )}
          </div>
        )}
        {menu === 'panda' && !pandaHidden && (
          <div className="notes-pop notes-menu !static w-[262px]">
            <p className="label-mini px-2">Panda can help</p>
            <button className="pop-item" onClick={() => startCircle('explain')}>✏️ Circle a problem</button>
            <button className="pop-item" onClick={() => startCircle('check')}>✅ Check my work</button>
            <button className="pop-item" onClick={() => startCircle('read')}>Aa Turn handwriting into text</button>
            <button className="pop-item" onClick={() => startCircle('coach')}>✍️ Improve my writing</button>
            <button className="pop-item" onClick={() => { setMenu(null); setShowReview(true) }}>
              🔁 Review due{dueCount ? ` (${dueCount})` : ''}
            </button>
            <button
              className="pop-item"
              onClick={() => {
                const t = L.practiceNext(life)
                if (t) runPractice(t)
                else { setMenu(null); setToast('Solve a problem first — then panda knows your weak spot.') }
              }}
            >
              🎯 Drill weak spot
            </button>
            <button className="pop-item" onClick={() => { setMenu(null); setShowTime(true) }}>📊 My study time & streak</button>
            <button className="pop-item" onClick={share}>📣 Share today's progress</button>
            <button className="pop-item" onClick={() => { setMenu(null); backup.doExport() }}>⬇️ Export notebooks + progress</button>
            <ImportButton className="pop-item" onFile={backup.doImport}>⬆️ Import backup…</ImportButton>
            <button className="pop-item" onClick={() => { setMenu(null); setCustomizing(true) }}>🎨 Customize {look.name.trim() || 'my panda'}</button>
            <button className="pop-item" onClick={() => { setMenu(null); onTour() }}>🧭 Replay the tour</button>
            <button className="pop-item" onClick={() => { setMenu(null); hidePanda(true) }}>🙈 Hide panda</button>
          </div>
        )}
        {!pandaHidden && (
          <div className="flex gap-1.5 text-[12px] font-extrabold tabular">
            <span className="rounded-full border border-amber/50 bg-amber-mist px-2.5 py-1 shadow-pill" title="Streak">🔥 {L.streak(life, ms)}</span>
            <span className="rounded-full border border-bamboo/50 bg-bamboo-mist px-2.5 py-1 text-bamboo-dark shadow-pill" title="Bamboo bank">🎋 {L.totalBamboo(life, ms, problems)}</span>
            <span className="rounded-full border border-berry/40 bg-berry-mist px-2.5 py-1 text-[#a03a5c] shadow-pill" title={`Panda health — ${L.healthLabel(L.health(life, ms))}`}>❤️ {L.health(life, ms)}</span>
          </div>
        )}
        <div className="mt-4 flex items-end gap-2">
          {pandaHidden ? (
            <button
              className="flex items-center gap-1.5 rounded-full border border-panda-gray/50 bg-white/95 px-3 py-1.5 text-[12.5px] font-extrabold text-inkSoft shadow-pill hover:border-bamboo/60 hover:bg-bamboo-mist hover:text-bamboo-dark"
              onClick={() => hidePanda(false)}
              title="Show the panda again"
            >
              🐼 show panda
            </button>
          ) : (
            <button
              id="notes-panda"
              className={`notes-panda rounded-full ${munch ? 'life-munch' : mood === 'sleepy' ? 'life-sleepy' : ''}`}
              onClick={() => setMenu(menu === 'panda' ? null : 'panda')}
              aria-label="Open the panda"
              aria-expanded={menu === 'panda'}
            >
              <MyPanda look={look} size={72} mood={agent?.kind === 'loading' ? 'thinking' : munch ? 'happy' : 'idle'} />
            </button>
          )}
          <button
            className={`mb-2 rounded-full border px-3 py-1.5 text-[14px] font-extrabold shadow-pill tabular ${running ? 'border-bamboo bg-bamboo-mist text-bamboo-dark' : 'border-panda-gray/60 bg-white text-inkSoft'} ${holding ? 'timer-held' : ''}`}
            onClick={toggleTimer}
            onPointerDown={() => {
              setHolding(true)
              holdTimer.current = window.setTimeout(() => {
                holdFired.current = true
                setShowDemo(true)
              }, 3000)
            }}
            onPointerUp={() => {
              setHolding(false)
              if (holdTimer.current) window.clearTimeout(holdTimer.current)
            }}
            onPointerLeave={() => {
              setHolding(false)
              if (holdTimer.current) window.clearTimeout(holdTimer.current)
            }}
            aria-label={running ? 'Done — save focus session (hold 3s for demo panel)' : 'Start focus timer (hold 3s for demo panel)'}
          >
            {running ? '❚❚' : '▶'} {L.fmtClock(ms)}
            {problems > 0 && <span className="ml-1.5">🎋{problems}</span>}
          </button>
          {(running || ms > 0 || problems > 0) && (
            <button className="btn-soft mb-2 !px-3 !py-1.5 !text-[13px]" onClick={() => endSession(true)} title="Log this session and bank its bamboo">
              ✅ Done
            </button>
          )}
        </div>
      </div>

      {agent && (
        <AgentPanel
          state={agent}
          onClose={() => setAgent(null)}
          onInsert={insertText}
          onReplace={replaceOnPage}
          onCoach={(t) => agent && coach(t, agent.crop)}
          onCoachRequest={(r) => agent?.kind === 'coach' && coach(agent.text, agent.crop, agent.demo, r)}
          onImproveAgain={(rw) => agent?.kind === 'coach' && coach(rw, agent.crop, agent.demo, agent.request)}
          onAsk={askAgain}
          onEasier={() => askAgain('Explain this again more simply, with smaller steps and no jargon.')}
          onNewProblem={(t) => runPractice(t)}
          onRetry={retry}
          onSolved={onSolved}
          onMistake={onMistake}
        />
      )}

      {customizing && <PandaCustomizer onClose={() => setCustomizing(false)} />}
      {showTime && (
        <StudyTime
          life={life}
          liveMs={ms}
          liveProblems={problems}
          onClose={() => setShowTime(false)}
          onFreeze={(day) => {
            setLife((l) => L.applyFreeze(l, day))
            setToast('🧊 Streak frozen — 5 🎋 spent. Panda approves.')
          }}
        />
      )}
      {showReview && <ReviewSheet life={life} onClose={() => setShowReview(false)} onPractice={runPractice} />}
      {showDemo && (
        <DemoPanel
          onClose={() => setShowDemo(false)}
          onSeed={() => {
            const l = L.seedHistory()
            l.review = { 'related rates': { level: 1, due: Date.now() - 2 * DAY }, 'chain rule': { level: 0, due: Date.now() - DAY } }
            setLife(l)
            setRecap(null)
            setToast('Seeded 2 weeks of history 🎋')
          }}
          onSkip={() => {
            setLife((l) => L.skipDay(l))
            setToast('Skipped a day — panda notices…')
          }}
          onReset={() => {
            setLife({ sessions: [] })
            setRunning(false)
            setMs(0)
            setProblems(0)
            setTopics({})
            setRecap(null)
            setToast('Fresh start. Panda is hungry again.')
          }}
        />
      )}
      {backup.undo && <UndoCard onUndo={backup.doUndo} onDismiss={backup.dismissUndo} />}
      {backup.pendingShare && <ShareSaveCard pending={backup.pendingShare} onSave={backup.retryShare} onDismiss={backup.dismissShare} />}

      {fly && (
        <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
          {Array.from({ length: Math.min(fly.n, 8) }).map((_, i) => (
            <span
              key={`${fly.id}-${i}`}
              className="bamboo-fly"
              style={{
                left: fly.x,
                top: fly.y,
                animationDelay: `${i * 0.13}s`,
                ['--dx' as string]: `${fly.tx - fly.x}px`,
                ['--dy' as string]: `${fly.ty - fly.y}px`,
              }}
            >
              🎋
            </span>
          ))}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-[13.5px] font-extrabold text-white shadow-lift" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  )
}

const clampZoom = (z: number) => Math.max(0.5, Math.min(3, z))

function ToolBtn({ on, onClick, label, children }: { on: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button className={`tb ${on ? '!bg-bamboo !text-white shadow-glow' : ''}`} onClick={onClick} aria-label={label} title={label} aria-pressed={on}>
      {children}
    </button>
  )
}