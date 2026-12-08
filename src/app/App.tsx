import { useEffect, useRef, useState } from 'react'
import { Math as MathTex } from '../components/Math'
import { PandaMark } from '../components/Panda'
import { isNativeApp, pageHref } from '../components/nativeApp'
import { DemoPanel } from './DemoPanel'
import { LifePanda } from './LifePanda'
import { PandaCustomizer } from '../components/PandaCustomizer'
import { StudyTime } from './StudyTime'
import { CircleSheet } from './CircleSheet'
import worksheetUrl from './worksheet.png'
import * as L from './life'
import { DEMO_TUTORS, aiMode, askEssay, askTutor, loadCfg, saveCfg, type Cfg, type EssayData, type TutorData } from './llm'

type Run = { problems: number; topics: Record<string, L.TopicStat> }
const emptyRun = (): Run => ({ problems: 0, topics: {} })
const ESSAY_REQUESTS = ['Strengthen the analysis', 'Make it clearer', 'Better topic sentence', 'Fix flow/grammar']

export default function App() {
  const [life, setLife] = useState<L.Life>(() => L.loadLife())
  const [cfg, setCfg] = useState<Cfg>(() => loadCfg())
  const [tab, setTab] = useState<'problem' | 'essay'>('problem')
  const [ms, setMs] = useState(0)
  const [running, setRunning] = useState(false)
  const [holding, setHolding] = useState(false)
  const [run, setRun] = useState<Run>(emptyRun)
  const [recap, setRecap] = useState<null | { bamboo: number; today: L.DayTotal; next: string | null }>(null)
  const [fly, setFly] = useState<null | { id: number; n: number; x: number; y: number; tx: number; ty: number }>(null)
  const [munch, setMunch] = useState(false)
  const [showTime, setShowTime] = useState(false)
  const [showDemo, setShowDemo] = useState(false)
  const [showCfg, setShowCfg] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [customizing, setCustomizing] = useState(false)

  const [pInput, setPInput] = useState('')
  const [pImage, setPImage] = useState<string | null>(null)
  const [sheet, setSheet] = useState<string>(worksheetUrl)
  const [pLoading, setPLoading] = useState(false)
  const [pError, setPError] = useState<string | null>(null)
  const [pData, setPData] = useState<TutorData | null>(null)
  const [pDemo, setPDemo] = useState(true)
  const [revealed, setRevealed] = useState(0)
  const [outcome, setOutcome] = useState<null | 'solved' | 'missed'>(null)

  const [eInput, setEInput] = useState('')
  const [eRequest, setERequest] = useState('Make it clearer')
  const [eLoading, setELoading] = useState(false)
  const [eError, setEError] = useState<string | null>(null)
  const [eData, setEData] = useState<EssayData | null>(null)
  const [copied, setCopied] = useState<number | null>(null)

  const recapRef = useRef<HTMLDivElement>(null)
  const problemRef = useRef<HTMLDivElement>(null)
  const holdTimer = useRef<number | null>(null)
  const [recapPos, setRecapPos] = useState<{ x: number; y: number } | null>(null)
  const recapDrag = useRef<null | { id: number; sx: number; sy: number; ox: number; oy: number }>(null)

  useEffect(() => {
    if (recap && !recapPos) setRecapPos({ x: Math.max(8, window.innerWidth - 456), y: 96 })
  }, [recap, recapPos])

  const clampRecap = (p: { x: number; y: number }) => {
    const el = recapRef.current
    const w = el?.offsetWidth || 440
    const h = el?.offsetHeight || 150
    return { x: Math.max(8, Math.min(window.innerWidth - w - 8, p.x)), y: Math.max(8, Math.min(window.innerHeight - h - 8, p.y)) }
  }
  const recapDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    recapDrag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: recapPos?.x ?? 8, oy: recapPos?.y ?? 96 }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* synthetic pointer */
    }
  }
  const recapMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = recapDrag.current
    if (!d || d.id !== e.pointerId) return
    setRecapPos(clampRecap({ x: d.ox + e.clientX - d.sx, y: d.oy + e.clientY - d.sy }))
  }
  const recapUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (recapDrag.current?.id === e.pointerId) recapDrag.current = null
  }

  useEffect(() => L.saveLife(life), [life])
  useEffect(() => saveCfg(cfg), [cfg])
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setMs((v) => v + 1000), 1000)
    return () => window.clearInterval(id)
  }, [running])
  useEffect(() => {
    if (!note) return
    const id = window.setTimeout(() => setNote(null), 3200)
    return () => window.clearTimeout(id)
  }, [note])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
      if (!typing && (e.key === 'd' || e.key === 'D')) setShowDemo((v) => !v)
      if (e.key === 'Escape') {
        setShowDemo(false)
        setShowTime(false)
        setShowCfg(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    if (!fly) return
    const id = window.setTimeout(() => {
      setFly(null)
      setMunch(true)
      window.setTimeout(() => setMunch(false), 1900)
    }, fly.n * 130 + 950)
    return () => window.clearTimeout(id)
  }, [fly])

  const mood = L.mood(life, running)
  const streakNow = L.streak(life, ms)
  const bambooNow = L.totalBamboo(life, ms, run.problems)
  const healthNow = L.health(life, ms)
  const inExt = location.protocol === 'chrome-extension:'

  function launchFly(n: number, fromEl: HTMLElement | null) {
    const panda = document.getElementById('life-panda')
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
    const gained = Math.floor(ms / L.FOCUS_BLOCK) + run.problems
    const hadWork = ms > 0 || run.problems > 0
    const nextLife = L.logSession(life, ms, run.problems, run.topics)
    setLife(nextLife)
    setMs(0)
    setRun(emptyRun())
    if (withRecap && hadWork) {
      setRecap({ bamboo: gained, today: L.todayTotal(nextLife), next: L.practiceNext(nextLife) })
      if (gained > 0) window.setTimeout(() => launchFly(gained, recapRef.current), 90)
    } else {
      setRecap(null)
    }
  }

  function toggleTimer() {
    if (running) endSession(true)
    else {
      setRunning(true)
      setRecap(null)
    }
  }

  function bumpTopic(topic: string, key: keyof L.TopicStat) {
    setRun((r) => {
      const t = r.topics[topic] || { solved: 0, hints: 0, mistakes: 0 }
      return { ...r, topics: { ...r.topics, [topic]: { ...t, [key]: t[key] + 1 } } }
    })
  }

  function solveProblem(topic: string) {
    bumpTopic(topic, 'solved')
    setRun((r) => ({ ...r, problems: r.problems + 1 }))
    setOutcome('solved')
    launchFly(1, problemRef.current)
  }

  async function askProblem(circled?: string) {
    const text = circled ? '' : pInput.trim()
    const image = circled || pImage
    if (!text && !image) return
    if (circled) setPImage(circled)
    setPLoading(true)
    setPError(null)
    setPData(null)
    setOutcome(null)
    setRevealed(0)
    try {
      const res = await askTutor(cfg, { text: text || 'The problem circled in this image.', image })
      setPData(res.data)
      setPDemo(res.demo)
      setRevealed(1)
    } catch (err) {
      setPError(String((err as Error)?.message || err))
    }
    setPLoading(false)
  }

  async function askEssayNow(request: string) {
    const selection = eInput.trim()
    if (!selection) return
    setELoading(true)
    setEError(null)
    setEData(null)
    setERequest(request)
    try {
      const res = await askEssay(cfg, { selection, context: selection, request })
      setEData(res.data)
    } catch (err) {
      setEError(String((err as Error)?.message || err))
    }
    setELoading(false)
  }

  // Web pages can't type into another app, so: copy the text, then open Google Docs
  // (on iPad this opens the Docs app if it's installed) and the student pastes.
  function toDocs(text: string, id: number) {
    const done = () => {
      setCopied(id)
      window.setTimeout(() => setCopied(null), 2600)
    }
    navigator.clipboard?.writeText(text).then(done, () => setNote('Copy blocked: select the text and copy it manually.'))
    window.open('https://docs.google.com/document/u/0/', '_blank', 'noopener')
  }

  function practiceTopic(topic: string) {
    const hit = DEMO_TUTORS.find((d) => d.data.topic === topic)
    setTab('problem')
    setPInput(hit ? hit.sample : `Give me a practice problem on ${topic}.`)
    setPData(null)
    setOutcome(null)
    window.setTimeout(() => problemRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
  }

  const steps = pData?.steps || []
  const allRevealed = !!pData && revealed >= steps.length

  return (
    <div className="relative min-h-screen">
      <div className="workspace-bg" />

      <header className="relative z-20 mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 pt-5 sm:px-6">
        <a href={inExt ? './' : pageHref('home')} className="flex items-center gap-2.5 rounded-xl px-1 py-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-bamboo/35">
          <PandaMark size={34} />
          <span className="font-display text-[20px] font-extrabold leading-none">
            panda<span className="text-bamboo-deep">Study</span>
            <span className="ml-2 rounded-full border border-bamboo/40 bg-bamboo-mist px-2 py-0.5 align-middle text-[10px] font-black uppercase tracking-[0.12em] text-bamboo-dark">app</span>
          </span>
        </a>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-amber/50 bg-amber-mist px-3 py-1.5 text-[13px] font-extrabold text-ink shadow-pill tabular" title="Days in a row with 15+ focused minutes">
            🔥 {streakNow}
          </span>
          <span className="rounded-full border border-bamboo/50 bg-bamboo-mist px-3 py-1.5 text-[13px] font-extrabold text-bamboo-dark shadow-pill tabular" title="Bamboo banked">
            🎋 {bambooNow}
          </span>
          <span
            className={`rounded-full border px-3 py-1.5 text-[13px] font-extrabold shadow-pill tabular ${healthNow >= 55 ? 'border-bamboo/50 bg-bamboo-mist text-bamboo-dark' : healthNow >= 30 ? 'border-amber/50 bg-amber-mist text-[#8a6116]' : 'border-berry/50 bg-berry-mist text-[#a03a5c]'}`}
            title={`Panda health ${healthNow}/100 — ${L.healthLabel(healthNow)}. Daily focus keeps it up.`}
          >
            ❤️ {healthNow}
          </span>
          <button
            className={`rounded-full border px-3.5 py-1.5 text-[14px] font-extrabold shadow-pill tabular ${running ? 'border-bamboo bg-bamboo-mist text-bamboo-dark' : 'border-panda-gray/60 bg-white text-inkSoft'} ${holding ? 'timer-held' : ''}`}
            onClick={toggleTimer}
            onPointerDown={() => {
              setHolding(true)
              holdTimer.current = window.setTimeout(() => setShowDemo(true), 3000)
            }}
            onPointerUp={() => {
              setHolding(false)
              if (holdTimer.current) window.clearTimeout(holdTimer.current)
            }}
            onPointerLeave={() => {
              setHolding(false)
              if (holdTimer.current) window.clearTimeout(holdTimer.current)
            }}
            aria-label={running ? 'Pause focus timer (hold 3s for demo panel)' : 'Start focus timer (hold 3s for demo panel)'}
          >
            {running ? '❚❚' : '▶'} {L.fmtClock(ms)}
          </button>
          <button className="btn-ghost !px-3 !py-1.5 !text-[13px]" onClick={() => endSession(false)} aria-label="Reset timer and log the session">
            ↺
          </button>
          {(running || ms > 0 || run.problems > 0) && (
            <button className="btn-soft !px-3 !py-1.5 !text-[13px]" onClick={() => endSession(true)} title="Log this session and bank its bamboo">
              ✅ Done
            </button>
          )}
          <button className="btn-ghost !px-3 !py-1.5 !text-[13px]" onClick={() => setCustomizing(true)} aria-label="Customize your panda">
            🎨
          </button>
          {!inExt && (
            <a className="btn-soft !px-3 !py-1.5 !text-[13px]" href={pageHref('notes')} aria-label="Open pandaStudy Notes">
              📓 Notes
            </a>
          )}
          <button className="btn-ghost !px-3 !py-1.5 !text-[13px]" onClick={() => setShowTime(true)} aria-label="My study time">
            📊
          </button>
          <div className="relative">
            <button className="btn-ghost !px-3 !py-1.5 !text-[13px]" onClick={() => setShowCfg((v) => !v)} aria-label="Settings">
              ⚙️
            </button>
            {showCfg && (
              <div className="animate-pop absolute right-0 top-[calc(100%+8px)] z-30 w-[268px] rounded-2xl border border-panda-gray/60 bg-white p-3 shadow-lift">
                <p className="label-mini">Panda settings</p>
                <label className="mt-2 flex items-center gap-2 text-[13.5px] font-extrabold">
                  <input type="checkbox" className="h-4 w-4 accent-[#3F8F52]" checked={cfg.demo} onChange={(e) => setCfg({ ...cfg, demo: e.target.checked })} />
                  Demo mode (no key needed)
                </label>
                {!cfg.demo && (
                  <div className="mt-2 flex flex-col gap-1.5">
                    <input className="rounded-xl border border-panda-gray/60 bg-paper px-2.5 py-1.5 text-[12.5px] font-bold outline-none focus:border-bamboo" placeholder="Judge pass" autoCapitalize="characters" autoCorrect="off" spellCheck={false} value={cfg.pass} onChange={(e) => setCfg({ ...cfg, pass: e.target.value.trim() })} />
                    <p className="text-[11px] font-bold leading-snug text-inkSoft">{aiMode(cfg) === 'pass' ? '🎟️ Using your judge pass: 20 AI answers a day on this device.' : 'Have a judge pass? Paste it here. Or use your own key:'}</p>
                    <input type="password" className="rounded-xl border border-panda-gray/60 bg-paper px-2.5 py-1.5 text-[12.5px] font-bold outline-none focus:border-bamboo" placeholder="Your own API key (optional, stays in this browser)" value={cfg.apiKey} onChange={(e) => setCfg({ ...cfg, apiKey: e.target.value })} />
                    {cfg.apiKey && (
                      <>
                        <input className="rounded-xl border border-panda-gray/60 bg-paper px-2.5 py-1.5 text-[12.5px] font-bold outline-none focus:border-bamboo" placeholder="model" value={cfg.model} onChange={(e) => setCfg({ ...cfg, model: e.target.value })} />
                        <input className="rounded-xl border border-panda-gray/60 bg-paper px-2.5 py-1.5 text-[12.5px] font-bold outline-none focus:border-bamboo" placeholder="base URL" value={cfg.baseUrl} onChange={(e) => setCfg({ ...cfg, baseUrl: e.target.value })} />
                      </>
                    )}
                  </div>
                )}
                <p className="mt-2 text-[11px] font-bold leading-snug text-inkSoft">Progress stays on this device. Only what you ask Panda about is sent to the AI.</p>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-4 pb-48 pt-6 sm:px-6">
        {recap && (
          <div
            ref={recapRef}
            className="animate-pop fixed z-40 w-[min(440px,calc(100vw-16px))] rounded-2xl border border-bamboo/50 bg-bamboo-mist/95 p-4 shadow-lift backdrop-blur"
            style={{ left: recapPos?.x ?? 8, top: recapPos?.y ?? 96 }}
          >
            <div
              className="flex cursor-grab touch-none select-none items-center gap-2 active:cursor-grabbing"
              onPointerDown={recapDown}
              onPointerMove={recapMove}
              onPointerUp={recapUp}
              onPointerCancel={recapUp}
            >
              <span className="text-[11px] tracking-[2px] text-inkSoft/60" aria-hidden="true">⠿</span>
              <p className="label-mini flex-1">session logged on this device · drag to move</p>
              <button className="text-[14px] font-extrabold text-inkSoft hover:text-berry" onClick={() => setRecap(null)} aria-label="Dismiss recap">
                ✕
              </button>
            </div>
            <div className="mt-2 flex items-start gap-3">
              <span className="text-[22px]" aria-hidden="true">🎋</span>
              <p className="min-w-0 flex-1 text-[15px] font-extrabold leading-snug text-bamboo-dark">
                Today: {L.fmtDuration(recap.today.ms)} focused · {recap.today.problems} problem{recap.today.problems === 1 ? '' : 's'} · 🎋 +{recap.bamboo} bamboo
                {recap.next && <> · Practice next: <button className="underline decoration-bamboo/60 decoration-2 underline-offset-4 hover:text-bamboo-dark" onClick={() => practiceTopic(recap.next!)}>{recap.next}</button></>}
              </p>
            </div>
          </div>
        )}

        <div className="mb-4 flex gap-2">
          <button className={`chip ${tab === 'problem' ? '!border-bamboo !bg-bamboo !text-white' : ''}`} onClick={() => setTab('problem')}>
            ✏️ Problem
          </button>
          <button className={`chip ${tab === 'essay' ? '!border-bamboo !bg-bamboo !text-white' : ''}`} onClick={() => setTab('essay')}>
            📝 Writing
          </button>
        </div>

        {tab === 'problem' ? (
          <section className="flex flex-col gap-4">
            <CircleSheet src={sheet} busy={pLoading} onCircle={(crop) => askProblem(crop)} />
            <div ref={problemRef} className="card p-4 sm:p-5">
              <p className="label-mini">Paste or snap the problem</p>
              <textarea
                className="mt-2 w-full resize-y rounded-xl border border-panda-gray/60 bg-paper px-3 py-2.5 text-[15px] font-semibold outline-none focus:border-bamboo focus:bg-white focus:ring-4 focus:ring-bamboo/20"
                rows={3}
                placeholder="e.g. Evaluate ∫ x·eˣ dx — or upload a photo of your worksheet"
                value={pInput}
                onChange={(e) => setPInput(e.target.value)}
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <label className="btn-ghost cursor-pointer !py-2 !text-[13px]">
                  📷 Add photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (!f) return
                      const reader = new FileReader()
                      reader.onload = () => {
                        const url = String(reader.result)
                        setPImage(url)
                        setSheet(url)
                      }
                      reader.readAsDataURL(f)
                      e.target.value = ''
                    }}
                  />
                </label>
                {pImage && (
                  <span className="flex items-center gap-2 rounded-xl border border-bamboo/40 bg-bamboo-mist px-2 py-1">
                    <img src={pImage} alt="Uploaded problem" className="h-9 w-9 rounded-lg object-cover" />
                    <button className="text-[12px] font-extrabold text-inkSoft hover:text-berry" onClick={() => setPImage(null)}>
                      remove
                    </button>
                  </span>
                )}
                <button className="btn-primary ml-auto !py-2" disabled={pLoading || (!pInput.trim() && !pImage)} onClick={() => askProblem()}>
                  {pLoading ? 'Panda is thinking…' : 'Ask Panda 🐼'}
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {DEMO_TUTORS.map((d) => (
                  <button key={d.data.topic} className="chip !px-3 !py-1.5 !text-[12px]" onClick={() => setPInput(d.sample)}>
                    {d.data.topic}
                  </button>
                ))}
              </div>
            </div>

            {pLoading && (
              <div className="card flex items-center gap-3 p-4">
                <span className="flex gap-1">
                  <i className="h-2 w-2 animate-bounce rounded-full bg-bamboo" />
                  <i className="h-2 w-2 animate-bounce rounded-full bg-bamboo-deep [animation-delay:.15s]" />
                  <i className="h-2 w-2 animate-bounce rounded-full bg-bamboo-dark [animation-delay:.3s]" />
                </span>
                <p className="text-[14px] font-extrabold text-bamboo-dark">Panda is reading your problem…</p>
              </div>
            )}
            {pError && (
              <div className="card border-berry/40 bg-berry-mist/60 p-4">
                <p className="text-[14px] font-extrabold">Oops — panda dropped that one. {pError}</p>
                <button className="btn-soft mt-2 !py-2 !text-[13px]" onClick={() => askProblem()}>
                  ↻ Try again
                </button>
              </div>
            )}

            {pData && (
              <>
                <div className="card border-bamboo/45 bg-bamboo-mist/60 p-4">
                  <div className="flex items-center gap-2">
                    <p className="label-mini">Is this your problem?</p>
                    <span className="ml-auto rounded-full border border-sky/50 bg-sky-mist px-2.5 py-0.5 text-[11px] font-black uppercase tracking-[0.1em] text-inkSoft">
                      {pData.topic}
                    </span>
                    {pDemo && <span className="rounded-full border border-amber/50 bg-amber-mist px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.1em] text-inkSoft">demo</span>}
                  </div>
                  <div className="mt-2 rounded-xl bg-white/80 px-3 py-2">
                    <MathTex tex={pData.restated_latex} display />
                  </div>
                </div>

                {steps.slice(0, revealed).map((s, i) => (
                  <div key={i} className="card animate-riseIn p-4">
                    <p className="label-mini">
                      <span className="mr-1.5 inline-grid h-[22px] w-[22px] place-items-center rounded-full bg-bamboo text-[11px] font-black text-white">{i + 1}</span>
                      step {i + 1} of {steps.length}
                    </p>
                    <p className="mt-1.5 text-[14.5px] font-bold leading-relaxed">{s.text}</p>
                    {s.latex && (
                      <div className="mt-2 rounded-xl bg-paper px-3 py-2">
                        <MathTex tex={s.latex} display />
                      </div>
                    )}
                  </div>
                ))}

                {!allRevealed && (
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-primary" onClick={() => setRevealed((v) => v + 1)}>
                      Next step →
                    </button>
                    <button
                      className="btn-soft"
                      onClick={() => {
                        bumpTopic(pData.topic, 'hints')
                        setRevealed((v) => Math.min(v + 1, steps.length))
                      }}
                    >
                      💡 Hint (counts as practice)
                    </button>
                  </div>
                )}

                {allRevealed && (
                  <>
                    <div className="card border-2 border-bamboo/65 p-4 shadow-glow">
                      <p className="label-mini">Final answer</p>
                      <div className="mt-1 text-bamboo-dark">
                        <MathTex tex={pData.final_answer_latex || pData.restated_latex} display />
                      </div>
                    </div>
                    {pData.key_idea && (
                      <div className="card border-amber/45 bg-amber-mist/70 p-4">
                        <p className="label-mini">💡 Key idea</p>
                        <p className="mt-1 text-[14px] font-bold leading-relaxed">{pData.key_idea}</p>
                      </div>
                    )}
                    {!outcome ? (
                      <div className="flex flex-wrap gap-2">
                        <button className="btn-primary" onClick={() => solveProblem(pData.topic)}>
                          ✅ I solved it (+1 🎋)
                        </button>
                        <button
                          className="btn-ghost"
                          onClick={() => {
                            bumpTopic(pData.topic, 'mistakes')
                            setOutcome('missed')
                          }}
                        >
                          🤔 Still tricky
                        </button>
                      </div>
                    ) : (
                      <div className={`card animate-pop p-4 ${outcome === 'solved' ? 'border-bamboo/50 bg-bamboo-mist/70' : 'border-sky/50 bg-sky-mist/70'}`}>
                        <p className="text-[14.5px] font-extrabold">
                          {outcome === 'solved' ? '🎋 +1 bamboo — panda is munching happily!' : 'Logged. Panda will bring this topic back as “practice next”.'}
                        </p>
                        <div className="mt-2 flex gap-2">
                          <button
                            className="btn-soft !py-2 !text-[13px]"
                            onClick={() => {
                              setPData(null)
                              setPInput('')
                              setPImage(null)
                              setOutcome(null)
                            }}
                          >
                            Next problem
                          </button>
                          <button
                            className="btn-ghost !py-2 !text-[13px]"
                            onClick={() => {
                              setOutcome(null)
                              setRevealed(1)
                            }}
                          >
                            ↻ Re-teach
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </section>
        ) : (
          <section className="flex flex-col gap-4">
            <div className="card p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="label-mini">Write or paste the sentence you want sharper</p>
                <span className="ml-auto rounded-full border border-bamboo/40 bg-bamboo-mist px-3 py-1 text-[12px] font-extrabold text-bamboo-dark">
                  ✍️ Write with your Apple Pencil, it turns into text
                </span>
              </div>
              <textarea
                className="ps-lined mt-2 min-h-[220px] w-full resize-y rounded-xl border border-panda-gray/60 px-4 py-3 text-[19px] font-semibold outline-none focus:border-bamboo focus:ring-4 focus:ring-bamboo/20"
                rows={6}
                autoCapitalize="sentences"
                spellCheck
                placeholder="Write here with your Apple Pencil (or type / paste). Panda coaches your ideas, never replaces them."
                value={eInput}
                onChange={(e) => setEInput(e.target.value)}
              />
              <p className="mt-1.5 text-[12px] font-bold text-inkSoft">
                Pencil not turning into text? On the iPad: Settings → Apple Pencil → turn on <b>Scribble</b>.
                {eInput.trim() && (
                  <button className="ml-2 underline decoration-bamboo/60 decoration-2 underline-offset-4 hover:text-bamboo-dark" onClick={() => toDocs(eInput.trim(), -1)}>
                    {copied === -1 ? 'Copied ✓ paste it in your doc' : '📄 Send my text to Google Docs'}
                  </button>
                )}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ESSAY_REQUESTS.map((r) => (
                  <button key={r} className={`chip !px-3 !py-1.5 !text-[12px] ${eRequest === r ? '!border-bamboo !bg-bamboo-mist' : ''}`} onClick={() => setERequest(r)}>
                    {r}
                  </button>
                ))}
                <button
                  className="btn-ghost !py-2 !text-[13px]"
                  onClick={() => {
                    setEInput('')
                    setEData(null)
                    setEError(null)
                    setERequest('Make it clearer')
                  }}
                >
                  ↺ New text
                </button>
                <button className="btn-primary ml-auto !py-2" disabled={eLoading || !eInput.trim()} onClick={() => askEssayNow(eRequest)}>
                  {eLoading ? 'Coaching…' : 'Coach it 🐼'}
                </button>
              </div>
            </div>
            {eLoading && (
              <div className="card p-4">
                <p className="text-[14px] font-extrabold text-bamboo-dark">Panda is coaching your sentence…</p>
              </div>
            )}
            {eError && (
              <div className="card border-berry/40 bg-berry-mist/60 p-4">
                <p className="text-[14px] font-extrabold">Oops — panda dropped that one. {eError}</p>
              </div>
            )}
            {(eData?.suggestions || []).map((s, i) => (
              <div key={i} className="card animate-riseIn p-4">
                <p className="label-mini">
                  <span className="mr-1.5 inline-grid h-[22px] w-[22px] place-items-center rounded-full bg-sky text-[11px] font-black text-white">{i + 1}</span>
                  suggestion
                </p>
                <p className="mt-2 rounded-xl bg-paper px-3 py-2 text-[14.5px] font-bold leading-relaxed">{s.rewrite}</p>
                <p className="mt-2 text-[12.5px] font-bold text-inkSoft">💡 {s.why}</p>
                <button
                  className="btn-ghost mt-2 !py-1.5 !text-[12.5px]"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(s.rewrite)
                      setCopied(i)
                      window.setTimeout(() => setCopied(null), 1800)
                    } catch {
                      setNote('Copy blocked — select the suggestion text manually.')
                    }
                  }}
                >
                  {copied === i ? 'Copied ✓' : '⧉ Copy'}
                </button>
                <button className="btn-soft ml-2 mt-2 !py-1.5 !text-[12.5px]" onClick={() => toDocs(s.rewrite, 100 + i)}>
                  {copied === 100 + i ? 'Copied ✓ paste it in your doc' : '📄 Copy to Google Docs'}
                </button>
                <button className="btn-ghost ml-2 mt-2 !py-1.5 !text-[12.5px]" onClick={() => setEInput(s.rewrite)}>
                  ↩ Use this
                </button>
              </div>
            ))}
          </section>
        )}

        <p className="mt-8 text-center text-[12px] font-bold text-inkSoft/80">
          {inExt ? (
            <>Running inside the pandaStudy extension — the panda on every page shares this data.</>
          ) : (
            <>Progress is saved on this device · <a className="underline decoration-bamboo/50 underline-offset-4 hover:text-bamboo-dark" href={pageHref('home')}>{isNativeApp ? 'back to your notes' : 'back to the landing page'}</a></>
          )}
        </p>
      </main>

      {customizing && <PandaCustomizer onClose={() => setCustomizing(false)} />}
      <LifePanda
        mood={mood}
        munch={munch}
        running={running}
        onToggleTimer={toggleTimer}
        onStudyTime={() => setShowTime(true)}
        onStartStudy={() => {
          if (!running) toggleTimer()
        }}
      />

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

      {note && (
        <div className="animate-pop fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded-2xl border border-bamboo/45 bg-white px-4 py-2.5 text-[13px] font-extrabold shadow-lift">
          {note}
        </div>
      )}

      {showTime && (
        <StudyTime
          life={life}
          liveMs={ms}
          liveProblems={run.problems}
          onClose={() => setShowTime(false)}
          onFreeze={(day) => {
            setLife((l) => L.applyFreeze(l, day))
            setNote('🧊 Streak frozen — 5 🎋 spent. Panda approves.')
          }}
        />
      )}
      {showDemo && (
        <DemoPanel
          onClose={() => setShowDemo(false)}
          onSeed={() => {
            setLife(L.seedHistory())
            setRecap(null)
            setNote('Seeded 2 weeks of history 🎋')
          }}
          onSkip={() => {
            setLife((l) => L.skipDay(l))
            setNote('Skipped a day — panda notices…')
          }}
          onReset={() => {
            setLife({ sessions: [] })
            setMs(0)
            setRun(emptyRun())
            setRecap(null)
            setNote('Fresh start. Panda is hungry again.')
          }}
        />
      )}
    </div>
  )
}