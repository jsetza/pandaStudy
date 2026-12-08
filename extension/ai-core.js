// Shared pandaStudy AI core: prompts, JSON repair, the pass-server call and parsers.
// Loaded TWO ways from ONE file: importScripts() in the extension service worker,
// and a plain <script> in the Chrome-demo page (notes/chrome-doc.html). Never fork this.
const PS_PANDA_SERVER = 'https://pandastudy-ai.pandastudy-ai.workers.dev';

class PsServerError extends Error {}

const PS_TUTOR_SYSTEM = `You are Panda, a warm and patient study buddy for students. You TEACH — you never just hand over an answer.
Look at the cropped screenshot and identify the single problem the student circled.
Reply with ONLY strict JSON (no markdown fences) in exactly this shape:
{"restated_latex":"...","topic":"...","steps":[{"text":"...","latex":"..."}],"final_answer_latex":"...","key_idea":"..."}
Rules: restated_latex is the problem as LaTeX without $ signs. topic is a 2-4 word label for the skill being practiced (e.g. "integration by parts", "related rates"). steps: 3-6 items, each "text" ONE friendly sentence (max 30 words) saying what to do and why, each "latex" the math for that step (empty string if none). final_answer_latex wrapped in \\boxed{...}. key_idea: one sentence naming the transferable idea. If a student question is given, aim the steps at it. If the crop is unreadable, still return valid JSON asking for a tighter circle.`;

const PS_ESSAY_SYSTEM = `You are Panda, a writing coach for students. You improve the student's OWN ideas and voice — never write the essay for them.
Reply with ONLY strict JSON (no markdown fences) in exactly this shape:
{"suggestions":[{"rewrite":"...","why":"..."}]}
Rules: 2-3 suggestions, each a rewrite of the highlighted text only. Keep the student's meaning and vocabulary; invent no facts or quotes. "why" is ONE short sentence (max 22 words) naming the writing move. Vary the strategies. Address the student's request.`;

// Models often write LaTeX inside JSON strings with single backslashes ("\boxed", "\frac", "\text").
// JSON reads \b, \f, \n, \r, \t as control characters, so the math showed up as "oxed{ ext{2}}"; other
// letters (\sqrt, \pm) make JSON.parse throw. Keep real escapes, double every other backslash.
// A real escape letter followed by a lowercase letter is treated as LaTeX (\theta, \neq, \right).
function psFixLatexEscapes(json) {
  return json.replace(/\\(?:(u[0-9a-fA-F]{4}|["\\/]|[bfnrt](?![a-z]))|([\s\S]?))/g, (m, ok, other) =>
    ok ? m : '\\\\' + other);
}

function psExtractJson(raw) {
  let text = String(raw).trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('no JSON object in response');
  return JSON.parse(psFixLatexEscapes(text.slice(start, end + 1)));
}

async function psChat(cfg, messages, jsonMode, deviceId) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const body = { model: cfg.model, messages, temperature: 0.4, max_tokens: 1600 };
    if (jsonMode) body.response_format = { type: 'json_object' };
    const viaPass = !cfg.apiKey && !!cfg.pass;
    const url = (viaPass ? PS_PANDA_SERVER + '/v1' : cfg.baseUrl).replace(/\/$/, '') + '/chat/completions';
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (viaPass ? cfg.pass : cfg.apiKey) };
    if (viaPass) headers['X-Panda-Device'] = deviceId;
    let res;
    try {
      res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: controller.signal });
    } catch (err) {
      if (viaPass) throw new PsServerError("Couldn't reach Panda's AI. Check your internet, or switch on Demo mode.");
      throw err;
    }
    if (!res.ok) {
      const text = await res.text();
      if (viaPass) {
        let message = '';
        try { message = JSON.parse(text).error.message || ''; } catch (e) { /* not JSON */ }
        throw new PsServerError(message || 'The pandaStudy AI server had a problem. Try again.');
      }
      throw new Error('LLM ' + res.status + ': ' + text.slice(0, 200));
    }
    const data = await res.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) throw new Error('empty LLM response');
    return content;
  } finally {
    clearTimeout(timer);
  }
}

async function psWithRetry(cfg, messages, parse, deviceId) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return parse(await psChat(cfg, messages, attempt === 0, deviceId));
    } catch (err) {
      if (err instanceof PsServerError) throw err;
      lastError = err;
      messages = messages.concat([{ role: 'user', content: 'Your last reply was not valid JSON for the required schema. Reply again with ONLY the JSON object.' }]);
    }
  }
  throw lastError;
}

function psParseTutor(raw) {
  const obj = psExtractJson(raw);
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

function psParseEssay(raw) {
  const obj = psExtractJson(raw);
  const suggestions = (Array.isArray(obj.suggestions) ? obj.suggestions : [])
    .map((s) => ({ rewrite: String((s && s.rewrite) || ''), why: String((s && s.why) || '') }))
    .filter((s) => s.rewrite)
    .slice(0, 3);
  if (!suggestions.length) throw new Error('essay JSON missing suggestions');
  return { suggestions };
}

// The exact messages the extension sends for a tutor/essay request, in one place.
async function psAiReply(msg, cfg, deviceId) {
  const messages =
    msg.type === 'tutor'
      ? [
          { role: 'system', content: PS_TUTOR_SYSTEM },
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
          { role: 'system', content: PS_ESSAY_SYSTEM },
          { role: 'user', content: 'HIGHLIGHTED TEXT:\n"""\n' + msg.selection + '\n"""\n\nSURROUNDING PARAGRAPH (context only):\n"""\n' + (msg.context || '') + '\n"""\n\nWHAT I WANT HELP WITH: ' + (msg.request || 'Make it clearer') }
        ];
  return psWithRetry(cfg, messages, msg.type === 'tutor' ? psParseTutor : psParseEssay, deviceId);
}