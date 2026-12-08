// Copies the built web app into extension/site so the panda's "🌐 My study site"
// tab opens the full dashboard offline, sharing chrome.storage with the panda.
import { existsSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const out = join(root, 'extension', 'site');

if (!existsSync(join(dist, 'app', 'index.html'))) {
  console.log('sync-site: no dist/app yet — skipped');
  process.exit(0);
}
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(dist, 'app'), join(out, 'app'), { recursive: true });
cpSync(join(dist, 'assets'), join(out, 'assets'), { recursive: true });
console.log('extension/site refreshed from dist (app + assets)');