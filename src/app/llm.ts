export type TutorStep = { text: string; latex: string }
export type TutorData = {
  restated_latex: string
  steps: TutorStep[]
  final_answer_latex: string
  key_idea: string
  topic: string
}
export type EssayData = { suggestions: { rewrite: string; why: string }[] }
export type Cfg = { demo: boolean; apiKey: string; model: string; baseUrl: string }

export const DEFAULT_CFG: Cfg = { demo: true, apiKey: '', model: 'gpt-4o-mini', baseUrl: 'https://api.openai.com/v1' }
const CFG_KEY = 'pandastudy_app_cfg'

const extStorage: any =
  typeof location !== 'undefined' && location.protocol === 'chrome-extension:' ? (globalThis as any).chrome?.storage?.local : null
let extCfg: Cfg | null = null

export async function initCfg(): Promise<void> {
  if (!extStorage) return
  const s = await extStorage.get({ demo: true, apiKey: '', model: DEFAULT_CFG.model, baseUrl: DEFAULT_CFG.baseUrl })
  extCfg = {
    demo: s.demo !== false,
    apiKey: String(s.apiKey || ''),
    model: String(s.model || DEFAULT_CFG.model),
    baseUrl: String(s.baseUrl || DEFAULT_CFG.baseUrl),
  }
}

export function loadCfg(): Cfg {
  if (extStorage) return extCfg || { ...DEFAULT_CFG }
  try {
    const raw = localStorage.getItem(CFG_KEY)
    if (raw) return { ...DEFAULT_CFG, ...JSON.parse(raw) }
  } catch {
    /* fall through to defaults */
  }
  return { ...DEFAULT_CFG }
}
export function saveCfg(cfg: Cfg) {
  if (extStorage) {
    extCfg = cfg
    extStorage.set({ demo: cfg.demo, apiKey: cfg.apiKey, model: cfg.model, baseUrl: cfg.baseUrl })
    return
  }
  try {
    localStorage.setItem(CFG_KEY, JSON.stringify(cfg))
  } catch {
    /* ignore */
  }
}

export const DEMO_TUTORS: { match: RegExp; sample: string; data: TutorData }[] = [
  {
    match: /ladder|slides|related|balloon|shadow/i,
    sample: 'A 10 ft ladder leans against a wall. Its bottom slides away at 1 ft/s. How fast is the top sliding down when the bottom is 6 ft from the wall?',
    data: {
      restated_latex: 'x^2 + y^2 = 100, \\quad \\frac{dx}{dt} = 1, \\quad x = 6 \\;\\Rightarrow\\; \\frac{dy}{dt} = ?',
      steps: [
        { text: 'Name the changing quantities: x is the distance from the wall, y the height on it. The ladder length never changes.', latex: 'x^2 + y^2 = 10^2' },
        { text: 'Differentiate both sides with respect to time — every variable is a function of t, so the chain rule brings in dx/dt and dy/dt.', latex: '2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0' },
        { text: 'Find y at this instant from the original equation, not from the derivative.', latex: 'y = \\sqrt{100 - 36} = 8' },
        { text: 'Plug in what you know and solve for the rate you want.', latex: '2(6)(1) + 2(8)\\frac{dy}{dt} = 0' },
        { text: 'The negative sign is the story: the top is moving down.', latex: '\\frac{dy}{dt} = -\\frac{12}{16} = -0.75 \\text{ ft/s}' },
      ],
      final_answer_latex: '\\boxed{\\,\\frac{dy}{dt} = -0.75 \\text{ ft/s}\\,}',
      key_idea: 'Relate the quantities with a static equation first, then differentiate with respect to time.',
      topic: 'related rates',
    },
  },
  {
    match: /lim|sin\s*3x|continuity/i,
    sample: 'Evaluate lim x→0 sin(3x)/x.',
    data: {
      restated_latex: '\\lim_{x \\to 0} \\frac{\\sin 3x}{x}',
      steps: [
        { text: 'Recall the one limit this whole family rests on: sin(u)/u → 1 as u → 0.', latex: '\\lim_{u \\to 0} \\frac{\\sin u}{u} = 1' },
        { text: 'The angle inside sine is 3x, so you need 3x underneath too. Multiply by 3/3 — that is just 1.', latex: '\\frac{\\sin 3x}{x} = 3 \\cdot \\frac{\\sin 3x}{3x}' },
        { text: 'Now u = 3x → 0, so the fraction tends to 1 and the 3 stays out front.', latex: '3 \\cdot 1 = 3' },
      ],
      final_answer_latex: '\\boxed{\\,3\\,}',
      key_idea: 'Match the denominator to the angle inside sine, then borrow the standard limit.',
      topic: 'limits & continuity',
    },
  },
  {
    match: /derivative|d\/dx|chain|sin\(x/i,
    sample: 'Differentiate y = sin(x²).',
    data: {
      restated_latex: '\\frac{d}{dx}\\,\\sin(x^2)',
      steps: [
        { text: 'Spot the layers: sine is the outside function, x² is the inside. That nesting means chain rule.', latex: 'y = \\sin(u), \\quad u = x^2' },
        { text: 'Differentiate the outside, leaving the inside untouched.', latex: '\\frac{dy}{du} = \\cos(u) = \\cos(x^2)' },
        { text: 'Multiply by the derivative of the inside — the factor everyone forgets.', latex: '\\frac{du}{dx} = 2x' },
        { text: 'Chain them together.', latex: '\\frac{dy}{dx} = \\cos(x^2)\\cdot 2x' },
      ],
      final_answer_latex: '\\boxed{\\,2x\\cos(x^2)\\,}',
      key_idea: 'Outside derivative times inside derivative — peel the layers one at a time.',
      topic: 'chain rule',
    },
  },
  {
    match: /.*/,
    sample: 'Evaluate ∫ x·eˣ dx.',
    data: {
      restated_latex: '\\int x\\,e^{x}\\,dx',
      steps: [
        { text: 'Look at the shape: a polynomial multiplied by an exponential. That pairing is the textbook signal for integration by parts.', latex: '\\int u\\,dv = uv - \\int v\\,du' },
        { text: 'Choose u = x, because differentiating x collapses it to 1. Whatever is left over becomes dv.', latex: 'u = x, \\qquad dv = e^{x}\\,dx' },
        { text: 'Build the other two pieces: differentiate u, integrate dv. The exponential integrates to itself.', latex: 'du = dx, \\qquad v = e^{x}' },
        { text: 'Substitute all four pieces into the formula. The new integral is easier — that is how you know u was right.', latex: '\\int x\\,e^{x}\\,dx = x\\,e^{x} - \\int e^{x}\\,dx' },
        { text: 'Finish the easy integral, remember + C, and factor to tidy the answer.', latex: '= x\\,e^{x} - e^{x} + C = e^{x}(x-1) + C' },
      ],
      final_answer_latex: '\\boxed{\\,e^{x}(x-1) + C\\,}',
      key_idea: 'Pick u so it gets simpler when you differentiate — LIATE puts Algebraic before Exponential.',
      topic: 'integration by parts',
    },
  },
]

export function pickDemoTutor(input: string): TutorData {
  const hit = DEMO_TUTORS.find((d) => d.match.test(input))
  return (hit || DEMO_TUTORS[DEMO_TUTORS.length - 1]).data
}

export function demoEssay(selection: string): EssayData {
  const clean = String(selection || '').replace(/\s+/g, ' ').trim()
  const m = clean.match(/^.*?[.!?](?=\s|$)/)
  let lead = (m ? m[0] : clean).trim()
  if (lead.length > 220) lead = lead.slice(0, 217).trimEnd() + '…'
  if (!lead) lead = 'Your opening sentence goes here.'
  const lower = lead.charAt(0).toLowerCase() + lead.slice(1)
  return {
    suggestions: [
      { rewrite: lead + ' That distinction matters: it is the difference between reporting what happens and explaining why it happens.', why: 'Adds the “so what” — your claim now carries a consequence instead of stopping at description.' },
      { rewrite: 'In other words, ' + lower.replace(/[.!?]$/, '') + ' — a small shift that lets the point land in half the words.', why: 'Restates the claim in plainer language so the reader gets your point on the first pass.' },
      { rewrite: lead + ' Without that move, the paragraph would only summarise events rather than argue a position.', why: 'Frames the sentence as a claim with a counterfactual, which is what analytical writing rewards.' },
    ],
  }
}

const TUTOR_SYSTEM = `You are Panda, a warm and patient study buddy for students. You TEACH — you never just hand over an answer.
Reply with ONLY strict JSON (no markdown fences) in exactly this shape:
{"restated_latex":"...","steps":[{"text":"...","latex":"..."}],"final_answer_latex":"...","key_idea":"...","topic":"..."}
Rules: restated_latex is the problem as LaTeX without $ signs. steps: 3-6 items, each "text" ONE friendly sentence (max 30 words) saying what to do and why, each "latex" the math for that step (empty string if none). final_answer_latex wrapped in \\boxed{...}. key_idea: one sentence naming the transferable idea. topic: a short 2-4 word label for the skill being practiced (e.g. "integration by parts", "related rates"). If the input is unreadable, still return valid JSON asking for a clearer problem.`

const ESSAY_SYSTEM = `You are Panda, a writing coach for students. You improve the student's OWN ideas and voice — never write the essay for them.
Reply with ONLY strict JSON (no markdown fences) in exactly this shape:
{"suggestions":[{"rewrite":"...","why":"..."}]}
Rules: 2-3 suggestions, each a rewrite of the highlighted text only. Keep the student's meaning and vocabulary; invent no facts or quotes. "why" is ONE short sentence (max 22 words) naming the writing move. Vary the strategies. Address the student's request.`

function extractJson(raw: string): any {
  let text = String(raw).trim()
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) text = fence[1].trim()
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end === -1) throw new Error('no JSON object in response')
  return JSON.parse(text.slice(start, end + 1))
}

async function chat(cfg: Cfg, messages: any[], jsonMode: boolean): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 60000)
  try {
    const body: any = { model: cfg.model, messages, temperature: 0.4, max_tokens: 1600 }
    if (jsonMode) body.response_format = { type: 'json_object' }
    const res = await fetch(cfg.baseUrl.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.apiKey },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!res.ok) throw new Error('LLM ' + res.status + ': ' + (await res.text()).slice(0, 200))
    const data = await res.json()
    const content = data?.choices?.[0]?.message?.content
    if (!content) throw new Error('empty LLM response')
    return content
  } finally {
    clearTimeout(timer)
  }
}

async function withRetry<T>(cfg: Cfg, messages: any[], parse: (raw: string) => T): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return parse(await chat(cfg, messages, attempt === 0))
    } catch (err) {
      lastError = err
      messages = messages.concat([{ role: 'user', content: 'Your last reply was not valid JSON for the required schema. Reply again with ONLY the JSON object.' }])
    }
  }
  throw lastError
}

function parseTutor(raw: string): TutorData {
  const obj = extractJson(raw)
  const steps = (Array.isArray(obj.steps) ? obj.steps : [])
    .map((s: any) => ({ text: String(s?.text || ''), latex: String(s?.latex || '') }))
    .filter((s: TutorStep) => s.text || s.latex)
  if (!obj.restated_latex || !steps.length) throw new Error('tutor JSON missing fields')
  return {
    restated_latex: String(obj.restated_latex),
    steps,
    final_answer_latex: String(obj.final_answer_latex || ''),
    key_idea: String(obj.key_idea || ''),
    topic: String(obj.topic || 'mixed practice').slice(0, 40),
  }
}

function parseEssay(raw: string): EssayData {
  const obj = extractJson(raw)
  const suggestions = (Array.isArray(obj.suggestions) ? obj.suggestions : [])
    .map((s: any) => ({ rewrite: String(s?.rewrite || ''), why: String(s?.why || '') }))
    .filter((s: { rewrite: string }) => s.rewrite)
    .slice(0, 3)
  if (!suggestions.length) throw new Error('essay JSON missing suggestions')
  return { suggestions }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function askTutor(cfg: Cfg, input: { text: string; image?: string | null }): Promise<{ data: TutorData; demo: boolean }> {
  if (cfg.demo || !cfg.apiKey) {
    await wait(650)
    return { data: pickDemoTutor(input.text), demo: true }
  }
  const content: any[] = [{ type: 'text', text: 'Here is the problem I am stuck on. Restate it, then teach me one step at a time.\n\n' + input.text }]
  if (input.image) content.push({ type: 'image_url', image_url: { url: input.image, detail: 'high' } })
  const data = await withRetry(cfg, [{ role: 'system', content: TUTOR_SYSTEM }, { role: 'user', content }], parseTutor)
  return { data, demo: false }
}

export async function askEssay(cfg: Cfg, input: { selection: string; context: string; request: string }): Promise<{ data: EssayData; demo: boolean }> {
  if (cfg.demo || !cfg.apiKey) {
    await wait(650)
    return { data: demoEssay(input.selection), demo: true }
  }
  const messages = [
    { role: 'system', content: ESSAY_SYSTEM },
    { role: 'user', content: 'HIGHLIGHTED TEXT:\n"""\n' + input.selection + '\n"""\n\nSURROUNDING PARAGRAPH (context only):\n"""\n' + input.context + '\n"""\n\nWHAT I WANT HELP WITH: ' + input.request },
  ]
  const data = await withRetry(cfg, messages, parseEssay)
  return { data, demo: false }
}