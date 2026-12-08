import { useEffect, useRef, useState } from 'react'
import { MyPanda, PandaMark } from '../components/Panda'
import { PandaCustomizer } from '../components/PandaCustomizer'
import { useLook } from '../components/pandaLook'
import * as L from '../app/life'
import { StudyTime } from '../app/StudyTime'
import { ImportButton, ShareSaveCard, UndoCard, useBackup } from './PandaLife'
import { pdfToNotebook } from './pdf'
import { drawPage } from './render'
import { COVERS, PAGE_H, PAGE_W, deleteNotebook, listNotebooks, newNotebook, putNotebook, type Notebook, type Paper } from './store'
import { takePassNotice } from '../app/llm'

export function Library({ onOpen, onTour }: { onOpen: (nb: Notebook) => void; onTour: () => void }) {
  const [books, setBooks] = useState<Notebook[] | null>(null)
  const [making, setMaking] = useState(false)
  const [title, setTitle] = useState('')
  const [cover, setCover] = useState(COVERS[0])
  const [paper, setPaper] = useState<Paper>('ruled')
  const [folder, setFolder] = useState('')
  const [editing, setEditing] = useState(false)
  const [customizing, setCustomizing] = useState(false)
  const [query, setQuery] = useState('')
  const [folderFilter, setFolderFilter] = useState('all')
  const [menu, setMenu] = useState(false)
  const [showTime, setShowTime] = useState(false)
  const [toast, setToast] = useState<string | null>(() => (takePassNotice() ? "🎟️ Judge pass saved: real AI is on. Try the live demo notebooks!" : null))
  const [pdfBusy, setPdfBusy] = useState<string | null>(null)
  const [life, setLife] = useState<L.Life>(() => L.loadLife())
  const look = useLook()

  const refresh = () => listNotebooks().then(setBooks)
  useEffect(() => {
    refresh()
  }, [])
  useEffect(() => L.saveLife(life), [life])
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), toast.startsWith('🎟️') ? 6000 : 3000)
    return () => window.clearTimeout(id)
  }, [toast])

  const backup = useBackup(life, setLife, refresh, setToast)

  const folders = [...new Set((books || []).map((b) => b.folder || '').filter(Boolean))].sort()
  const q = query.trim().toLowerCase()
  const shown = (books || []).filter((b) => (!q || b.title.toLowerCase().includes(q)) && (folderFilter === 'all' || (b.folder || '') === folderFilter))
  const groups: { name: string; items: Notebook[] }[] = (
    folderFilter === 'all'
      ? [
          ...folders.map((f) => ({ name: f, items: shown.filter((b) => b.folder === f) })),
          { name: folders.length ? 'Notebooks' : '', items: shown.filter((b) => !b.folder) },
        ]
      : [{ name: '', items: shown }]
  ).filter((g) => g.items.length)

  async function create() {
    const nb = newNotebook(title || 'Untitled', cover, paper, folder)
    await putNotebook(nb)
    setMaking(false)
    setTitle('')
    setFolder('')
    onOpen(nb)
  }

  async function importPdf(file: File) {
    setPdfBusy('Reading PDF…')
    try {
      const nb = await pdfToNotebook(file, (done, total) => setPdfBusy(`Importing page ${done}/${total}…`))
      await refresh()
      setToast(`Imported “${nb.title}” · ${nb.pages.length} page${nb.pages.length === 1 ? '' : 's'} 📄`)
    } catch (err) {
      setToast('Could not read that PDF: ' + String((err as Error)?.message || err))
    }
    setPdfBusy(null)
  }

  async function moveToFolder(b: Notebook, value: string) {
    let f = value
    if (f === '__new') {
      f = window.prompt('New folder name (e.g. Math, English, Science)')?.trim() || ''
      if (!f) return
    }
    await putNotebook({ ...b, folder: f, updated: Date.now() })
    refresh()
  }

  return (
    <div className="min-h-screen bg-[#F6F1E7] px-5 pb-16 pt-6">
      <header className="mx-auto flex max-w-5xl flex-wrap items-center gap-2">
        <PandaMark size={36} />
        <h1 className="font-display text-[26px] font-extrabold">
          panda<span className="text-bamboo-deep">Study</span> <span className="text-inkSoft">Notes</span>
        </h1>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-amber/50 bg-amber-mist px-2.5 py-1 text-[12.5px] font-extrabold tabular shadow-pill" title="Day streak">🔥 {L.streak(life)}</span>
          <span className="rounded-full border border-bamboo/50 bg-bamboo-mist px-2.5 py-1 text-[12.5px] font-extrabold tabular text-bamboo-dark shadow-pill" title="Bamboo bank">🎋 {L.totalBamboo(life)}</span>
          <button className="btn-ghost !px-3 !py-2 !text-[13px]" onClick={() => setShowTime(true)} aria-label="My study time and streak" title="My study time">📊</button>
          <button className="btn-ghost flex items-center gap-1.5 !py-1 !text-[13px]" onClick={() => setCustomizing(true)}>
            <MyPanda look={{ ...look, showName: false, motion: 'still' }} size={26} /> {look.name.trim() || 'My panda'}
          </button>
          <div className="relative">
            <button className="btn-ghost !py-2 !text-[13px]" onClick={() => setMenu((v) => !v)} aria-label="More options" aria-expanded={menu}>⋯</button>
            {menu && (
              <div className="notes-pop right-0 z-40">
                <button className="pop-item" onClick={() => { setMenu(false); backup.doExport() }}>⬇️ Export notebooks + progress</button>
                <ImportButton className="pop-item" onFile={(f) => { setMenu(false); backup.doImport(f) }}>⬆️ Import backup…</ImportButton>
                <button className="pop-item" onClick={() => { setMenu(false); onTour() }}>🧭 Replay the tour</button>
              </div>
            )}
          </div>
          <button className="btn-ghost !py-2 !text-[13px]" onClick={() => setEditing((v) => !v)}>
            {editing ? 'Done' : 'Edit'}
          </button>
          <button className="btn-primary !py-2 !text-[14px]" onClick={() => setMaking(true)}>
            ＋ New notebook
          </button>
        </div>
      </header>

      <p className="mx-auto mt-2 max-w-5xl text-[14px] font-bold text-inkSoft">
        Write with Apple Pencil, scroll with your finger. Stuck? Tap the panda and circle it.
      </p>

      <div className="mx-auto mt-4 flex max-w-5xl flex-wrap items-center gap-2">
        <input
          className="w-[220px] rounded-full border border-panda-gray/60 bg-white px-4 py-2 text-[14px] font-bold outline-none focus:border-bamboo focus:ring-4 focus:ring-bamboo/20"
          placeholder="🔍 Search notebooks…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search notebook titles"
        />
        <div className="flex flex-wrap gap-1.5">
          <button className={`chip !px-3 !py-1.5 !text-[12px] ${folderFilter === 'all' ? '!border-bamboo !bg-bamboo-mist' : ''}`} onClick={() => setFolderFilter('all')}>
            All
          </button>
          {folders.map((f) => (
            <button key={f} className={`chip !px-3 !py-1.5 !text-[12px] ${folderFilter === f ? '!border-bamboo !bg-bamboo-mist' : ''}`} onClick={() => setFolderFilter(f)}>
              📁 {f}
            </button>
          ))}
        </div>
        <label className={`btn-soft ml-auto !py-2 !text-[13px] ${pdfBusy ? 'cursor-wait opacity-70' : 'cursor-pointer'}`}>
          {pdfBusy ? `📄 ${pdfBusy}` : '📄 Import PDF'}
          <input type="file" accept="application/pdf,.pdf" className="hidden" disabled={!!pdfBusy} onChange={(e) => { const f = e.target.files?.[0]; if (f) importPdf(f); e.target.value = '' }} />
        </label>
      </div>

      <div className="mx-auto mt-6 max-w-5xl">
        {groups.map((g) => (
          <section key={g.name || 'all'} className="mb-8">
            {g.name && <h2 className="mb-3 font-display text-[18px] font-extrabold text-inkSoft">📁 {g.name}</h2>}
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4">
              {g.items.map((b) => (
                <div key={b.id} className="relative">
                  <button className="group block w-full text-left" onClick={() => !editing && onOpen(b)}>
                    <div className="relative aspect-[3/4] overflow-hidden rounded-r-2xl rounded-l-md shadow-lift transition-transform group-hover:-translate-y-1" style={{ background: b.cover }}>
                      <div className="absolute inset-y-0 left-0 w-3 bg-black/15" />
                      <Thumb nb={b} />
                    </div>
                    <p className="mt-2 truncate font-display text-[16px] font-extrabold">{b.title}</p>
                    <p className="text-[12px] font-bold text-inkSoft">
                      {b.pages.length} page{b.pages.length === 1 ? '' : 's'} · {new Date(b.updated).toLocaleDateString()}
                    </p>
                  </button>
                  {editing && (
                    <>
                      <button
                        className="absolute -right-2 -top-2 grid h-8 w-8 place-items-center rounded-full bg-berry text-[15px] font-black text-white shadow-lift"
                        aria-label={`Delete ${b.title}`}
                        onClick={async () => {
                          if (!window.confirm(`Delete "${b.title}" and all its pages? This can't be undone.`)) return
                          await deleteNotebook(b.id)
                          refresh()
                        }}
                      >
                        ✕
                      </button>
                      <select
                        className="mt-1 w-full rounded-lg border border-panda-gray/60 bg-white px-2 py-1 text-[12px] font-bold"
                        value={b.folder || ''}
                        onChange={(e) => moveToFolder(b, e.target.value)}
                        aria-label={`Folder for ${b.title}`}
                      >
                        <option value="">No folder</option>
                        {folders.map((f) => (
                          <option key={f} value={f}>📁 {f}</option>
                        ))}
                        <option value="__new">＋ New folder…</option>
                      </select>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
        {books && !shown.length && (
          <p className="mt-10 text-center font-bold text-inkSoft">
            {books.length ? 'No notebooks match. Try another search or folder.' : 'No notebooks yet. Make your first one!'}
          </p>
        )}
      </div>

      {customizing && <PandaCustomizer onClose={() => setCustomizing(false)} />}
      {showTime && (
        <StudyTime
          life={life}
          liveMs={0}
          liveProblems={0}
          onClose={() => setShowTime(false)}
          onFreeze={(day) => {
            setLife((l) => L.applyFreeze(l, day))
            setToast('🧊 Streak frozen — 5 🎋 spent. Panda approves.')
          }}
        />
      )}
      {backup.undo && <UndoCard onUndo={backup.doUndo} onDismiss={backup.dismissUndo} />}
      {backup.pendingShare && <ShareSaveCard pending={backup.pendingShare} onSave={backup.retryShare} onDismiss={backup.dismissShare} />}

      {making && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/30 p-4" onClick={() => setMaking(false)}>
          <div className="animate-pop w-full max-w-sm rounded-3xl bg-white p-5 shadow-lift" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="New notebook">
            <p className="font-display text-[20px] font-extrabold">New notebook</p>
            <input
              autoFocus
              className="mt-3 w-full rounded-xl border border-panda-gray/60 bg-paper px-3 py-2.5 text-[16px] font-bold outline-none focus:border-bamboo"
              placeholder="Title, e.g. Calculus"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && create()}
            />
            <p className="label-mini mt-4">Folder / subject (optional)</p>
            <input
              className="mt-1 w-full rounded-xl border border-panda-gray/60 bg-paper px-3 py-2 text-[14px] font-bold outline-none focus:border-bamboo"
              placeholder="e.g. Math, English, Science"
              value={folder}
              onChange={(e) => setFolder(e.target.value)}
              list="ps-folders"
            />
            <datalist id="ps-folders">
              {folders.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
            <p className="label-mini mt-4">Cover</p>
            <div className="mt-1 flex gap-2">
              {COVERS.map((c) => (
                <button key={c} className={`h-9 w-9 rounded-full border-2 ${cover === c ? 'border-ink ring-2 ring-bamboo/40' : 'border-white'}`} style={{ background: c }} onClick={() => setCover(c)} aria-label={`Cover ${c}`} />
              ))}
            </div>
            <p className="label-mini mt-4">Paper</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {(['ruled', 'grid', 'dotted', 'blank'] as Paper[]).map((p) => (
                <button key={p} className={`chip ${paper === p ? '!border-bamboo !bg-bamboo-mist' : ''}`} onClick={() => setPaper(p)}>
                  {p}
                </button>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setMaking(false)}>
                Cancel
              </button>
              <button className="btn-primary" onClick={create}>
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-[13.5px] font-extrabold text-white shadow-lift" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  )
}

function Thumb({ nb }: { nb: Notebook }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const w = 220
    c.width = w
    c.height = Math.round((w * PAGE_H) / PAGE_W)
    const g = c.getContext('2d')!
    const draw = () => {
      g.setTransform(w / PAGE_W, 0, 0, w / PAGE_W, 0, 0)
      drawPage(g, nb.pages[0], nb.paper, { texts: true })
    }
    draw()
    const id = window.setTimeout(draw, 300) // photos finish loading
    return () => window.clearTimeout(id)
  }, [nb])
  return <canvas ref={ref} className="absolute bottom-[10%] left-[14%] right-[6%] top-[6%] h-[84%] w-[80%] rounded-md bg-white shadow-card" />
}