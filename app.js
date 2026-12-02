(function () {
  'use strict';
  const { SOURCES, FEE_LABEL, packages, HOME, BUNDLE, COVERAGE, NMHH_AHK, INTL, U } = window.TARIFA;
  const nmhhLink = (p) => (p.st === 'e' ? `<a class="nmhh-link" href="${NMHH_AHK}" target="_blank" rel="noopener" title="Az NMHH hivatalos kalkulátora a ma előfizethető csomagokhoz">Hatósági összevetés: NMHH ↗</a>` : '');
  const covLink = (op, label) => `<a class="cov-link" href="${COVERAGE[op]}" target="_blank" rel="noopener">${label || `${op} lefedettség a címedre`} ↗</a>`;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const selected = new Set();
  const byId = {};
  const byName = {};
  packages.forEach((p) => { byId[p.id] = p; byName[p.name] = p; if (p.aka) byName[p.aka] = p; });
  // A régi (pl. Vodafone Red) nevekre is találjon a keresés
  const matches = (p, q) => !q || p.name.toLowerCase().includes(q) || (p.aka || '').toLowerCase().includes(q) || (p.note || '').toLowerCase().includes(q);

  // „Hibát találtál?” – előre kitöltött GitHub-hibajegy (.github/ISSUE_TEMPLATE/adathiba.yml)
  const ISSUE_NEW = 'https://github.com/madcsaba/mobil/issues/new';
  function reportUrl(p) {
    const src = p && SOURCES[p.src];
    const cur = p ? [
      `Havidíj: ${ft(p.fee)}${p.alt != null && p.alt !== p.fee ? ` (kedvezményes: ${ft(p.alt)})` : ''}`,
      `Belföldi net: ${gb(p.data)}`,
      `EU roaming net: ${gb(p.eu)}`,
      `Perc: ${p.cat === 'net' ? 'nincs hívás' : qty(p.min, p.units ? 'egység' : 'perc')}`,
      `SMS: ${p.cat === 'net' ? '–' : qty(p.sms, 'db')}`,
      `Állapot: ${p.st === 'e' ? 'forgalmazott' : 'lezárt'}`
    ].join('\n') : '';
    const q = new URLSearchParams({ template: 'adathiba.yml', title: `[Adathiba] ${p ? p.name : ''}` });
    if (p) {
      q.set('csomag', p.name);
      q.set('jelenlegi', cur);
      q.set('forras', `${src.title} (${src.date}), ${p.sec}: ${src.url}`);
    }
    return `${ISSUE_NEW}?${q.toString()}`;
  }
  const reportLink = (p) => `<a class="report-link" href="${esc(reportUrl(p))}" target="_blank" rel="noopener">Hibát találtál? Jelezd</a>`;
  const akaHtml = (p) => (p.aka ? `<small class="aka">korábban: ${esc(p.aka)}</small>` : '');

  // ---------- formázás
  const nf0 = new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 1 });
  const ft = (v) => (v == null ? '?' : nf0.format(Math.round(v)) + ' Ft');
  const gb = (v) => (v == null ? '?' : v === U ? 'korlátlan' : v < 1 ? nf0.format(v * 1000) + ' MB' : nf1.format(v) + ' GB');
  const qty = (v, unit) => (v == null ? '?' : v === U ? 'korlátlan' : v === 0 ? '–' : nf0.format(v) + (unit ? ' ' + unit : ''));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- számítás
  // Belépési díj új előfizetésnél (ÁSZF): Telekom 3/a 2. pont, One 2/A_1 tarifatáblák.
  // A Yettel mobil díjszabása nem nevez meg belépési díjat, ezért ismeretlen.
  // One: a 10 000 Ft-os belépési díjat a 7. melléklet A.2.1. pontja szerinti, visszavonásig érvényes akció
  // teljes egészében elengedi új havidíjas szerződésnél (ezt az NMHH ÁHK-kalkulátora is így számolja).
  const ENTRY = { Yettel: null, Telekom: 5000, One: 0 };

  function usage() {
    const n = (id) => Math.max(0, parseFloat($(id).value) || 0);
    return {
      data: n('#u-data'), min: n('#u-min'), sms: n('#u-sms'), eu: n('#u-eu'),
      euMin: n('#u-euc'), wMin: n('#u-wc'), wDest: $('#u-wdest').value,
      months: parseInt($('#u-months').value, 10) || 1,
      infl: n('#u-infl'),
      onnet: Math.min(100, n('#u-onnet')),
      entry: $('#u-entry').checked,
      disc: { Yettel: $('#d-Yettel').checked, Telekom: $('#d-Telekom').checked, One: $('#d-One').checked }
    };
  }

  // A beállított kedvezmény (e-Komfort / e-pack / határozott idő) szerinti havidíj
  const effFee = (p, u) => (u.disc[p.op] && p.alt != null ? p.alt : p.fee);

  // Időszak teljes költsége: az első 12 hónap a mai díjon, utána az inflációkövető emeléssel
  function periodTotal(monthly, u) {
    if (u.months <= 1) return monthly;
    return monthly * Math.min(12, u.months) + monthly * (1 + u.infl / 100) * Math.max(0, u.months - 12);
  }
  function costNote(ev, u) {
    const parts = [];
    if (u.months > 1 && ev.monthly != null) parts.push(`havonta ${ft(ev.monthly)}`);
    if (ev.extra > 0) parts.push(`+${ft(ev.extra)}/hó kereten felül`);
    if (ev.intl > 0) parts.push(`+${ft(ev.intl)}/hó nemzetközi hívás`);
    if (ev.roam > 0) parts.push(`+${ft(ev.roam)}/hó EU-roaming felár`);
    if (ev.entry > 0) parts.push(`belépési díj ${ft(ev.entry)}`);
    if (ev.entryUnknown) parts.push('belépési díj: nincs adat');
    return parts.join(', ');
  }
  const periodLabel = (u) => (u.months <= 1 ? 'Becsült havi költség' : `Becsült ${u.months} havi összköltség`);

  // Becsült havi költség + belefér-e a keretbe
  function evaluate(p, u, opts = {}) {
    let extra = 0;
    let unknown = false;
    const reasons = [];

    if (p.cat === 'net' && (u.min > 0 || u.euMin > 0 || u.wMin > 0)) {
      reasons.push('hívás nem lehetséges');
    }

    // Nemzetközi hívások: a szolgáltató mai díjai minden csomagra (a régiekre is)
    let intl = 0;
    let sharedEu = 0;
    if (p.cat !== 'net') {
      const dest = INTL.dest.find((d) => d.id === u.wDest);
      let euMin = u.euMin || 0;
      let wMin = u.wMin || 0;
      let wRate = dest ? dest[p.op] : null;
      if (wRate === 'eu') { euMin += wMin; wMin = 0; }
      if (dest && p.intlFree && p.intlFree.includes(dest.id)) wMin = 0;
      if (p.euCall === U) euMin = 0;
      else if (p.euCall === 'shared') { sharedEu = euMin; euMin = 0; }
      else if (typeof p.euCall === 'number') euMin = Math.max(0, euMin - p.euCall);
      intl = euMin * INTL.eu[p.op];
      if (wMin > 0) { if (typeof wRate !== 'number') unknown = true; else intl += wMin * wRate; }
    }

    // Ha a csomagban a saját hálózaton belüli hívás korlátlan, ezek a percek nem fogynak a keretből.
    // A Telekom 2025–2026-os csomagjainál az EU-ba irányuló hívás is a belföldi keretből fogy.
    const callMin = (p.onnet ? u.min * (1 - (u.onnet || 0) / 100) : u.min) + sharedEu;
    if (p.units) {
      // Telekom: közös perc+SMS egység
      const over = Math.max(0, callMin + u.sms - p.min);
      if (over > 0) {
        if (p.minFee == null) unknown = true; else extra += over * p.minFee;
      }
    } else {
      if (p.cat !== 'net' || u.min === 0) {
        const overMin = p.min === U ? 0 : Math.max(0, callMin - (p.min || 0));
        if (overMin > 0) {
          if (p.minFee == null) unknown = true; else extra += overMin * p.minFee;
        }
      }
      const overSms = p.sms === U ? 0 : Math.max(0, u.sms - (p.sms || 0));
      if (overSms > 0) {
        if (p.smsFee == null) unknown = true; else extra += overSms * p.smsFee;
      }
    }

    if (p.data !== U && u.data > p.data) reasons.push('kevés a net');
    // EU-roaming: a méltányos EU-kereten felül a szolgáltató MB-onkénti felárat számol
    let roam = 0;
    if (u.eu > 0) {
      if (p.eu == null) reasons.push('EU-keret ismeretlen');
      else if (p.eu !== U && u.eu > p.eu) roam = (u.eu - p.eu) * INTL.roamGb[p.op];
      if (p.data !== U && u.eu > p.data) reasons.push('kevés a net az EU-s használathoz');
    }

    const fee = effFee(p, u);
    const monthly = unknown ? null : fee + extra + intl + roam;
    // Belépési díj csak új szerződésnél és csak forgalmazott csomagra (lezártra nem lehet szerződni)
    const wantsEntry = u.entry && !opts.current && p.st === 'e' && u.months > 1;
    const entry = wantsEntry ? ENTRY[p.op] || 0 : 0;
    const entryUnknown = wantsEntry && ENTRY[p.op] == null;
    return {
      fee,
      monthly,
      entry,
      entryUnknown,
      cost: monthly == null ? null : periodTotal(monthly, u) + entry,
      extra,
      intl,
      roam,
      fits: reasons.length === 0,
      reasons
    };
  }

  const ftPerGb = (p, u) => (p.data === U || !p.data ? null : (u ? effFee(p, u) : p.fee) / p.data);

  // ---------- szűrés, rendezés
  function filters() {
    const vals = (name) => $$(`input[name="${name}"]:checked`).map((i) => i.value);
    return {
      ops: vals('op'),
      st: $('#f-st').value === 'all' ? ['e', 'l'] : [$('#f-st').value],
      cat: $('#f-type').value === 'all' ? ['hang', 'net', 'feltolto'] : [$('#f-type').value],
      q: $('#q').value.trim().toLowerCase(),
      sort: $('#sort').value,
      fits: $('#fits').checked
    };
  }

  const SORT_LABEL = { cost: 'becsült költség szerint', fee: 'alap havidíj szerint', data: 'adatkeret szerint', ftgb: 'ár-érték szerint', name: 'név szerint' };
  const sortLabel = (k) => SORT_LABEL[k] || '';
  function sortKey(sort, p, ev, u) {
    switch (sort) {
      case 'fee': return ev.fee;
      case 'data': return -(p.data === U ? 1e9 : p.data || 0);
      case 'ftgb': { const v = ftPerGb(p, u); return v == null ? (p.data === U ? -1 : 1e12) : v; }
      case 'name': return p.name;
      default: return ev.cost == null ? 1e12 : ev.cost + (ev.fits ? 0 : 1e9);
    }
  }

  // ---------- megjelenítés
  function render() {
    const f = filters();
    const u = usage();
    let rows = packages
      .filter((p) => f.ops.includes(p.op) && f.st.includes(p.st) && f.cat.includes(p.prepaid ? 'feltolto' : p.cat))
      .filter((p) => matches(p, f.q))
      .map((p) => ({ p, ev: evaluate(p, u) }));
    if (f.fits) rows = rows.filter((r) => r.ev.fits);

    rows.sort((a, b) => {
      const ka = sortKey(f.sort, a.p, a.ev, u);
      const kb = sortKey(f.sort, b.p, b.ev, u);
      if (typeof ka === 'string') return ka.localeCompare(kb, 'hu');
      return ka - kb || a.p.fee - b.p.fee;
    });

    // legolcsóbb, ami belefér
    let bestId = null;
    let best = Infinity;
    for (const r of rows) if (r.ev.fits && r.ev.cost != null && r.ev.cost < best) { best = r.ev.cost; bestId = r.p.id; }

    const PAGE = 25;
    if (render.limitKey !== JSON.stringify([f, u])) { render.limit = PAGE; render.limitKey = JSON.stringify([f, u]); }
    const shown = rows.slice(0, render.limit);
    const kv = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    const bar = (label, valTxt, pct, state) => `<div class="bar bar-${state}">
            <div class="bar-head"><span>${label}</span><span>${valTxt}</span></div>
            <div class="bar-track"><span style="width:${Math.max(0, Math.min(100, pct))}%"></span></div>
          </div>`;
    const n1 = (v) => nf1.format(v);
    $('#list').innerHTML = shown.map(({ p, ev }) => {
      const per = ftPerGb(p, u);
      const src = SOURCES[p.src];
      const why = ev.fits ? costNote(ev, u) : ev.reasons.join(', ');
      // adatkeret-sáv
      let dataBar;
      if (p.data === U) dataBar = bar('Adatkeret', 'Korlátlan adat', 100, 'unl');
      else if (u.data > p.data) dataBar = bar('Adatkeret', `${n1(u.data)} / ${gb(p.data)} (${n1(u.data - p.data)} GB hiányzik)`, 100, 'over');
      else dataBar = bar('Adatkeret', `${n1(u.data)} / ${gb(p.data)}`, p.data ? (u.data / p.data) * 100 : 0, 'ok');
      // beszélgetés-sáv (hálózaton belül korlátlan csomagnál csak a hálózaton kívüli perc fogy)
      let callBar;
      const callMin = p.onnet ? Math.round(u.min * (1 - (u.onnet || 0) / 100)) : u.min;
      const callLabel = p.units ? 'Perc + SMS egység' : p.onnet ? 'Beszélgetés (hálón kívül)' : 'Beszélgetés';
      if (p.cat === 'net') callBar = bar('Beszélgetés', 'Nincs hívás', 0, 'none');
      else if (p.min === U) callBar = bar('Beszélgetés', 'Korlátlan hívás', 100, 'unl');
      else {
        const used = p.units ? callMin + u.sms : callMin;
        if (used > p.min) callBar = bar(callLabel, `${nf0.format(used)} / ${nf0.format(p.min)} (+${nf0.format(used - p.min)}${p.minFee != null ? ` × ${p.minFee} Ft` : ''})`, 100, 'over');
        else callBar = bar(callLabel, `${nf0.format(used)} / ${nf0.format(p.min)}`, p.min ? (used / p.min) * 100 : 0, 'ok');
      }
      const summary = [
        p.data === U ? 'Korlátlan net' : `${gb(p.data)} net`,
        p.cat === 'net' ? 'hívás nélkül' : p.min === U ? 'korlátlan hívás' : p.min ? `${nf0.format(p.min)} ${p.units ? 'egység' : 'perc'}` : `${p.minFee} Ft/perc`,
        p.onnet ? 'hálón belül korlátlan' : '',
        p.eu != null && p.eu !== 0 ? `EU: ${gb(p.eu)}` : ''
      ].filter(Boolean).join(' · ');
      const monthlyEq = ev.cost == null ? null : ev.cost / u.months;
      const on = selected.has(p.id);
      return `<article class="plan op-line-${p.op}${p.id === bestId ? ' is-best' : ''}${ev.fits ? '' : ' no-fit'}" data-pid="${p.id}">
        <div class="plan-main">
          <div class="plan-info">
            <div class="plan-tags">
              <span class="op-pill op-p-${p.op}"><span class="dot"></span>${p.op}</span>
              ${p.id === bestId ? '<span class="tag tag-best">★ Neked a legolcsóbb</span>' : ''}
              ${p.st === 'l' ? '<span class="tag tag-old">Lezárt, régi</span>' : ''}
              ${p.prepaid ? '<span class="tag tag-pre">Feltöltőkártyás</span>' : ''}
            </div>
            <h3 class="plan-name">${esc(p.name.replace(/^(Yettel|Telekom|One) /, ''))}</h3>
            ${p.aka ? `<small class="aka">korábban: ${esc(p.aka)}</small>` : ''}
            <p class="plan-sum">${esc(summary)}</p>
          </div>
          <div class="plan-bars">${dataBar}${callBar}</div>
          <div class="plan-price">
            <span class="price-label">Becsült költség / hó</span>
            <span class="price ${ev.fits ? '' : 'price-bad'}">${monthlyEq == null ? '?' : ft(monthlyEq).replace(' Ft', '<small> Ft/hó</small>')}</span>
            <span class="price-sub">${ev.fits ? `Alap havidíj: <strong>${ft(ev.fee)}</strong>` : `<span class="cost-bad">Nem fér bele: ${esc(ev.reasons.join(', '))}</span>`}</span>
            ${u.months > 1 && ev.cost != null ? `<span class="price-sub">${u.months} hónap: <strong>${ft(ev.cost)}</strong></span>` : ''}
            <div class="plan-actions">
              <button type="button" class="cmp-toggle${on ? ' on' : ''}" data-cmp="${p.id}" aria-pressed="${on}">${on ? '✓ Összehasonlítva' : '+ Összehasonlít'}</button>
              <button type="button" class="more-toggle" data-more="${p.id}" aria-expanded="false" aria-label="${esc(p.name)} részletei"><svg width="18" height="18" aria-hidden="true"><use href="#i-chev"/></svg></button>
            </div>
          </div>
        </div>
        <div class="plan-body" hidden>
          <dl class="kv">
            ${kv('Havidíj', `${ft(ev.fee)}${ev.fee !== p.fee ? ' <small class="muted">kedvezménnyel</small>' : ''}`)}
            ${kv('Belföldi net', gb(p.data))}
            ${kv('EU roaming net', gb(p.eu))}
            ${kv('Perc', p.cat === 'net' ? 'nincs hívás' : qty(p.min, p.units ? 'egység (perc+SMS)' : 'perc'))}
            ${kv('SMS', p.cat === 'net' ? '–' : qty(p.sms, 'db'))}
            ${kv('Percdíj kereten felül', p.cat === 'net' || p.min === U ? '–' : p.minFee == null ? '?' : p.minFee + ' Ft')}
            ${kv('Ft / GB', per == null ? (p.data === U ? 'korlátlan net' : '?') : nf0.format(per) + ' Ft')}
            ${kv(esc(periodLabel(u)), ev.cost == null ? '?' : ft(ev.cost))}
          </dl>
          ${why ? `<p class="pkg-why ${ev.fits ? '' : 'cost-bad'}">${esc(why)}</p>` : ''}
          ${p.note ? `<p class="pkg-note">${esc(p.note)}</p>` : ''}
          ${p.parts ? `<p class="pkg-note">Összetevők: ${p.parts.map((x) => `${esc(x.name)} (${ft(x.fee)})`).join(' + ')}</p>` : ''}
          <div class="pkg-actions">
            ${covLink(p.op)}
            ${nmhhLink(p)}
            ${reportLink(p)}
            <a href="${esc(src.url)}" target="_blank" rel="noopener" class="src-link">Forrás: ${esc(src.title.split('–')[0].trim())}, ${esc(p.sec)}</a>
          </div>
        </div>
      </article>`;
    }).join('');
    const rest = rows.length - shown.length;
    $('#more-btn').hidden = rest <= 0;
    $('#more-btn').textContent = `További ${Math.min(PAGE, rest)} csomag (még ${rest})`;

    $('#tab-list-count').textContent = rows.length;
    $('#list-summary').innerHTML = `Megjelenítve: <strong>${rows.length} díjcsomag</strong> (${nf1.format(u.data)} GB, ${nf0.format(u.min)} perc, ${nf0.format(u.sms)} SMS alapján, ${esc(sortLabel(f.sort))}).`;
    $('#cost-h').textContent = periodLabel(u);
    $('#empty').hidden = rows.length > 0;
    $('#empty').textContent = f.q
      ? `Nincs „${$('#q').value.trim()}” nevű csomag a jelenlegi szűréssel. A lista a hatályos ÁSZF-ekben szereplő csomagokat tartalmazza, a régi Vodafone-nevekkel (pl. Red, Go) együtt. Ellenőrizd a szolgáltató-, állapot- és típusszűrőket is.`
      : 'Nincs a szűrésnek megfelelő csomag.';
  }

  // ---------- kiválasztás (tetszőleges számú csomag, a böngészőben megjegyezve)
  const STORE_KEY = 'mobiltarifa.selected.v1';
  function saveSel() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify([...selected].map((id) => byId[id].name))); } catch (e) { /* nem kötelező */ }
  }
  function loadSel() {
    try {
      const names = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      for (const n of names) { const p = byName[n]; if (p) selected.add(p.id); }
    } catch (e) { /* nem kötelező */ }
  }
  function toggle(id, on) {
    if (on) selected.add(id); else selected.delete(id);
    saveSel();
    syncSelection();
  }
  function syncSelection() {
    const n = selected.size;
    $('#cmp-btn').textContent = `Összehasonlítás (${n})`;
    $('#tab-count').textContent = n;
    $$('input[data-id]').forEach((i) => { i.checked = selected.has(i.dataset.id); });
    $$('[data-cmp]').forEach((b) => { const on = selected.has(b.dataset.cmp); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '✓ Összehasonlítva' : '+ Összehasonlít'; });
    updatePickCounts();
    if (view === 'cmp') renderCompare();
    if (view === 'sw') renderSwitch();
  }
  // Kattintáskor a választólistát nem rajzoljuk újra (így megmarad a görgetési pozíció), csak a számlálókat frissítjük.
  function updatePickCounts() {
    $$('#pick-list .pick-group').forEach((g) => {
      const boxes = $$('input[data-id]', g);
      const n = boxes.filter((b) => b.checked).length;
      $('.pick-count', g).textContent = `${boxes.length} csomag${n ? ` · ${n} kiválasztva` : ''}`;
    });
  }

  // ---------- nézetek
  let view = 'lista';
  const VIEWS = { '#osszehasonlitas': 'cmp', '#valtas': 'sw', '#haztartas': 'hh', '#utmutato': 'guide' };
  function route() {
    view = VIEWS[location.hash] || 'lista';
    $('#view-lista').hidden = view !== 'lista';
    $('#view-cmp').hidden = view !== 'cmp';
    $('#view-sw').hidden = view !== 'sw';
    $('#view-hh').hidden = view !== 'hh';
    $('#view-guide').hidden = view !== 'guide';
    $('#tab-guide').setAttribute('aria-selected', String(view === 'guide'));
    $('#tab-hh').setAttribute('aria-selected', String(view === 'hh'));
    $('#tab-lista').setAttribute('aria-selected', String(view === 'lista'));
    $('#tab-cmp').setAttribute('aria-selected', String(view === 'cmp'));
    $('#tab-sw').setAttribute('aria-selected', String(view === 'sw'));
    refresh();
  }
  function refresh() {
    if (view === 'cmp') { renderPicker(); renderCompare(); } else if (view === 'sw') renderSwitch(); else if (view === 'hh') renderHH(); else render();
  }

  // ---------- választólista az összehasonlító lapon
  function renderPicker() {
    const q = $('#pick-q').value.trim().toLowerCase();
    const showE = $('#pick-e').checked;
    const showL = $('#pick-l').checked;
    const html = [];
    for (const op of ['Yettel', 'Telekom', 'One']) {
      const items = packages
        .filter((p) => p.op === op && ((p.st === 'e' && showE) || (p.st === 'l' && showL)))
        .filter((p) => matches(p, q) || selected.has(p.id))
        .sort((a, b) => (b.st === 'e') - (a.st === 'e') || a.fee - b.fee);
      if (!items.length) continue;
      const nSel = items.filter((p) => selected.has(p.id)).length;
      html.push(`<details class="pick-group" ${q || nSel ? 'open' : ''}><summary><span class="op op-${op}">${op}</span> <span class="muted pick-count">${items.length} csomag${nSel ? ` · ${nSel} kiválasztva` : ''}</span></summary><ul>`);
      for (const p of items) {
        html.push(`<li><label class="pick-item"><input type="checkbox" data-id="${p.id}" ${selected.has(p.id) ? 'checked' : ''}>
          <span class="pick-name">${esc(p.name.replace(/^(Yettel|Telekom|One) /, ''))}${p.aka ? `<small class="aka">korábban: ${esc(p.aka)}</small>` : ''}</span>
          <span class="pick-meta">${p.st === 'e' ? '' : '<span class="badge lezart">lezárt</span> '}${ft(p.fee)}</span></label></li>`);
      }
      html.push('</ul></details>');
    }
    $('#pick-list').innerHTML = html.join('') || '<p class="muted">Nincs találat. A hatályos ÁSZF-ekben szereplő csomagok kereshetők, a régi Vodafone-nevekkel (pl. Red, Go) együtt.</p>';
  }

  // ---------- összehasonlító táblázat
  function renderCompare() {
    const u = usage();
    let list = packages.filter((p) => selected.has(p.id)).map((p) => ({ p, ev: evaluate(p, u) }));
    const order = [...selected];
    const s = $('#cmp-sort').value;
    const num = (v) => (v === U ? 1e9 : v == null ? -1 : v);
    list.sort((a, b) => {
      if (s === 'fee') return a.ev.fee - b.ev.fee;
      if (s === 'data') return num(b.p.data) - num(a.p.data);
      if (s === 'pick') return order.indexOf(a.p.id) - order.indexOf(b.p.id);
      const ca = a.ev.cost == null ? 1e12 : a.ev.cost + (a.ev.fits ? 0 : 1e9);
      const cb = b.ev.cost == null ? 1e12 : b.ev.cost + (b.ev.fits ? 0 : 1e9);
      return ca - cb;
    });

    $('#cmp-count').textContent = list.length ? `(${list.length} csomag)` : '';
    $('#cmp-empty').hidden = list.length >= 2;
    const wrap = $('.cmp-wrap');
    wrap.hidden = list.length === 0;
    if (!list.length) { $('#cmp-tbl').innerHTML = ''; return; }

    const onlyDiff = $('#cmp-diff').checked;
    const ps = list.map((x) => x.p);
    const evs = list.map((x) => x.ev);

    // legjobb érték kiemelése: higher=true a nagyobb jobb, false a kisebb
    const row = (label, cells, vals, higher, always) => {
      const keys = cells.map((c) => String(c));
      if (onlyDiff && !always && list.length > 1 && keys.every((k) => k === keys[0])) return '';
      let best = null;
      if (vals) {
        const nums = vals.map((v) => (v === U ? Infinity : v)).filter((v) => typeof v === 'number' && !isNaN(v));
        if (nums.length) best = higher ? Math.max(...nums) : Math.min(...nums);
      }
      return `<tr><th scope="row">${label}</th>${cells.map((c, i) => {
        const v = vals ? (vals[i] === U ? Infinity : vals[i]) : null;
        const hl = best != null && v === best && vals.filter((x) => (x === U ? Infinity : x) === best).length < vals.length;
        return `<td class="${hl ? 'hl' : ''}">${c}</td>`;
      }).join('')}</tr>`;
    };

    const html = [];
    html.push(`<thead><tr><th class="corner">Csomag</th>${ps.map((p) => `<th scope="col"><div class="colhead"><span class="op op-${p.op}">${p.op}</span><strong>${esc(p.name.replace(/^(Yettel|Telekom|One) /, ''))}</strong><button type="button" class="rm" data-rm="${p.id}" aria-label="${esc(p.name)} eltávolítása" title="Eltávolítás">×</button></div></th>`).join('')}</tr></thead><tbody>`);
    html.push(row(periodLabel(u), evs.map((e) => (e.cost == null ? '?' : `<strong>${ft(e.cost)}</strong>`) + (e.fits ? (costNote(e, u) ? `<br><small class="muted">${esc(costNote(e, u))}</small>` : '') : `<br><small class="cost-bad">${esc(e.reasons.join(', '))}</small>`)), evs.map((e) => (e.cost == null || !e.fits ? NaN : e.cost)), false, true));
    if (u.months > 1) html.push(row('Becsült havi költség', evs.map((e) => ft(e.monthly)), evs.map((e) => (e.monthly == null ? NaN : e.monthly)), false));
    html.push(row('Állapot', ps.map((p) => `<span class="badge ${p.st === 'e' ? 'ertekesitheto' : 'lezart'}">${p.st === 'e' ? 'forgalmazott' : 'lezárt'}</span>`)));
    html.push(row('Havidíj', ps.map((p) => `${ft(p.fee)}<br><small class="muted">${esc(FEE_LABEL[p.op].fee)}</small>`), ps.map((p) => p.fee), false, true));
    html.push(row('Belépési díj (új szerződés)', ps.map((p) => (p.st !== 'e' ? 'lezárt, nem köthető' : ENTRY[p.op] == null ? '?' : ft(ENTRY[p.op])))));
    html.push(row('Kedvezményes havidíj', ps.map((p) => (p.alt == null || p.alt === p.fee ? '–' : `${ft(p.alt)}<br><small class="muted">${esc(FEE_LABEL[p.op].alt)}</small>`)), ps.map((p) => (p.alt == null ? NaN : p.alt)), false));
    html.push(row('Belföldi net', ps.map((p) => gb(p.data)), ps.map((p) => p.data), true));
    html.push(row('EU roaming net', ps.map((p) => gb(p.eu)), ps.map((p) => (p.eu == null ? NaN : p.eu)), true));
    html.push(row('Perc (bármely hálózat)', ps.map((p) => (p.cat === 'net' ? 'nincs hívás' : qty(p.min, p.units ? 'egység (perc+SMS)' : 'perc'))), ps.map((p) => (p.cat === 'net' ? NaN : p.min)), true));
    html.push(row('Percdíj kereten felül', ps.map((p) => (p.cat === 'net' || p.min === U ? '–' : p.minFee == null ? '?' : p.minFee + ' Ft'))));
    html.push(row('SMS a díjban', ps.map((p) => (p.cat === 'net' ? '–' : qty(p.sms, 'db')))));
    html.push(row('SMS-díj', ps.map((p) => (p.smsFee == null ? '?' : p.sms === U ? '–' : String(p.smsFee).replace('.', ',') + ' Ft'))));
    html.push(row('Ft / GB', ps.map((p) => { const v = ftPerGb(p); return v == null ? (p.data === U ? 'korlátlan net' : '?') : nf0.format(v) + ' Ft'; })));
    html.push(row('Korábbi név', ps.map((p) => esc(p.aka || '–'))));
    html.push(row('Összetevők', ps.map((p) => (p.parts ? p.parts.map((x) => `${esc(x.name)}: ${ft(x.fee)}`).join('<br>') : '–'))));
    html.push(row('Megjegyzés', ps.map((p) => esc(p.note || '–'))));
    html.push(row('Forrás', ps.map((p) => { const so = SOURCES[p.src]; return `<a href="${esc(so.url)}" target="_blank" rel="noopener">${esc(so.title.split('–')[0].trim())}</a><br><small class="muted">${esc(so.date)} · ${esc(p.sec)}</small><br>${reportLink(p)}`; }), null, false, true));
    html.push('</tbody>');
    $('#cmp-tbl').innerHTML = html.join('');
  }

  // ---------- váltási kalkulátor
  const CUR_KEY = 'mobiltarifa.current.v1';
  function currentPkg() {
    const v = $('#sw-cur').value.trim();
    return byName[v] || null;
  }
  function renderSwitch() {
    const u = usage();
    const cur = currentPkg();
    const box = $('#sw-result');
    try { localStorage.setItem(CUR_KEY, cur ? cur.name : ''); } catch (e) { /* nem kötelező */ }
    const fee = Math.max(0, parseFloat($('#sw-fee').value) || 0);
    if (!cur && !fee) {
      box.innerHTML = `<p class="hint">Írd be vagy válaszd ki a mostani csomagod nevét (pl. „Yettel Prime Plus 2024” vagy „Telekom Mobil M 2022 + Net 10 GB 2022”), vagy add meg, mennyit fizetsz most havonta. Ezután a kalkulátor kilistázza azokat a forgalmazott csomagokat, amelyek a megadott fogyasztásodra olcsóbbak.</p>`;
      return;
    }
    let cev = cur ? evaluate(cur, u, { current: true }) : { fits: true, reasons: [] };
    // A beírt számlaösszeg felülírja a számolt költséget (a régi csomagkedvezményeket is tartalmazza)
    if (fee) cev = Object.assign({}, cev, { monthly: fee, cost: periodTotal(fee, u) });
    const sameOp = $('#sw-same').checked;
    const onlyCheaper = $('#sw-cheaper').checked;
    const cands = packages
      .filter((p) => p.st === 'e' && (!cur || (p.id !== cur.id && p.cat === cur.cat && (!sameOp || p.op === cur.op))) && (cur || p.cat === 'hang'))
      .map((p) => ({ p, ev: evaluate(p, u) }))
      .filter((r) => r.ev.fits && r.ev.cost != null)
      .map((r) => Object.assign(r, { save: cev.cost == null ? null : cev.cost - r.ev.cost }))
      .filter((r) => !onlyCheaper || (r.save != null && r.save > 0))
      .sort((a, b) => a.ev.cost - b.ev.cost)
      .slice(0, 25);

    const yearly = (save) => (save == null ? null : (save / u.months) * 12);
    const cmpVal = (a, b) => {
      const A = a === U ? Infinity : a ?? -1;
      const B = b === U ? Infinity : b ?? -1;
      return A > B ? 'up' : A < B ? 'down' : 'eq';
    };
    const delta = (a, b, fmt) => {
      if (!cur) return fmt(a);
      const d = cmpVal(a, b);
      return `${fmt(a)}${d === 'up' ? ' <span class="up" title="több, mint most">▲</span>' : d === 'down' ? ' <span class="down" title="kevesebb, mint most">▼</span>' : ''}`;
    };

    const html = [];
    html.push(`<div class="sw-current">
      ${cur ? `<div><span class="op op-${cur.op}">${cur.op}</span> <strong>${esc(cur.name)}</strong>${cur.aka ? ` <span class="muted">(korábban ${esc(cur.aka)})</span>` : ''} <span class="badge ${cur.st === 'e' ? 'ertekesitheto' : 'lezart'}">${cur.st === 'e' ? 'forgalmazott' : 'lezárt'}</span></div>` : '<div><strong>Mostani számlád alapján</strong></div>'}
      <dl class="kv">
        <div><dt>${esc(periodLabel(u))}</dt><dd>${cev.cost == null ? '?' : ft(cev.cost)}</dd></div>
        <div><dt>Havonta${fee ? ' (a számládról)' : ''}</dt><dd>${ft(cev.monthly)}</dd></div>
        ${cur ? `<div><dt>Belföldi net</dt><dd>${gb(cur.data)}</dd></div>
        <div><dt>EU net</dt><dd>${gb(cur.eu)}</dd></div>
        <div><dt>Perc</dt><dd>${cur.cat === 'net' ? '–' : qty(cur.min, cur.units ? 'egység' : 'perc')}</dd></div>` : ''}
      </dl>
      ${cev.fits ? '' : `<p class="warn">A mostani csomagod nem fedi a megadott fogyasztást: ${esc(cev.reasons.join(', '))}.</p>`}
      ${cur && cur.st === 'l' ? '<p class="warn"><strong>Figyelem:</strong> a mostani csomagod lezárt. Ha váltasz, később nem tudsz visszaváltani rá, mert lezárt csomagra a szolgáltatók ÁSZF-je szerint nem lehet új szerződést kötni vagy visszaváltani.</p>' : ''}
    </div>`);

    if (!cands.length) {
      html.push(`<p class="hint">Nincs olyan forgalmazott csomag, amely belefér a megadott fogyasztásba${onlyCheaper ? ' és olcsóbb a mostaninál' : ''}.</p>`);
    } else {
      html.push(`<div class="tablewrap"><table class="sw-tbl"><thead><tr>
        <th class="c-sel"><span class="sr">Összehasonlításhoz</span></th><th>Csomag</th><th class="num">Havidíj</th><th class="num">${esc(periodLabel(u).replace('Becsült ', ''))}</th>
        <th class="num">Megtakarítás</th><th class="num">Évente</th><th class="num">Net</th><th class="num">EU net</th><th class="num">Perc</th></tr></thead><tbody>`);
      for (const { p, ev, save } of cands) {
        const y = yearly(save);
        const cls = save == null ? '' : save > 0 ? 'cost-ok' : 'cost-bad';
        html.push(`<tr>
          <td class="c-sel"><input type="checkbox" data-id="${p.id}" aria-label="${esc(p.name)} hozzáadása az összehasonlításhoz" ${selected.has(p.id) ? 'checked' : ''}></td>
          <td class="pkg"><span class="op op-${p.op}">${p.op}</span> ${esc(p.name.replace(/^(Yettel|Telekom|One) /, ''))}${costNote(ev, u) ? `<small>${esc(costNote(ev, u))}</small>` : ''}</td>
          <td class="num">${ft(ev.fee)}</td>
          <td class="num">${ft(ev.cost)}</td>
          <td class="num"><span class="${cls}">${save == null ? '?' : (save > 0 ? '−' : '+') + ft(Math.abs(save))}</span></td>
          <td class="num"><span class="${cls}">${y == null ? '?' : (y > 0 ? '−' : '+') + ft(Math.abs(y))}</span></td>
          <td class="num">${delta(p.data, cur && cur.data, gb)}</td>
          <td class="num">${delta(p.eu, cur && cur.eu, gb)}</td>
          <td class="num">${p.cat === 'net' ? '–' : delta(p.min, cur && cur.min, (v) => qty(v, 'perc'))}</td>
        </tr>`);
      }
      html.push('</tbody></table></div>');
      html.push('<p class="hint">A megtakarítás a mostani csomagod költségéhez képest értendő, a beállított időtávra, kedvezményekkel, inflációval és (új szerződésnél) belépési díjjal. ▲ több, ▼ kevesebb, mint a mostani csomagodban. A pipával az ajánlott csomag felkerül az Összehasonlítás lapra.</p>');
    }
    box.innerHTML = html.join('');
  }

  // ---------- háztartás-kalkulátor
  const HH_KEY = 'mobiltarifa.household.v1';
  let members = [{ data: 10, min: 200, sms: 20 }, { data: 5, min: 100, sms: 10 }];
  function loadHH() {
    try {
      const o = JSON.parse(localStorage.getItem(HH_KEY) || 'null');
      if (o && Array.isArray(o.members) && o.members.length) members = o.members;
      if (o) ['hh-net', 'hh-tv', 'hh-cur'].forEach((id) => { if (o[id] != null) $('#' + id).value = o[id]; });
      if (o && o['hh-mobilnet'] != null) $('#hh-mobilnet').checked = !!o['hh-mobilnet'];
    } catch (e) { /* nem kötelező */ }
  }
  function saveHH() {
    try {
      localStorage.setItem(HH_KEY, JSON.stringify({
        members, 'hh-net': $('#hh-net').value, 'hh-tv': $('#hh-tv').value, 'hh-cur': $('#hh-cur').value, 'hh-mobilnet': $('#hh-mobilnet').checked
      }));
    } catch (e) { /* nem kötelező */ }
  }
  function renderMembers() {
    $('#hh-members').innerHTML = members.map((m, i) => `
      <div class="hh-member" data-i="${i}">
        <span class="hh-idx">${i + 1}.</span>
        <label>Net (GB)<input type="number" min="0" step="0.5" data-k="data" value="${m.data}"></label>
        <label>Hívás (perc)<input type="number" min="0" step="10" data-k="min" value="${m.min}"></label>
        <label>SMS (db)<input type="number" min="0" step="5" data-k="sms" value="${m.sms}"></label>
        <button type="button" class="rm" data-del="${i}" aria-label="${i + 1}. mobilos törlése" title="Törlés" ${members.length < 2 ? 'disabled' : ''}>×</button>
      </div>`).join('');
  }

  const HH_OPS = ['Yettel', 'Telekom', 'One'];
  const netNeed = () => $('#hh-net').value; // none | any | 250 | 500 | 1000
  const tvNeed = () => parseInt($('#hh-tv').value, 10) || 0;

  // egy tag legolcsóbb megfelelő mobilcsomagja (filter: opcionális szűrő)
  function bestMobile(op, m, u, filter) {
    const mu = Object.assign({}, u, { data: m.data, min: m.min, sms: m.sms, eu: 0 });
    let best = null;
    for (const p of packages) {
      if (p.op !== op || p.st !== 'e' || p.cat !== 'hang') continue;
      if (filter && !filter(p)) continue;
      const ev = evaluate(p, mu);
      if (!ev.fits || ev.monthly == null) continue;
      if (!best || ev.monthly < best.ev.monthly) best = { p, ev };
    }
    return best;
  }
  function homeOptions(op, kind, u) {
    const need = kind === 'net' ? netNeed() : tvNeed();
    let list = HOME.filter((h) => h.op === op && h.kind === kind);
    if (kind === 'net') {
      if (need === 'none') return [null];
      if (!$('#hh-mobilnet').checked) list = list.filter((h) => h.tech !== 'mobil');
      if (need !== 'any') list = list.filter((h) => h.speed != null && h.speed >= +need);
      return list.length ? list : [];
    }
    if (!need) return [null];
    const ok = list.filter((h) => h.level >= need);
    if (ok.length) return ok;
    // ha nincs ilyen szintű csomag, a legbővebb elérhetőt ajánljuk (jelölve)
    const top = list.sort((a, b) => b.level - a.level)[0];
    return top ? [Object.assign({ lower: true }, top)] : [];
  }
  const homeFee = (h, u) => (h ? (u.disc[h.op] && h.alt != null ? h.alt : h.fee) : 0);

  function bestOffer(op, u) {
    const B = BUNDLE[op];
    const choices = members.map((m) => {
      const any = bestMobile(op, m, u);
      const opts = any ? [any] : [];
      if (B.eligible) {
        const el = bestMobile(op, m, u, (p) => B.eligible.includes(p.name));
        if (el && (!any || el.p.id !== any.p.id)) opts.push(el);
      }
      return opts;
    });
    if (choices.some((c) => !c.length)) return { op, missing: 'mobil' };
    const nets = homeOptions(op, 'net', u);
    const tvs = homeOptions(op, 'tv', u);
    if (!nets.length) return { op, missing: 'net' };
    if (!tvs.length) return { op, missing: 'tv' };

    let best = null;
    const idx = members.map(() => 0);
    const total = choices.reduce((n, c) => n * c.length, 1);
    for (let k = 0; k < total; k++) {
      let r = k;
      for (let i = 0; i < choices.length; i++) { idx[i] = r % choices[i].length; r = Math.floor(r / choices[i].length); }
      const mob = idx.map((j, i) => choices[i][j]);
      for (const net of nets) {
        for (const tv of tvs) {
          const netF = homeFee(net, u);
          const tvF = homeFee(tv, u);
          let gross = mob.reduce((s, x) => s + x.ev.monthly, 0) + netF + tvF;
          let disc = 0;
          let pct = 0;
          if (B.tiers) {
            const elig = mob.filter((x) => B.eligible.includes(x.p.name));
            const cnt = elig.length + (net && net.full ? 1 : 0);
            const tier = B.tiers.find(([n]) => cnt >= n);
            if (tier) {
              pct = tier[1];
              disc = pct * (elig.reduce((s, x) => s + x.ev.fee, 0) + (net && net.full ? netF : 0)) + (tv ? B.tv * tvF : 0);
            }
          }
          const monthly = gross - disc;
          if (!best || monthly < best.monthly) best = { op, mob: mob.slice(), net, tv, netF, tvF, gross, disc, pct, monthly };
        }
      }
    }
    const entryMob = ENTRY[op] == null ? null : ENTRY[op] * members.length;
    const entryNet = best.net ? best.net.entry : 0;
    best.entry = (entryMob || 0) + (entryNet || 0);
    best.entryUnknown = entryMob == null || (best.net && best.net.entry == null);
    best.total = periodTotal(best.monthly, u) + (u.entry && u.months > 1 ? best.entry : 0);
    return best;
  }

  // vegyes: tagonként és szolgáltatásonként a legolcsóbb, csomagkedvezmény nélkül
  function mixedOffer(u) {
    const mob = members.map((m) => HH_OPS.map((op) => bestMobile(op, m, u)).filter(Boolean).sort((a, b) => a.ev.monthly - b.ev.monthly)[0]);
    if (mob.some((x) => !x)) return { op: 'Vegyes', missing: 'mobil' };
    const pick = (kind) => {
      const all = HH_OPS.flatMap((op) => homeOptions(op, kind, u));
      if (all.includes(null)) return null;
      const ok = all.filter((h) => !h.lower);
      const pool = ok.length ? ok : all;
      return pool.sort((a, b) => homeFee(a, u) - homeFee(b, u))[0] || null;
    };
    const net = netNeed() === 'none' ? null : pick('net');
    const tv = tvNeed() ? pick('tv') : null;
    const netF = homeFee(net, u);
    const tvF = homeFee(tv, u);
    const monthly = mob.reduce((s, x) => s + x.ev.monthly, 0) + netF + tvF;
    let entry = 0;
    let entryUnknown = false;
    for (const x of mob) { if (ENTRY[x.p.op] == null) entryUnknown = true; else entry += ENTRY[x.p.op]; }
    if (net) { if (net.entry == null) entryUnknown = true; else entry += net.entry; }
    return { op: 'Vegyes', mob, net, tv, netF, tvF, gross: monthly, disc: 0, pct: 0, monthly, entry, entryUnknown, total: periodTotal(monthly, u) + (u.entry && u.months > 1 ? entry : 0) };
  }

  function renderHH() {
    const u = usage();
    saveHH();
    const offers = HH_OPS.map((op) => bestOffer(op, u)).concat([mixedOffer(u)]);
    const valid = offers.filter((o) => !o.missing);
    const cheapest = valid.length ? Math.min(...valid.map((o) => o.total)) : null;
    const cur = parseFloat($('#hh-cur').value) || 0;
    const curTotal = cur ? periodTotal(cur, u) : null;
    const MISSING = { mobil: 'Valamelyik mobilosnak nincs megfelelő forgalmazott csomagja.', net: 'Nincs a feltételeknek megfelelő otthoni internet.', tv: 'Nincs TV-szolgáltatás.' };
    const short = (n) => esc(n.replace(/^(Yettel|Telekom|One) /, ''));

    const cards = offers.map((o) => {
      if (o.missing) {
        return `<article class="hh-card muted-card"><header><span class="op op-${o.op}">${o.op === 'Vegyes' ? 'Vegyesen' : o.op}</span></header><p class="hint">${MISSING[o.missing]}</p></article>`;
      }
      const lines = o.mob.map((x, i) => `<li><span>${i + 1}. mobil: ${o.op === 'Vegyes' ? `<span class="op op-${x.p.op}">${x.p.op}</span> ` : ''}${short(x.p.name)}</span><span>${ft(x.ev.monthly)}</span></li>`);
      if (o.net) lines.push(`<li><span>Internet: ${o.op === 'Vegyes' ? `<span class="op op-${o.net.op}">${o.net.op}</span> ` : ''}${short(o.net.name)}${o.net.speed ? ` <small class="muted">(${o.net.speed} Mbit/s${o.net.tech === 'mobil' ? ', mobilhálózat' : ''})</small>` : ''}</span><span>${ft(o.netF)}</span></li>`);
      if (o.tv) lines.push(`<li><span>TV: ${o.op === 'Vegyes' ? `<span class="op op-${o.tv.op}">${o.tv.op}</span> ` : ''}${short(o.tv.name)}${o.tv.lower ? ' <small class="cost-bad">(kisebb csomag, ennél bővebb nincs)</small>' : ''}</span><span>${ft(o.tvF)}</span></li>`);
      if (o.disc > 0) lines.push(`<li class="disc"><span>${esc(BUNDLE[o.op].name)} kedvezmény (${Math.round(o.pct * 100)}%${o.tv ? ', TV 15%' : ''})</span><span>−${ft(o.disc)}</span></li>`);
      const save = curTotal != null ? curTotal - o.total : null;
      const B = BUNDLE[o.op];
      return `<article class="hh-card ${o.total === cheapest ? 'is-best' : ''}">
        <header><span class="op op-${o.op}">${o.op === 'Vegyes' ? 'Vegyesen' : o.op}</span>${o.total === cheapest ? '<span class="badge ertekesitheto">legolcsóbb</span>' : ''}</header>
        <div class="hh-price"><strong>${ft(o.monthly)}</strong><span>/ hó</span></div>
        <p class="hh-sub">${esc(periodLabel(u))}: <strong>${ft(o.total)}</strong>${u.entry && u.months > 1 && o.entry ? ` <span class="muted">(belépési/telepítési díjjal: ${ft(o.entry)}${o.entryUnknown ? ' + nem ismert tétel' : ''})</span>` : ''}</p>
        ${save != null ? `<p class="hh-save ${save > 0 ? 'cost-ok' : 'cost-bad'}">${save > 0 ? 'Megtakarítás' : 'Többletköltség'} a mostanihoz képest: ${ft(Math.abs(save))} (${esc(periodLabel(u).replace('Becsült ', '').replace(' összköltség', ''))})</p>` : ''}
        <ul class="hh-lines">${lines.join('')}</ul>
        <p class="hh-cov">${o.op === 'Vegyes' ? [...new Set([...o.mob.map((x) => x.p.op), o.net && o.net.op, o.tv && o.tv.op].filter(Boolean))].map((op) => covLink(op, op + ' lefedettség')).join(' · ') : covLink(o.op, 'Ellenőrizd a lefedettséget a címedre')}</p>
        <p class="hh-note">${o.op === 'Vegyes' ? 'Minden elem a legolcsóbb szolgáltatótól, csomagkedvezmény nélkül. Több szolgáltatónál több számla és szerződés.' : `<strong>${esc(B.name)}:</strong> ${esc(B.note)} <a href="${esc(SOURCES[B.src].url)}" target="_blank" rel="noopener">Forrás</a>`}</p>
      </article>`;
    });
    $('#hh-result').innerHTML = cards.join('');
  }
  // ---------- események
  function bind() {
    const on = (el, fn) => {
      const isText = el.tagName === 'INPUT' && el.type !== 'checkbox';
      // Szövegmezőnél csak 'input': a 'change' a fókusz elvesztésekor is lefutna,
      // és újrarajzolná a táblát éppen egy kattintás közben.
      el.addEventListener(isText ? 'input' : 'change', fn);
    };
    $$('#settings input[id], #settings select').forEach((el) => on(el, () => { saveSettings(); settingsChanged(el); if (view === 'cmp') renderCompare(); else refresh(); }));
    ['#sw-cur', '#sw-fee', '#sw-same', '#sw-cheaper'].forEach((sel) => on($(sel), renderSwitch));
    ['#hh-net', '#hh-tv', '#hh-cur', '#hh-mobilnet'].forEach((sel) => on($(sel), renderHH));
    $('#hh-members').addEventListener('input', (e) => {
      const row = e.target.closest('[data-i]');
      if (!row || !e.target.dataset.k) return;
      members[+row.dataset.i][e.target.dataset.k] = Math.max(0, parseFloat(e.target.value) || 0);
      renderHH();
    });
    $('#hh-members').addEventListener('click', (e) => {
      const b = e.target.closest('[data-del]');
      if (!b || members.length < 2) return;
      members.splice(+b.dataset.del, 1);
      renderMembers(); renderHH();
    });
    $('#hh-add').addEventListener('click', () => {
      if (members.length >= 6) return;
      members.push({ data: 5, min: 100, sms: 10 });
      renderMembers(); renderHH();
    });
    $$('.filterbar input, .filterbar select').forEach((el) => on(el, render));
    $('#list').addEventListener('click', (e) => {
      const c = e.target.closest('[data-cmp]');
      if (c) { toggle(c.dataset.cmp, !selected.has(c.dataset.cmp)); return; }
      const m = e.target.closest('[data-more]');
      const card = e.target.closest('.plan');
      if (!card || e.target.closest('a, .plan-body')) return;
      if (m || e.target.closest('.plan-main')) toggleCard(card);
    });
    bindSettingsUI();
    ['#pick-q', '#pick-e', '#pick-l'].forEach((s) => on($(s), renderPicker));
    ['#cmp-sort', '#cmp-diff'].forEach((s) => on($(s), renderCompare));

    document.addEventListener('change', (e) => {
      const id = e.target.dataset && e.target.dataset.id;
      if (id && byId[id]) toggle(id, e.target.checked);
    });
    $('#cmp-tbl').addEventListener('click', (e) => {
      const b = e.target.closest('[data-rm]');
      if (b) toggle(b.dataset.rm, false);
    });
    $('#pick-clear').addEventListener('click', () => { selected.clear(); saveSel(); syncSelection(); });
    window.addEventListener('hashchange', route);
    $('#more-btn').addEventListener('click', () => { render.limit += 25; const k = render.limitKey; render(); render.limitKey = k; });
    bindTour();
  }


  // ---------- beállító panel: csúszkák, profilok, időtáv, összefoglaló
  function toggleCard(card, force) {
    const open = force != null ? force : !card.classList.contains('open');
    card.classList.toggle('open', open);
    $('.plan-body', card).hidden = !open;
    const b = $('[data-more]', card);
    if (b) b.setAttribute('aria-expanded', String(open));
  }
  function syncRanges() {
    $$('.range[data-for]').forEach((r) => { const v = parseFloat($('#' + r.dataset.for).value) || 0; r.value = Math.min(+r.max, v); });
    $$('#horizon [data-h]').forEach((b) => b.classList.toggle('on', b.dataset.h === $('#u-months').value));
    $('#infl-out').textContent = `${nf1.format(parseFloat($('#u-infl').value) || 0)}% / év`;
    const on = Math.round(parseFloat($('#u-onnet').value) || 0);
    $('#onnet-out').textContent = `${on}%`;
    $('#offnet-out').textContent = `${100 - on}%`;
    const disc = ['Telekom', 'Yettel', 'One'].filter((o) => $('#d-' + o).checked).length;
    const abroad = (parseFloat($('#u-euc').value) || 0) + (parseFloat($('#u-wc').value) || 0);
    $('#adv-badge').textContent = `${$('#u-months').value} hó · ${on}% hálón belül · ${disc ? `${disc} kedvezmény` : 'kedvezmények nélkül'}${abroad ? ` · ${nf0.format(abroad)} perc külföldre` : ''}`;
    // aktív profil
    const key = [$('#u-min').value, $('#u-sms').value, $('#u-data').value].map((x) => String(parseFloat(x) || 0)).join(',');
    let name = 'Egyéni beállítás';
    $$('.preset').forEach((b) => { const hit = b.dataset.p === key; b.classList.toggle('on', hit); if (hit) name = 'Profil: ' + b.dataset.name; });
    $('#profile-label').textContent = name;
  }
  function settingsChanged() { syncRanges(); }
  function bindSettingsUI() {
    $$('.range[data-for]').forEach((r) => r.addEventListener('input', () => {
      const t = $('#' + r.dataset.for);
      t.value = r.value;
      t.dispatchEvent(new Event('input'));
    }));
    $$('#horizon [data-h]').forEach((b) => b.addEventListener('click', () => {
      $('#u-months').value = b.dataset.h;
      $('#u-months').dispatchEvent(new Event('change'));
    }));
    $$('.preset').forEach((b) => b.addEventListener('click', () => {
      const [m, sm, d] = b.dataset.p.split(',');
      $('#u-min').value = m; $('#u-sms').value = sm; $('#u-data').value = d;
      saveSettings(); syncRanges(); refresh();
    }));
    $$('[data-open-method]').forEach((b) => b.addEventListener('click', () => { const d = $('#method-modal'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }));
    $$('[data-close-method]').forEach((b) => b.addEventListener('click', () => $('#method-modal').close()));
    $('#method-modal').addEventListener('click', (e) => { if (e.target.id === 'method-modal') e.target.close(); });
    syncRanges();
  }

  // ---------- végigvezető bemutató (clickthrough)
  const TOUR = [
    { sel: '#settings .usage', view: 'lista', title: 'Kezdd itt', text: 'Írd be, mennyit netezel, telefonálsz és SMS-ezel egy hónapban. Minden számítás ebből indul. A „További beállítások” alatt időtávot, díjemelést és kedvezményeket is megadhatsz.' },
    { sel: '#list .plan', view: 'lista', title: 'A neked megfelelő csomagok', text: 'A lista a becsült havi költség szerint rendez, legfelül a neked legolcsóbb, ami belefér a keretedbe. A sávok mutatják, mennyit használsz a keretből; narancs, ha túllépnéd. A „+ Összehasonlít” gombbal teheted egymás mellé a csomagokat, a nyíllal nyílnak le a részletek.', open: true },
    { sel: '#tab-cmp', view: 'lista', title: 'Összehasonlítás', text: 'A kiválasztott csomagokat itt teheted egymás mellé, akármennyit. A soronként legjobb értéket zölddel jelöljük.' },
    { sel: '#tab-sw', view: 'lista', title: 'Mennyit spórolnék?', text: 'Add meg a mostani csomagodat (a régi Vodafone-neveket is felismeri), és megmutatjuk, mennyit spórolnál egy váltással egy év alatt.' },
    { sel: '#tab-hh', view: 'lista', title: 'Az egész háztartás', text: 'Több mobil, otthoni internet és TV együtt: kiszámoljuk mindhárom szolgáltatónál a csomagkedvezményekkel, és összevetjük a mostani számláddal.' }
  ];
  let tourI = 0;
  function tourShow() {
    const st = TOUR[tourI];
    if (st.view && view !== st.view) location.hash = '#lista';
    const el = $(st.sel);
    if (!el) { tourEnd(); return; }
    if (st.open && el.classList.contains('plan')) toggleCard(el, true);
    el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    setTimeout(() => {
      const r = el.getBoundingClientRect();
      const pad = 8;
      const spot = $('#tour-spot');
      spot.style.top = `${r.top - pad}px`;
      spot.style.left = `${r.left - pad}px`;
      spot.style.width = `${r.width + pad * 2}px`;
      spot.style.height = `${r.height + pad * 2}px`;
      const pop = $('#tour-pop');
      $('#tour-step').textContent = `${tourI + 1} / ${TOUR.length}`;
      $('#tour-title').textContent = st.title;
      $('#tour-text').textContent = st.text;
      $('#tour-prev').disabled = tourI === 0;
      $('#tour-next').textContent = tourI === TOUR.length - 1 ? 'Kész' : 'Tovább';
      const below = r.bottom + 220 < innerHeight;
      const w = Math.min(360, innerWidth - 32);
      pop.style.width = `${w}px`;
      pop.style.left = `${Math.max(16, Math.min(r.left, innerWidth - w - 16))}px`;
      pop.style.top = below ? `${r.bottom + pad + 10}px` : `${Math.max(16, r.top - pad - 10 - pop.offsetHeight)}px`;
      $('#tour-next').focus();
    }, 380);
  }
  function tourStart() {
    tourI = 0;
    $('#tour').hidden = false;
    document.body.classList.add('touring');
    tourShow();
  }
  function tourEnd() {
    $('#tour').hidden = true;
    document.body.classList.remove('touring');
    try { localStorage.setItem('mobiltarifa.tour.v1', 'done'); } catch (e) { /* nem kötelező */ }
  }
  function bindTour() {
    $('#tour-btn').addEventListener('click', tourStart);
    $('#tour-next').addEventListener('click', () => { if (tourI < TOUR.length - 1) { tourI++; tourShow(); } else tourEnd(); });
    $('#tour-prev').addEventListener('click', () => { if (tourI > 0) { tourI--; tourShow(); } });
    $('#tour-skip').addEventListener('click', tourEnd);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#tour').hidden) tourEnd(); });
    addEventListener('resize', () => { if (!$('#tour').hidden) tourShow(); });
    $('#start-btn').addEventListener('click', (e) => {
      e.preventDefault();
      location.hash = '#lista';
      $('#settings').scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => $('#u-data').focus({ preventScroll: true }), 400);
    });
  }

  function meta() {
    const parts = Object.values(SOURCES).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title.split('–')[0].trim())}</a> (${esc(s.date)})`);
    const counts = ['Yettel', 'Telekom', 'One'].map((o) => `${o}: ${packages.filter((p) => p.op === o).length}`).join(' · ');
    $('#meta').innerHTML = `${packages.length} csomag (${counts}). Források: ${parts.join(', ')}.`;
    $('#hero-count').textContent = packages.length;
    $('#footer-report').href = reportUrl(null);
  }

  const SET_KEY = 'mobiltarifa.settings.v1';
  function saveSettings() {
    try {
      const o = {};
      $$('#settings input, #settings select').forEach((el) => { o[el.id] = el.type === 'checkbox' ? el.checked : el.value; });
      localStorage.setItem(SET_KEY, JSON.stringify(o));
    } catch (e) { /* nem kötelező */ }
  }
  function loadSettings() {
    try {
      const o = JSON.parse(localStorage.getItem(SET_KEY) || '{}');
      for (const [id, v] of Object.entries(o)) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.type === 'checkbox') el.checked = !!v; else el.value = v;
      }
      const cur = localStorage.getItem(CUR_KEY);
      if (cur && byName[cur]) $('#sw-cur').value = cur;
    } catch (e) { /* nem kötelező */ }
  }
  $('#sw-list').innerHTML = Object.keys(byName).sort((a, b) => a.localeCompare(b, 'hu')).map((n) => `<option value="${esc(n)}">${byName[n].name !== n ? 'ma: ' + esc(byName[n].name) : ''}</option>`).join('');

  $('#guide-cov').innerHTML = ['Yettel', 'Telekom', 'One'].map((op) => covLink(op, op + ' lefedettségi térkép')).join(' ');
  $('#u-wdest').innerHTML = INTL.dest.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('');
  meta();
  loadSettings();
  loadHH();
  renderMembers();
  loadSel();
  bind();
  syncSelection();
  route();

  // Csomagoldalról érkezve (?csomag=<slug>) rákeresünk a csomagra, és lenyitjuk
  const deep = new URLSearchParams(location.search).get('csomag');
  if (deep) {
    fetch('slugs.json').then((r) => r.json()).then((map) => {
      const name = map[deep];
      if (!name) return;
      $('#q').value = name;
      render();
      const first = $('#list .plan');
      if (first) { toggleCard(first, true); first.scrollIntoView({ block: 'center' }); }
    }).catch(() => {});
  }
})();
