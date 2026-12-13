// Deterministic frame renderer: drives window.render(t) in headless Chrome, pipes JPEG frames to ffmpeg.
// Usage (run inside the film directory that holds film.html + config.js):
//   node render.mjs video [out.mp4]          -> full video, silent (default out: video.mp4)
//   node render.mjs stills 3.2 10 15.5 ...    -> stills/tXXXXX.jpg for quick checks
// Env: FILM=film.html  FPS=30  CHROME=/path/to/chrome  FROM=0 TO=<sec> (partial render)
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path';
const [,, mode='stills', ...rest] = process.argv;
const CANDIDATES = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
const executablePath = CANDIDATES.find(p => fs.existsSync(p));
if (!executablePath) { console.error('Chrome not found; set CHROME=/path/to/chrome'); process.exit(1); }
const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--force-device-scale-factor=1', '--hide-scrollbars', '--allow-file-access-from-files'] });
const page = await browser.newPage();
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
await page.goto('file://' + path.resolve(process.env.FILM || 'film.html'));
await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))); });
if (mode === 'stills') {
  fs.mkdirSync('stills', { recursive: true });
  for (const t of rest.map(Number)) {
    await page.evaluate(t => render(t), t);
    await page.screenshot({ path: `stills/t${t.toFixed(2).padStart(6, '0')}.jpg`, type: 'jpeg', quality: 85 });
  }
  console.log('wrote', rest.length, 'stills to ./stills');
} else {
  const fps = +(process.env.FPS || 30), dur = await page.evaluate(() => DURATION);
  const from = +(process.env.FROM || 0), to = +(process.env.TO || dur), N = Math.round((to - from) * fps);
  const out = rest[0] || process.env.OUT || 'video.mp4';
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < N; f++) {
    await page.evaluate(t => render(t), from + f / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 150 === 0) console.error('frame', f, '/', N);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log('wrote', out, `(${(to - from).toFixed(2)}s @ ${fps}fps)`);
}
await browser.close();
