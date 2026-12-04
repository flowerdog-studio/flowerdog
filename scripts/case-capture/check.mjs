import { createRequire } from 'module';
const require = createRequire(new URL('../screenshots/', import.meta.url).pathname);
const { chromium } = require('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = []; page.on('requestfailed', r => errs.push(r.url().split('/').pop() + ' ' + r.failure()?.errorText));
await page.goto('http://127.0.0.1:8000/dodo-pets.html?v=' + Date.now(), { waitUntil: 'load' });
const H = await page.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < H; y += 500) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(700); }
console.log((await page.evaluate(() => [...document.querySelectorAll('video')].map(v => `${v.currentSrc.split('/').pop()} ${v.videoWidth}x${v.videoHeight} rs=${v.readyState}`))).join('\n'));
console.log('errors', JSON.stringify(errs));
await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500);
await page.screenshot({ path: 'out/page.png', fullPage: true });
await browser.close();
