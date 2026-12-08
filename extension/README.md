# pandaStudy extension 🐼

A Manifest V3 Chrome extension. A panda rides on every page (drag it anywhere — it remembers where you put it). First run gets a 4-step coach-mark tour (Skip anytime; it never returns once finished or once you circle, highlight or start the timer):

- **✏️ Circle a problem** — drag a glowing circle; the extension captures the visible tab, crops just your circle, and a tutor restates the problem (KaTeX), asks what you're stuck on, then reveals **one step at a time**, ending with a boxed answer and a one-line key idea. `✅ Done` (or ✕ / Esc) closes the tutor and the circle disappears. Dragging straight across a sentence highlights it for the writing coach instead, even mid-circle.
- **🎯 Drill weak spot** — panda invents a fresh practice problem on your most-missed skill (demo bank offline, your model when live), teaches it, and `✅ Solved it` / `🙈 Needed help` feed the same topic stats. Also reachable from `📊 My study time → Drill it now`.
- **🔁 Review due** — spaced repetition on top of the topic stats: solving a skill schedules its next review in 1 → 3 → 7 → 14 days; a hint or miss pulls it back to today/tomorrow. `📊 My study time` lists what's due and `🔁 <topic>` starts a review drill that pushes the next date out when solved.
- **🧊 Streak freeze** — if yesterday slipped under 15 focused minutes, `📊 My study time` offers to freeze that day for 5 🎋 so the streak survives. Frozen days are listed under the stats.
- **⬇️ Export / ⬆️ Import** — bottom of `📊 My study time`: download your whole history as `pandastudy-data.json`, import it on another browser, and `↺ Undo import` restores the previous data.
- **📝 Improve my writing** — highlight text on the page (or paste it in the panel); the coach waits for **your** request — pick a move or type your own — then returns 2–3 rewrites with **word-level diffs** (green = added, struck = removed) and the writing move explained. Copy, replace the highlight in the page, or `✍️ Iterate` to load a rewrite as your new text and coach it again. `↺ New text` starts over with a fresh sentence, `✅ Done` closes the coach and clears the highlight.
- **⏱ Focus timer** — click the pill to start/pause; every 25 minutes the panda asks if you want a stretch break. Persisted in `chrome.storage.local`.
- **🎋 Panda Life** — a lite study companion, stored only in this browser:
  - **Session recap** on pause or `✅ Done studying`: `Today: 1h 12m focused · 4 problems · 🎋 +3 bamboo · Practice next: <topic>`. "Practice next" is the skill with the most hints/misses; clicking it arms circling for that topic. The recap card is draggable — grab it anywhere except its buttons.
  - **❤️ Health** next to the streak and bamboo: 0–100 from today's focus, streak and days since your last session, with a full bar in `📊 My study time`.
  - **🙈 Hide panda** in the menu tucks the whole panda away; a small `🐼 … show` tab at the bottom-left (with the live timer) brings it back. The choice persists.
  - **🌐 My study site** in the menu (and the `🌐 Site` tab on every panel) opens the full pandaStudy dashboard in a new tab — bundled with the extension, offline, reading the same study data as the panda.
  - **Bamboo** —  1 per 25 focused minutes + 1 per problem solved (`✅ I solved it` in the tutor). Earned bamboo flies to the panda, which munches it with hearts.
  - **🔥 Streak** next to the timer; a day counts at 15+ focused minutes.
  - **Moods** — happy (studied today), hungry (1 day away, asks you to study), sleepy (2+ days, droopy ears and zzz). Starting the timer makes it happy instantly.
  - **📊 My study time** in the panda menu: today's total, a 7-day bar chart with a dashed average line, streak and bamboo bank.
  - **📣 Share my week** renders a 1080×1350 postcard (streak, bamboo, health, 7-day chart) in your palette — save it as a PNG or copy the stats as text.
  - **Demo panel** — press `d` or hold the timer pill 3s: seed 2 weeks of realistic history, skip a day, or reset. Drag its header to move it out of the way; it remembers where you put it.
  - In the tutor, `💡 Hint` and `🤔 Still tricky` log practice against the problem's topic (the model returns a short `topic` field), which is what feeds "Practice next".

## Load it

1. `chrome://extensions` → **Developer mode** on.
2. **Load unpacked** → select this folder (or the unzipped `pandastudy-extension` folder from the website's zip).
3. Pin it, open any page, click the panda.

## Demo mode vs live mode

**Demo mode is on by default** — canned tutor and coaching responses, no network, no key. Perfect for a live demo that can't fail.

Open the extension popup to:
- toggle demo mode,
- optionally paste your own OpenAI-compatible **API key**, model, and base URL for live responses.

Or click the `demo · go live` tag on any panel header: an inline key form saves straight to `chrome.storage.local` and retries your last failed request — no popup hunt.

The key is stored in `chrome.storage.local` and is only ever read by `background.js` (the service worker).
It is never injected into pages and never sent anywhere except the base URL you configure.

## Files

| File | Role |
| --- | --- |
| `manifest.json` | MV3 manifest; content scripts on http/https; vendored KaTeX as web-accessible resources |
| `content.js` | Shadow-DOM UI: panda, timer, menu, circle canvas, highlight marks, tutor/coach panel, toasts |
| `background.js` | Service worker: tab capture, model calls (strict JSON + one retry), demo routing |
| `demo.js` | Canned tutor walkthroughs (integration by parts, related rates, limits, chain rule) and essay suggestion templates |
| `popup.html/js/css` | Settings: demo toggle, key/model/base URL |
| `vendor/` | KaTeX js/css/fonts, vendored so math renders offline with no CDN |
| `site/` | The pandaStudy web app, bundled by `npm run build` — opens via the 🌐 Site tab and shares `ps_life` with the panda |
| `icons/` | Generated by `scripts/make-icons.mjs` |

## Permissions, briefly

- `storage` — timer, panda and demo-panel positions, settings, and Panda Life history (`ps_life`, `ps_run`). Nothing leaves this browser.
- `activeTab` + `tabs` — capture the visible tab **only when you circle something**, to crop your circle.
- `<all_urls>` host permissions — the panda rides on the pages you study on; capture uses the active tab grant.

Esc closes the panel, menu, and circling mode at any time. The panel is a focus-trapped dialog (Tab cycles inside, focus returns to the panda on close), toasts are a polite live region, and `prefers-reduced-motion` stills every animation.

## If Chrome refuses to load it

- **No "Load unpacked" button** — Developer mode is off (top-right of `chrome://extensions`).
- **"Manifest file is missing or unreadable"** — you selected the zip or a file; select the unzipped folder itself.
- **macOS privacy block** — Chrome may be denied read access to Documents/Downloads; copy the folder to your home folder (`cp -R extension ~/pandastudy-extension`) and load that.
- **"Disabled by administrator"** — managed work/school profiles block developer extensions; use a personal profile.