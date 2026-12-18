// TverDEX — сборка сайта: шаблоны src/templates + тексты content/ -> папка _site/
// Запуск: node build.js (на GitHub запускается сам перед заливкой по FTP)
const fs = require('fs'), path = require('path');
const ROOT = __dirname, OUT = path.join(ROOT, '_site');
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const J = p => JSON.parse(rd(p));
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const norm = s => String(s).replace(/\s+/g, ' ').trim();
const dict = J('src/i18n-base.json');
function addT(ru, en, zh) {
  if (!ru || (!en && !zh)) return;
  const k = norm(ru), old = dict[k] || [];
  dict[k] = [en || old[0] || ru, zh || old[1] || ru];
}
const tv = v => { if (v && typeof v === 'object') { addT(v.ru, v.en, v.zh); return v.ru; } return v; };
const common = J('content/common.json');
const news = ((J('data/news.json') || {}).items || []).filter(n => n.title_ru)
  .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
const fmt = d => { const dt = new Date(d); return d && !isNaN(dt) ? dt.toLocaleDateString('ru-RU', { year: 'numeric', month: 'long' }) : (d || ''); };
function newsHtml(n) {
  return news.slice(0, n).map(x => '<div class="news-card">' +
    (x.image ? '<div class="news-thumb"><img src="' + esc(x.image) + '" alt="" style="width:100%;height:100%;object-fit:cover;"></div>' : '<div class="news-thumb"></div>') +
    '<div class="news-body">' + (x.tag_ru ? '<span class="news-tag">' + esc(x.tag_ru) + '</span>' : '') +
    '<span class="news-date">' + esc(fmt(x.date)) + '</span><h3>' + esc(x.title_ru) + '</h3><p>' + esc(x.text_ru).replace(/\n/g, '<br>') + '</p>' +
    (x.link ? '<p><a href="' + esc(x.link) + '">Подробнее →</a></p>' : '') + '</div></div>').join('\n');
}
const ROW = rd('src/part-row.html');
function rowsHtml(rows) {
  return (rows || []).map(r => {
    addT(r.title_ru, r.title_en, r.title_zh); addT(r.text_ru, r.text_en, r.text_zh);
    return ROW.replace(/\{\{image\}\}/g, () => esc(r.image || '')).replace(/\{\{title\}\}/g, () => esc(r.title_ru))
      .replace(/\{\{text\}\}/g, () => esc(r.text_ru || '').replace(/\n/g, '<br>'));
  }).join('\n');
}
const get = (o, k) => k.split('.').reduce((a, p) => (a == null ? a : a[p]), o);
function render(tpl, page) {
  return tpl.replace(/\{\{(t|img|c):([\w.-]+)\}\}|\{\{rows\}\}|\{\{news(?::(\d+))?\}\}/g, (m, kind, key, lim) => {
    if (m === '{{rows}}') return rowsHtml(page.rows);
    if (m.indexOf('{{news') === 0) return newsHtml(lim ? +lim : news.length);
    if (kind === 'c') return esc(tv(common[key]));
    if (kind === 'img') return esc(get(page, key) || '');
    return esc(tv(get(page, key)));
  });
}
fs.rmSync(OUT, { recursive: true, force: true });
for (const d of ['assets', 'admin', 'data']) fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true, dereference: true });
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const TPL = path.join(ROOT, 'src', 'templates');
for (const f of walk(TPL)) {
  const rel = path.relative(TPL, f).split(path.sep).join('/');
  const pf = 'content/pages/' + rel.replace(/\.html$/, '').replace(/\//g, '_') + '.json';
  const page = fs.existsSync(path.join(ROOT, pf)) ? J(pf) : {};
  const dst = path.join(OUT, rel); fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, render(fs.readFileSync(f, 'utf8'), page));
}
fs.writeFileSync(path.join(OUT, 'assets/js/i18n.js'), rd('src/i18n-engine.js').replace('/*__T__*/', () => JSON.stringify(dict)));
console.log('Сайт собран в _site/');
