// Copies the extension runtime files into public/ext/ so the Chrome-demo page
// (notes/chrome-doc.html) loads the REAL content.js, demo answers, AI core, KaTeX
// and icons. Runs before vite in dev and build — extension fixes propagate automatically.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'extension');
const out = join(root, 'public', 'ext');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of ['content.js', 'demo.js', 'ai-core.js']) cpSync(join(src, f), join(out, f));
for (const d of ['vendor', 'icons']) cpSync(join(src, d), join(out, d), { recursive: true });
console.log('public/ext refreshed from extension/ (content.js, demo.js, ai-core.js, vendor, icons)');