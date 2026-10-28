// video-studio core: one place that knows how to launch headless Chromium and serve pinned CDN files offline.
// Used by render.mjs (episode contract: window.seek/EPISODE) and piece.mjs (piece contract: window.renderAt/META).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export const WEB = path.dirname(fileURLToPath(import.meta.url));
export const VENDOR = path.join(WEB, 'vendor');

// Episode pages (2D canvas): file access for fonts/narration. Piece pages (WebGL/raymarch): SwiftShader on CPU boxes.
const PROFILES = {
  episode: ['--allow-file-access-from-files', '--disable-web-security', '--autoplay-policy=no-user-gesture-required'],
  piece: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-gpu-rasterization',
    '--disable-background-timer-throttling', '--force-color-profile=srgb'],
};

export function launch(profile = 'episode') {
  return chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: PROFILES[profile] });
}

// Serve https://cdn.jsdelivr.net/... from core/web/vendor (fetched + cached on first use) so renders are fast and offline-safe.
export async function routeCdn(page) {
  await page.route(/^https:\/\/cdn\.jsdelivr\.net\//, async (route) => {
    const u = new URL(route.request().url());
    const local = path.join(VENDOR, u.host, decodeURIComponent(u.pathname).replaceAll('@', '_at_')); // '@' is not allowed in plugin upload paths
    if (!fs.existsSync(local)) {
      const r = await fetch(u.href);
      if (!r.ok) return route.abort();
      fs.mkdirSync(path.dirname(local), { recursive: true });
      fs.writeFileSync(local, Buffer.from(await r.arrayBuffer()));
    }
    const ext = path.extname(local);
    const type = ext === '.js' ? 'text/javascript' : ext === '.json' ? 'application/json' : 'application/octet-stream';
    route.fulfill({ status: 200, contentType: type, body: fs.readFileSync(local), headers: { 'access-control-allow-origin': '*' } });
  });
}

export function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2); const n = argv[i + 1];
      if (n === undefined || n.startsWith('--')) o[k] = true; else { o[k] = n; i++; }
    } else o._.push(a);
  }
  return o;
}
