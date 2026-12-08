# pandaStudy AI server

A small Cloudflare Worker that lets people use real AI in pandaStudy without their own API key.

- **It holds your OpenAI key.** The key never ships in the website, the iPad app or the extension.
- **Only judge-pass holders can use it.** Everyone else stays in demo mode.
- **Spending is capped:**
  - 20 AI answers per device per day (`PER_DEVICE_DAILY`)
  - $0.50 of OpenAI spend per day for everyone together (`DAILY_BUDGET_USD`)
  - Days roll over at midnight Pacific time. When a limit is hit, the panda tells the user and
    nothing more is spent.
- **The model is fixed on the server** (`MODEL`, gpt-4o-mini), whatever the app asks for, and answers
  are capped at 1,600 tokens.

The apps send a pass instead of a key in the `Authorization` header, plus a random per-device id in
`X-Panda-Device`. A user's own API key, if they saved one, is still used first and skips this server.

## Judges' links

Opening a link with `#pass=CODE` saves the pass on that device and turns real AI on:

```
https://jsetza.github.io/pandaStudy/notes/#pass=CODE
```

The code can also be typed into Panda AI settings: the ⋯ menu in Notes, ⚙️ in `/app/`, or the
extension popup.

## Set up (once)

From this folder:

```bash
npm install
```

```bash
npx wrangler login
```

```bash
npx wrangler kv namespace create LIMITS
```

Put the id it prints into `wrangler.toml` under `[[kv_namespaces]]`, then:

```bash
npx wrangler deploy
```

```bash
npx wrangler secret put OPENAI_API_KEY
```

```bash
npx wrangler secret put PASSES
```

`PASSES` is a comma-separated list, such as `BAMBOO-AAAA11,BAMBOO-BBBB22`. Then put the Worker's
URL in `PANDA_SERVER` in `src/app/llm.ts` and `extension/background.js`.

## Everyday changes

- **Add or revoke a pass:** run `npx wrangler secret put PASSES` again with the new list. It takes
  effect right away.
- **Change limits:** edit `[vars]` in `wrangler.toml`, then `npx wrangler deploy`.
- **Watch requests live:** `npx wrangler tail`.
- **Turn it off:** `npx wrangler secret put PASSES` with a value nobody has, or `npx wrangler delete`.

Also set a monthly budget on the OpenAI project the key belongs to (platform.openai.com → project
→ Limits). That cap holds even if something here goes wrong.

## Local development

Put test values in `.dev.vars` (gitignored), for example:

```
OPENAI_API_KEY=sk-test
PASSES=TEST-PASS-1
```

```bash
npx wrangler dev
```

Build the site against it with `VITE_PANDA_SERVER=http://127.0.0.1:8787`.
