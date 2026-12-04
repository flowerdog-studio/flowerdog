# Запись материалов для кейса с локальной копии сайта

Кадр за кадром: часы страницы ненастоящие, CSS-анимации шагают ровно на 1/30 с,
каждый кадр снимается и уходит в ffmpeg. Результат не зависит от скорости машины.

```bash
python3 -m http.server 8742 --bind 127.0.0.1 --directory <папка сайта>
node scripts/case-capture/reel.mjs        # пример: шоурил кейса «Пицца съедена»
```

Итоги в `out/` (в `.gitignore`). Playwright берётся из `scripts/screenshots/node_modules`.
Собственный Chromium Playwright не играет H.264: готовую страницу проверять с `channel: 'chrome'`.
