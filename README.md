# pandaStudy 🐼

**Your study buddy, right on your screen.**

This repo contains three products plus a landing page:

1. **The landing page** (`src/`) — a single-page site with two installs: **⬇ Get it for Chrome** (zip + load-unpacked steps) and **📱 Get it for iPad** (Safari → Share → Add to Home Screen, with picture steps). The Features section has a per-product matrix showing what's on the extension, the web app and iPad Notes.
2. **The Chrome extension** (`extension/`) — a panda that lives in the corner of any page. Circle a problem and it teaches you step by step; highlight a sentence and it coaches your writing. A focus timer rides along and nudges you to stretch every 25 minutes.
3. **The web app** (`/app/`) — study dashboard with Panda Life, writing coach, spaced review and share cards.
4. **pandaStudy Notes** (`/notes/`) — the iPad notebook app described below.

Built at the Berkeley AI Builders Hackathon with Qoder. The native iPad app and the judge pass server were added after the hackathon (Dec 7).

## Quick start (website)

```bash
npm install
npm run dev        # http://localhost:5180
```

`npm run dev` and `npm run build` both regenerate `public/pandastudy-extension.zip` first, so the
**⬇ Download for Chrome** button always serves the current extension.

| Script | What it does |
| --- | --- |
| `npm run dev` | Zip the extension, then start Vite on port **5180** |
| `npm run build` | Zip the extension, typecheck, build the static site into `dist/` |
| `npm run preview` | Serve the built `dist/` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run zip-extension` | Regenerate icons + `public/pandastudy-extension.zip` (no dependencies) |

The site is fully static — no server, no secrets, no `.env` needed. Deploy `dist/` anywhere.

### Demo video

The landing page plays `public/demo.mp4` (about a minute of pandaStudy Notes on iPad in demo mode,
with an original jazz track) and uses `public/demo-poster.jpg` as its thumbnail. `src/components/DemoVideo.tsx`
falls back to the live in-browser demo when no `src` is passed.

## pandaStudy Notes (iPad)

`/notes/` is a notebook app for iPad with the panda built in. On the iPad, open
**https://jsetza.github.io/pandaStudy/notes/** in Safari, then **Share → Add to Home Screen**.
After that first visit it works offline (a service worker caches the whole app); only real AI
answers need the internet. Every push to `main` redeploys the site via `.github/workflows/pages.yml`.
For local testing, `npm run dev` prints a **Network** URL; use `<that URL>/notes/`.

- **Notebooks:** library with covers, ruled / grid / dotted / blank paper, add and delete pages, rename.
  **Search** notebook titles, group them into **folders / subjects** (set a folder when creating, or move
  books in Edit mode), and **import a PDF** — each PDF page becomes a writable notebook page (pdf.js is
  bundled locally, so imports work offline).
- **Writing:** Apple Pencil pen with pressure, highlighter, stroke eraser, lasso (select, move, delete),
  text boxes (Apple Pencil Scribble turns handwriting into typed text), photos, undo/redo, pinch or
  +/- zoom, share/export a page as PNG. Pencil draws and fingers scroll; "Draw with finger" is in ⋯.
  - **Shape snap:** hold the pen still at the end of a stroke and a rough line / circle / rectangle
    snaps clean (toggle in ⋯).
  - **3 pen favorites** in the toolbar: tap to switch pen+color+size, hold ~0.6s to save the current one.
  - **Page thumbnails** (🗂 in the toolbar): tap to jump, drag to reorder (▲▼ buttons work too).
  - **Two-finger tap = undo, three-finger tap = redo** anywhere on the page.
  - **Palm rejection:** only the Pencil draws unless "Draw with finger" is on.
- **Panda agent:** tap the panda, pick what you need, circle it on the page. The circle line vanishes
  when you lift the pen and never touches your notes.
  - ✏️ *Circle a problem*: hint first, then one step at a time, with request chips
    (*Where do I start? / Explain the method / Show me step by step*), 🤔 *This is tricky* for an easier
    re-explanation, 🔄 *Change problem*, and ↻ retry if a real AI call fails.
  - ✅ *Check my work*: praise, the first mistake, a hint, then the fix.
  - Aa *Handwriting to text*: put the text on the page or copy it to Google Docs.
  - ✍️ *Improve my writing*: request chips (*Strengthen the analysis / Make it clearer / Better topic
    sentence / Fix flow & grammar*) or type your own request; each suggestion can ♻️ replace the text box
    on the page (or sit under your handwriting), ⧉ copy, or ↻ improve again.
  The lasso selection bar offers the same four actions on whatever you selected.
- **Panda Life inside Notes:** the panda dock shows 🔥 streak, 🎋 bamboo and ❤️ health; it gets hungry /
  sleepy and asks you to study, celebrates with bamboo when you solve problems, and can be hidden
  (🙈) and brought back. The menu has 📊 **My study time** (the same dashboard as `/app/`, in a sheet),
  🧊 streak freeze for 5 bamboo, 🔁 **spaced review** (topics come back after 1 / 3 / 7 / 14 days),
  🎯 **drill your weak spot** with a generated practice problem, and 📣 **share today's progress** as an
  image card.
- **Focus timer:** tap ▶ on the panda dock. A 25-minute stretch bubble appears each focus block, and if
  you stop writing for 2 minutes the panda offers "Stuck? Want a hint?" (tap it to circle the problem).
  ✅ Done ends the session with a recap: time, problems solved, bamboo earned, and *Practice next*.
- **Backup:** ⬇️ Export / ⬆️ Import in the panda menu (and the library ⋯ menu) save **notebooks + panda
  progress as one JSON file**, with an ↩️ Undo card after importing.
- **First-run tour:** 4 steps (Pencil draws / finger scrolls → tap the panda → circle a problem →
  the panda grows). Replay any time: 🧭 in the panda menu or the library ⋯ menu.
- **Demo panel:** press `d` (or hold the timer pill 3s) to seed 2 weeks of history, skip a day, or reset —
  handy for trying streaks, health and review without waiting.
- **Your own panda:** tap the panda → 🎨 Customize (or the panda button in the notebook list, or 🎨 in
  `/app/`): name tag above it, 7 color themes plus any custom colors for fur, patches, cheeks and accent,
  6 eye styles (with optional blinking), 6 mouths, 6 movements (bob, bounce, sway, float, dance, still)
  and an accessory. Saved on the device and shared by Notes and `/app/`. The Chrome extension's panda is
  still the classic one.
- Everything is stored on the device (IndexedDB + localStorage). Demo mode answers are canned and work
  with no key and no internet; add an OpenAI-compatible key in ⋯ → Panda AI for real reading.

Code: `src/notes/` (store, render, PageView, Editor, AgentPanel, Library, PandaLife, PageRail, backup,
shareCard, pdf). Shared with `/app/`: `src/app/life.ts` (streak / health / bamboo / review), `src/app/llm.ts`
(demo + real AI), `StudyTime`, `DemoPanel`. Not yet tried on a real iPad; built and checked in a desktop
browser at iPad sizes (1180×820 and 820×1180).

### Native iPad app

The same Notes code also ships as a real iPad app, using Capacitor and Xcode. The project is in
`ios/`. See [IPAD_APP.md](IPAD_APP.md) for how to build it and put it on your iPad:

```bash
npm run ios:sync
```

```bash
npm run ios:open
```

## Install the extension

Not on the Chrome Web Store yet — load it unpacked:

1. Download `pandastudy-extension.zip` (button on the site, or `public/pandastudy-extension.zip`) and unzip it.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the unzipped `pandastudy-extension` folder.
5. Pin pandaStudy, open Google Docs (or any page), and click the panda 🐼.

See `extension/README.md` for how the extension works and how to plug in your own model key.

## Project layout

```
extension/          MV3 Chrome extension (vanilla JS, shadow-DOM UI, vendored KaTeX)
public/             pandastudy-extension.zip (generated — committed so downloads work from the repo)
scripts/            make-icons.mjs (PNG encoder) · zip-extension.mjs (ZIP writer), both dependency-free
src/                landing page: Nav, Hero + MockBrowser, DemoVideo, Features, HowItWorks, Why, Install, Faq, Footer
```

## Stack

Vite 5 · React 18 · TypeScript · Tailwind CSS 3 · KaTeX · Nunito / Baloo 2.
Extension: Manifest V3, vanilla JS, shadow DOM, `chrome.storage.local`, vendored KaTeX (no CDN, works offline).