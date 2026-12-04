// Scene 2: pieces of the site pop in one by one and float on the site's cream.
import { readFileSync } from 'node:fs';
import { studio, ORIGIN } from './cap.mjs';
const OUT = process.env.OUT || 'out/reel-collage.mp4';
const img = n => 'data:image/png;base64,' + readFileSync(`out/el-${n}.png`).toString('base64');
const ITEMS = [                          // name, width, left, top, rotation
  ['card', 360, 110, 230, -5], ['tile0', 380, 520, 90, 4], ['city', 340, 960, 70, 3],
  ['card2', 360, 1430, 190, 5], ['modal', 640, 560, 540, -2], ['tile1', 330, 1150, 700, -6],
];
const html = `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#FFF6EF}
  .it{position:absolute;transform:rotate(var(--r));animation:pop .8s cubic-bezier(.34,1.56,.64,1) var(--d) both}
  .it img{display:block;width:100%;filter:drop-shadow(0 22px 40px rgba(104,43,0,.16));animation:fl var(--f) ease-in-out calc(var(--d) + .8s) infinite alternate}
  @keyframes pop{from{opacity:0;transform:translateY(90px) rotate(calc(var(--r) - 10deg)) scale(.55)}to{opacity:1;transform:rotate(var(--r))}}
  @keyframes fl{from{translate:0 0}to{translate:0 -14px}}
  #st{position:absolute;inset:0;animation:push 7s linear both}@keyframes push{from{scale:1}to{scale:1.05}}
</style><div id="st">${ITEMS.map(([n, w, l, t, r], i) => `<div class="it" style="left:${l}px;top:${t}px;width:${w}px;--r:${r}deg;--d:${(0.15 + i * 0.32).toFixed(2)}s;--f:${(1.6 + (i % 3) * 0.35).toFixed(2)}s"><img src="${img(n)}"></div>`).join('')}</div>`;
const s = await studio({ width: 1920, height: 1080, url: ORIGIN + '/__collage.html', pages: { '__collage.html': html }, out: OUT });
for (let i = 0; i < 50; i += 1) { if (await s.page.evaluate(() => [...document.images].every(im => im.complete && im.naturalWidth))) break; await new Promise(r => setTimeout(r, 100)); }
await s.hold(5.6);
console.log('frames', await s.done());
