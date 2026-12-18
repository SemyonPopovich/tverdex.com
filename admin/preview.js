// TverDEX — красивый предпросмотр в админке (окно справа)
(function () {
  var CMS = window.CMS, h = window.h, createClass = window.createClass;
  if (!CMS || !h || !createClass) return;

  CMS.registerPreviewStyle('/assets/css/style.css');
  CMS.registerPreviewStyle('/assets/css/parts.css');
  CMS.registerPreviewStyle('/assets/css/technology.css');
  CMS.registerPreviewStyle(
    '.pv-bar{position:sticky;top:0;z-index:50;display:flex;gap:6px;padding:10px 16px;background:#0f1115;border-bottom:1px solid rgba(255,255,255,.12)}' +
    '.pv-bar button{cursor:pointer;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;padding:6px 14px;border-radius:6px;font:600 13px sans-serif}' +
    '.pv-bar button.on{background:#e8742a;border-color:#e8742a}' +
    '.pv-sec{padding:28px 0!important;border-bottom:1px dashed rgba(127,127,127,.35)}' +
    '.pv-label{font:600 11px sans-serif;letter-spacing:.08em;text-transform:uppercase;opacity:.55;margin-bottom:14px}' +
    '.pv-grid{display:flex;flex-direction:column;gap:12px}' +
    '.pv-imgs{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}' +
    '.pv-img{width:100%;height:160px;object-fit:cover;border-radius:8px;display:block}' +
    '.pv-h{font-size:24px;line-height:1.25;margin:0}' +
    '.pv-p{margin:0;line-height:1.6;opacity:.9}' +
    '.pv-t{margin:0;font-weight:500}' +
    '.pv-empty{padding:40px;text-align:center;opacity:.6;font-family:sans-serif}',
    { raw: true }
  );

  var LANGS = [['ru', 'RU'], ['en', 'EN'], ['zh', '中文']];
  var LOC = { ru: 'ru-RU', en: 'en-US', zh: 'zh-CN' };

  function data(props) { var d = props.entry.get('data'); return d && d.toJS ? d.toJS() : {}; }
  function asset(props, p) {
    if (!p) return '';
    try { var a = props.getAsset(p); return a ? a.toString() : p; } catch (e) { return p; }
  }
  function txt(v, l) {
    if (v == null) return '';
    if (typeof v === 'object') return v[l] || v.ru || '';
    return String(v);
  }
  function pick(o, k, l) { return o[k + '_' + l] || o[k + '_ru'] || ''; }

  function withLang(render) {
    return createClass({
      getInitialState: function () { return { lang: 'ru' }; },
      render: function () {
        var self = this, l = this.state.lang;
        return h('div', {},
          h('div', { className: 'pv-bar' }, LANGS.map(function (x) {
            return h('button', { key: x[0], className: x[0] === l ? 'on' : '', onClick: function () { self.setState({ lang: x[0] }); } }, x[1]);
          })),
          render(this.props, l));
      }
    });
  }

  // ---------- Новости ----------
  function newsPreview(props, l) {
    var items = (data(props).items || []).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    if (!items.length) return h('div', { className: 'pv-empty' }, 'Новостей пока нет');
    return h('section', {}, h('div', { className: 'wrap' },
      h('div', { className: 'section-head' }, h('div', {}, h('h2', {}, l === 'en' ? 'News' : l === 'zh' ? '新闻' : 'Новости'))),
      h('div', { className: 'news-grid' }, items.map(function (n, i) {
        var dt = n.date ? new Date(n.date) : null;
        var ds = dt && !isNaN(dt) ? dt.toLocaleDateString(LOC[l], { year: 'numeric', month: 'long' }) : (n.date || '');
        var tag = pick(n, 'tag', l);
        return h('div', { className: 'news-card', key: i },
          h('div', { className: 'news-thumb' }, n.image ? h('img', { src: asset(props, n.image), style: { width: '100%', height: '100%', objectFit: 'cover' } }) : null),
          h('div', { className: 'news-body' },
            tag ? h('span', { className: 'news-tag' }, tag) : null,
            h('span', { className: 'news-date' }, ds),
            h('h3', {}, pick(n, 'title', l)),
            h('p', {}, pick(n, 'text', l)),
            n.link ? h('p', {}, h('a', { href: n.link }, (l === 'en' ? 'Read more' : l === 'zh' ? '了解更多' : 'Подробнее') + ' →')) : null));
      }))));
  }

  // ---------- Страницы и «Общее» ----------
  function textNode(t, key, first) {
    if (first && t.length <= 80) return h('h2', { key: key, className: 'pv-h' }, t);
    return h('p', { key: key, className: t.length > 80 ? 'pv-p' : 'pv-t' }, t);
  }

  function pagePreview(props, l) {
    var d = data(props);
    var fields = props.fields && props.fields.toJS ? props.fields.toJS() : [];
    var out = [], loose = [];

    fields.forEach(function (f) {
      var v = d[f.name];
      if (v == null || f.name === 'seo') return;

      if (f.name === 'rows') {
        out.push(h('section', { key: 'rows', className: 'pv-sec' }, h('div', { className: 'wrap' },
          h('div', { className: 'pv-label' }, f.label),
          h('div', { className: 'part-rows' }, (v || []).map(function (r, i) {
            return h('div', { className: 'part-row', key: i },
              h('div', { className: 'cat-photo' }, r.image ? h('img', { src: asset(props, r.image) }) : null),
              h('div', {}, h('h3', {}, pick(r, 'title', l)), h('p', {}, pick(r, 'text', l))));
          })))));
        return;
      }

      // одиночный текст (раздел «Общее»)
      if (typeof v === 'object' && 'ru' in v) {
        var t1 = txt(v, l);
        if (t1) loose.push(h('div', { key: f.name, style: { display: 'flex', gap: '12px', alignItems: 'baseline' } },
          h('span', { className: 'pv-label', style: { minWidth: '160px', margin: 0 } }, f.label),
          h('span', { className: 'pv-t' }, t1)));
        return;
      }

      // блок страницы
      var texts = [], imgs = [], first = true;
      (f.fields || []).forEach(function (sf) {
        var x = v[sf.name];
        if (!x) return;
        if (sf.widget === 'image') imgs.push(h('img', { key: sf.name, className: 'pv-img', src: asset(props, x) }));
        else { var t = txt(x, l); if (t) { texts.push(textNode(t, sf.name, first)); first = false; } }
      });
      if (texts.length || imgs.length) {
        out.push(h('section', { key: f.name, className: 'pv-sec' }, h('div', { className: 'wrap' },
          h('div', { className: 'pv-label' }, f.label),
          h('div', { className: 'pv-grid' }, texts.concat(imgs.length ? [h('div', { key: '_imgs', className: 'pv-imgs' }, imgs)] : [])))));
      }
    });

    if (loose.length) out.unshift(h('section', { key: '_common', className: 'pv-sec' }, h('div', { className: 'wrap' }, h('div', { className: 'pv-grid' }, loose))));
    return out.length ? h('div', {}, out) : h('div', { className: 'pv-empty' }, 'Здесь пока нечего показать');
  }

  // «news» — это и файл новостей, и страница новостей: выбираем по содержимому
  function smart(props, l) { return Array.isArray(data(props).items) ? newsPreview(props, l) : pagePreview(props, l); }
  var Tpl = withLang(smart);

  ['news', 'common', 'index', 'about', 'advantages', 'technology', 'contacts', 'parts_index',
   'parts_ball-mill-parts', 'parts_cone-crusher-parts', 'parts_double-roller-crusher-parts',
   'parts_hammer-crusher-parts', 'parts_high-presure-mill', 'parts_impact-crusher-parts',
   'parts_jaw-crusher-parts', 'parts_other-cast-parts', 'parts_other-mill-parts',
   'parts_sand-making-crusher-parts', 'parts_wear-parts-mining'
  ].forEach(function (n) { CMS.registerPreviewTemplate(n, Tpl); });
})();
