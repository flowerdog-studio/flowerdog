// Scene 1 of the showreel: the walk in close-up on moving snow, the camera pulls
// back and the website appears around it, the title pops, the page scrolls on.
import { studio, ease, ORIGIN } from './cap.mjs';
const OUT = process.env.OUT || 'out/reel-open.mp4';
const IW = 2400, IH = 1000;                       // a wide frame: snow to spare left and right for the close-up
const WIN = { x: 400, w: 1600 };                 // what a 1600×900 browser window shows of it
const html = `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#FBE6D8}
  #cam{position:absolute;left:0;top:0;width:${IW}px;height:${IH}px;transform-origin:0 0;filter:drop-shadow(0 30px 60px rgba(104,43,0,.18))}
  iframe{border:0;width:${IW}px;height:${IH}px;display:block}
</style><div id="cam"><iframe id="f" src="index.html"></iframe></div>`;
const s = await studio({ width: 1920, height: 1080, url: ORIGIN + '/__open.html', pages: { '__open.html': html }, allFrames: true, out: OUT, dpr: 1 });
const { page } = s;
for (let i = 0; i < 60; i += 1) { if (page.frames().some(f => f.url().endsWith('index.html'))) break; await new Promise(r => setTimeout(r, 100)); }
const f = page.frames().find(x => x.url().endsWith('index.html'));
await f.waitForLoadState('load');

// Inside the site: the walker at its final place, our own frame loop instead of the scroll-driven canvas,
// the title held back until we let it pop, header and button faded by us.
const geo = await f.evaluate(() => {
  const st = document.createElement('style');
  st.textContent = `.walk .walker{transform:none!important;opacity:1!important}
    .walk-cv{visibility:hidden!important}
    .hero.go:not(.rg) .plate,.hero.go:not(.rg) .obub{animation:none!important;opacity:0}
    .walk .snow::before{background-position-x:calc(50% - var(--sx,0px))!important}
    .wf{position:absolute;visibility:hidden;pointer-events:none;z-index:3}`;
  document.head.append(st);
  const w = document.querySelector('.walker'), cv = document.querySelector('.walk-cv');
  const wr = w.getBoundingClientRect(), cr = cv.getBoundingClientRect();
  const k = getComputedStyle(document.querySelector('.snow')).getPropertyValue('--u');
  for (let i = 0; i < 31; i += 1) {
    const im = document.createElement('img'); im.className = 'wf'; im.id = 'wf' + i;
    im.src = `assets/walk/d${String(i).padStart(2, '0')}.webp?v=5`;
    Object.assign(im.style, { left: cr.left - wr.left + 'px', top: cr.top - wr.top + 'px', width: cr.width + 'px', height: cr.height + 'px' });
    w.append(im);
  }
  const SEQ = [0,1,2,3,4,5,6,7,8,9,10,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30], F0 = 27;
  let shown = null;
  window.__walk = (i) => { const u = SEQ[(F0 + i) % SEQ.length]; if (shown) shown.style.visibility = 'hidden'; shown = document.getElementById('wf' + u); shown.style.visibility = 'visible';
    document.querySelector('.snow').style.setProperty('--sx', (i * 1244 / 96).toFixed(1) + 'px'); };
  window.__fade = (v) => { document.querySelector('.top').style.opacity = v; document.querySelector('.cta').style.opacity = v; };
  window.__fade(0);
  const lead = document.getElementById('lead').getBoundingClientRect();
  const why = document.getElementById('why-h').getBoundingClientRect();
  const top = q => document.querySelector(q).getBoundingClientRect().top + scrollY;
  return { cv: [cr.left - wr.left + 409, cr.top, cr.width, cr.height], lead: lead.top + scrollY + lead.height / 2 - innerHeight / 2, why: why.top + scrollY - 130,
    how: top('#how-h') - 150, pets: top('#pets-h') - 110, map: top('#map-h') - 110, safe: top('#safe-h') - 110, safeEnd: top('.faq') - innerHeight,
    faq: top('#faq-h') - 110, end: document.documentElement.scrollHeight - innerHeight };
});
for (let i = 0; i < 100; i += 1) { if (await f.evaluate(() => [...document.querySelectorAll('.wf')].every(im => im.complete && im.naturalWidth))) break; await new Promise(r => setTimeout(r, 150)); }
console.error(JSON.stringify(geo));

let step = 0;
const walk = () => f.evaluate(i => window.__walk(i), step++);
const cam = (cx, cy, sc, inset, r) => page.evaluate(([cx, cy, sc, inset, r]) => {
  document.getElementById('cam').style.transform = `translate(${960 - cx * sc}px,${540 - cy * sc}px) scale(${sc})`;
  document.getElementById('f').style.clipPath = `inset(0px ${inset}px 0px ${inset}px round ${r}px)`;
}, [cx, cy, sc, inset, r]);

const C0 = { x: geo.cv[0] + geo.cv[2] / 2, y: geo.cv[1] + geo.cv[3] / 2 - 18, s: 1.3 };
const C1 = { x: WIN.x + WIN.w / 2, y: IH / 2, s: 0.95 };
const frame = async (t) => {                      // t: 0 close-up → 1 the window
  const e = ease.inOutQuint(t);
  const sc = Math.exp(Math.log(C0.s) + (Math.log(C1.s) - Math.log(C0.s)) * e);
  await cam(C0.x + (C1.x - C0.x) * e, C0.y + (C1.y - C0.y) * e, sc, WIN.x * e, 22 / sc);
  await f.evaluate(v => window.__fade(v), Math.min(1, Math.max(0, (e - 0.45) / 0.45)));
};

// warm-up off camera: scroll the whole page once so every lazy picture loads and the layout is final, then back up
await frame(0); await walk();
{ const H = await f.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 400) { await f.evaluate(v => window.scrollTo(0, v), y); await s.hold(0.15, false); }
  await new Promise(r => setTimeout(r, 1500));
  await f.evaluate(() => window.scrollTo(0, 0)); }
await s.hold(1.5, false);
const run = async (sec, each) => { for (let i = 0; i < Math.round(sec * 30); i += 1) { await each(i); await walk(); await s.tick(); } };
await run(3.0, () => {});                                                   // the close-up
await run(2.7, i => frame((i + 1) / 81));                                   // pull back
await f.evaluate(() => document.querySelector('.hero').classList.add('rg'));
await run(1.7, () => {});                                                   // the title pops
const scrollTo = async (sec, to, e = ease.inOut) => { const from = await f.evaluate(() => scrollY); const N = Math.round(sec * 30);
  await run(sec, i => f.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), from + (to - from) * e((i + 1) / N))); };
// down the whole page, stopping where something happens. Each stop is measured right before scrolling to it
// (the layout settles after load), with the section heading just under the site's header.
const stop = key => f.evaluate(k => {
  const head = document.querySelector('.top').getBoundingClientRect().height;
  if (k === 'lead') { const r = document.getElementById('lead').getBoundingClientRect(); return r.top + scrollY + r.height / 2 - innerHeight / 2; }
  if (k === 'end') return document.documentElement.scrollHeight - innerHeight;
  // try the scroll, see where the heading really lands (sticky blocks move), correct, then put the page back:
  // all inside one task, so no frame is ever painted at the trial positions
  const was = scrollY, want = head + 24, el = document.querySelector(k);
  const ink = () => { const r = document.createRange(); r.selectNodeContents(el); return r.getClientRects()[0].top; };   // the letters, not the box
  let y = ink() + scrollY - want;
  const go = v => window.scrollTo({ top: v, behavior: 'instant' });
  for (let i = 0; i < 4; i += 1) { go(y); y += ink() - want; }
  go(was);
  return y;
}, key);
for (const [sec, key, hold] of [[2.0, 'lead', 1.0], [1.7, '#why-h', 1.6], [1.2, '#how-h', 0.7], [1.2, '#pets-h', 1.3], [1.2, '#map-h', 0.5],
  [1.2, '#safe-h', 1.8], [1.6, '#faq-h', 0.6], [1.4, 'end', 1.2]]) {
  await scrollTo(sec, await stop(key)); await run(hold, () => {});
}
console.log('frames', await s.done());
