// pandaStudy service worker: captures the visible tab and talks to the LLM.
// The API key lives in chrome.storage.local and never reaches the page.
importScripts('demo.js');

const DEFAULTS = { demo: true, apiKey: '', model: 'gpt-4o-mini', baseUrl: 'https://api.openai.com/v1' };

async function settings() {
  const stored = await chrome.storage.local.get(DEFAULTS);
  return { ...DEFAULTS, ...stored };
}

const TUTOR_SYSTEM = `You are Panda, a warm and patient study buddy for students. You TEACH — you never just hand over an answer.
Look at the cropped screenshot and identify the single problem the student circled.
Reply with ONLY strict JSON (no markdown fences) in exactly this shape:
{"restated_latex":"...","topic":"...","steps":[{"text":"...","latex":"..."}],"final_answer_latex":"...","key_idea":"..."}
Rules: restated_latex is the problem as LaTeX without $ signs. topic is a 2-4 word label for the skill being practiced (e.g. "integration by parts", "related rates"). steps: 3-6 items, each "text" ONE friendly sentence (max 30 words) saying what to do and why, each "latex" the math for that step (empty string if none). final_answer_latex wrapped in \\boxed{...}. key_idea: one sentence naming the transferable idea. If a student question is given, aim the steps at it. If the crop is unreadable, still return valid JSON asking for a tighter circle.`;

const ESSAY_SYSTEM = `You are Panda, a writing coach for students. You improve the student's OWN ideas and voice — never write the essay for them.
Reply with ONLY strict JSON (no markdown fences) in exactly this shape:
{"suggestions":[{"rewrite":"...","why":"..."}]}
Rules: 2-3 suggestions, each a rewrite of the highlighted text only. Keep the student's meaning and vocabulary; invent no facts or quotes. "why" is ONE short sentence (max 22 words) naming the writing move. Vary the strategies. Address the student's request.`;

function extractJson(raw) {
  let text = String(raw).trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('no JSON object in response');
  return JSON.parse(text.slice(start, end + 1));
}

async function chat(cfg, messages, jsonMode) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const body = { model: cfg.model, messages, temperature: 0.4, max_tokens: 1600 };
    if (jsonMode) body.response_format = { type: 'json_object' };
    const res = await fetch(cfg.baseUrl.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.apiKey },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    if (!res.ok) throw new Error('LLM ' + res.status + ': ' + (await res.text()).slice(0, 200));
    const data = await res.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) throw new Error('empty LLM response');
    return content;
  } finally {
    clearTimeout(timer);
  }
}

async function withRetry(cfg, messages, parse) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return parse(await chat(cfg, messages, attempt === 0));
    } catch (err) {
      lastError = err;
      messages = messages.concat([{ role: 'user', content: 'Your last reply was not valid JSON for the required schema. Reply again with ONLY the JSON object.' }]);
    }
  }
  throw lastError;
}

function parseTutor(raw) {
  const obj = extractJson(raw);
  const steps = (Array.isArray(obj.steps) ? obj.steps : [])
    .map((s) => ({ text: String((s && s.text) || ''), latex: String((s && s.latex) || '') }))
    .filter((s) => s.text || s.latex);
  if (!obj.restated_latex || !steps.length) throw new Error('tutor JSON missing fields');
  return {
    restated_latex: String(obj.restated_latex),
    topic: String(obj.topic || 'this problem'),
    steps,
    final_answer_latex: String(obj.final_answer_latex || ''),
    key_idea: String(obj.key_idea || '')
  };
}

function parseEssay(raw) {
  const obj = extractJson(raw);
  const suggestions = (Array.isArray(obj.suggestions) ? obj.suggestions : [])
    .map((s) => ({ rewrite: String((s && s.rewrite) || ''), why: String((s && s.why) || '') }))
    .filter((s) => s.rewrite)
    .slice(0, 3);
  if (!suggestions.length) throw new Error('essay JSON missing suggestions');
  return { suggestions };
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg && msg.type === 'capture') {
      const windowId = sender.tab ? sender.tab.windowId : undefined;
      const dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
      sendResponse({ ok: true, dataUrl });
      return;
    }
    if (msg && msg.type === 'open-site') {
      await chrome.tabs.create({ url: chrome.runtime.getURL('site/app/index.html') });
      sendResponse({ ok: true });
      return;
    }
    if (msg && (msg.type === 'tutor' || msg.type === 'essay')) {
      const cfg = await settings();
      if (cfg.demo) {
        await new Promise((r) => setTimeout(r, 700));
        sendResponse({ ok: true, demo: true, data: msg.type === 'tutor' ? psDemoTutor(msg.drill || msg.topic) : psDemoEssay(msg.selection) });
        return;
      }
      if (!cfg.apiKey) {
        sendResponse({ ok: false, error: 'No API key saved. Open the pandaStudy popup and add one, or switch Demo mode on.' });
        return;
      }
      const messages =
        msg.type === 'tutor'
          ? [
              { role: 'system', content: TUTOR_SYSTEM },
              {
                role: 'user',
                content: msg.drill
                  ? [{ type: 'text', text: 'No screenshot this time: invent ONE fresh practice problem on the skill "' + msg.drill + '" at the level of a student who keeps needing hints on it. Put the invented problem in restated_latex, then teach it step by step.' }]
                  : [
                      { type: 'text', text: (msg.question ? 'Here is the problem I circled. I am stuck on: "' + msg.question + '". Teach me one step at a time.' : 'Here is the problem I circled. Restate it, then teach me one step at a time.') + (msg.topic ? ' I am practicing the skill: ' + msg.topic + '.' : '') },
                      { type: 'image_url', image_url: { url: msg.image, detail: 'high' } }
                    ]
              }
            ]
          : [
              { role: 'system', content: ESSAY_SYSTEM },
              { role: 'user', content: 'HIGHLIGHTED TEXT:\n"""\n' + msg.selection + '\n"""\n\nSURROUNDING PARAGRAPH (context only):\n"""\n' + (msg.context || '') + '\n"""\n\nWHAT I WANT HELP WITH: ' + (msg.request || 'Make it clearer') }
            ];
      const data = await withRetry(cfg, messages, msg.type === 'tutor' ? parseTutor : parseEssay);
      sendResponse({ ok: true, demo: false, data });
      return;
    }
    sendResponse({ ok: false, error: 'unknown message' });
  })().catch((err) => sendResponse({ ok: false, error: String((err && err.message) || err) }));
  return true;
});