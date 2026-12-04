// Scene 3: three phones with the real mobile layout, each walking through its own part of the page.
import { studio, ease, ORIGIN } from './cap.mjs';
const OUT = process.env.OUT || 'out/reel-phones.mp4';
const SEC = +(process.env.SEC || 7.5);
const html = `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;height:100%;overflow:hidden;background:#FBE6D8}
  .row{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:70px}
  .ph{width:390px;height:844px;border-radius:46px;overflow:hidden;background:#fff;box-shadow:0 24px 60px rgba(104,43,0,.16)}
  iframe{width:390px;height:844px;border:0;display:block}
</style><div class="row"><div class="ph"><iframe src="index.html"></iframe></div><div class="ph"><iframe src="index.html"></iframe></div><div class="ph"><iframe src="index.html"></iframe></div></div>`;
const s = await studio({ width: 1600, height: 900, dpr: 1.2, mobile: true, allFrames: true, url: ORIGIN + '/__trio.html', pages: { '__trio.html': html }, out: OUT });
await new Promise(r => setTimeout(r, 2500));
const ph = s.page.frames().filter(f => f.url().endsWith('index.html'));
const a = await ph[0].evaluate(() => { const top = q => document.querySelector(q).getBoundingClientRect().top + scrollY; const r = document.querySelector('#lead').getBoundingClientRect();
  return { lead: r.top + scrollY + r.height / 2 - innerHeight / 2, why: top('#why-h') - 110, pets: top('#pets-h') - 110, safe: top('#safe-h') - 110, safeEnd: top('.faq') - innerHeight,
    step: (() => { const c = document.querySelectorAll('#rail .card'); return c[1].offsetLeft - c[0].offsetLeft; })() }; });
const track = keys => t => { let v = keys[0][1]; for (let i = 1; i < keys.length; i += 1) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; if (t >= t1) { v = v1; continue; } if (t > t0) v = v0 + (v1 - v0) * ease.inOut((t - t0) / (t1 - t0)); break; } return v; };
const y1 = track([[0, 0], [1.2, 0], [3.4, a.lead], [4.2, a.lead], [6.2, a.why], [SEC, a.why]]);
const x2 = track([[0, 0], [1.6, 0], [2.6, a.step], [3.6, a.step], [4.6, a.step * 2], [5.6, a.step * 2], [6.6, a.step * 3], [SEC, a.step * 3]]);
const y3 = track([[0, a.safe], [0.6, a.safe], [5.0, a.safeEnd], [SEC, a.safeEnd]]);
await ph[1].evaluate(y => { window.scrollTo(0, y); document.getElementById('rail').style.scrollSnapType = 'none'; }, a.pets);
await ph[2].evaluate(y => window.scrollTo(0, y), a.safe);
await s.hold(1.0, false);
for (let i = 0; i < SEC * 30; i += 1) {
  const t = i / 30;
  await ph[0].evaluate(y => window.scrollTo(0, y), y1(t));
  await ph[1].evaluate(x => { document.getElementById('rail').scrollLeft = x; }, x2(t));
  await ph[2].evaluate(y => window.scrollTo(0, y), y3(t));
  await s.tick();
}
console.log('frames', await s.done());
