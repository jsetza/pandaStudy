import { useEffect, useRef, useState } from 'react'
import { MyPanda } from '../components/Panda'
import { useLook } from '../components/pandaLook'
import * as L from '../app/life'
import { applySnapshot, backupFile, makeBackup, parseBackup, snapshotCurrent, type Snapshot } from './backup'
import { shareFile } from './shareFile'

/* ---------- session recap ---------- */

export type Recap = { bamboo: number; today: L.DayTotal; next: string | null }

export function RecapCard({ recap, onClose, onPractice }: { recap: Recap; onClose: () => void; onPractice: (topic: string) => void }) {
  return (
    <div
      id="notes-recap"
      className="animate-pop fixed left-1/2 top-[64px] z-40 w-[min(440px,calc(100vw-16px))] -translate-x-1/2 rounded-2xl border border-bamboo/50 bg-bamboo-mist/95 p-4 shadow-lift backdrop-blur"
      role="status"
    >
      <div className="flex items-center gap-2">
        <p className="label-mini flex-1">session logged on this device</p>
        <button className="text-[14px] font-extrabold text-inkSoft hover:text-berry" onClick={onClose} aria-label="Dismiss recap">
          ✕
        </button>
      </div>
      <div className="mt-2 flex items-start gap-3">
        <span className="text-[22px]" aria-hidden="true">🎋</span>
        <p className="min-w-0 flex-1 text-[15px] font-extrabold leading-snug text-bamboo-dark">
          Today: {L.fmtDuration(recap.today.ms)} focused · {recap.today.problems} problem{recap.today.problems === 1 ? '' : 's'} · 🎋 +{recap.bamboo} bamboo
          {recap.next && (
            <>
              {' '}· Practice next:{' '}
              <button className="underline decoration-bamboo/60 decoration-2 underline-offset-4 hover:text-bamboo-dark" onClick={() => onPractice(recap.next!)}>
                {recap.next}
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  )
}

/* ---------- spaced review sheet ---------- */

export function ReviewSheet({ life, onClose, onPractice }: { life: L.Life; onClose: () => void; onPractice: (topic: string) => void }) {
  const due = L.reviewDue(life)
  const upcoming = Object.entries(life.review || {})
    .filter(([, v]) => v.due > Date.now())
    .map(([topic, v]) => ({ topic, ...v }))
    .sort((a, b) => a.due - b.due)
    .slice(0, 4)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="animate-pop w-full max-w-md rounded-3xl border border-white bg-paper p-5 shadow-lift" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Spaced review">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="label-mini">🔁 Spaced review</p>
            <p className="mt-1 font-display text-[24px] font-extrabold leading-tight text-bamboo-dark">
              {due.length ? `${due.length} topic${due.length === 1 ? '' : 's'} ready` : 'Nothing due right now'}
            </p>
            <p className="mt-1 text-[12.5px] font-bold text-inkSoft">Solve a topic and panda brings it back in 1, 3, 7, then 14 days. Hints bring it back tomorrow; mistakes, right away.</p>
          </div>
          <button className="btn-ghost !px-3 !py-1.5" onClick={onClose} aria-label="Close review">✕</button>
        </div>
        <div className="mt-3 flex max-h-[46vh] flex-col gap-2 overflow-y-auto notes-scroll-thin">
          {due.map((r) => (
            <div key={r.topic} className="flex items-center gap-2 rounded-2xl border border-sky/40 bg-sky-mist/60 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-extrabold">{r.topic}</p>
                <p className="text-[11.5px] font-bold text-inkSoft">
                  level {r.level} · {r.due < Date.now() - 86_400_000 ? `overdue ${Math.max(1, Math.round((Date.now() - r.due) / 86_400_000))}d` : 'due today'}
                </p>
              </div>
              <button className="btn-primary !px-3 !py-1.5 !text-[12.5px]" onClick={() => onPractice(r.topic)}>
                🎯 Practice
              </button>
            </div>
          ))}
          {!due.length && (
            <p className="rounded-2xl border border-bamboo/40 bg-bamboo-mist/60 px-3 py-3 text-[13.5px] font-bold text-bamboo-dark">
              🎋 All caught up. Circle a problem and solve it — panda will schedule its return.
            </p>
          )}
          {upcoming.length > 0 && (
            <>
              <p className="label-mini mt-1 px-1">Coming up</p>
              {upcoming.map((r) => (
                <p key={r.topic} className="rounded-xl bg-white/70 px-3 py-2 text-[12.5px] font-bold text-inkSoft">
                  {r.topic} · in {Math.max(1, Math.ceil((r.due - Date.now()) / 86_400_000))}d (level {r.level})
                </p>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- first-run tour ---------- */

const TOUR_KEY = 'pandastudy_notes_tour_v1'
export const tourSeen = () => {
  try {
    return localStorage.getItem(TOUR_KEY) === '1'
  } catch {
    return true
  }
}

const STEPS = [
  {
    art: '✏️',
    title: 'Pencil draws, finger scrolls',
    body: 'Write with your Apple Pencil and scroll the page with a finger — no mode switching. Want to draw with a finger too? Flip “Draw with finger” in the ⋯ menu.',
  },
  {
    art: '🐼',
    title: 'Tap the panda for help',
    body: 'Your panda lives in the corner. Tap it to explain a problem, check your work, turn handwriting into text, or coach your writing.',
  },
  {
    art: '⭕',
    title: 'Circle what you are stuck on',
    body: 'Pick “Circle a problem”, draw a loop around it, and panda teaches it one step at a time — hints first, answers last. Two-finger tap undoes, three-finger tap redoes.',
  },
  {
    art: '🎋',
    title: 'Your panda grows with you',
    body: 'The ▶ timer banks bamboo every 25 focused minutes and every solved problem. Keep a 🔥 streak, watch ❤️ health, and panda gets hungry when you skip days.',
  },
]

export function NotesTour({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0)
  const look = useLook()
  const nextRef = useRef<HTMLButtonElement>(null)
  useEffect(() => nextRef.current?.focus(), [i])
  const finish = () => {
    try {
      localStorage.setItem(TOUR_KEY, '1')
    } catch {
      /* ignore */
    }
    onClose()
  }
  const s = STEPS[i]
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
      <div className="animate-pop w-full max-w-sm rounded-3xl border border-white bg-paper p-6 text-center shadow-lift" role="dialog" aria-modal="true" aria-label="Welcome tour">
        <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-bamboo-mist text-[44px]" aria-hidden="true">
          {i === 3 ? <MyPanda look={look} mood="happy" size={72} /> : s.art}
        </div>
        <p className="mt-3 font-display text-[22px] font-extrabold leading-tight">{s.title}</p>
        <p className="mt-2 text-[14px] font-bold leading-relaxed text-inkSoft">{s.body}</p>
        <div className="mt-4 flex justify-center gap-1.5" aria-hidden="true">
          {STEPS.map((_, k) => (
            <span key={k} className={`h-2 rounded-full transition-all ${k === i ? 'w-6 bg-bamboo-deep' : 'w-2 bg-panda-gray/70'}`} />
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between gap-2">
          <button className="btn-ghost !py-2 !text-[13px]" onClick={finish}>
            Skip
          </button>
          <button ref={nextRef} className="btn-primary !py-2" onClick={() => (i === STEPS.length - 1 ? finish() : setI(i + 1))}>
            {i === STEPS.length - 1 ? 'Start writing ✏️' : 'Next →'}
          </button>
        </div>
        <p className="mt-3 text-[11px] font-bold text-inkSoft/70">step {i + 1} of {STEPS.length} · replay anytime from the panda menu</p>
      </div>
    </div>
  )
}

/* ---------- export / import with undo ---------- */

export type PendingShare = { file: File; label: string }

// WebKit only allows navigator.share() during a tap; the IndexedDB read before it can
// spend that activation. When share() throws NotAllowedError we keep the file here and
// let a fresh tap retry, instead of failing silently.
export function useShareSave(toast: (m: string) => void) {
  const [pending, setPending] = useState<PendingShare | null>(null)

  async function retry() {
    if (!pending) return
    const r = await shareFile(pending.file)
    if (r === 'shared') {
      setPending(null)
      toast('Saved through the share sheet 📤')
    } else if (r === 'downloaded') {
      setPending(null)
      toast('Downloaded ⬇️')
    } else if (r === 'cancelled') {
      setPending(null)
    } else if (r === 'unsupported') {
      setPending(null)
      toast('No share sheet here — export from the website instead.')
    }
    // blocked again: keep the card so another tap can retry
  }

  return { pending, offer: setPending, retry, dismiss: () => setPending(null) }
}

export function ShareSaveCard({ pending, onSave, onDismiss }: { pending: PendingShare; onSave: () => void; onDismiss: () => void }) {
  return (
    <div className="animate-pop fixed bottom-36 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-sky/50 bg-white px-4 py-2.5 shadow-lift" role="status">
      <p className="text-[13px] font-extrabold">{pending.label}.</p>
      <button className="btn-primary !px-3 !py-1.5 !text-[12.5px]" onClick={onSave}>
        💾 Tap to save
      </button>
      <button className="text-[13px] font-extrabold text-inkSoft hover:text-berry" onClick={onDismiss} aria-label="Dismiss save">
        ✕
      </button>
    </div>
  )
}

export function useBackup(life: L.Life, setLife: (l: L.Life) => void, onImported: () => void, toast: (m: string) => void) {
  const [undo, setUndo] = useState<Snapshot | null>(null)
  const busy = useRef(false)
  const share = useShareSave(toast)

  async function doExport() {
    const b = await makeBackup(life)
    const file = backupFile(b)
    const r = await shareFile(file)
    const n = b.notebooks.length
    if (r === 'shared') toast(`Exported ${n} notebook${n === 1 ? '' : 's'} + progress 📤`)
    else if (r === 'downloaded') toast(`Exported ${n} notebook${n === 1 ? '' : 's'} + progress ⬇️`)
    else if (r === 'blocked') share.offer({ file, label: 'Backup ready' })
    else if (r === 'unsupported') toast('No share sheet here — export from the website instead.')
    // cancelled: the user closed the sheet, nothing to report
  }

  async function doImport(file: File) {
    if (busy.current) return
    busy.current = true
    try {
      const b = parseBackup(await file.text())
      const before = await snapshotCurrent(life)
      await applySnapshot(b)
      setLife(b.life)
      onImported()
      setUndo(before)
      toast(`Imported ${b.notebooks.length} notebook${b.notebooks.length === 1 ? '' : 's'} + progress ⬆️`)
    } catch (err) {
      toast(String((err as Error)?.message || err))
    }
    busy.current = false
  }

  async function doUndo() {
    if (!undo || busy.current) return
    busy.current = true
    await applySnapshot(undo)
    setLife(undo.life)
    onImported()
    setUndo(null)
    toast('Import undone — your old notebooks are back ↩️')
    busy.current = false
  }

  return { doExport, doImport, undo, doUndo, dismissUndo: () => setUndo(null), pendingShare: share.pending, offerShare: share.offer, retryShare: share.retry, dismissShare: share.dismiss }
}

export function ImportButton({ onFile, className, children }: { onFile: (f: File) => void; className?: string; children: React.ReactNode }) {
  return (
    <label className={`cursor-pointer ${className || ''}`}>
      {children}
      <input
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onFile(f)
          e.target.value = ''
        }}
      />
    </label>
  )
}

export function UndoCard({ onUndo, onDismiss }: { onUndo: () => void; onDismiss: () => void }) {
  return (
    <div className="animate-pop fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-amber/50 bg-white px-4 py-2.5 shadow-lift" role="status">
      <p className="text-[13px] font-extrabold">Import replaced your notebooks.</p>
      <button className="btn-primary !px-3 !py-1.5 !text-[12.5px]" onClick={onUndo}>
        ↩️ Undo
      </button>
      <button className="text-[13px] font-extrabold text-inkSoft hover:text-berry" onClick={onDismiss} aria-label="Dismiss undo">
        ✕
      </button>
    </div>
  )
}