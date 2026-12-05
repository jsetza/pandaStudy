# pandaStudy 🐼

**Your study buddy, right on your screen.**

This repo contains two things:

1. **The landing page** (`src/`) — a single-page site whose job is to get people to download and install the extension.
2. **The Chrome extension** (`extension/`) — a panda that lives in the corner of any page. Circle a problem and it teaches you step by step; highlight a sentence and it coaches your writing. A focus timer rides along and nudges you to stretch every 25 minutes.

Built at the Berkeley AI Builders Hackathon with Qoder.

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

`src/components/DemoVideo.tsx` takes a `src` prop. Drop a file at `public/demo.mp4` and render
`<DemoVideo src="/demo.mp4" />` in `src/App.tsx` — the placeholder swaps itself for a real player.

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