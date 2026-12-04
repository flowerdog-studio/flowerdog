// Frame-by-frame capture of a locally served page: fake JS clock, CSS
// animations and transitions stepped through the Web Animations API, every
// frame screenshotted and piped to ffmpeg. Deterministic and smooth whatever
// the machine's speed.
import { createRequire } from 'module';
import { spawn } from 'node:child_process';
const require = createRequire(new URL('../screenshots/', import.meta.url).pathname);
const { chromium } = require('playwright');

export const ORIGIN = process.env.ORIGIN || 'http://127.0.0.1:8742';
export const SITE = ORIGIN + '/index.html';
export const ease = {
  inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: t => 1 - Math.pow(1 - t, 3),
  outQuint: t => 1 - Math.pow(1 - t, 5),
  inOutQuint: t => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2),
  lin: t => t,
};

const STEP = async (dt) => {
  const S = (window.__anims ||= new WeakMap());
  for (const a of document.getAnimations()) {
    let t = S.get(a);
    if (t === undefined) { try { a.pause(); } catch (e) {} t = 0; } else { t += dt; }
    S.set(a, t);
    let end = Infinity;
    try { end = a.effect ? a.effect.getComputedTiming().endTime : Infinity; } catch (e) {}
    try { if (Number.isFinite(end) && t >= end) a.finish(); else a.currentTime = t; } catch (e) {}
  }
  await new Promise(r => window.__raf(() => window.__raf(r)));
};
const REALFRAME = () => new Promise(r => window.__raf(() => window.__raf(r)));

export async function studio({ width, height, dpr = 1, fps = 30, url = SITE, out, clip, crf = 14,
  init, allFrames = false, log = 90, pages = {}, mobile = false }) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, locale: 'ru-RU',
    ...(mobile ? { hasTouch: true, isMobile: true } : {}) });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('ck_ok', '1'); } catch (e) {}
    window.__raf = window.requestAnimationFrame.bind(window);
  });
  if (init) await ctx.addInitScript(init);
  // offline and deterministic: only the local site loads (no map widget, no ads)
  await ctx.route(u => !u.toString().startsWith(ORIGIN), r => r.abort());
  // extra pages served next to the site without touching its folder
  for (const [path, body] of Object.entries(pages)) {
    await ctx.route(ORIGIN + '/' + path, r => r.fulfill({ contentType: 'text/html; charset=utf-8', body }));
  }
  const page = await ctx.newPage();
  const T0 = new Date('2026-12-01T10:00:00Z');
  await page.clock.install({ time: T0 });
  await page.clock.pauseAt(T0);
  await page.goto(url, { waitUntil: 'load' });
  const dt = 1000 / fps;
  let ff = null, n = 0, clipBox = clip;
  const t0 = Date.now();
  if (out) {
    ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-pix_fmt', 'yuv444p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', out],
      { stdio: ['pipe', 'inherit', 'inherit'] });
  }
  const frames = () => (allFrames ? page.frames().filter(f => f.url().startsWith(ORIGIN)) : [page.mainFrame()]);
  const api = {
    page, browser, fps, dt,
    get count() { return n; },
    async tick(record = true) {
      for (const f of frames()) { try { await f.evaluate(REALFRAME); } catch (e) {} }
      await page.clock.runFor(dt);
      for (const f of frames()) { try { await f.evaluate(STEP, dt); } catch (e) {} }
      if (record && ff) {
        const buf = await page.screenshot({ type: 'png', clip: clipBox });
        if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
        n += 1;
        if (log && n % log === 0) console.error('  frame', n, ((Date.now() - t0) / 1000).toFixed(0) + 's');
      }
    },
    async hold(sec, record = true) { for (let i = 0; i < Math.round(sec * fps); i += 1) await api.tick(record); },
    async tween(sec, from, to, set, e = ease.inOut, record = true) {
      const N = Math.max(1, Math.round(sec * fps));
      for (let i = 1; i <= N; i += 1) { await set(from + (to - from) * e(i / N)); await api.tick(record); }
    },
    scrollY: () => page.evaluate(() => window.scrollY),
    async scroll(sec, to, e = ease.inOut, record = true) {
      const from = await api.scrollY();
      await api.tween(sec, from, to, v => page.evaluate(y => window.scrollTo(0, y), v), e, record);
    },
    setClip(c) { clipBox = c; },
    async shot(path, opts = {}) { await page.screenshot({ path, clip: clipBox, ...opts }); },
    async done() {
      if (ff) { ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
      await browser.close();
      return n;
    },
  };
  return api;
}
