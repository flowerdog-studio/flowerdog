// A screen of the site in a browser window on the site's peach, no scrolling: things appear and move in place.
//   node window-scene.mjs why|safe
import { studio, ORIGIN } from './cap.mjs';
const which = process.argv[2];
const OUT = `out/win-${which}.mp4`;
const W = 1440, H = 1000, K = 0.955, X = (1920 - W * K) / 2, Y = (1080 - H * K) / 2;
const html = `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#FBE6D8}
  #w{position:absolute;left:${X}px;top:${Y}px;transform:scale(${K});transform-origin:0 0;width:${W}px;height:${H}px;border-radius:22px;overflow:hidden;box-shadow:0 30px 60px rgba(104,43,0,.16);background:#fff}
  iframe{border:0;width:${W}px;height:${H}px;display:block}
</style><div id="w"><iframe src="index.html"></iframe></div>`;
const s = await studio({ width: 1920, height: 1080, url: ORIGIN + '/__win.html', pages: { '__win.html': html }, allFrames: true, out: OUT });
const { page } = s;
for (let i = 0; i < 60; i += 1) { if (page.frames().some(f => f.url().endsWith('index.html'))) break; await new Promise(r => setTimeout(r, 100)); }
const f = page.frames().find(x => x.url().endsWith('index.html'));
await f.waitForLoadState('load');
const top = q => f.evaluate(q => document.querySelector(q).getBoundingClientRect().top + scrollY, q);
const to = y => f.evaluate(v => window.scrollTo(0, v), y);
const mouse = (x, y) => page.mouse.move(X + x * K, Y + y * K, { steps: 1 });

if (which === 'why') {
  const y = (await top('#why-h')) - 130;
  await to(y - 1400); await s.hold(1.5, false);          // everything hidden again
  await to(y); await s.hold(3.2);                        // tiles come up one by one, the bubbles pop
  const ph = await f.evaluate(() => [...document.querySelectorAll('.why-item .ph')].map(e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  for (const p of ph) { await mouse(p.x, p.y); await s.hold(1.25); }
  await mouse(W - 40, H - 40); await s.hold(1.0);
} else {
  const y = (await top('#safe-h')) - 110;
  await to(y - 1400); await s.hold(1.5, false);
  await to(y); await s.hold(9.0);                        // the plates drop in, the tails wag
}
console.log(which, 'frames', await s.done());
