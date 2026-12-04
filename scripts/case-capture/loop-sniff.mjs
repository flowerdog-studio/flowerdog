// The "пахнет хорошим днём" tile alone, centred: the photo comes up, the bubble pops, a hover zoom, rest.
import { studio } from './cap.mjs';
const side = 400;
const s = await studio({ width: 1600, height: 900, dpr: 1080 / side, out: process.env.OUT || 'out/loop-sniff.mp4' });
const { page } = s;
await page.addStyleTag({ content: '.why-item .h3,.why-item .body,#why-h,.why-item:not(:nth-child(1)){visibility:hidden!important}' });
const at = await page.evaluate(() => { const r = document.querySelector('.why-item .tile').getBoundingClientRect(); return r.top + scrollY; });
const y = at - 300;
await page.evaluate(v => window.scrollTo(0, v), y); await s.hold(3.5, false);           // revealed: measure where it settles
const c = await page.evaluate(() => { const r = document.querySelector('.why-item .ph').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
await page.evaluate(v => window.scrollTo(0, v), y - 1200); await s.hold(1.5, false);    // reset it
await page.evaluate(v => window.scrollTo(0, v), y);
s.setClip({ x: c.x - side / 2, y: c.y - side / 2 - 6, width: side, height: side });
await s.hold(2.8);
await page.mouse.move(c.x, c.y); await s.hold(1.6);
await page.mouse.move(1590, c.y); await s.hold(1.2);
console.log('frames', await s.done());
