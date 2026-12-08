# pandaStudy on iPad (native app)

pandaStudy Notes also ships as a real iPad app. It is the same web code wrapped with
[Capacitor](https://capacitorjs.com), so the Chrome extension and the website keep working
exactly as before.

| What | Where |
| --- | --- |
| App settings (name, bundle id, start page) | `capacitor.config.json` |
| Xcode project | `ios/App/App.xcodeproj` |
| Icon + launch splash generator | `scripts/make-ios-assets.mjs` (`npm run ios:assets`) |
| Links that differ inside the app | `src/components/nativeApp.ts` |

- **App name:** pandaStudy
- **Bundle id:** `com.pandastudy.notes`
- **Opens to:** the notes library
- **Devices:** iPad only, all four orientations, iPadOS 16+

## One-time setup

1. **Update macOS** to 26.6 or later (System Settings → General → Software Update).
   Xcode from the App Store needs it.
2. **Install Xcode** from the App Store (about 10 GB).
3. **Open Xcode once:**
   - accept the license
   - tick **iOS** when it asks which platforms to download
4. **Add your Apple ID:** Xcode → Settings → Accounts → **+** → Apple ID.
   A free Apple ID works for your own iPad.

## Build and run

From the repo folder:

```bash
npm run ios:sync
```

```bash
npm run ios:open
```

`ios:sync` builds the web app and copies it into the Xcode project. Run it again after every
code change. `ios:open` opens the project in Xcode.

In Xcode:

1. **Turn on signing:** click **App** (blue icon, top of the left sidebar), select the **App**
   target, then open **Signing & Capabilities**. Tick *Automatically manage signing* and pick
   your name as **Team**.
   - If Xcode says the bundle id is taken, change it to something unique, such as
     `com.yourname.pandastudy`.
2. **Try it in the simulator (no iPad needed):** pick an iPad simulator in the device menu at
   the top, such as *iPad Pro 13-inch*, and press ▶.

### On your iPad

1. **Connect:** plug the iPad in with a cable, unlock it, and tap **Trust This Computer**.
2. **Turn on Developer Mode** on the iPad: Settings → Privacy & Security → Developer Mode → on.
   The iPad restarts.
3. **Run:** pick your iPad in Xcode's device menu and press ▶.
4. **Trust the developer:** the first launch may say "Untrusted Developer". On the iPad go to
   Settings → General → VPN & Device Management, tap your Apple ID, then **Trust**.

**Free Apple ID limits:** the app runs for **7 days**. After that, plug in and press ▶ again
to refresh it. Your notes are kept. A paid Apple Developer account ($99/yr) removes the limit
and adds TestFlight for sharing the app with judges or friends.

## Notes on how the app differs from the website

- **No service worker.** The app's files are already on the iPad, so it works offline without
  one. Fonts (Nunito + Baloo 2) are bundled with the app via `@fontsource`, so a cold launch
  with no internet shows the library right away with the right fonts — no Google Fonts
  requests anywhere (website included).
- **Saving files uses the iOS share sheet.** Export notebooks and the share card go through
  `navigator.share` (`src/notes/shareFile.ts`): Save to Files, AirDrop, etc. WKWebView cannot
  download files, so there is no `<a download>` fallback inside the app. If iOS refuses the
  sheet because the tap gesture expired while the backup was being built, a small
  "Backup ready / Tap to save" card retries the share from a fresh tap. Cancelling the sheet
  is silent. Desktop browsers keep the plain download.
- **Links name exact files.** Capacitor's iOS file server answers any folder URL, such as
  `../app/`, with the root page. Links inside the app therefore point at `../app/index.html`
  and `../notes/index.html`. `pageHref()` in `src/components/nativeApp.ts` picks the right
  form. In the app, "home" is the notes library, since the landing page is about installing
  the Chrome extension.
- **Privacy prompts.** iOS asks before the camera is used for a worksheet photo, and before
  pages or the study card are saved to Photos. The wording is in `ios/App/App/Info.plist`.
- **Data is separate from Safari.** Notebooks, panda look and streaks live in the app's own
  storage, not in Safari's copy of the web app.

## Tested in the iPad simulator, not on real hardware

Checked on an iPad Pro 13-inch simulator (automated XCUITest taps plus screenshots):

- Export notebooks → share sheet → Save to Files writes the `.json` (one file, no extras)
- Import backup round-trips that saved file, with undo
- Share today's progress opens the share sheet for the PNG card
- Cold launch with Wi-Fi off: library appears with the bundled fonts

## Still needs a real iPad

- Apple Pencil pressure and palm rejection
- pinch zoom
- camera photo insert
- PDF import inside the app
- Copy to Google Docs (clipboard plus opening Docs in Safari)
- AI requests with a real key
