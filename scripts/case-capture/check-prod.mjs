import { createRequire } from 'module';
const require = createRequire(new URL('../screenshots/', import.meta.url).pathname);
const { chromium } = require('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const bad = []; page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().replace('http://127.0.0.1:8790', '')); });
  page.on('console', m => { if (m.type() === 'error') bad.push('console ' + m.text().slice(0, 100)); });
  await page.goto('http://127.0.0.1:8790/preview/4qgh3xpbwk77386w7g6z1kbm7a4fuq/dodo-pets.html', { waitUntil: 'load' });
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 500) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(500); }
  const v = await page.evaluate(() => [...document.querySelectorAll('video')].map(v => v.readyState));
  const imgs = await page.evaluate(() => [...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.src.split('/').pop()));
  const head = await page.evaluate(() => ({ header: !!document.querySelector('.fds-header, header'), footer: document.querySelector('[data-fds-footer]').children.length, robots: document.querySelector('meta[name=robots]')?.content }));
  console.log(w, 'videos', v.join(','), 'broken imgs', JSON.stringify(imgs), JSON.stringify(head), 'errors', JSON.stringify([...new Set(bad)]));
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500);
  if (w === 1440) await page.screenshot({ path: 'out/prod-top.png' });
  await page.close();
}
await browser.close();
