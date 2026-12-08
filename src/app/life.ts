export const MIN = 60_000
export const FOCUS_BLOCK = 25 * MIN
export const STREAK_MIN = 15 * MIN

export type TopicStat = { solved: number; hints: number; mistakes: number }
export type Session = {
  id: string
  day: string
  end: number
  ms: number
  problems: number
  topics: Record<string, TopicStat>
}
export type Life = {
  sessions: Session[]
  review?: Record<string, { due: number; level: number }>
  freezes?: string[]
  spent?: number
}
export type DayTotal = { day: string; ms: number; problems: number; bamboo: number }
export type Mood = 'happy' | 'hungry' | 'sleepy'

const KEY = 'pandastudy_life_v1'

// Inside the extension's bundled site, share the panda's chrome.storage data
// instead of a separate localStorage silo.
const extStorage: any =
  typeof location !== 'undefined' && location.protocol === 'chrome-extension:' ? (globalThis as any).chrome?.storage?.local : null
let extLife: Life | null = null

export async function initLife(): Promise<void> {
  if (!extStorage) return
  const s = await extStorage.get({ ps_life: null })
  if (s.ps_life && Array.isArray(s.ps_life.sessions)) extLife = s.ps_life
}

export function dayKey(d: Date | number): string {
  const dt = typeof d === 'number' ? new Date(d) : d
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

export function loadLife(): Life {
  if (extStorage) return extLife || { sessions: [] }
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed.sessions)) return parsed
    }
  } catch {
    /* corrupted storage starts fresh */
  }
  return { sessions: [] }
}

export function saveLife(life: Life) {
  if (extStorage) {
    extLife = { ...(extLife || {}), ...life }
    extStorage.set({ ps_life: extLife })
    return
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(life))
  } catch {
    /* private mode: keep going in memory */
  }
}

export function dayTotals(life: Life): Map<string, DayTotal> {
  const map = new Map<string, DayTotal>()
  for (const s of life.sessions) {
    const t = map.get(s.day) || { day: s.day, ms: 0, problems: 0, bamboo: 0 }
    t.ms += s.ms
    t.problems += s.problems
    map.set(s.day, t)
  }
  for (const t of map.values()) t.bamboo = Math.floor(t.ms / FOCUS_BLOCK) + t.problems
  return map
}

export function todayTotal(life: Life, liveMs = 0, liveProblems = 0): DayTotal {
  const key = dayKey(Date.now())
  const saved = dayTotals(life).get(key)
  const ms = (saved?.ms || 0) + liveMs
  const problems = (saved?.problems || 0) + liveProblems
  return { day: key, ms, problems, bamboo: Math.floor(ms / FOCUS_BLOCK) + problems }
}

export function totalBamboo(life: Life, liveMs = 0, liveProblems = 0): number {
  const key = dayKey(Date.now())
  let sum = 0
  for (const t of dayTotals(life).values()) if (t.day !== key) sum += t.bamboo
  return Math.max(0, sum + todayTotal(life, liveMs, liveProblems).bamboo - (life.spent || 0))
}

export function topicTrouble(life: Life): { topic: string; trouble: number; solved: number }[] {
  const map = new Map<string, { trouble: number; solved: number }>()
  for (const s of life.sessions) {
    for (const [topic, st] of Object.entries(s.topics || {})) {
      const t = map.get(topic) || { trouble: 0, solved: 0 }
      t.trouble += (st.hints || 0) + (st.mistakes || 0)
      t.solved += st.solved || 0
      map.set(topic, t)
    }
  }
  return [...map.entries()]
    .map(([topic, v]) => ({ topic, ...v }))
    .sort((a, b) => b.trouble - a.trouble || b.solved - a.solved)
}

export function practiceNext(life: Life): string | null {
  return topicTrouble(life)[0]?.topic ?? null
}

export function streak(life: Life, liveMs = 0): number {
  const totals = dayTotals(life)
  const todayKey = dayKey(Date.now())
  const qualifies = (key: string) => {
    const ms = (totals.get(key)?.ms || 0) + (key === todayKey ? liveMs : 0)
    return ms >= STREAK_MIN || (life.freezes || []).includes(key)
  }
  const cur = new Date()
  if (!qualifies(dayKey(cur))) cur.setDate(cur.getDate() - 1)
  let n = 0
  while (qualifies(dayKey(cur))) {
    n++
    cur.setDate(cur.getDate() - 1)
  }
  return n
}

export function daysSinceStudy(life: Life): number | null {
  const days = [...dayTotals(life).values()].filter((t) => t.ms > 0).map((t) => t.day).sort()
  if (!days.length) return null
  const last = new Date(days[days.length - 1] + 'T12:00:00')
  const now = new Date()
  now.setHours(12, 0, 0, 0)
  return Math.round((now.getTime() - last.getTime()) / 86_400_000)
}

export function mood(life: Life, studying: boolean): Mood {
  if (studying) return 'happy'
  const d = daysSinceStudy(life)
  if (d === null || d === 1) return 'hungry'
  if (d <= 0) return 'happy'
  return 'sleepy'
}

export function health(life: Life, liveMs = 0): number {
  const d = daysSinceStudy(life)
  const todayMin = todayTotal(life, liveMs).ms / MIN
  const h = 62 + Math.min(24, todayMin * 0.48) + Math.min(14, streak(life, liveMs) * 2) - (d === null ? 10 : Math.min(40, d * 14))
  return Math.max(0, Math.min(100, Math.round(h)))
}

export function healthLabel(h: number): string {
  return h >= 80 ? 'Thriving' : h >= 55 ? 'Good' : h >= 30 ? 'Peckish' : 'Needs care'
}

export function logSession(life: Life, ms: number, problems: number, topics: Record<string, TopicStat>): Life {
  if (ms <= 0 && problems <= 0) return life
  const end = Date.now()
  const session: Session = {
    id: Math.random().toString(36).slice(2),
    day: dayKey(end),
    end,
    ms,
    problems,
    topics,
  }
  return { ...life, sessions: [...life.sessions, session].slice(-400) }
}

// Spaced review, shared with the extension: solve → next gap (1/3/7/14 days),
// hint → tomorrow at level 0, mistake → due right now.
export const REVIEW_GAP = [1, 3, 7, 14]
const DAY = 86_400_000

export function scheduleReview(life: Life, topic: string, kind: 'solved' | 'hint' | 'mistake'): Life {
  const review = { ...(life.review || {}) }
  const cur = review[topic] || { due: 0, level: 0 }
  if (kind === 'solved') {
    const level = Math.min(4, cur.level + 1)
    review[topic] = { level, due: Date.now() + REVIEW_GAP[level - 1] * DAY }
  } else if (kind === 'hint') {
    review[topic] = { level: 0, due: Date.now() + DAY }
  } else {
    review[topic] = { level: 0, due: Date.now() }
  }
  return { ...life, review }
}

export function reviewDue(life: Life): { topic: string; due: number; level: number }[] {
  return Object.entries(life.review || {})
    .filter(([, v]) => v.due <= Date.now())
    .map(([topic, v]) => ({ topic, ...v }))
    .sort((a, b) => a.due - b.due)
}

export function last7(life: Life, liveMs = 0): { day: string; label: string; ms: number; isToday: boolean }[] {
  const totals = dayTotals(life)
  const out: { day: string; label: string; ms: number; isToday: boolean }[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = dayKey(d)
    out.push({
      day: key,
      label: d.toLocaleDateString(undefined, { weekday: 'short' }),
      ms: (totals.get(key)?.ms || 0) + (i === 0 ? liveMs : 0),
      isToday: i === 0,
    })
  }
  return out
}

const SEED_TOPICS = [
  'integration by parts',
  'related rates',
  'u-substitution',
  'limits & continuity',
  'chain rule',
  'optimization',
  'thesis statements',
]

export function seedHistory(): Life {
  let seed = 20261204
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
  const sessions: Session[] = []
  for (let i = 13; i >= 0; i--) {
    if (i === 9) continue
    const day = new Date()
    day.setDate(day.getDate() - i)
    day.setHours(16, 0, 0, 0)
    const count = i === 0 ? 1 : rand() < 0.35 ? 2 : 1
    for (let c = 0; c < count; c++) {
      const ms = Math.round((15 + rand() * 65) * MIN)
      const problems = 1 + Math.floor(rand() * 4)
      const topics: Record<string, TopicStat> = {}
      for (let p = 0; p < problems; p++) {
        const topic = SEED_TOPICS[Math.floor(rand() * SEED_TOPICS.length)]
        const t = topics[topic] || (topics[topic] = { solved: 0, hints: 0, mistakes: 0 })
        const roll = rand()
        if (roll < 0.62) t.solved++
        else if (roll < 0.85) {
          t.hints++
          t.solved++
        } else t.mistakes++
        if (topic === 'related rates' && rand() < 0.55) t.hints++
      }
      sessions.push({
        id: `seed-${i}-${c}`,
        day: dayKey(day),
        end: day.getTime() + c * 3 * 3_600_000 + ms,
        ms,
        problems,
        topics,
      })
    }
  }
  return { sessions }
}

export function skipDay(life: Life): Life {
  return {
    ...life,
    sessions: life.sessions.map((s) => {
      const end = s.end - 86_400_000
      return { ...s, end, day: dayKey(end) }
    }),
  }
}

export function freezeOffer(life: Life, liveMs = 0): string | null {
  const y = dayKey(Date.now() - 86_400_000)
  const missed = (dayTotals(life).get(y)?.ms || 0) < STREAK_MIN
  return missed && !(life.freezes || []).includes(y) && streak(life, liveMs) > 0 && totalBamboo(life, liveMs) >= 5 ? y : null
}

export function applyFreeze(life: Life, day: string): Life {
  return { ...life, freezes: [...(life.freezes || []), day], spent: (life.spent || 0) + 5 }
}

export function fmtDuration(ms: number): string {
  const m = Math.round(ms / MIN)
  const h = Math.floor(m / 60)
  return h ? `${h}h ${m % 60}m` : `${m}m`
}

export function fmtClock(ms: number): string {
  const t = Math.floor(ms / 1000)
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}