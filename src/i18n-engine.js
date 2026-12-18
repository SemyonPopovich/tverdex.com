/* TverDEX — переключатель языка RU / EN / 中文
   Русский текст лежит прямо в HTML. Скрипт подменяет его на лету по словарю ниже.
   Если строки нет в словаре — она остаётся на русском (так сразу видно, что не переведено).
   Чтобы поправить перевод: найдите русскую фразу в словаре T и измените вторую/третью часть:
   "русский текст": ["English", "中文"]
   ВАЖНО: русский ключ должен совпадать с текстом в HTML буква в букву (пробелы по краям и двойные пробелы не важны).
   Ссылка сразу на нужном языке: ?lang=en  или  ?lang=zh  (например, index.html?lang=zh) */
(function () {
  var T = /*__T__*/;

  var LANGS = ['ru', 'en', 'zh'];
  var ATTRS = ['alt', 'placeholder', 'aria-label', 'title'];
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }

  var items = [];
  function collect() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) {
      var p = n.parentNode && n.parentNode.nodeName;
      if (p === 'SCRIPT' || p === 'STYLE' || p === 'NOSCRIPT') continue;
      var k = norm(n.nodeValue);
      if (k && T[k]) items.push({ node: n, orig: n.nodeValue, key: k });
    }
    var els = document.body.querySelectorAll('*');
    for (var i = 0; i < els.length; i++) {
      for (var j = 0; j < ATTRS.length; j++) {
        var v = els[i].getAttribute(ATTRS[j]);
        if (v && T[norm(v)]) items.push({ el: els[i], attr: ATTRS[j], orig: v, key: norm(v) });
      }
    }
    var meta = document.querySelector('meta[name="description"]');
    if (meta && T[norm(meta.content)]) items.push({ el: meta, attr: 'content', orig: meta.content, key: norm(meta.content) });
    if (T[norm(document.title)]) items.push({ title: true, orig: document.title, key: norm(document.title) });
  }

  function apply(lang) {
    var idx = LANGS.indexOf(lang) - 1; // ru = -1
    items.forEach(function (it) {
      var out = it.orig;
      if (idx >= 0) {
        var lead = it.orig.match(/^\s*/)[0], trail = it.orig.match(/\s*$/)[0];
        out = lead + T[it.key][idx] + trail;
      }
      if (it.node) it.node.nodeValue = out;
      else if (it.title) document.title = out;
      else it.el.setAttribute(it.attr, out);
    });
    document.documentElement.lang = lang;
    [].forEach.call(document.querySelectorAll('.lang-switch button'), function (b) {
      var on = b.getAttribute('data-lang') === lang;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    // смена картинок по языку: data-src-zh / data-src-en
    [].forEach.call(document.querySelectorAll('img[data-src-zh], img[data-src-en]'), function (img) {
      if (!img.hasAttribute('data-src-ru')) img.setAttribute('data-src-ru', img.getAttribute('src'));
      var next = img.getAttribute('data-src-' + lang) || img.getAttribute('data-src-ru');
      if (img.getAttribute('src') !== next) img.setAttribute('src', next);
    });
    try { localStorage.setItem('tverdex_lang', lang); } catch (e) {}
  }

  function start() {
    collect();
    var lang = 'ru';
    var m = /[?&]lang=(ru|en|zh)/.exec(location.search);
    if (m) lang = m[1];
    else { try { lang = localStorage.getItem('tverdex_lang') || 'ru'; } catch (e) {} }
    if (LANGS.indexOf(lang) < 0) lang = 'ru';
    [].forEach.call(document.querySelectorAll('.lang-switch button'), function (b) {
      b.addEventListener('click', function () { apply(b.getAttribute('data-lang')); });
    });
    apply(lang);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
