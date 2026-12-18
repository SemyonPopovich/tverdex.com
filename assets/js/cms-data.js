// TverDEX — подтягивает новости и картинки из data/*.json (правятся через /admin)
(function () {
  var LOC = { ru: 'ru-RU', en: 'en-US', zh: 'zh-CN' };
  var MORE = { ru: 'Подробнее', en: 'Read more', zh: '了解更多' };
  var newsItems = null;

  function lang() { return document.documentElement.lang || 'ru'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pick(o, k, l) { return o[k + '_' + l] || o[k + '_ru'] || ''; }
  function fmt(d, l) {
    if (!d) return '';
    var dt = new Date(d);
    if (isNaN(dt)) return String(d);
    return dt.toLocaleDateString(LOC[l] || 'ru-RU', { year: 'numeric', month: 'long' });
  }
  function getJSON(url) {
    return fetch(url + '?v=' + Date.now()).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  function renderNews() {
    if (!newsItems || !newsItems.length) return; // пусто — остаются карточки из HTML
    var l = lang();
    var sorted = newsItems.slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    [].forEach.call(document.querySelectorAll('[data-cms-news]'), function (box) {
      var limit = parseInt(box.getAttribute('data-limit'), 10) || sorted.length;
      box.innerHTML = sorted.slice(0, limit).map(function (n) {
        var thumb = n.image
          ? '<div class="news-thumb"><img src="' + esc(n.image) + '" alt="" style="width:100%;height:100%;object-fit:cover;"></div>'
          : '<div class="news-thumb"></div>';
        var tag = pick(n, 'tag', l);
        var more = n.link ? '<p><a href="' + esc(n.link) + '">' + MORE[l] + ' →</a></p>' : '';
        return '<div class="news-card">' + thumb + '<div class="news-body">' +
          (tag ? '<span class="news-tag">' + esc(tag) + '</span>' : '') +
          '<span class="news-date">' + esc(fmt(n.date, l)) + '</span>' +
          '<h3>' + esc(pick(n, 'title', l)) + '</h3>' +
          '<p>' + esc(pick(n, 'text', l)).replace(/\n/g, '<br>') + '</p>' + more +
          '</div></div>';
      }).join('');
    });
  }

  function applyImages(img) {
    if (!img) return;
    [].forEach.call(document.querySelectorAll('[data-cms-img]'), function (el) {
      var v = img[el.getAttribute('data-cms-img')];
      if (v) { el.setAttribute('src', v); el.removeAttribute('data-src-zh'); el.removeAttribute('data-src-en'); }
    });
  }

  function start() {
    if (document.querySelector('[data-cms-news]')) {
      getJSON('/data/news.json').then(function (d) { newsItems = d && d.items; renderNews(); });
    }
    if (document.querySelector('[data-cms-img]')) {
      getJSON('/data/images.json').then(applyImages);
    }
    new MutationObserver(renderNews).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
