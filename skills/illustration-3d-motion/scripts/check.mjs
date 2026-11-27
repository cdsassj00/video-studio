// Fast error check (seconds, not minutes): opens the page once and calls renderAt at the given times.
//   node scripts/check.mjs <piece-dir> 0 5 12.5 30
// Prints page errors and any exception thrown by renderAt(t). Run this after every edit before rendering.
import path from 'node:path';
import { launch, openPage } from './render.mjs';
const [dir, ...ts] = process.argv.slice(2);
const html = path.resolve(dir, 'index.html');
const b = await launch(); const t0 = Date.now();
try {
  const p = await Promise.race([openPage(b, html, 'vt', 540, 960), new Promise((_, r) => setTimeout(() => r(new Error('page never became ready in 25 s (syntax error or a failed await?)')), 25000))]);
  for (const t of ts.map(Number)) {
    const e = await p.evaluate((t) => { try { window.renderAt(t); return 'ok'; } catch (e) { return String(e && e.stack || e); } }, t);
    if (e !== 'ok') console.log(`t=${t}: ${e}`);
  }
  console.log(`ok (${Date.now() - t0} ms)`);
} catch (e) { console.log('ERR', e.message); process.exitCode = 1; }
await b.close();
