import { useEffect, useRef, useState } from 'react'
import { Math as MathTex, TextWithMath } from '../components/Math'
import { Panda } from '../components/Panda'
import { useLook } from '../components/pandaLook'
import type { CheckData, EssayData, TutorData } from '../app/llm'

export type Intent = 'explain' | 'check' | 'read' | 'coach'
export type AgentState =
  | { kind: 'loading'; intent: Intent; crop: string }
  | { kind: 'error'; intent: Intent; crop: string; error: string }
  | { kind: 'explain'; crop: string; data: TutorData; demo: boolean }
  | { kind: 'check'; crop: string; data: CheckData; demo: boolean }
  | { kind: 'read'; crop: string; text: string; demo: boolean }
  | { kind: 'coach'; crop: string; text: string; data: EssayData; demo: boolean; request: string }

const TITLES: Record<Intent, string> = {
  explain: 'Panda explains',
  check: 'Panda checks your work',
  read: 'Your handwriting as text',
  coach: 'Panda coaches your writing',
}
const LOADING: Record<Intent, string> = {
  explain: 'Panda is reading your circle…',
  check: 'Panda is checking every line…',
  read: 'Panda is reading your handwriting…',
  coach: 'Panda is reading, then coaching…',
}
const TUTOR_CHIPS = ['Where do I start?', 'Explain the method', 'Show me step by step']
export const ESSAY_REQUESTS = ['Strengthen the analysis', 'Make it clearer', 'Better topic sentence', 'Fix flow/grammar']

type Props = {
  state: AgentState
  onClose: () => void
  onInsert: (text: string) => void
  onReplace: (text: string) => void
  onCoach: (text: string) => void
  onCoachRequest: (request: string) => void
  onImproveAgain: (rewrite: string) => void
  onAsk: (request: string) => void
  onEasier: () => void
  onNewProblem: (topic: string) => void
  onRetry: () => void
  onSolved: (topic: string, hints: number) => void
  onMistake: (topic: string) => void
}

export function AgentPanel(props: Props) {
  const { state, onClose, onInsert, onReplace, onCoach, onRetry } = props
  const look = useLook()
  const intent: Intent = state.kind === 'loading' || state.kind === 'error' ? state.intent : state.kind
  return (
    <aside className="notes-panel animate-slideIn fixed z-40 flex flex-col overflow-hidden rounded-3xl border border-panda-gray/60 bg-white shadow-lift">
      <div className="flex items-center gap-2 border-b border-panda-gray/50 px-4 py-3">
        <Panda look={look} size={34} mood={state.kind === 'loading' ? 'thinking' : state.kind === 'error' ? 'oops' : 'happy'} />
        <p className="flex-1 font-display text-[17px] font-extrabold">{TITLES[intent].replace('Panda', look.name.trim() || 'Panda')}</p>
        <button className="btn-ghost !px-3 !py-1.5 !text-[13px]" onClick={onClose} aria-label="Close panda panel">
          ✕
        </button>
      </div>
      <div className="notes-scroll-thin flex-1 overflow-y-auto px-4 py-3">
        <img src={state.crop} alt="What you circled" className="mb-3 max-h-[130px] w-full rounded-xl border border-panda-gray/50 bg-white object-contain" />
        {state.kind === 'loading' && <p className="animate-pulse text-[15px] font-extrabold text-bamboo-dark">{LOADING[intent]}</p>}
        {state.kind === 'error' && (
          <div>
            <p className="text-[14px] font-extrabold text-[#a03a5c]">Panda dropped that one: {state.error}</p>
            <button className="btn-soft mt-2 !py-2 !text-[13px]" onClick={onRetry}>
              ↻ Try again
            </button>
          </div>
        )}
        {state.kind === 'explain' && <Explain key={state.crop + state.data.restated_latex} data={state.data} demo={state.demo} onSolved={props.onSolved} onAsk={props.onAsk} onEasier={props.onEasier} onNewProblem={props.onNewProblem} />}
        {state.kind === 'check' && <Check key={state.crop} data={state.data} demo={state.demo} onMistake={props.onMistake} onSolved={props.onSolved} />}
        {state.kind === 'read' && (
          <div>
            {state.demo && <DemoTag />}
            <p className="rounded-xl bg-paper px-3 py-2 text-[16px] font-bold leading-relaxed">{state.text || 'Panda could not read anything there.'}</p>
            {state.text && (
              <TextActions
                text={state.text}
                onInsert={onInsert}
                extra={
                  <>
                    <button className="btn-soft !py-2 !text-[13px]" onClick={() => onCoach(state.text)}>✍️ Coach this</button>
                    <button className="btn-primary !py-2 !text-[13px]" onClick={onClose}>Done</button>
                  </>
                }
              />
            )}
          </div>
        )}
        {state.kind === 'coach' && (
          <Coach
            key={state.crop + state.text + state.request}
            text={state.text}
            data={state.data}
            demo={state.demo}
            request={state.request}
            onCoachRequest={props.onCoachRequest}
            onImproveAgain={props.onImproveAgain}
            onInsert={onInsert}
            onReplace={onReplace}
            onDone={onClose}
          />
        )}
      </div>
    </aside>
  )
}

const DemoTag = () => (
  <p className="mb-2 inline-block rounded-full bg-amber-mist px-2.5 py-0.5 text-[11px] font-extrabold text-[#8a6116]">Demo mode: sample answer (turn it off in the ⋯ menu and add a judge pass or API key for real answers)</p>
)

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.cssText = 'position:fixed;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    let ok = false
    try { ok = document.execCommand('copy') } catch { ok = false }
    ta.remove()
    return ok
  }
}

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      className="btn-ghost !py-2 !text-[13px]"
      onClick={async () => {
        if (!(await copyText(text))) return
        setCopied(true)
        window.setTimeout(() => setCopied(false), 2000)
      }}
    >
      {copied ? 'Copied ✓' : '⧉ Copy'}
    </button>
  )
}

function TextActions({ text, onInsert, extra }: { text: string; onInsert: (t: string) => void; extra?: React.ReactNode }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      <button className="btn-soft !py-2 !text-[13px]" onClick={() => onInsert(text)}>
        ⤵ Put on page
      </button>
      <CopyBtn text={text} />
      <button
        className="btn-ghost !py-2 !text-[13px]"
        onClick={async () => {
          if (await copyText(text)) {
            setCopied(true)
            window.setTimeout(() => setCopied(false), 2400)
          }
          window.open('https://docs.google.com/document/u/0/', '_blank', 'noopener')
        }}
      >
        {copied ? 'Copied ✓ paste it in your doc' : '📄 Copy to Google Docs'}
      </button>
      {extra}
    </div>
  )
}

function Explain({
  data,
  demo,
  onSolved,
  onAsk,
  onEasier,
  onNewProblem,
}: {
  data: TutorData
  demo: boolean
  onSolved: (topic: string, hints: number) => void
  onAsk: (request: string) => void
  onEasier: () => void
  onNewProblem: (topic: string) => void
}) {
  const [shown, setShown] = useState(0) // steps fully revealed
  const [hinted, setHinted] = useState(false)
  const [hints, setHints] = useState(0)
  const [done, setDone] = useState(false)
  const n = data.steps.length
  const all = shown >= n
  return (
    <div className="flex flex-col gap-3">
      {demo && <DemoTag />}
      <div className="rounded-2xl bg-paper px-3 py-2">
        <p className="label-mini">Is this your problem?</p>
        <MathTex tex={data.restated_latex} display />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {TUTOR_CHIPS.map((c) => (
          <button key={c} className="chip !px-2.5 !py-1 !text-[12px]" onClick={() => onAsk(c)}>
            {c}
          </button>
        ))}
      </div>
      {data.steps.slice(0, shown).map((s, i) => (
        <div key={i} className="animate-riseIn rounded-2xl border border-bamboo/30 bg-bamboo-mist/40 p-3">
          <p className="text-[14.5px] font-bold">
            <span className="mr-1.5 inline-grid h-[22px] w-[22px] place-items-center rounded-full bg-bamboo text-[11px] font-black text-white">{i + 1}</span>
            <TextWithMath text={s.text} />
          </p>
          {s.latex && <MathTex tex={s.latex} display />}
        </div>
      ))}
      {!all && hinted && (
        <div className="animate-riseIn rounded-2xl border border-amber/50 bg-amber-mist/70 p-3 text-[14px] font-bold">
          💡 Hint: {hintFor(data.steps[shown].text)}
        </div>
      )}
      {!all ? (
        <div className="flex flex-wrap gap-2">
          {!hinted && (
            <button
              className="btn-ghost !py-2 !text-[13px]"
              onClick={() => {
                setHinted(true)
                setHints((h) => h + 1)
              }}
            >
              💡 Hint first
            </button>
          )}
          <button
            className="btn-primary !py-2 !text-[13px]"
            onClick={() => {
              setShown((v) => v + 1)
              setHinted(false)
            }}
          >
            {shown === 0 ? 'Show step 1 →' : 'Next step →'}
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-bamboo/50 bg-bamboo-mist p-3">
            <MathTex tex={data.final_answer_latex} display />
            <p className="mt-1 text-[13.5px] font-extrabold text-bamboo-dark">🔑 {data.key_idea}</p>
          </div>
          {!done ? (
            <button
              className="btn-primary !py-2 !text-[13px]"
              onClick={() => {
                setDone(true)
                onSolved(data.topic, hints)
              }}
            >
              🎋 I got it!
            </button>
          ) : (
            <p className="text-[14px] font-extrabold text-bamboo-dark">🎋 +1 bamboo, your panda is munching!</p>
          )}
        </>
      )}
      <div className="flex flex-wrap gap-2 border-t border-panda-gray/40 pt-2.5">
        <button className="btn-soft !py-2 !text-[13px]" onClick={onEasier}>
          🤔 This is tricky — explain it easier
        </button>
        <button className="btn-ghost !py-2 !text-[13px]" onClick={() => onNewProblem(data.topic)}>
          🔄 Change problem
        </button>
      </div>
      <p className="text-center text-[11.5px] font-bold text-inkSoft/80">pandaStudy teaches, it doesn't do your homework 🐼</p>
    </div>
  )
}

// A gentle nudge built from the next step: its first clause, no math.
function hintFor(step: string) {
  const first = step.split(/[,:;—]| because | so /)[0].trim()
  return first.length > 12 ? first.replace(/[.]$/, '') + '…' : 'Think about what the next move should be before you look.'
}

function Coach({
  text,
  data,
  demo,
  request,
  onCoachRequest,
  onImproveAgain,
  onInsert,
  onReplace,
  onDone,
}: {
  text: string
  data: EssayData
  demo: boolean
  request: string
  onCoachRequest: (request: string) => void
  onImproveAgain: (rewrite: string) => void
  onInsert: (t: string) => void
  onReplace: (t: string) => void
  onDone: () => void
}) {
  const [own, setOwn] = useState('')
  return (
    <div className="flex flex-col gap-3">
      {demo && <DemoTag />}
      <p className="label-mini">You wrote</p>
      <p className="rounded-xl bg-paper px-3 py-2 text-[14px] font-bold">{text}</p>
      <div>
        <p className="label-mini">Ask for a different pass</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {ESSAY_REQUESTS.map((r) => (
            <button key={r} className={`chip !px-2.5 !py-1 !text-[12px] ${request === r ? '!border-bamboo !bg-bamboo-mist' : ''}`} onClick={() => onCoachRequest(r)}>
              {r}
            </button>
          ))}
        </div>
        <div className="mt-1.5 flex gap-1.5">
          <input
            className="min-w-0 flex-1 rounded-xl border border-panda-gray/60 bg-paper px-2.5 py-1.5 text-[13px] font-bold outline-none focus:border-bamboo"
            placeholder="Or type your own request…"
            value={own}
            onChange={(e) => setOwn(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && own.trim()) {
                onCoachRequest(own.trim())
                setOwn('')
              }
            }}
          />
          <button
            className="btn-soft !px-3 !py-1.5 !text-[12.5px]"
            disabled={!own.trim()}
            onClick={() => {
              onCoachRequest(own.trim())
              setOwn('')
            }}
          >
            Ask
          </button>
        </div>
      </div>
      {data.suggestions.map((s, i) => (
        <div key={i} className="rounded-2xl border border-sky/40 bg-sky-mist/50 p-3">
          <p className="text-[15px] font-bold leading-relaxed">{s.rewrite}</p>
          <p className="mt-1.5 text-[12.5px] font-bold text-inkSoft">💡 {s.why}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className="btn-soft !py-2 !text-[13px]" onClick={() => onReplace(s.rewrite)}>
              ♻️ Replace on page
            </button>
            <button className="btn-ghost !py-2 !text-[13px]" onClick={() => onInsert(s.rewrite)}>
              ⤵ Put under my writing
            </button>
            <CopyBtn text={s.rewrite} />
            <button className="btn-ghost !py-2 !text-[13px]" onClick={() => onImproveAgain(s.rewrite)}>
              ↻ Improve again
            </button>
          </div>
        </div>
      ))}
      <button className="btn-primary !py-2 !text-[13px]" onClick={onDone}>
        ✅ Done
      </button>
    </div>
  )
}

function Check({ data, demo, onMistake, onSolved }: { data: CheckData; demo: boolean; onMistake: (t: string) => void; onSolved: (t: string, h: number) => void }) {
  const [showFix, setShowFix] = useState(false)
  const logged = useRef(false)
  useEffect(() => {
    if (logged.current) return
    logged.current = true
    if (data.correct) onSolved(data.topic, 0)
    else onMistake(data.topic)
  }, [data, onMistake, onSolved])
  return (
    <div className="flex flex-col gap-3">
      {demo && <DemoTag />}
      {data.praise && <p className="rounded-2xl bg-bamboo-mist/70 p-3 text-[14px] font-bold text-bamboo-dark">👍 {data.praise}</p>}
      {data.correct ? (
        <p className="text-[16px] font-extrabold text-bamboo-dark">All correct! 🎉</p>
      ) : (
        <>
          <div className="rounded-2xl border border-berry/40 bg-berry-mist/60 p-3">
            <p className="label-mini !text-[#a03a5c]">first mistake</p>
            <p className="mt-1 font-mono text-[14px] font-bold">{data.mistake_step}</p>
            <p className="mt-2 text-[14px] font-bold">{data.what_went_wrong}</p>
          </div>
          <p className="rounded-2xl border border-amber/50 bg-amber-mist/70 p-3 text-[14px] font-bold">💡 {data.hint}</p>
          {!showFix ? (
            <button className="btn-primary !py-2 !text-[13px]" onClick={() => setShowFix(true)}>
              Show the fix
            </button>
          ) : (
            <div className="animate-riseIn rounded-2xl border border-bamboo/50 bg-bamboo-mist p-3">
              <MathTex tex={data.corrected_latex} display />
              {data.final_answer_latex && <MathTex tex={data.final_answer_latex} display />}
            </div>
          )}
        </>
      )}
    </div>
  )
}