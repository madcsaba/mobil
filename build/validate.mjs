// Adatellenőrzés: minden módosításnál lefut (build és CI).
// Hibás vagy hiányzó mező, ismeretlen forrás, ismétlődő név esetén a build leáll.
const OPS = ['Yettel', 'Telekom', 'One'];
const U = Infinity;
const isAmount = (v) => v === U || (typeof v === 'number' && v >= 0 && Number.isFinite(v));

// Regressziós pontok: az ÁSZF-ből kézzel ellenőrzött értékek.
// Ha egy díj szándékosan változik (új ÁSZF), itt is frissíteni kell.
const KNOWN = [
  ['Yettel Prime M 2026', 'fee', 17490],
  ['Yettel Prime XXL 2026', 'fee', 26990],
  ['One Tarifa XL', 'fee', 15990],
  ['One Mobile Small', 'fee', 13840],
  ['Telekom Mobil L 2026 + Net M 2026', 'fee', 15020],
  ['Telekom Mobil S 2026 + Net S 2026', 'fee', 5940]
];

export function validate(T) {
  const e = [];
  if (!T || !Array.isArray(T.packages)) return ['window.TARIFA.packages hiányzik'];
  const names = new Set();
  for (const p of T.packages) {
    const id = p.name || '(névtelen)';
    if (!p.name) e.push('csomag név nélkül');
    if (names.has(p.name)) e.push(`ismétlődő név: ${id}`);
    names.add(p.name);
    if (p.aka) names.add(p.aka);
    if (!OPS.includes(p.op)) e.push(`${id}: ismeretlen szolgáltató (${p.op})`);
    if (!['e', 'l'].includes(p.st)) e.push(`${id}: állapot csak 'e' vagy 'l' lehet`);
    if (!['hang', 'net'].includes(p.cat)) e.push(`${id}: típus csak 'hang' vagy 'net' lehet`);
    if (!(typeof p.fee === 'number' && (p.fee > 0 || (p.prepaid && p.fee === 0)) && p.fee < 100000)) e.push(`${id}: hibás havidíj (${p.fee})`);
    if (p.alt != null && !(p.alt > 0 && p.alt <= p.fee)) e.push(`${id}: a kedvezményes díj nem lehet nagyobb a havidíjnál (${p.alt} > ${p.fee})`);
    if (!isAmount(p.data)) e.push(`${id}: hibás adatkeret (${p.data})`);
    if (p.eu != null && !isAmount(p.eu)) e.push(`${id}: hibás EU-keret (${p.eu})`);
    if (p.eu != null && p.data !== U && p.eu !== U && p.eu > p.data && p.cat === 'hang') e.push(`${id}: EU-keret nagyobb a belföldinél`);
    if (!isAmount(p.min)) e.push(`${id}: hibás perckeret (${p.min})`);
    if (!isAmount(p.sms)) e.push(`${id}: hibás SMS-keret (${p.sms})`);
    if (p.minFee != null && !(p.minFee >= 0 && p.minFee < 200)) e.push(`${id}: hibás percdíj (${p.minFee})`);
    if (!T.SOURCES[p.src]) e.push(`${id}: ismeretlen forrás (${p.src})`);
    if (!p.sec) e.push(`${id}: hiányzik a fejezetszám (sec)`);
  }
  for (const [name, field, val] of KNOWN) {
    const p = T.packages.find((x) => x.name === name);
    if (!p) e.push(`regressziós pont: hiányzó csomag ${name}`);
    else if (p[field] !== val) e.push(`regressziós pont: ${name}.${field} = ${p[field]}, várt: ${val}`);
  }
  for (const h of T.HOME || []) {
    if (!OPS.includes(h.op)) e.push(`${h.name}: ismeretlen szolgáltató`);
    if (!['net', 'tv'].includes(h.kind)) e.push(`${h.name}: kind csak 'net' vagy 'tv'`);
    if (!(h.fee > 0)) e.push(`${h.name}: hibás havidíj`);
    if (!T.SOURCES[h.src]) e.push(`${h.name}: ismeretlen forrás (${h.src})`);
  }
  for (const op of OPS) {
    if (!T.COVERAGE || !/^https:\/\//.test(T.COVERAGE[op] || '')) e.push(`${op}: hiányzik a lefedettségi térkép linkje`);
    if (!T.BUNDLE || !T.BUNDLE[op]) e.push(`${op}: hiányzik a csomagkedvezmény-szabály`);
  }
  for (const [k, s] of Object.entries(T.SOURCES)) {
    if (!/^https:\/\//.test(s.url)) e.push(`forrás ${k}: hibás URL`);
    if (!/^\d{4}\.\d{2}\.\d{2}\.$/.test(s.date)) e.push(`forrás ${k}: a dátum formátuma ÉÉÉÉ.HH.NN. legyen`);
  }
  return e;
}
