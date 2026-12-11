// The three "почему это важно" tiles in one spot, cycling: the photo changes and its bubble
// pops, no entrance. Starts and ends on the first tile settled, so it loops seamlessly.
import { studio } from './cap.mjs';
const side = 400;
const HOLD = 1.4, SWAP = 1.0;
const s = await studio({ width: 1600, height: 900, dpr: 1080 / side, out: process.env.OUT || 'out/loop-why.mp4' });
const { page } = s;
await page.addStyleTag({ content: `.why-item .h3,.why-item .body,#why-h{visibility:hidden!important}` });
const at = await page.evaluate(() => { const r = document.querySelector('.why-item .tile').getBoundingClientRect(); return r.top + scrollY; });
await page.evaluate(v => window.scrollTo(0, v - 300), at); await s.hold(3.5, false);   // let the site's reveal finish

// stack the tiles on the first one's photo centre, then take over their states
const c = await page.evaluate(() => {
  const items = [...document.querySelectorAll('.why-item')];
  const mid = el => { const r = el.querySelector('.ph').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const c0 = mid(items[0]);
  const st = document.createElement('style');
  // the new photo fades in over the old one (no dip through white), the old one leaves once covered
  st.textContent = `.why-item{transition:none!important;opacity:1!important}
    .why-item .ph{opacity:0;scale:.97;transition:opacity .3s ease .5s,scale .8s cubic-bezier(.22,.8,.3,1)}
    .why-item.cur .ph{opacity:1;scale:1;transition:opacity .55s cubic-bezier(.4,0,.2,1),scale .8s cubic-bezier(.22,.8,.3,1)}
    .why-item.cur{z-index:2}
    .why-item .say{transition:opacity .18s ease,scale .25s ease!important}
    .why-item.on .say{transition:opacity .25s ease .4s,scale .55s cubic-bezier(.3,1.35,.5,1) .4s!important}`;
  document.head.appendChild(st);
  items.forEach((it, i) => {
    const m = mid(it);
    it.style.translate = `${c0.x - m.x}px ${c0.y - m.y}px`;
    it.style.position = 'relative';
    it.classList.toggle('on', i === 0);
    it.classList.toggle('cur', i === 0);
  });
  return c0;
});
await s.hold(2, false);                                                                   // settle on the first tile
s.setClip({ x: c.x - side / 2, y: c.y - side / 2 - 6, width: side, height: side });

const show = i => page.evaluate(i => document.querySelectorAll('.why-item').forEach((it, j) => {
  it.classList.toggle('on', j === i); it.classList.toggle('cur', j === i);
}), i);
await s.hold(HOLD);
for (const i of [1, 2, 0]) {
  await show(i); await s.hold(SWAP);
  if (i !== 0) await s.hold(HOLD);
}
console.log('frames', await s.done());
