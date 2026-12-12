(function () {
  'use strict';

  /* Master switch for the site footer. */
  var FOOTER_ENABLED = true;

  /* The reveal runs on every page of the site. */
  var FOOTER_REVEAL_ENABLED = true;

  /* The tuning panel stays on local copies of the site only. */
  var FOOTER_TUNING_ENABLED = /^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(window.location.hostname);

  var slots = document.querySelectorAll('[data-fds-footer]');
  if (!slots.length) return;

  if (!FOOTER_ENABLED) {
    slots.forEach(function (slot) {
      slot.remove();
    });
    return;
  }

  /* Inline fallback when fetch fails (file://, offline, wrong base path on mobile). */
  var FALLBACK =
    '<footer class="fds-footer">' +
    '<div class="fds-footer__top">' +
    '<div class="fds-footer__contact">' +
    '<a class="fds-footer__email" href="mailto:hi@flowerdog.studio">hi@flowerdog.studio</a>' +
    '<p class="fds-footer__contact-note">' +
    '<strong class="fds-footer__contact-lead"><span data-i18n data-ru="Напишите нам на&nbsp;" data-en="">Напишите нам на </span>' +
    '<a href="mailto:hi@flowerdog.studio" data-i18n data-ru="почту" data-en="Email">почту</a>' +
    '<span data-i18n data-ru=" или&nbsp;в&nbsp;" data-en=" us or&nbsp;message us on&nbsp;"> или в </span>' +
    '<a href="https://t.me/dmitry2man" data-i18n data-ru="телеграм" data-en="Telegram">телеграм</a><span data-i18n data-ru="." data-en=".">.</span></strong> ' +
    '<span data-i18n data-ru="Расскажите про задачу любыми словами." data-en="Tell us about the task in whatever words come to mind.">Расскажите про задачу любыми словами.</span><br>' +
    '<span data-i18n data-ru="Дальше мы спросим всё, что нужно, и&nbsp;предложим варианты." data-en="We’ll ask what we need to know and come back with options.">Дальше мы спросим всё, что нужно, и предложим варианты.</span>' +
    '</p></div>' +
    '<nav class="fds-footer__nav" aria-label="Footer">' +
    '<a class="fds-footer__nav-link" href="portfolio.html" data-i18n data-ru="Проекты" data-en="Work">Проекты</a>' +
    '<a class="fds-footer__nav-link" href="soon.html" data-i18n data-ru="Как мы работаем" data-en="How we work">Как мы работаем</a>' +
    '<a class="fds-footer__nav-link" href="about.html" data-i18n data-ru="О нас" data-en="About">О нас</a>' +
    '<a class="fds-footer__nav-link" href="vacancies.html" data-i18n data-ru="Вакансии" data-en="Jobs">Вакансии</a>' +
    '<a class="fds-footer__nav-link" href="https://t.me/flowerdog_studio" target="_blank" rel="noopener" data-i18n data-ru="Канал студии" data-en="Telegram channel">Канал студии</a>' +
    '</nav>' +
    '<div class="fds-footer__legal">' +
    '<p class="fds-footer__legal-item fds-caption"><span aria-hidden="true">⚲</span>&nbsp;<span data-i18n data-ru="Бобров переулок, 2," data-en="2 Bobrov Lane,">Бобров переулок, 2,</span><br> <span data-i18n data-ru="Москва, Россия" data-en="Moscow, Russia">Москва, Россия</span></p>' +
    '<p class="fds-footer__legal-item fds-caption"><span data-i18n data-ru="ИП Туманов Дмитрий Олегович," data-en="Sole proprietor Dmitry Tumanov,">ИП Туманов Дмитрий Олегович,</span><br class="fds-footer__legal-break"> <span data-i18n data-ru="ИНН 272198797725, Россия, Москва." data-en="TIN&nbsp;272198797725, Moscow, Russia.">ИНН 272198797725, Россия, Москва.</span></p>' +
    '<p class="fds-footer__legal-item fds-caption"><span data-i18n data-ru="ИП Новохатский Максим Дмитриевич," data-en="Sole proprietor Maxim Novokhatsky,">ИП Новохатский Максим Дмитриевич,</span><br class="fds-footer__legal-break"> <span data-i18n data-ru="ИИН/БИН: 990618350962, Казахстан, Астана" data-en="IIN/BIN&nbsp;990618350962, Astana, Kazakhstan.">ИИН/БИН: 990618350962, Казахстан, Астана</span></p>' +
    '</div></div>' +
    '<div class="fds-footer__brand">' +
    '<img class="fds-footer__flower" src="images/icon/flower.svg" width="120" height="88" alt="" aria-hidden="true" draggable="false">' +
    '<div class="fds-footer__wordmark"><img src="images/icon/logo.svg" width="1671" height="352" alt="flowerdog"></div>' +
    '</div>' +
    '</footer>';

  function loadFooterReveal() {
    if (document.querySelector('script[data-fds-reveal-script]')) return;
    var script = document.createElement('script');
    script.src = 'js/footer-reveal.js';
    script.dataset.footerRevealScript = 'true';
    document.body.appendChild(script);
    if (!FOOTER_TUNING_ENABLED) return;
    var tuning = document.createElement('script');
    tuning.src = 'js/footer-tuning.js';
    document.body.appendChild(tuning);
  }

  function inject(markup) {
    slots.forEach(function (slot) {
      slot.innerHTML = markup;
    });
    document.dispatchEvent(new CustomEvent('site:footer-ready'));
    if (FOOTER_REVEAL_ENABLED) {
      loadFooterReveal();
    }
  }

  fetch('partials/footer.html')
    .then(function (response) {
      if (!response.ok) {
        throw new Error('Failed to load footer partial');
      }
      return response.text();
    })
    .then(function (markup) {
      if (!markup || !String(markup).trim()) {
        throw new Error('Empty footer partial');
      }
      inject(markup);
    })
    .catch(function () {
      inject(FALLBACK);
    });
})();
