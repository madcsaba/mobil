// Build: adatellenőrzés + statikus kimenet a dist/ mappába (GitHub Pages)
//   - csomagonként saját, megosztható és kereshető aloldal (csomag/<slug>/)
//   - sitemap.xml, robots.txt
//   - telepíthető alkalmazás (PWA): manifest + service worker
// Használat: node build/build.mjs   (SITE_URL környezeti változóval felülírható)
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { validate } from './validate.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const SITE = (process.env.SITE_URL || 'https://madcsaba.github.io/mobil/').replace(/\/?$/, '/');

// data.js betöltése böngésző nélkül
const ctx = { window: {} };
vm.runInNewContext(readFileSync(join(ROOT, 'data.js'), 'utf8'), ctx);
const T = ctx.window.TARIFA;

const errors = validate(T);
if (errors.length) {
  console.error('Adatellenőrzés sikertelen:\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log(`Adatellenőrzés rendben: ${T.packages.length} mobilcsomag, ${T.HOME.length} otthoni csomag.`);

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
for (const f of ['style.css', 'data.js', 'app.js', '.nojekyll']) copyFileSync(join(ROOT, f), join(DIST, f));
copyFileSync(join(ROOT, 'build', 'icon.svg'), join(DIST, 'icon.svg'));

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\+/g, ' plusz').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const nf = new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 0 });
const U = Infinity;
const ft = (v) => (v == null ? '?' : nf.format(Math.round(v)) + ' Ft');
const gb = (v) => (v == null ? '?' : v === U ? 'korlátlan' : v < 1 ? nf.format(v * 1000) + ' MB' : String(v).replace('.', ',') + ' GB');
const reportUrl = (p, src) => 'https://github.com/madcsaba/mobil/issues/new?' + new URLSearchParams({
  template: 'adathiba.yml', title: `[Adathiba] ${p.name}`, csomag: p.name,
  jelenlegi: `Havidíj: ${ft(p.fee)}\nBelföldi net: ${gb(p.data)}\nEU roaming net: ${gb(p.eu)}\nÁllapot: ${p.st === 'e' ? 'forgalmazott' : 'lezárt'}`,
  forras: `${src.title} (${src.date}), ${p.sec}: ${src.url}`
}).toString();
const qty = (v, unit) => (v == null ? '?' : v === U ? 'korlátlan' : v === 0 ? '–' : nf.format(v) + ' ' + unit);

// ---- index.html: manifest, PWA-regisztráció, OG-címkék
let index = readFileSync(join(ROOT, 'index.html'), 'utf8');
const headExtra = `<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<meta name="theme-color" content="#5b3fe0">
<link rel="canonical" href="${SITE}">
<meta property="og:type" content="website">
<meta property="og:title" content="Mobiltarifa-összehasonlító">
<meta property="og:description" content="Yettel, Telekom és One: ${T.packages.length} havidíjas csomag egy helyen, a régiekkel együtt. Nézd meg, melyik a legolcsóbb neked.">
<meta property="og:url" content="${SITE}">
`;
index = index.replace('<link rel="stylesheet" href="style.css">', headExtra + '<link rel="stylesheet" href="style.css">');
index = index.replace('</body>', `<script>if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));</script>\n</body>`);
writeFileSync(join(DIST, 'index.html'), index);

// ---- csomagonkénti aloldalak
const used = new Set();
const pages = [];
for (const p of T.packages) {
  let s = slug(p.name);
  while (used.has(s)) s += '-2';
  used.add(s);
  const src = T.SOURCES[p.src];
  const facts = [
    ['Havidíj', `${ft(p.fee)} <small>(${esc(T.FEE_LABEL[p.op].fee)})</small>`],
    ...(p.alt != null && p.alt !== p.fee ? [['Kedvezményes havidíj', `${ft(p.alt)} <small>(${esc(T.FEE_LABEL[p.op].alt)})</small>`]] : []),
    ['Belföldi net', gb(p.data)],
    ['EU roaming net', gb(p.eu)],
    ['Perc', p.cat === 'net' ? 'nincs hívás' : qty(p.min, p.units ? 'egység (perc+SMS)' : 'perc')],
    ['SMS', p.cat === 'net' ? '–' : qty(p.sms, 'db')],
    ['Percdíj kereten felül', p.cat === 'net' || p.min === U ? '–' : p.minFee == null ? '?' : p.minFee + ' Ft'],
    ['Állapot', p.st === 'e' ? 'forgalmazott' : 'lezárt (már nem köthető új szerződésre)']
  ];
  const desc = `${p.name}: ${ft(p.fee)}/hó, ${gb(p.data)} net${p.cat === 'net' ? '' : ', ' + qty(p.min, 'perc')}. ${p.st === 'e' ? 'Forgalmazott' : 'Lezárt'} ${p.op}-csomag az ÁSZF alapján.`;
  const html = `<!doctype html>
<html lang="hu">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.name)} – ${ft(p.fee)}/hó | Mobiltarifa-összehasonlító</title>
<meta name="description" content="${esc(desc)}">
<meta name="color-scheme" content="light">
<link rel="canonical" href="${SITE}csomag/${s}/">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(p.name)} – ${ft(p.fee)}/hó">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}csomag/${s}/">
<link rel="icon" href="../../icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@700;800&display=swap">
<link rel="stylesheet" href="../../style.css">
</head>
<body>
<header class="hero"><div class="wrap">
  <a class="brand" href="../../" style="text-decoration:none"><span class="brand-mark" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><rect x="1" y="13" width="3.5" height="6" rx="1"/><rect x="6.5" y="9" width="3.5" height="10" rx="1"/><rect x="12" y="5" width="3.5" height="14" rx="1"/><rect x="17" y="1" width="2.5" height="18" rx="1" opacity=".45"/></svg></span><span class="brand-name">Mobiltarifa-összehasonlító</span></a>
  <p class="pkg-page-op"><span class="op op-${p.op}">${p.op}</span></p>
  <h1 class="hero-title">${esc(p.name)}</h1>
  ${p.aka ? `<p class="hero-lead">Korábbi neve: ${esc(p.aka)}</p>` : ''}
  <div class="hero-actions"><a class="btn btn-lg" href="../../?csomag=${s}#lista">Mennyibe kerülne nekem?</a><a class="btn ghost btn-lg" href="${esc(T.COVERAGE[p.op])}" target="_blank" rel="noopener">${p.op} lefedettség ↗</a></div>
</div></header>
<main class="wrap">
  <section class="panel">
    <h2>A csomag adatai</h2>
    <dl class="kv">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${p.note ? `<p class="pkg-note">${esc(p.note)}</p>` : ''}
    ${p.parts ? `<p class="pkg-note">Összetevők: ${p.parts.map((x) => `${esc(x.name)} (${ft(x.fee)})`).join(' + ')}</p>` : ''}
    <p class="pkg-note">Forrás: <a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.title)}</a>, hatályos: ${esc(src.date)}, ${esc(p.sec)}</p>
    ${p.st === 'e' ? `<p class="pkg-note"><a href="${T.NMHH_AHK}" target="_blank" rel="noopener">Hatósági összevetés: az NMHH Átlagos Havi Költségmutató kalkulátora ↗</a></p>` : ''}
    <p class="pkg-note"><a class="report-link" href="${esc(reportUrl(p, src))}" target="_blank" rel="noopener">Hibát találtál? Jelezd</a></p>
  </section>
  <p class="hint">A díjak bruttó listaárak. Szerződéskötés előtt mindig a szolgáltató hatályos ÁSZF-jét ellenőrizd. Nem hivatalos szolgáltatói oldal.</p>
</main>
</body>
</html>
`;
  mkdirSync(join(DIST, 'csomag', s), { recursive: true });
  writeFileSync(join(DIST, 'csomag', s, 'index.html'), html);
  pages.push(`csomag/${s}/`);
}
// slug-térkép az alkalmazásnak (?csomag=<slug>)
writeFileSync(join(DIST, 'slugs.json'), JSON.stringify(Object.fromEntries(T.packages.map((p, i) => [pages[i].split('/')[1], p.name]))));

// ---- sitemap, robots
const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${SITE}</loc><lastmod>${today}</lastmod></url>
${pages.map((u) => `<url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);

// ---- PWA
writeFileSync(join(DIST, 'manifest.webmanifest'), JSON.stringify({
  name: 'Mobiltarifa-összehasonlító',
  short_name: 'Mobiltarifa',
  description: 'Yettel, Telekom és One csomagjai egy helyen, a régiekkel együtt.',
  lang: 'hu',
  start_url: './',
  scope: './',
  display: 'standalone',
  background_color: '#f4f6fb',
  theme_color: '#5b3fe0',
  icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }]
}, null, 2));
const version = `${today}-${T.packages.length}-${Date.now().toString(36)}`;
writeFileSync(join(DIST, 'sw.js'), readFileSync(join(ROOT, 'build', 'sw.js'), 'utf8').replace('__VERSION__', version));

console.log(`Kész: dist/ (${pages.length} csomagoldal, sitemap, PWA). Webcím: ${SITE}`);
if (!existsSync(join(DIST, 'index.html'))) process.exit(1);
