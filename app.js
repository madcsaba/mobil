(function () {
  'use strict';
  const { SOURCES, FEE_LABEL, packages, U } = window.TARIFA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const selected = new Set();
  const byId = {};
  const byName = {};
  packages.forEach((p) => { byId[p.id] = p; byName[p.name] = p; });

  // ---------- formázás
  const nf0 = new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 1 });
  const ft = (v) => (v == null ? '?' : nf0.format(Math.round(v)) + ' Ft');
  const gb = (v) => (v == null ? '?' : v === U ? 'korlátlan' : v < 1 ? nf0.format(v * 1000) + ' MB' : nf1.format(v) + ' GB');
  const qty = (v, unit) => (v == null ? '?' : v === U ? 'korlátlan' : v === 0 ? '–' : nf0.format(v) + (unit ? ' ' + unit : ''));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- számítás
  function usage() {
    const n = (id) => Math.max(0, parseFloat($(id).value) || 0);
    return { data: n('#u-data'), min: n('#u-min'), sms: n('#u-sms'), eu: n('#u-eu') };
  }

  // Becsült havi költség + belefér-e a keretbe
  function evaluate(p, u) {
    let extra = 0;
    let unknown = false;
    const reasons = [];

    if (p.cat === 'net' && u.min > 0) {
      reasons.push('hívás nem lehetséges');
    }

    if (p.units) {
      // Telekom: közös perc+SMS egység
      const over = Math.max(0, u.min + u.sms - p.min);
      if (over > 0) {
        if (p.minFee == null) unknown = true; else extra += over * p.minFee;
      }
    } else {
      if (p.cat !== 'net' || u.min === 0) {
        const overMin = p.min === U ? 0 : Math.max(0, u.min - (p.min || 0));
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
    if (u.eu > 0) {
      if (p.eu == null) reasons.push('EU-keret ismeretlen');
      else if (p.eu !== U && u.eu > p.eu) reasons.push('kevés az EU-net');
    }

    return {
      cost: unknown ? null : p.fee + extra,
      extra,
      fits: reasons.length === 0,
      reasons
    };
  }

  const ftPerGb = (p) => (p.data === U || !p.data ? null : p.fee / p.data);

  // ---------- szűrés, rendezés
  function filters() {
    const vals = (name) => $$(`input[name="${name}"]:checked`).map((i) => i.value);
    return {
      ops: vals('op'),
      st: vals('st').map((s) => (s === 'ertekesitheto' ? 'e' : 'l')),
      cat: vals('cat').map((c) => (c === 'mobilinternet' ? 'net' : 'hang')),
      q: $('#q').value.trim().toLowerCase(),
      sort: $('#sort').value,
      fits: $('#fits').checked
    };
  }

  function sortKey(sort, p, ev) {
    switch (sort) {
      case 'fee': return p.fee;
      case 'data': return -(p.data === U ? 1e9 : p.data || 0);
      case 'ftgb': { const v = ftPerGb(p); return v == null ? (p.data === U ? -1 : 1e12) : v; }
      case 'name': return p.name;
      default: return ev.cost == null ? 1e12 : ev.cost + (ev.fits ? 0 : 1e9);
    }
  }

  // ---------- megjelenítés
  function render() {
    const f = filters();
    const u = usage();
    let rows = packages
      .filter((p) => f.ops.includes(p.op) && f.st.includes(p.st) && f.cat.includes(p.cat))
      .filter((p) => !f.q || p.name.toLowerCase().includes(f.q) || (p.note || '').toLowerCase().includes(f.q))
      .map((p) => ({ p, ev: evaluate(p, u) }));
    if (f.fits) rows = rows.filter((r) => r.ev.fits);

    rows.sort((a, b) => {
      const ka = sortKey(f.sort, a.p, a.ev);
      const kb = sortKey(f.sort, b.p, b.ev);
      if (typeof ka === 'string') return ka.localeCompare(kb, 'hu');
      return ka - kb || a.p.fee - b.p.fee;
    });

    // legolcsóbb, ami belefér
    let bestId = null;
    let best = Infinity;
    for (const r of rows) if (r.ev.fits && r.ev.cost != null && r.ev.cost < best) { best = r.ev.cost; bestId = r.p.id; }

    const tb = $('#tbl tbody');
    tb.innerHTML = rows.map(({ p, ev }) => {
      const per = ftPerGb(p);
      const costCls = ev.cost == null ? '' : ev.fits ? 'cost-ok' : 'cost-bad';
      const costTxt = ev.cost == null ? '?' : ft(ev.cost);
      const why = ev.fits ? (ev.extra > 0 ? `+${ft(ev.extra)} kereten felül` : '') : ev.reasons.join(', ');
      const minTxt = p.cat === 'net' ? '–' : qty(p.min, p.units ? 'egység' : 'perc');
      return `<tr class="${p.id === bestId ? 'best' : ''}">
        <td class="c-sel"><input type="checkbox" data-id="${p.id}" aria-label="${esc(p.name)} kiválasztása" ${selected.has(p.id) ? 'checked' : ''}></td>
        <td class="pkg">${esc(p.name)}${p.note ? `<small>${esc(p.note)}</small>` : ''}</td>
        <td class="op op-${p.op}">${p.op}</td>
        <td><span class="badge ${p.st === 'e' ? 'ertekesitheto' : 'lezart'}">${p.st === 'e' ? 'forgalmazott' : 'lezárt'}</span></td>
        <td class="num">${ft(p.fee)}</td>
        <td class="num">${gb(p.data)}</td>
        <td class="num">${minTxt}</td>
        <td class="num">${p.cat === 'net' ? '–' : qty(p.sms, 'db')}</td>
        <td class="num">${gb(p.eu)}</td>
        <td class="num">${per == null ? (p.data === U ? '–' : '?') : nf0.format(per)}</td>
        <td class="num"><span class="${costCls}">${costTxt}</span>${why ? `<small class="muted" style="display:block">${esc(why)}</small>` : ''}</td>
      </tr>`;
    }).join('');

    $('#count').textContent = `(${rows.length} / ${packages.length})`;
    $('#empty').hidden = rows.length > 0;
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
    updatePickCounts();
    if (view === 'cmp') renderCompare();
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
  function route() {
    view = location.hash === '#osszehasonlitas' ? 'cmp' : 'lista';
    $('#view-lista').hidden = view !== 'lista';
    $('#view-cmp').hidden = view !== 'cmp';
    $('#tab-lista').setAttribute('aria-selected', String(view === 'lista'));
    $('#tab-cmp').setAttribute('aria-selected', String(view === 'cmp'));
    if (view === 'cmp') { renderPicker(); renderCompare(); } else render();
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
        .filter((p) => !q || p.name.toLowerCase().includes(q) || selected.has(p.id))
        .sort((a, b) => (b.st === 'e') - (a.st === 'e') || a.fee - b.fee);
      if (!items.length) continue;
      const nSel = items.filter((p) => selected.has(p.id)).length;
      html.push(`<details class="pick-group" ${q || nSel ? 'open' : ''}><summary><span class="op op-${op}">${op}</span> <span class="muted pick-count">${items.length} csomag${nSel ? ` · ${nSel} kiválasztva` : ''}</span></summary><ul>`);
      for (const p of items) {
        html.push(`<li><label class="pick-item"><input type="checkbox" data-id="${p.id}" ${selected.has(p.id) ? 'checked' : ''}>
          <span class="pick-name">${esc(p.name.replace(/^(Yettel|Telekom|One) /, ''))}</span>
          <span class="pick-meta">${p.st === 'e' ? '' : '<span class="badge lezart">lezárt</span> '}${ft(p.fee)}</span></label></li>`);
      }
      html.push('</ul></details>');
    }
    $('#pick-list').innerHTML = html.join('') || '<p class="muted">Nincs találat.</p>';
  }

  // ---------- összehasonlító táblázat
  function renderCompare() {
    const u = usage();
    let list = packages.filter((p) => selected.has(p.id)).map((p) => ({ p, ev: evaluate(p, u) }));
    const order = [...selected];
    const s = $('#cmp-sort').value;
    const num = (v) => (v === U ? 1e9 : v == null ? -1 : v);
    list.sort((a, b) => {
      if (s === 'fee') return a.p.fee - b.p.fee;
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
    html.push(row('Becsült havi költség', evs.map((e) => (e.cost == null ? '?' : `<strong>${ft(e.cost)}</strong>`) + (e.fits ? (e.extra > 0 ? `<br><small class="muted">+${ft(e.extra)} kereten felül</small>` : '') : `<br><small class="cost-bad">${esc(e.reasons.join(', '))}</small>`)), evs.map((e) => (e.cost == null || !e.fits ? NaN : e.cost)), false, true));
    html.push(row('Állapot', ps.map((p) => `<span class="badge ${p.st === 'e' ? 'ertekesitheto' : 'lezart'}">${p.st === 'e' ? 'forgalmazott' : 'lezárt'}</span>`)));
    html.push(row('Havidíj', ps.map((p) => `${ft(p.fee)}<br><small class="muted">${esc(FEE_LABEL[p.op].fee)}</small>`), ps.map((p) => p.fee), false, true));
    html.push(row('Kedvezményes havidíj', ps.map((p) => (p.alt == null || p.alt === p.fee ? '–' : `${ft(p.alt)}<br><small class="muted">${esc(FEE_LABEL[p.op].alt)}</small>`)), ps.map((p) => (p.alt == null ? NaN : p.alt)), false));
    html.push(row('Belföldi net', ps.map((p) => gb(p.data)), ps.map((p) => p.data), true));
    html.push(row('EU roaming net', ps.map((p) => gb(p.eu)), ps.map((p) => (p.eu == null ? NaN : p.eu)), true));
    html.push(row('Perc (bármely hálózat)', ps.map((p) => (p.cat === 'net' ? 'nincs hívás' : qty(p.min, p.units ? 'egység (perc+SMS)' : 'perc'))), ps.map((p) => (p.cat === 'net' ? NaN : p.min)), true));
    html.push(row('Percdíj kereten felül', ps.map((p) => (p.cat === 'net' || p.min === U ? '–' : p.minFee == null ? '?' : p.minFee + ' Ft'))));
    html.push(row('SMS a díjban', ps.map((p) => (p.cat === 'net' ? '–' : qty(p.sms, 'db')))));
    html.push(row('SMS-díj', ps.map((p) => (p.smsFee == null ? '?' : p.sms === U ? '–' : String(p.smsFee).replace('.', ',') + ' Ft'))));
    html.push(row('Ft / GB', ps.map((p) => { const v = ftPerGb(p); return v == null ? (p.data === U ? 'korlátlan net' : '?') : nf0.format(v) + ' Ft'; })));
    html.push(row('Összetevők', ps.map((p) => (p.parts ? p.parts.map((x) => `${esc(x.name)}: ${ft(x.fee)}`).join('<br>') : '–'))));
    html.push(row('Megjegyzés', ps.map((p) => esc(p.note || '–'))));
    html.push(row('Forrás', ps.map((p) => { const so = SOURCES[p.src]; return `<a href="${esc(so.url)}" target="_blank" rel="noopener">${esc(so.title.split('–')[0].trim())}</a><br><small class="muted">${esc(so.date)} · ${esc(p.sec)}</small>`; }), null, false, true));
    html.push('</tbody>');
    $('#cmp-tbl').innerHTML = html.join('');
  }

  // ---------- események
  function bind() {
    const on = (el, fn) => {
      const isText = el.tagName === 'INPUT' && el.type !== 'checkbox';
      // Szövegmezőnél csak 'input': a 'change' a fókusz elvesztésekor is lefutna,
      // és újrarajzolná a táblát éppen egy kattintás közben.
      el.addEventListener(isText ? 'input' : 'change', fn);
    };
    $$('.usage input').forEach((el) => on(el, () => (view === 'cmp' ? renderCompare() : render())));
    $$('.filters input, .filters select').forEach((el) => on(el, render));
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
  }

  function meta() {
    const parts = Object.values(SOURCES).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title.split('–')[0].trim())}</a> (${esc(s.date)})`);
    const counts = ['Yettel', 'Telekom', 'One'].map((o) => `${o}: ${packages.filter((p) => p.op === o).length}`).join(' · ');
    $('#meta').innerHTML = `${packages.length} csomag (${counts}). Források: ${parts.join(', ')}.`;
  }

  meta();
  loadSel();
  bind();
  syncSelection();
  route();
})();
