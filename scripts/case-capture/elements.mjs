// Pieces of the site on a transparent background, for the showreel collage.
import { studio } from './cap.mjs';
const CLEAR = `html,body,main,section,.why,.how,.pets,.map-sec,.safe,.faq,.foot,.snow,.lead-sec{background:transparent!important}
  .snow::before{display:none!important}.cm{background:transparent!important}`;
const pad = (r, p) => ({ x: r.x - p, y: r.y - p, width: r.width + 2 * p, height: r.height + 2 * p });
const box = (page, q, i = 0) => page.evaluate(([q, i]) => { const r = document.querySelectorAll(q)[i].getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }, [q, i]);
const union = (a, b) => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y }; };
const shoot = async (name, fn) => {
  const s = await studio({ width: 1600, height: 900, dpr: 2 });
  await s.page.addStyleTag({ content: CLEAR });
  const clip = await fn(s);
  await s.page.screenshot({ path: `out/el-${name}.png`, clip, omitBackground: true });
  await s.done();
};
const to = (s, q, off) => s.page.evaluate(([q, o]) => window.scrollTo(0, document.querySelector(q).getBoundingClientRect().top + scrollY - o), [q, off]);

for (const i of [0, 1, 2]) await shoot('tile' + i, async s => { await s.page.addStyleTag({ content: `.why-item .h3,.why-item .body,#why-h{visibility:hidden!important}.why-item:not(:nth-child(${i + 1})){visibility:hidden!important}` }); await to(s, '#why-h', 120); await s.hold(4, false); return pad(await box(s.page, '.why-item .tile', i), 46); });
await shoot('card', async s => { await s.page.addStyleTag({ content: '#rail .card:not(:nth-child(1)),.pets .bar,#pets-h{visibility:hidden!important}' }); await to(s, '.pets .bar', 120); await s.hold(4, false); return pad(union(await box(s.page, '#rail .card'), await box(s.page, '#rail .card .sticker')), 24); });
await shoot('card2', async s => { await s.page.addStyleTag({ content: '#rail .card:not(:nth-child(3)),.pets .bar,#pets-h{visibility:hidden!important}' }); await to(s, '.pets .bar', 120); await s.hold(4, false); return pad(union(await box(s.page, '#rail .card', 2), await box(s.page, '#rail .card .sticker', 2)), 24); });
await shoot('city', async s => {
  await s.page.addStyleTag({ content: '.snow,.why,.how,.nav,.logo{visibility:hidden!important}' });
  await s.page.evaluate(() => document.querySelector('.cityhdr .pill').click()); await s.hold(1, false);
  return pad(union(await box(s.page, '.cityhdr .pill'), await box(s.page, '.cityhdr .opts')), 30);
});
await shoot('modal', async s => {
  await to(s, '.pets .bar', 120); await s.hold(3, false);
  await s.page.addStyleTag({ content: '.pets,.why,.how,.map-sec{visibility:hidden!important}.cm,.cm *{visibility:visible!important}.top{display:none!important}' });
  await s.page.evaluate(() => document.querySelector('#rail .card [data-contact]').click()); await s.hold(1.2, false);
  return pad(await box(s.page, '.cm-box'), 2);
});
await shoot('hug', async s => { await to(s, '#safe-h', 100); await s.hold(4, false); return pad(await box(s.page, '.ill-wrap'), 10); });
console.log('ok');
