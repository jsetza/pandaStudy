// pandaStudy service worker: captures the visible tab and talks to the LLM.
// The API key lives in chrome.storage.local and never reaches the page.
// All AI logic (prompts, JSON repair, pass-server call, parsers) lives in ai-core.js,
// which the Chrome-demo page also loads — one copy, two runtimes.
importScripts('demo.js', 'ai-core.js');

const DEFAULTS = { demo: true, apiKey: '', model: 'gpt-4o-mini', baseUrl: 'https://api.openai.com/v1', pass: '' };

async function deviceId() {
  const { deviceId: saved } = await chrome.storage.local.get({ deviceId: '' });
  if (saved) return saved;
  const id = 'd-' + crypto.randomUUID();
  await chrome.storage.local.set({ deviceId: id });
  return id;
}

async function settings() {
  const stored = await chrome.storage.local.get(DEFAULTS);
  return { ...DEFAULTS, ...stored };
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
      if (!cfg.apiKey && !cfg.pass) {
        sendResponse({ ok: false, error: 'No judge pass or API key saved. Open the pandaStudy popup and add one, or switch Demo mode on.' });
        return;
      }
      const data = await psAiReply(msg, cfg, await deviceId());
      sendResponse({ ok: true, demo: false, data });
      return;
    }
    sendResponse({ ok: false, error: 'unknown message' });
  })().catch((err) => sendResponse({ ok: false, error: String((err && err.message) || err) }));
  return true;
});