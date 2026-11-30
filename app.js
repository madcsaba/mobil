(function () {
  'use strict';
  const { SOURCES, FEE_LABEL, packages, U } = window.TARIFA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const MAX_CMP = 4;
  const selected = new Set();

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
    renderCompare();
  }

  function renderCompare() {
    const btn = $('#cmp-btn');
    btn.textContent = `Kiválasztottak összevetése (${selected.size})`;
    btn.disabled = selected.size < 2;
    const sec = $('#cmp');
    if (sec.hidden) return;
    const list = packages.filter((p) => selected.has(p.id));
    if (list.length < 2) { sec.hidden = true; return; }
    const u = usage();
    const evs = list.map((p) => evaluate(p, u));

    const numBest = (vals, higher) => {
      const nums = vals.map((v) => (v === U ? Infinity : v)).filter((v) => typeof v === 'number' && !isNaN(v));
      if (!nums.length) return null;
      return higher ? Math.max(...nums) : Math.min(...nums);
    };
    const row = (label, cells, vals, higher) => {
      const b = vals ? numBest(vals, higher) : null;
      return `<tr><th scope="row">${label}</th>${cells.map((c, i) => {
        const v = vals ? (vals[i] === U ? Infinity : vals[i]) : null;
        const hl = b != null && v === b && vals.filter((x) => (x === U ? Infinity : x) === b).length < vals.length;
        return `<td class="${hl ? 'hl' : ''}">${c}</td>`;
      }).join('')}</tr>`;
    };

    const html = [];
    html.push(`<thead><tr><th></th>${list.map((p) => `<th scope="col">${esc(p.name)}</th>`).join('')}</tr></thead><tbody>`);
    html.push(row('Szolgáltató', list.map((p) => `<span class="op op-${p.op}">${p.op}</span>`)));
    html.push(row('Állapot', list.map((p) => (p.st === 'e' ? 'forgalmazott' : 'lezárt (régi)'))));
    html.push(row('Havidíj', list.map((p) => `${ft(p.fee)}<br><small class="muted">${esc(FEE_LABEL[p.op].fee)}</small>`), list.map((p) => p.fee), false));
    html.push(row('Kedvezményes havidíj', list.map((p) => (p.alt == null || p.alt === p.fee ? '–' : `${ft(p.alt)}<br><small class="muted">${esc(FEE_LABEL[p.op].alt)}</small>`))));
    html.push(row('Becsült havi költség', evs.map((e) => (e.cost == null ? '?' : ft(e.cost)) + (e.fits ? '' : `<br><small class="cost-bad">${esc(e.reasons.join(', '))}</small>`)), evs.map((e) => (e.cost == null ? NaN : e.cost)), false));
    html.push(row('Belföldi net', list.map((p) => gb(p.data)), list.map((p) => p.data), true));
    html.push(row('EU roaming net', list.map((p) => gb(p.eu)), list.map((p) => p.eu), true));
    html.push(row('Perc (bármely hálózat)', list.map((p) => (p.cat === 'net' ? '–' : qty(p.min, p.units ? 'egység (perc+SMS)' : 'perc'))), list.map((p) => (p.cat === 'net' ? NaN : p.min)), true));
    html.push(row('Percdíj kereten felül', list.map((p) => (p.cat === 'net' ? '–' : p.min === U ? '–' : p.minFee == null ? '?' : p.minFee + ' Ft'))));
    html.push(row('SMS a díjban', list.map((p) => (p.cat === 'net' ? '–' : qty(p.sms, 'db')))));
    html.push(row('SMS-díj', list.map((p) => (p.smsFee == null ? '?' : p.sms === U ? '–' : String(p.smsFee).replace('.', ',') + ' Ft'))));
    html.push(row('Ft / GB', list.map((p) => { const v = ftPerGb(p); return v == null ? (p.data === U ? 'korlátlan' : '?') : nf0.format(v) + ' Ft'; }), null));
    html.push(row('Összetevők', list.map((p) => (p.parts ? p.parts.map((x) => `${esc(x.name)}: ${ft(x.fee)}`).join('<br>') : '–'))));
    html.push(row('Megjegyzés', list.map((p) => esc(p.note || '–'))));
    html.push(row('Forrás', list.map((p) => { const s = SOURCES[p.src]; return `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a><br><small class="muted">hatályos: ${esc(s.date)} · ${esc(p.sec)}</small>`; })));
    html.push('</tbody>');
    $('#cmp-tbl').innerHTML = html.join('');
  }

  // ---------- események
  function bind() {
    $$('input, select').forEach((el) => {
      if (el.closest('#tbl')) return;
      // Szövegmezőnél csak az 'input' esemény: a 'change' a fókusz elvesztésekor is
      // lefutna, és újrarajzolná a táblát éppen egy kattintás közben.
      const isText = el.tagName === 'INPUT' && el.type !== 'checkbox';
      el.addEventListener(isText ? 'input' : 'change', render);
    });
    $('#tbl tbody').addEventListener('change', (e) => {
      const id = e.target.dataset && e.target.dataset.id;
      if (!id) return;
      if (e.target.checked) {
        if (selected.size >= MAX_CMP) {
          e.target.checked = false;
          $('#cmp-btn').textContent = `Legfeljebb ${MAX_CMP} csomag vethető össze`;
          setTimeout(renderCompare, 2000);
          return;
        }
        selected.add(id);
      } else selected.delete(id);
      renderCompare();
    });
    $('#cmp-btn').addEventListener('click', () => {
      $('#cmp').hidden = false;
      renderCompare();
      $('#cmp').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#cmp-clear').addEventListener('click', () => {
      selected.clear();
      $('#cmp').hidden = true;
      render();
    });
  }

  function meta() {
    const parts = Object.values(SOURCES).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title.split('–')[0].trim())}</a> (${esc(s.date)})`);
    const counts = ['Yettel', 'Telekom', 'One'].map((o) => `${o}: ${packages.filter((p) => p.op === o).length}`).join(' · ');
    $('#meta').innerHTML = `${packages.length} csomag (${counts}). Források: ${parts.join(', ')}.`;
  }

  meta();
  bind();
  render();
})();
