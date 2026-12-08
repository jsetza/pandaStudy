// pandaStudy AI server (Cloudflare Worker).
//
// Holds the OpenAI key so it never ships in the website, the iPad app or the extension.
// Only people with a judge pass can use it, and every request counts against two limits:
//   - PER_DEVICE_DAILY answers per device per day
//   - DAILY_BUDGET_USD of OpenAI spend per day for everyone together
// When either runs out the server says so and the apps tell the user; nothing else is spent.
//
// It speaks the OpenAI chat-completions format, so the apps only change where they send the
// request and what goes in the Authorization header (the pass instead of a key).
//
// Secrets (set with `npx wrangler secret put NAME`, never committed):
//   OPENAI_API_KEY  your OpenAI key
//   PASSES          comma-separated judge passes, e.g. "BAMBOO-7K2Q,BAMBOO-M4XD"

const MAX_BODY = 6 * 1024 * 1024 // handwriting crops are sent as data URLs
const MAX_MESSAGES = 8
const MAX_IMAGES = 2
const MAX_TEXT = 24000
const MAX_TOKENS = 1600

export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    const c = cors(req, env)
    if (req.method === 'OPTIONS') return new Response(null, { status: c.ok ? 204 : 403, headers: c.headers })
    if (!c.ok) return fail(c.headers, 403, 'origin', 'This app is not allowed to use the pandaStudy AI server.')

    if (url.pathname === '/' || url.pathname === '/health') return json(c.headers, 200, { ok: true, service: 'pandaStudy AI' })
    if (url.pathname === '/v1/usage' && req.method === 'GET') return usage(req, env, c.headers)
    if (url.pathname === '/v1/chat/completions' && req.method === 'POST') return complete(req, env, c.headers)
    return fail(c.headers, 404, 'not_found', 'Not found.')
  },
}

async function complete(req, env, h) {
  const who = await identify(req, env, h)
  if (who instanceof Response) return who

  const len = Number(req.headers.get('Content-Length') || 0)
  if (len > MAX_BODY) return fail(h, 413, 'too_large', 'That picture is too big for Panda. Try circling a smaller area.')
  const raw = await req.text()
  if (raw.length > MAX_BODY) return fail(h, 413, 'too_large', 'That picture is too big for Panda. Try circling a smaller area.')
  let body
  try {
    body = JSON.parse(raw)
  } catch {
    return fail(h, 400, 'bad_request', 'Panda could not read that request.')
  }
  const messages = cleanMessages(body.messages)
  if (!messages) return fail(h, 400, 'bad_request', 'Panda could not read that request.')

  // limits
  const day = today()
  const devKey = `n:${day}:${who.device}`
  const spentKey = `s:${day}`
  const perDevice = Number(env.PER_DEVICE_DAILY || 20)
  const budget = micros(env.DAILY_BUDGET_USD || '0.50')
  const [usedRaw, spentRaw] = await Promise.all([env.LIMITS.get(devKey), env.LIMITS.get(spentKey)])
  const used = Number(usedRaw || 0)
  if (Number(spentRaw || 0) >= budget) {
    return fail(h, 503, 'daily_budget', "Panda's AI is resting for today: today's shared budget is used up. Switch on Demo mode, or try again tomorrow.")
  }
  if (used >= perDevice) {
    return fail(h, 429, 'device_limit', `You've used today's ${perDevice} AI answers on this device. Switch on Demo mode, or come back tomorrow.`)
  }
  await env.LIMITS.put(devKey, String(used + 1), { expirationTtl: 3 * 86400 })

  const upstreamBody = {
    model: env.MODEL || 'gpt-4o-mini',
    messages,
    temperature: clamp(Number(body.temperature ?? 0.4), 0, 1),
    max_tokens: clamp(Math.round(Number(body.max_tokens) || MAX_TOKENS), 1, MAX_TOKENS),
  }
  if (body.response_format && body.response_format.type === 'json_object') upstreamBody.response_format = { type: 'json_object' }

  let res
  try {
    res = await fetch((env.UPSTREAM || 'https://api.openai.com/v1').replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.OPENAI_API_KEY },
      body: JSON.stringify(upstreamBody),
      signal: AbortSignal.timeout(55000),
    })
  } catch {
    await env.LIMITS.put(devKey, String(used), { expirationTtl: 3 * 86400 }) // a failed call doesn't count
    return fail(h, 504, 'upstream_timeout', 'Panda took too long to think. Try again.')
  }
  if (!res.ok) {
    await env.LIMITS.put(devKey, String(used), { expirationTtl: 3 * 86400 })
    const busy = res.status === 429
    console.log('upstream error', res.status, (await res.text()).slice(0, 300))
    return fail(h, busy ? 503 : 502, busy ? 'upstream_busy' : 'upstream_error', busy ? 'The AI service is busy right now. Try again in a minute.' : 'The AI service had a problem. Try again.')
  }
  const data = await res.json()

  // record what it cost
  const u = data.usage || {}
  const cost = Math.ceil(
    (Number(u.prompt_tokens || 0) * Number(env.INPUT_USD_PER_M || 0.15) + Number(u.completion_tokens || 0) * Number(env.OUTPUT_USD_PER_M || 0.6)),
  ) // dollars per million tokens × tokens = micro-dollars
  const spentNow = Number((await env.LIMITS.get(spentKey)) || 0) + cost
  await env.LIMITS.put(spentKey, String(spentNow), { expirationTtl: 3 * 86400 })

  return json({ ...h, 'X-Panda-Remaining': String(Math.max(0, perDevice - used - 1)) }, 200, {
    choices: data.choices,
    usage: { prompt_tokens: u.prompt_tokens, completion_tokens: u.completion_tokens },
  })
}

async function usage(req, env, h) {
  const who = await identify(req, env, h)
  if (who instanceof Response) return who
  const day = today()
  const perDevice = Number(env.PER_DEVICE_DAILY || 20)
  const [usedRaw, spentRaw] = await Promise.all([env.LIMITS.get(`n:${day}:${who.device}`), env.LIMITS.get(`s:${day}`)])
  return json(h, 200, {
    remaining: Math.max(0, perDevice - Number(usedRaw || 0)),
    per_device_daily: perDevice,
    budget_left: Number(spentRaw || 0) < micros(env.DAILY_BUDGET_USD || '0.50'),
  })
}

// The pass goes in "Authorization: Bearer <pass>", the device id in "X-Panda-Device".
async function identify(req, env, h) {
  const pass = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim()
  const passes = String(env.PASSES || '').split(',').map((s) => s.trim()).filter(Boolean)
  if (!pass || !(await anyEqual(pass, passes))) {
    return fail(h, 401, 'bad_pass', "That judge pass isn't valid. Check the code in Panda AI settings, or switch on Demo mode.")
  }
  const device = req.headers.get('X-Panda-Device') || ''
  if (!/^[A-Za-z0-9-]{8,64}$/.test(device)) return fail(h, 400, 'bad_device', 'Panda could not tell which device this is. Reload and try again.')
  return { pass, device }
}

// Accepts only what the apps send: text and image parts, a few messages, a bounded size.
function cleanMessages(list) {
  if (!Array.isArray(list) || !list.length || list.length > MAX_MESSAGES) return null
  let text = 0, images = 0
  const out = []
  for (const m of list) {
    if (!m || !['system', 'user', 'assistant'].includes(m.role)) return null
    if (typeof m.content === 'string') {
      text += m.content.length
      out.push({ role: m.role, content: m.content })
      continue
    }
    if (!Array.isArray(m.content)) return null
    const parts = []
    for (const p of m.content) {
      if (p && p.type === 'text' && typeof p.text === 'string') {
        text += p.text.length
        parts.push({ type: 'text', text: p.text })
      } else if (p && p.type === 'image_url' && p.image_url && typeof p.image_url.url === 'string' && /^data:image\/(png|jpe?g|webp);base64,/.test(p.image_url.url)) {
        if (++images > MAX_IMAGES) return null
        parts.push({ type: 'image_url', image_url: { url: p.image_url.url, detail: p.image_url.detail === 'low' ? 'low' : 'high' } })
      } else return null
    }
    out.push({ role: m.role, content: parts })
  }
  return text > MAX_TEXT ? null : out
}

function cors(req, env) {
  const origin = req.headers.get('Origin') || ''
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)
  const ok = !origin || allowed.some((a) => (a.endsWith('*') ? origin.startsWith(a.slice(0, -1)) : origin === a))
  return {
    ok,
    headers: {
      'Access-Control-Allow-Origin': ok && origin ? origin : 'null',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Panda-Device',
      'Access-Control-Expose-Headers': 'X-Panda-Remaining',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    },
  }
}

async function anyEqual(value, list) {
  const enc = new TextEncoder()
  const a = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(value)))
  let hit = false
  for (const item of list) {
    const b = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(item)))
    if (crypto.subtle.timingSafeEqual(a, b)) hit = true
  }
  return hit
}

// Days roll over at midnight Pacific time.
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' })
const micros = (usd) => Math.round(Number(usd) * 1e6)
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : lo))
const json = (h, status, obj) => new Response(JSON.stringify(obj), { status, headers: { ...h, 'Content-Type': 'application/json' } })
const fail = (h, status, code, message) => json(h, status, { error: { code, message } })
