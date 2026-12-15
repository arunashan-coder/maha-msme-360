"use strict";
/* MAHA-MSME 360 — single-file app. Embedded research data is read-only; personal data lives in localStorage
   under PKEY and is never mixed into research records (imported rows are tagged origin:"Imported"). */
const D = JSON.parse(document.getElementById('data').textContent);
const GEO = JSON.parse(document.getElementById('geo').textContent);
const PKEY = 'mm360_personal_v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SRC = Object.fromEntries(D.sources.map(s => [s.id, s]));
const DIST = Object.fromEntries(D.districts.map(d => [d.id, d]));
const distByName = n => D.districts.find(d => d.name === n || d.aliases.includes(n));

/* ---------------- personal storage (wrapped; browser storage can be unavailable) ---------------- */
let P = { bookmarks: {}, crm: [], log: [], imports: { people: [], projects: [], schemes: [] }, weights: null, dweights: null, views: {} };
try { const raw = localStorage.getItem(PKEY); if (raw) P = Object.assign(P, JSON.parse(raw)); } catch (e) { }
let storageOK = true;
function save() { try { localStorage.setItem(PKEY, JSON.stringify(P)); } catch (e) { storageOK = false; toast('Browser storage unavailable — use Backup to keep your notes'); } }
function logChange(msg) { P.log.unshift({ t: new Date().toISOString(), msg }); P.log = P.log.slice(0, 300); save(); }

/* ---------------- formatting ---------------- */
const inr = n => n == null ? null : Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
function crore(n) { if (n == null) return null; if (Math.abs(n) >= 100000) return '₹' + inr(Math.round(n / 1000) / 100) + ' lakh cr'; return '₹' + inr(n) + ' cr'; }
function fmtVal(v, unit) {
  if (v == null) return '<span class="na">Data unavailable</span>';
  if (unit === 'Rs crore') return crore(v);
  if (unit === 'Rs') return '₹' + inr(v);
  if (unit === '%' || unit === '% of GSDP') return v + '%';
  if (unit === 'USD million') return 'US$' + inr(Math.round(v / 10) / 100) + ' bn';
  if (typeof v === 'number' && v >= 100000) return (v / 100000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' lakh';
  return inr(v);
}
const chip = s => s ? `<span class="chip st-${esc(String(s).split(' ')[0])}" title="${esc(statusHelp[String(s).split(' ')[0]] || '')}">${statusIcon[String(s).split(' ')[0]] || '•'} ${esc(s)}</span>` : '';
const statusIcon = { Verified: '✔', Corroborated: '≈', Estimated: '∑', Historical: '⌛', Unverified: '?', Unavailable: '∅', Disputed: '⚠', Revised: '↻', Analyst: '✎' };
const statusHelp = { Verified: 'Directly supported by authoritative primary evidence', Corroborated: 'Supported by credible secondary sources', Estimated: 'Calculated using a disclosed method', Historical: 'Valid for an earlier period, not updated', Unverified: 'Insufficient documentary support', Unavailable: 'No reliable public information found', Disputed: 'Sources conflict or prior claim contradicted', Revised: 'Prior claim replaced by newer verified value', Analyst: 'Analytical concept or judgement, not a fact' };
function srcLinks(ids) {
  if (!ids) return '<span class="tiny">no source</span>';
  return String(ids).split(';').filter(Boolean).map(id => { const s = SRC[id.trim()]; return s ? `<a href="#" data-src="${s.id}" title="${esc(s.title)}">${s.id}</a>` : esc(id); }).join(', ');
}
function toast(m) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast._t); toast._t = setTimeout(() => t.style.display = 'none', 2600); }

/* ---------------- tooltip ---------------- */
const tip = $('#tip');
function showTip(e, html) { tip.innerHTML = html; tip.style.display = 'block'; const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8); const y = Math.min(e.clientY + 14, innerHeight - tip.offsetHeight - 8); tip.style.left = x + 'px'; tip.style.top = y + 'px'; }
function hideTip() { tip.style.display = 'none'; }
document.addEventListener('mousemove', e => { const t = e.target.closest('[data-tip]'); if (t) showTip(e, t.getAttribute('data-tip')); else hideTip(); });

/* ---------------- charts (SVG, single axis, thin marks) ---------------- */
function hbar(rows, { width = 520, valueFmt = inr, color = 'var(--series-1)', label = '', max } = {}) {
  const rh = 22, pad = 150, w = width, h = rows.length * rh + 24; const m = (max ?? Math.max(...rows.map(r => r.v ?? 0))) || 1;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(label)}">`;
  rows.forEach((r, i) => {
    const y = i * rh + 4, bw = r.v == null ? 0 : Math.max(2, (w - pad - 70) * r.v / m);
    s += `<text x="${pad - 8}" y="${y + 13}" text-anchor="end">${esc(r.k)}</text>`;
    if (r.v == null) s += `<text x="${pad}" y="${y + 13}" style="fill:var(--critical);font-style:italic">unavailable</text>`;
    else s += `<rect x="${pad}" y="${y + 3}" width="${bw}" height="13" rx="3" fill="${r.c || color}" data-tip="<b>${esc(r.k)}</b><br>${esc(valueFmt(r.v))}${r.t ? '<br>' + esc(r.t) : ''}"></rect><text x="${pad + bw + 6}" y="${y + 13}" style="fill:var(--text-primary)">${esc(valueFmt(r.v))}</text>`;
  });
  return s + `<line x1="${pad}" x2="${pad}" y1="0" y2="${h - 18}" stroke="var(--line-2)"/></svg>`;
}
function columns(labels, vals, { width = 560, height = 210, valueFmt = inr, color = 'var(--series-1)', label = '', note = [] } = {}) {
  const pl = 54, pb = 34, pt = 12, w = width, h = height, n = labels.length, m = Math.max(...vals.filter(v => v != null)) * 1.12 || 1;
  const cw = (w - pl - 10) / n, bw = Math.min(46, cw * 0.6);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(label)}">`;
  for (let g = 0; g <= 4; g++) { const v = m * g / 4, y = h - pb - (h - pb - pt) * g / 4; s += `<line x1="${pl}" x2="${w - 6}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${pl - 6}" y="${y + 4}" text-anchor="end">${esc(valueFmt(v, true))}</text>`; }
  labels.forEach((L, i) => {
    const x = pl + i * cw + (cw - bw) / 2, v = vals[i];
    if (v != null) { const bh = (h - pb - pt) * v / m; s += `<path d="M${x},${h - pb} V${h - pb - bh + 4} q0,-4 4,-4 h${bw - 8} q4,0 4,4 V${h - pb} Z" fill="${(note[i] && note[i].c) || color}" data-tip="<b>${esc(L)}</b><br>${esc(valueFmt(v))}${note[i] && note[i].t ? '<br>' + esc(note[i].t) : ''}"/>`; }
    s += `<text x="${x + bw / 2}" y="${h - pb + 14}" text-anchor="middle">${esc(L)}</text>`;
  });
  return s + `<line x1="${pl}" x2="${w - 6}" y1="${h - pb}" y2="${h - pb}" stroke="var(--line-2)"/></svg>`;
}
function stacked(rows, keys, colors, { width = 560, label = '' } = {}) {
  const rh = 26, pad = 130, w = width, h = rows.length * rh + 10; let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(label)}">`;
  rows.forEach((r, i) => {
    const y = i * rh + 4, tot = keys.reduce((a, k) => a + r[k], 0); let x = pad; s += `<text x="${pad - 8}" y="${y + 13}" text-anchor="end">${esc(r.name)}</text>`;
    keys.forEach((k, j) => { const bw = (w - pad - 10) * r[k] / tot; s += `<rect x="${x}" y="${y + 3}" width="${Math.max(0, bw - 2)}" height="14" rx="2" fill="${colors[j]}" data-tip="<b>${esc(r.name)}</b><br>${esc(k)}: ${inr(r[k])} (${(100 * r[k] / tot).toFixed(1)}%)"/>`; if (bw > 44) s += `<text x="${x + 5}" y="${y + 14}" style="fill:#fff;font-size:10px">${(100 * r[k] / tot).toFixed(0)}%</text>`; x += bw; });
  });
  return s + '</svg>';
}

/* ---------------- map ---------------- */
function project(geo) {
  let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9; const k = Math.cos(19 * Math.PI / 180);
  const each = (c, f) => typeof c[0] === 'number' ? f(c) : c.forEach(x => each(x, f));
  geo.features.forEach(f => each(f.geometry.coordinates, ([x, y]) => { x *= k; minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }));
  const W = 640, H = W * (maxy - miny) / (maxx - minx);
  const P2 = ([x, y]) => [((x * k - minx) / (maxx - minx) * W).toFixed(1), ((maxy - y) / (maxy - miny) * H).toFixed(1)];
  const paths = geo.features.map(f => {
    const g = f.geometry; const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    const d = polys.map(poly => poly.map(ring => 'M' + ring.map(p => P2(p).join(',')).join('L') + 'Z').join('')).join('');
    let cx = 0, cy = 0, n = 0; polys[0][0].forEach(p => { const q = P2(p); cx += +q[0]; cy += +q[1]; n++; });
    return { name: f.properties.n, d, cx: cx / n, cy: cy / n };
  });
  return { W, H, paths };
}
const MAP = project(GEO);
const LAYERS = {
  total: { label: 'Udyam registrations (to Dec 2023)', get: d => d.udyam_dec2023.total, fmt: v => inr(v) },
  share: { label: 'Share of state registrations (%)', get: d => d.share_of_state_pct, fmt: v => v + '%' },
  smallmed: { label: 'Small + medium share of registrations (%)', get: d => d.small_medium_share_pct, fmt: v => v + '%' },
  smcount: { label: 'Small + medium enterprises (count)', get: d => d.udyam_dec2023.small + d.udyam_dec2023.medium, fmt: v => inr(v) },
  odop: { label: 'ODOP products identified (count)', get: d => d.odop.length, fmt: v => v },
  score: { label: 'District ranking score (current weights)', get: d => (districtScores()[d.id] || {}).score, fmt: v => v == null ? '—' : v.toFixed(1) },
  cdratio: { label: 'Credit-deposit ratio (district)', get: d => null, fmt: v => v },
  exportshare: { label: 'Share of state export value, FY2024-25 (%, top ten only, unverified)', get: d => d.exports_fy25 ? d.exports_fy25.share_pct : null, fmt: v => v + '%' },
};
function mapValue(path, layer) {
  if (path.name === 'Mumbai') { const a = distByName('Mumbai City'), b = distByName('Mumbai Suburban'); const va = layer.get(a), vb = layer.get(b); if (va == null || vb == null) return null; return ['total', 'smcount', 'exportshare'].includes(layerKey(layer)) ? +(va + vb).toFixed(2) : (va + vb) / 2; }
  const d = distByName(path.name); return d ? layer.get(d) : null;
}
function layerKey(l) { return Object.keys(LAYERS).find(k => LAYERS[k] === l); }
function renderMap(layerName, selected = []) {
  const L = LAYERS[layerName]; const vals = MAP.paths.map(p => mapValue(p, L)); const nn = vals.filter(v => v != null).sort((a, b) => a - b);
  const cuts = nn.length ? [0.2, 0.4, 0.6, 0.8].map(q => nn[Math.floor(q * (nn.length - 1))]) : [];
  const cls = v => v == null ? 'var(--nodata)' : `var(--seq-${1 + cuts.filter(c => v > c).length})`;
  let s = `<svg class="map" viewBox="0 0 ${MAP.W} ${MAP.H.toFixed(0)}" width="100%" role="img" aria-label="Maharashtra district map: ${esc(L.label)}">`;
  MAP.paths.forEach((p, i) => {
    const v = vals[i]; const nm = p.name === 'Mumbai' ? 'Mumbai City + Mumbai Suburban' : (distByName(p.name) || {}).name || p.name;
    const sel = selected.some(n => (distByName(n) || {}).map_name === p.name) ? ' sel' : '';
    s += `<path class="${sel}" d="${p.d}" fill="${cls(v)}" data-map="${esc(p.name)}" data-tip="<b>${esc(nm)}</b><br>${esc(L.label)}: ${v == null ? 'Data unavailable' : esc(L.fmt(v))}"/>`;
  });
  MAP.paths.forEach(p => { if (!['Mumbai'].includes(p.name)) s += `<text x="${p.cx}" y="${p.cy}" text-anchor="middle" style="font-size:8.5px;pointer-events:none;fill:var(--text-primary);stroke:var(--surface-1);stroke-width:2.2px;paint-order:stroke;stroke-linejoin:round">${esc((distByName(p.name) || {}).name || p.name).replace('Chhatrapati Sambhajinagar', 'Chh. Sambhajinagar')}</text>`; });
  s += '</svg>';
  let leg = '<div class="legend">';
  if (nn.length) { const b = [nn[0], ...cuts, nn[nn.length - 1]]; for (let i = 0; i < 5; i++) leg += `<span style="--c:var(--seq-${i + 1})">${esc(L.fmt(b[i]))}–${esc(L.fmt(b[i + 1]))}</span>`; }
  leg += `<span style="--c:var(--nodata)">No data</span></div>`;
  const foot = `<div class="tiny">Boundaries: ${srcLinks('S46')} (2011 base with Palghar). Mumbai City and Mumbai Suburban share one polygon in the source file; its value is the sum (counts) or average (ratios) of both.${nn.length ? '' : ' <b>No district-level data for this layer was found — nothing is shaded.</b>'}</div>`;
  return `<div class="mapwrap">${s}</div>${leg}${foot}`;
}
function bindMap(root, onClick) { $$('path[data-map]', root).forEach(p => p.addEventListener('click', () => { const n = p.dataset.map; onClick(n === 'Mumbai' ? 'Mumbai City' : (distByName(n) || {}).name); })); }

/* ---------------- tables (sortable, exportable) ---------------- */
let TBL = {};
function table(id, cols, rows, { onRow, short } = {}) {
  TBL[id] = { cols, rows, onRow, sort: null, asc: false };
  return `<div class="tbl-wrap ${short ? 'short' : ''}" id="tw-${id}">${tableInner(id)}</div>`;
}
function tableInner(id) {
  const t = TBL[id]; let rows = t.rows.slice();
  if (t.sort != null) { const c = t.cols[t.sort]; const key = c.sortv || c.v; rows.sort((a, b) => { const x = key(a), y = key(b); if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : x < y ? -1 : 0) * (t.asc ? 1 : -1); }); }
  let s = '<table><thead><tr>' + t.cols.map((c, i) => `<th class="${c.num ? 'num' : ''} ${t.sort === i ? 'sorted' + (t.asc ? ' asc' : '') : ''}" data-tbl="${id}" data-col="${i}">${esc(c.h)}</th>`).join('') + '</tr></thead><tbody>';
  rows.forEach((r, ri) => { s += `<tr class="${t.onRow ? 'click' : ''}" data-tbl="${id}" data-ri="${t.rows.indexOf(r)}">` + t.cols.map(c => `<td class="${c.num ? 'num' : ''}">${c.html ? c.html(r) : esc(c.v(r) ?? '')}</td>`).join('') + '</tr>'; });
  if (!rows.length) s += `<tr><td colspan="${t.cols.length}" class="muted">No records match.</td></tr>`;
  return s + '</tbody></table>';
}
document.addEventListener('click', e => {
  const th = e.target.closest('th[data-tbl]'); if (th) { const t = TBL[th.dataset.tbl], i = +th.dataset.col; t.asc = t.sort === i ? !t.asc : false; t.sort = i; $('#tw-' + th.dataset.tbl).innerHTML = tableInner(th.dataset.tbl); return; }
  const tr = e.target.closest('tr[data-tbl]'); if (tr && !e.target.closest('a,button,input,select')) { const t = TBL[tr.dataset.tbl]; if (t.onRow) t.onRow(t.rows[+tr.dataset.ri]); }
  const a = e.target.closest('a[data-src]'); if (a) { e.preventDefault(); openSource(a.dataset.src); }
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); location.hash = g.dataset.go; }
  const od = e.target.closest('[data-open]'); if (od) { e.preventDefault(); openEntity(od.dataset.open); }
  const st = e.target.closest('.star[data-bm]'); if (st) { e.preventDefault(); toggleBookmark(st.dataset.bm); st.classList.toggle('on'); }
  const ex = e.target.closest('[data-export]'); if (ex) { e.preventDefault(); exportTable(ex.dataset.export, ex.dataset.fmt || 'csv'); }
});
function exportTable(id, fmt) {
  const t = TBL[id]; if (!t) return;
  if (fmt === 'json') return download(id + '.json', JSON.stringify(t.rows, null, 1), 'application/json');
  const lines = [t.cols.map(c => c.h)].concat(t.rows.map(r => t.cols.map(c => { const v = (c.csv || c.v)(r); return v == null ? '' : String(v); })));
  download(id + '.csv', '﻿' + lines.map(l => l.map(x => '"' + x.replace(/"/g, '""') + '"').join(',')).join('\r\n'), 'text/csv');
}
const expBtns = id => `<span class="no-print"><button class="hbtn" data-export="${id}">CSV</button> <button class="hbtn" data-export="${id}" data-fmt="json">JSON</button></span>`;
const IN_FRAME = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
let DLCAP = null; (async () => { try { if (window.claude && window.claude.use) DLCAP = await window.claude.use('downloads'); } catch (e) { } })();
function download(name, text, type) {
  if (DLCAP) { DLCAP.save({ filename: name, data: text }).catch(() => showCopy(name, text)); return; }
  try { const b = new Blob([text], { type }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); } catch (e) { }
  if (IN_FRAME) showCopy(name, text);
}
function showCopy(name, text) { openDrawer(`<div class="crumb">Export</div><h2>${esc(name)}</h2>`, `<p class="small">If the download did not start (this viewer can block downloads), copy the content below and save it as <b>${esc(name)}</b>. The standalone HTML file downloads normally.</p><div class="bar-row"><button class="hbtn primary" id="cpyBtn">Copy</button></div><pre class="out" id="cpyOut"></pre>`); $('#cpyOut').textContent = text; $('#cpyBtn').onclick = () => { try { navigator.clipboard.writeText(text).then(() => toast('Copied'), () => toast('Select the text and copy manually')); } catch (e) { toast('Select the text and copy manually'); } }; }

/* ---------------- bookmarks ---------------- */
function toggleBookmark(key) { if (P.bookmarks[key]) delete P.bookmarks[key]; else P.bookmarks[key] = new Date().toISOString(); logChange((P.bookmarks[key] ? 'Bookmarked ' : 'Removed bookmark ') + key); save(); }
const star = key => `<button class="star ${P.bookmarks[key] ? 'on' : ''}" data-bm="${esc(key)}" title="Bookmark">★</button>`;

/* ---------------- entity registry & search ---------------- */
const merged = k => (D[k] || []).concat((P.imports[k] || []).map(r => Object.assign({ origin: 'Imported', status: r.status || 'Unverified' }, r)));
function entities() {
  const E = [];
  D.districts.forEach(d => E.push({ key: 'district:' + d.id, type: 'District', label: d.name, sub: d.division + ' division', text: [d.name, ...d.aliases, d.division, ...d.odop].join(' ') }));
  D.estates.forEach(e => E.push({ key: 'estate:' + e.id, type: 'Industrial estate', label: e.name, sub: e.district, text: [e.name, e.district, e.specialisation].join(' ') }));
  merged('schemes').forEach(s => E.push({ key: 'scheme:' + s.id, type: 'Scheme', label: s.name, sub: s.status, text: Object.values(s).join(' ') }));
  merged('people').forEach(p => E.push({ key: 'person:' + p.id, type: 'Person', label: p.name, sub: p.designation, text: Object.values(p).join(' ') }));
  D.institutions.forEach(i => E.push({ key: 'inst:' + i.id, type: 'Institution', label: i.name, sub: i.level, text: Object.values(i).join(' ') }));
  merged('projects').forEach(p => E.push({ key: 'project:' + p.id, type: 'Project', label: p.name, sub: p.stage, text: Object.values(p).join(' ') }));
  D.money.forEach(m => E.push({ key: 'money:' + m.id, type: 'Budget / funds', label: m.name, sub: m.fy, text: Object.values(m).join(' ') }));
  D.opportunities.forEach(o => E.push({ key: 'opp:' + o.id, type: 'Opportunity', label: o.name, sub: o.type, text: Object.values(o).join(' ') }));
  D.associations.forEach(a => E.push({ key: 'assoc:' + a.id, type: 'Association', label: a.name, sub: a.coverage, text: Object.values(a).join(' ') }));
  (D.export_network || []).forEach(x => E.push({ key: 'xnet:' + x.id, type: 'Export facilitation', label: x.name, sub: x.category + ' · ' + x.city, text: Object.values(x).flat().join(' ') }));
  D.metrics.forEach(m => E.push({ key: 'metric:' + m.id, type: 'Indicator', label: m.label, sub: m.period, text: Object.values(m).join(' ') }));
  D.sources.forEach(s => E.push({ key: 'source:' + s.id, type: 'Source document', label: s.title, sub: s.org, text: Object.values(s).join(' ') }));
  return E;
}
let ENT = entities();
function search(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const terms = q.split(/\s+/);
  return ENT.map(e => { const t = (e.text + ' ' + e.label).toLowerCase(); if (!terms.every(x => t.includes(x))) return null; let sc = 0; if (e.label.toLowerCase().startsWith(q)) sc += 10; if (e.label.toLowerCase().includes(q)) sc += 5; return { e, sc }; }).filter(Boolean).sort((a, b) => b.sc - a.sc).map(x => x.e);
}
const qIn = $('#q'), res = $('#results'); let selIdx = -1, lastRes = [];
qIn.addEventListener('input', () => { lastRes = search(qIn.value).slice(0, 60); selIdx = -1; drawResults(); });
qIn.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { selIdx = Math.min(lastRes.length - 1, selIdx + 1); drawResults(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { selIdx = Math.max(0, selIdx - 1); drawResults(); e.preventDefault(); }
  else if (e.key === 'Enter') { if (lastRes[selIdx >= 0 ? selIdx : 0]) pick(lastRes[selIdx >= 0 ? selIdx : 0].key); else if (qIn.value.trim()) { searchQ = qIn.value.trim(); res.style.display = 'none'; if (location.hash === '#search') route(); else location.hash = '#search'; } }
  else if (e.key === 'Escape') { res.style.display = 'none'; qIn.blur(); }
});
document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); qIn.focus(); } if (e.key === 'Escape') closeDrawer(); });
document.addEventListener('click', e => { if (!e.target.closest('.search')) res.style.display = 'none'; });
function drawResults() {
  if (!qIn.value.trim()) { res.style.display = 'none'; return; }
  let s = '', last = ''; lastRes.forEach((r, i) => { if (r.type !== last) { s += `<div class="grp">${esc(r.type)}</div>`; last = r.type; } s += `<div class="it ${i === selIdx ? 'sel' : ''}" data-k="${esc(r.key)}"><span>${esc(r.label)}</span><span>${esc((r.sub || '').slice(0, 60))}</span></div>`; });
  s += `<div class="it" data-all="1"><span><b>See all results for “${esc(qIn.value)}”</b></span><span>${lastRes.length}</span></div>`;
  if (!lastRes.length) s = `<div class="it"><span class="muted">No matches. Try a district, scheme, officer or estate.</span><span></span></div>`;
  res.innerHTML = s; res.style.display = 'block';
  $$('.it[data-k]', res).forEach(x => x.onclick = () => pick(x.dataset.k));
  const all = $('.it[data-all]', res); if (all) all.onclick = () => { searchQ = qIn.value.trim(); if (location.hash === '#search') route(); else location.hash = '#search'; res.style.display = 'none'; };
}
function pick(k) { res.style.display = 'none'; openEntity(k); }

/* ---------------- drawer ---------------- */
const drawer = $('#drawer');
function openDrawer(title, body) { $('#dTitle').innerHTML = title; $('#dBody').innerHTML = body; $('#dBody').scrollTop = 0; drawer.classList.add('open'); }
function closeDrawer() { drawer.classList.remove('open'); }
$('#dClose').onclick = closeDrawer;
$('#dPrint').onclick = () => { if (IN_FRAME) { toast('Printing works in the standalone HTML file; this viewer blocks it'); return; } document.body.classList.add('print-drawer'); window.print(); setTimeout(() => document.body.classList.remove('print-drawer'), 500); };
function openSource(id) { const s = SRC[id]; if (!s) return; openDrawer(`<div class="crumb">Source document</div><h2>${esc(s.id)} — ${esc(s.org)}</h2>`, `<p>${esc(s.title)}</p><dl class="dl"><dt>Type</dt><dd>${esc(s.type)}</dd><dt>Published</dt><dd>${esc(s.published)}</dd><dt>Retrieved</dt><dd>${esc(s.retrieved)}</dd><dt>Link</dt><dd>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a>` : '<span class="na">No public link (internal document)</span>'}</dd></dl>${linkedTo('source:' + s.id, s.id)}`); }
function linkedTo(key, needle) {
  const hits = ENT.filter(e => e.key !== key && e.text.includes(needle) && e.type !== 'Source document').slice(0, 40);
  if (!hits.length) return '';
  return `<h3>Linked records (${hits.length})</h3><ul class="clean">` + hits.map(h => `<li><a href="#" data-open="${esc(h.key)}">${esc(h.label)}</a> <span class="tiny">${esc(h.type)}</span></li>`).join('') + '</ul>';
}
function openEntity(key) {
  const [type, id] = key.split(':');
  if (type === 'district') return openDistrict(DIST[id].name);
  if (type === 'source') return openSource(id);
  if (type === 'opp') return openOpp(id);
  if (type === 'xnet') return openXnet(id);
  if (type === 'estate') { const e = D.estates.find(x => x.id === id); return openDrawer(`<div class="crumb">Industrial estate · ${esc(e.division)} › ${esc(e.district)}</div><h2>${star(key)} ${esc(e.name)}</h2>`, `<p>${esc(e.specialisation)}</p><dl class="dl"><dt>Status</dt><dd>${chip(e.status)}</dd><dt>Industrial units</dt><dd><span class="na">Data unavailable</span> — held by ${esc(e.units_authority)}</dd><dt>Anchor companies</dt><dd><span class="na">Not researched</span></dd><dt>MIDC officer</dt><dd><span class="na">Not verified</span></dd><dt>Source</dt><dd>${srcLinks(e.source)}</dd></dl><p class="tiny">${esc(e.note)}</p><p><a href="#" data-open="district:${distByName(e.district).id}">Open ${esc(e.district)} district profile →</a></p>`); }
  const coll = { scheme: merged('schemes'), person: merged('people'), inst: D.institutions, project: merged('projects'), money: D.money, assoc: D.associations, metric: D.metrics }[type];
  const r = coll && coll.find(x => x.id === id); if (!r) return;
  const skip = ['id', 'source', 'status', 'confidence', 'name', 'label'];
  let body = '<dl class="dl">' + Object.entries(r).filter(([k]) => !skip.includes(k)).map(([k, v]) => `<dt>${esc(k.replace(/_/g, ' '))}</dt><dd>${v == null || v === '' ? '<span class="na">Data unavailable</span>' : (typeof v === 'number' && r.unit === 'Rs crore' ? crore(v) : esc(Array.isArray(v) ? v.join(', ') : v))}</dd>`).join('') + '</dl>';
  body += `<p>Status: ${chip(r.status || r.confidence)} · Sources: ${srcLinks(r.source)}${r.origin ? ' · <span class="pill">Manually imported</span>' : ''}</p>`;
  if (type === 'person') body += `<div class="note small">Political oversight is not the same as administrative authority or financial sanction. Contact details are limited to official channels published by the department; none were inferred.</div>`;
  body += linkedTo(key, r.id) + crmQuickAdd(key, r.name || r.label);
  openDrawer(`<div class="crumb">${esc({ scheme: 'Scheme', person: 'Person', inst: 'Institution', project: 'Project', money: 'Financial record', assoc: 'Association', metric: 'Indicator' }[type])}</div><h2>${star(key)} ${esc(r.name || r.label)}</h2>`, body);
  bindQuickAdd();
}
function crmQuickAdd(key, label) { return `<div class="card tight no-print" style="margin-top:12px"><h3 style="margin-top:0">Personal: add to engagement pipeline</h3><div class="bar-row"><input type="text" id="qaNote" placeholder="Next action / note" style="flex:1"><button class="hbtn primary" id="qaBtn" data-key="${esc(key)}" data-label="${esc(label)}">Add</button></div><div class="tiny">Stored only in this browser, separate from research data.</div></div>`; }
function bindQuickAdd() { const b = $('#qaBtn'); if (b) b.onclick = () => { P.crm.push({ id: 'C' + Date.now(), title: b.dataset.label, link: b.dataset.key, stage: 'Research', next: $('#qaNote').value, due: '', owner: '', value: '', prob: '', priority: 'Medium', notes: [], created: new Date().toISOString() }); logChange('Added to pipeline: ' + b.dataset.label); save(); toast('Added to My Engagement Planner'); }; }

/* ---------------- district scoring ---------------- */
const DDIMS = [
  { k: 'base', h: 'Enterprise base (registrations)', v: d => d.udyam_dec2023.total, log: true },
  { k: 'scale', h: 'Scale (small+medium share)', v: d => d.small_medium_share_pct },
  { k: 'formal', h: 'Small+medium enterprise count', v: d => d.udyam_dec2023.small + d.udyam_dec2023.medium, log: true },
  { k: 'odop', h: 'ODOP product diversity', v: d => d.odop.length },
  { k: 'estates', h: 'Major industrial estates (reference list)', v: d => d.estates.length },
  { k: 'mfg', h: 'Manufacturing share of new registrations (FY23)', v: d => d.fy2223 ? d.fy2223.mfg_share_pct : null },
  { k: 'exports', h: 'District exports', v: d => null },
  { k: 'credit', h: 'Credit-deposit ratio', v: d => null },
];
function dWeights() { return P.dweights || { base: 30, scale: 20, formal: 20, odop: 10, estates: 10, mfg: 10, exports: 0, credit: 0 }; }
let _ds = null;
function districtScores() {
  if (_ds) return _ds; const W = dWeights(); const out = {};
  const norm = {}; DDIMS.forEach(dm => { const vals = D.districts.map(d => dm.v(d)).filter(v => v != null).map(v => dm.log ? Math.log10(v + 1) : v); norm[dm.k] = vals.length ? [Math.min(...vals), Math.max(...vals)] : null; });
  D.districts.forEach(d => {
    let sw = 0, tot = 0, avail = 0, totalW = 0; const parts = {};
    DDIMS.forEach(dm => { const w = W[dm.k] || 0; totalW += w; const raw = dm.v(d); if (raw == null || !norm[dm.k] || w === 0) { parts[dm.k] = null; return; } const x = dm.log ? Math.log10(raw + 1) : raw; const [a, b] = norm[dm.k]; const n = b > a ? 100 * (x - a) / (b - a) : 50; parts[dm.k] = n; tot += n * w; sw += w; avail += w; });
    out[d.id] = { score: sw ? tot / sw : null, coverage: totalW ? 100 * avail / totalW : 0, parts };
  });
  return _ds = out;
}

/* ---------------- opportunity scoring ---------------- */
function oWeights() { return P.weights || D.opp_weights.slice(); }
function oppScore(o) { const W = oWeights(); const tw = W.reduce((a, b) => a + b, 0) || 1; return o.params.reduce((a, p, i) => a + p * 10 * W[i], 0) / tw; }
function oppClass(o) { const s = oppScore(o), p = o.params; if (o.confidence === 'Low' && s < 60) return 'Insufficient evidence'; if (s >= 67 && p[6] >= 7 && o.confidence !== 'Low') return 'Immediate pursuit'; if (s >= 60 && /partner/i.test(o.capability)) return 'Partnership-led pursuit'; if (s >= 64) return 'Strategic pursuit'; if (s >= 56) return 'Long-term exploration'; if (s >= 48) return 'Monitor'; return 'Not recommended'; }
const OPP_LENS = { 'Softlink Global': o => o.type === 'Softlink Global' || o.capability.includes('Existing'), 'Softlink Academy': o => o.type === 'Softlink Academy', 'Partnership': o => o.capability.includes('Partnership') || o.type === 'Partnership', 'New venture': o => o.type === 'New venture' || o.type.includes('SaaS'), 'Public-sector project': o => o.type === 'Public-sector project' || o.type.includes('GovTech'), 'Social impact': o => o.type === 'Social impact' || o.params[9] >= 8 };

/* ---------------- views ---------------- */
const NAV = [
  ['Overview', [['command', '◉', 'Executive Command Centre'], ['changed', '↻', 'What Has Changed'], ['economy', '₹', 'Maharashtra Economic Profile']]],
  ['Geography', [['districts', '⌖', 'District Explorer'], ['compare', '⇆', 'District Comparison'], ['clusters', '▦', 'Industrial Cluster Explorer'], ['sector', '◫', 'Sector Intelligence']]],
  ['Government', [['government', '⌂', 'Government Machinery'], ['people', '☺', 'People Intelligence'], ['network', '⋈', 'Relationship Explorer'], ['schemes', '☰', 'Schemes and Subsidies'], ['ramp', 'R', 'RAMP Intelligence'], ['money', '⇢', 'Follow the Money'], ['projects', '▣', 'Projects and Tenders']]],
  ['Economy', [['tech', '⌨', 'Technology and AI'], ['credit', '%', 'Credit and Finance'], ['exports', '✈', 'Export and Logistics'], ['exportnet', '⚓', 'Export Facilitation Network'], ['skills', '✎', 'Skills and Employment']]],
  ['Network', [['associations', '⚑', 'Associations and Institutions'], ['partners', '⚙', 'Consultants and Partners']]],
  ['Action', [['radar', '★', 'Opportunity Radar'], ['planner', '✓', 'My Engagement Planner'], ['idealab', '✦', 'Idea Lab'], ['briefs', '▤', 'Deliverables & 90-day Plan']]],
  ['Data', [['library', '⎘', 'Research Library'], ['quality', '◔', 'Data Quality Centre']]],
];
const TITLES = Object.fromEntries(NAV.flatMap(([, it]) => it.map(([k, , t]) => [k, t])));
$('#nav').innerHTML = NAV.map(([sec, items]) => `<div class="sec">${sec}</div>` + items.map(([k, i, t]) => `<a href="#${k}" data-k="${k}" title="${esc(t)}"><i>${i}</i><b>${esc(t)}</b></a>`).join('')).join('');
$('#cutoff').textContent = 'Data updated ' + (D.meta.last_updated || D.meta.research_cutoff);

function page(key, lede, body) { return `<div class="crumb">MAHA-MSME 360 › ${esc(TITLES[key] || key)}</div><h1>${esc(TITLES[key] || key)}</h1><p class="lede">${lede}</p>${body}`; }
const M = Object.fromEntries(D.metrics.map(m => [m.id, m]));
function kpi(id, label) { const m = M[id]; return `<div class="card kpi"><div class="l">${esc(label || m.label)}</div><div class="v">${fmtVal(m.value, m.unit)}</div><div class="m">${chip(m.status)} <span>${esc(m.period)}</span> · ${srcLinks(m.source)}</div></div>`; }

function todayISO() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function feedList(items) { if (!items || !items.length) return '<p class="muted small">Nothing recorded.</p>'; return '<ul class="clean small">' + items.map(x => `<li>${x.date ? `<b>${esc(x.label || x.date)}</b> · ` : ''}${esc(x.text)} ${x.status ? chip(x.status) : ''} ${x.source ? srcLinks(x.source) : ''}</li>`).join('') + '</ul>'; }
const V = {};
V.command = () => {
  const top = D.opportunities.slice().sort((a, b) => oppScore(b) - oppScore(a)).slice(0, 6);
  const ds = districtScores(); const topD = D.districts.slice().sort((a, b) => (ds[b.id].score ?? -1) - (ds[a.id].score ?? -1)).slice(0, 8);
  const reg = D.registrations_by_year;
  const cov = coverageStats();
  return page('command', `Last data update: <b>${esc(D.meta.last_updated || D.meta.research_cutoff)}</b>. ` + 'State-wide overview. Every number shows its period, its status and a source link; hover a status chip for its meaning. Click any district on the map to open its profile.', `
  <div class="grid g6">${kpi('M01', 'Udyam + UAP registrations')}${kpi('M02', 'Udyam-registered (Economic Survey)')}${kpi('M05', 'Employment reported (self-declared)')}${kpi('M29', 'Merchandise exports FY26')}${kpi('M16', 'Concessional MSME credit (SCBs)')}${kpi('M24', 'State budget 2026-27')}</div>
  <div class="grid g6" style="margin-top:12px">
   <div class="card kpi"><div class="l">Schemes tracked</div><div class="v">${D.schemes.length}</div><div class="m">${D.schemes.filter(s => /Active/.test(s.status)).length} active · ${D.schemes.filter(s => s.confidence === 'Unverified').length} need verification</div></div>
   <div class="card kpi"><div class="l">Projects tracked</div><div class="v">${D.projects.length}</div><div class="m">Live tenders verified: <b>0</b> — see Projects</div></div>
   <div class="card kpi"><div class="l">Verified / corroborated officials</div><div class="v">${D.people.filter(p => ['Verified', 'Corroborated'].includes(p.status)).length}</div><div class="m">of ${D.people.length} named · 216 district posts unfilled</div></div>
   <div class="card kpi"><div class="l">Funds records</div><div class="v">${D.money.length}</div><div class="m">Never summed across stages</div></div>
   <div class="card kpi"><div class="l">High-priority opportunities</div><div class="v">${D.opportunities.filter(o => ['Immediate pursuit', 'Partnership-led pursuit', 'Strategic pursuit'].includes(oppClass(o))).length}</div><div class="m">Analyst concepts · current weights</div></div>
   <div class="card kpi"><div class="l">Data coverage</div><div class="v">${cov.pct.toFixed(0)}%</div><div class="m">of district fields populated · see Data Quality</div></div>
  </div>
  <div class="grid g2" style="margin-top:12px">
   <div class="card"><h2>District heatmap — Udyam registrations (to Dec 2023)</h2><div id="cmdMap">${renderMap('total')}</div></div>
   <div class="card"><h2>New Udyam + UAP registrations per year — Maharashtra</h2>${columns(reg.years.map(y => y.replace(' (Apr-Nov)', '*')), reg.states.Maharashtra, { valueFmt: (v, ax) => ax ? (v / 100000).toFixed(0) + 'L' : inr(v), label: 'Maharashtra registrations by year', note: reg.years.map((y, i) => i === 5 ? { t: 'Partial year Apr-Nov 2025 — not comparable', c: 'var(--seq-2)' } : {}) })}
    <div class="tiny">*2025-26 covers April–November only (different shade). Population: Udyam + UAP new registrations. ${chip('Verified')} ${srcLinks('S01')}</div>
    <h2 style="margin-top:14px">Top districts — ranking score (current weights)</h2>${hbar(topD.map(d => ({ k: d.name, v: ds[d.id].score, t: 'Coverage ' + ds[d.id].coverage.toFixed(0) + '% of weighted inputs' })), { valueFmt: v => v.toFixed(1), max: 100, label: 'Top districts by score' })}
    <div class="tiny">Score 0–100 from normalised indicators; weights editable in District Explorer. Coverage shown separately.</div></div>
  </div>
  <div class="grid g3" style="margin-top:12px">
   <div class="card"><h2>Major developments</h2>${feedList(D.feeds.developments)}</div>
   <div class="card"><h2>Important appointments & transfers</h2>${feedList(D.feeds.appointments)}<div class="tiny">District-level postings (Collectors, GM-DICs) are verified only where listed in People Intelligence.</div></div>
   <div class="card"><h2>Opportunities requiring action</h2>${top.map(o => `<div style="display:flex;justify-content:space-between;gap:8px;margin:5px 0"><a href="#" data-open="opp:${o.id}">${esc(o.name)}</a><span class="score">${oppScore(o).toFixed(0)}</span></div><div class="tiny">${esc(oppClass(o))} · pilot: ${esc(o.pilot_district)}</div>`).join('')}<p class="tiny" style="margin-top:8px">Analyst concepts, not government commitments. <a href="#radar">Open Opportunity Radar →</a></p></div>
  </div>
  <div class="grid g2" style="margin-top:12px">
   <div class="card"><h2>Upcoming deadlines</h2>${feedList(D.feeds.deadlines.filter(x => !x.date || x.date >= todayISO()))}<ul class="clean small">${D.projects.filter(p => p.deadline && p.deadline >= todayISO()).length ? '' : '<li>No live tender deadlines verified. Import tenders via <a href="#projects">Projects</a>.</li>'}${P.crm.filter(c => c.due).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5).map(c => `<li><b>${esc(c.due)}</b> — ${esc(c.title)} <span class="pill">personal</span></li>`).join('')}</ul></div>
   <div class="card"><h2>New policies & government resolutions</h2>${feedList(D.feeds.policies)}</div>
  </div>`);
};
V.command.after = () => bindMap($('#cmdMap'), n => openDistrict(n));

V.changed = () => {
  const rows = D.audit; const counts = {}; rows.forEach(r => counts[r.status] = (counts[r.status] || 0) + 1);
  return page('changed', 'Audit of the earlier research report against the latest verified data. Each prior claim is shown with its replacement, status, confidence and an explanation of whether differences come from definitions, dates, sources or errors.', `
  <div class="grid g4">${Object.entries(counts).map(([k, v]) => `<div class="card kpi"><div class="l">${chip(k)}</div><div class="v">${v}</div><div class="m">claims</div></div>`).join('')}</div>
  <div class="card" style="margin-top:12px"><h2>Key conclusions</h2><ul class="clean">
   <li><b>Definitions drove most differences.</b> The prior report mixed Udyam-only, Udyam+UAP and undefined "broader" counts. This app labels every count with its population.</li>
   <li><b>District estimates were overstated</b> and summed above the state total. Official district data shows MMR + Pune at 47.5% of registrations, not 60–65%.</li>
   <li><b>Manufacturing is a much smaller share</b> of new registrations (≈19–20% in the six largest districts in FY23) than the 37% claimed.</li>
   <li><b>Export momentum has reversed</b>: total state exports fell about 9% between FY23 and FY25 while Tamil Nadu and Telangana grew.</li>
   <li><b>Several "statistics" were national vendor surveys</b> (digital maturity, software adoption, credit gap). They are retained only as unverified notes.</li></ul></div>
  <div class="card" style="margin-top:12px"><h2>Weekly update log</h2>${(D.update_log || []).map(u => `<div style="margin:6px 0"><b>${esc(u.date)}</b> · ${esc(u.summary)}${u.changes && u.changes.length ? '<ul class="clean small">' + u.changes.map(c => `<li>${esc(c.text)} ${c.source ? srcLinks(c.source) : ''}</li>`).join('') + '</ul>' : ''}</div>`).join('') || '<p class="muted small">No weekly updates yet.</p>'}</div>
  <h2 style="margin-top:14px">Audit of the earlier report</h2><div class="bar-row"><select id="auF"><option value="">All statuses</option>${Object.keys(counts).map(k => `<option>${k}</option>`).join('')}</select>${expBtns('audit')}</div>
  <div id="auT">${auditTable('')}</div>`);
};
function auditTable(f) { return table('audit', [{ h: 'Metric', v: r => r.metric }, { h: 'Previous value', v: r => r.previous_value }, { h: 'Prev. period', v: r => r.previous_period }, { h: 'Latest value', v: r => r.latest_value }, { h: 'Current period', v: r => r.current_period }, { h: 'Status', v: r => r.status, html: r => chip(r.status) }, { h: 'Confidence', v: r => r.confidence }, { h: 'Source', v: r => r.latest_source, html: r => srcLinks(r.latest_source) }, { h: 'Analyst commentary', v: r => r.commentary }], D.audit.filter(r => !f || r.status === f)); }
V.changed.after = () => { $('#auF').onchange = e => $('#auT').innerHTML = auditTable(e.target.value); };

V.economy = () => {
  const ids = ['M08', 'M09', 'M10', 'M11', 'M21', 'M22', 'M23', 'M24', 'M25', 'M14', 'M29', 'M30', 'M12', 'M13', 'M31', 'M32'];
  const is = D.interstate;
  return page('economy', 'State macro indicators from the Economic Survey of Maharashtra 2025-26 and Parliament answers, with inter-state benchmarks. Incomplete financial years are never presented as full years.', `
  <div class="grid g4">${ids.map(i => kpi(i)).join('')}</div>
  <div class="card" style="margin-top:12px"><h2>Inter-state benchmarks</h2>
   <div class="bar-row"><label>Measure <select id="isM"><option value="udyam_uap_cum_nov2025">Udyam + UAP registrations (cumulative, Nov 2025)</option><option value="per_lakh_pop_2011">Registrations per lakh population (Census 2011 base)</option><option value="women_share_pct">Women-owned share (%)</option><option value="emp_per_enterprise">Reported employment per enterprise</option><option value="pci_2024_25">Per-capita income 2024-25 (₹)</option><option value="exports_usd_bn_fy25">Merchandise exports FY25 (US$ bn)</option><option value="exports_usd_bn_fy26">Merchandise exports FY26 (US$ bn)</option></select></label>${expBtns('inter')}</div>
   <div id="isC"></div>
   ${table('inter', [{ h: 'State', v: r => r.state }, { h: 'Udyam+UAP (Nov 2025)', num: 1, v: r => r.udyam_uap_cum_nov2025, html: r => inr(r.udyam_uap_cum_nov2025) }, { h: 'Per lakh pop.', num: 1, v: r => r.per_lakh_pop_2011, html: r => inr(r.per_lakh_pop_2011) }, { h: 'Women share %', num: 1, v: r => r.women_share_pct, html: r => r.women_share_pct ?? '<span class="na">n/a</span>' }, { h: 'Emp./enterprise', num: 1, v: r => r.emp_per_enterprise, html: r => r.emp_per_enterprise ?? '<span class="na">n/a</span>' }, { h: 'PCI 2024-25 ₹', num: 1, v: r => r.pci_2024_25, html: r => r.pci_2024_25 ? inr(r.pci_2024_25) : '<span class="na">n/a</span>' }, { h: 'Exports FY25 US$ bn', num: 1, v: r => r.exports_usd_bn_fy25, html: r => r.exports_usd_bn_fy25 ?? '<span class="na">n/a</span>' }, { h: 'Exports FY26 US$ bn', num: 1, v: r => r.exports_usd_bn_fy26, html: r => r.exports_usd_bn_fy26 ?? '<span class="na">n/a</span>' }], is, { short: 1 })}
   <p class="tiny">${esc(D.interstate_note)} Sources: ${srcLinks('S01;S08;S28;S09;S29;S30;S31;S103')}</p></div>
  <div class="card" style="margin-top:12px"><h2>Registrations by year, selected states</h2>${regYearTable()}</div>
  <div class="card" style="margin-top:12px"><h2>Not yet populated</h2><p class="small muted">Manufacturing/services GVA split by value, industrial employment (ASI), domestic investment, urbanisation, and ease-of-doing-business ranks were not retrieved in this release. Sources to use: Economic Survey full text (Ch. 2, 7), ASI 2023-24, DPIIT BRAP.</p></div>`);
};
function regYearTable() { const r = D.registrations_by_year; return table('regyear', [{ h: 'State', v: x => x.s }].concat(r.years.map((y, i) => ({ h: y, num: 1, v: x => x.a[i], html: x => inr(x.a[i]) }))), Object.entries(r.states).map(([s, a]) => ({ s, a })), { short: 1 }) + `<p class="tiny">${chip('Verified')} ${srcLinks('S01')} — 2025-26 is April–November only.</p>`; }
V.economy.after = () => { const f = () => { const k = $('#isM').value; const lab = $('#isM').selectedOptions[0].text; $('#isC').innerHTML = hbar(D.interstate.map(r => ({ k: r.state, v: r[k], c: r.state === 'Maharashtra' ? 'var(--series-2)' : 'var(--series-1)' })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1)), { label: lab, valueFmt: v => k === 'pci_2024_25' || k.startsWith('udyam') || k.startsWith('per') ? inr(v) : String(v) }) + '<div class="tiny">Maharashtra highlighted in orange. Missing values are shown as unavailable, not zero.</div>'; }; $('#isM').onchange = f; f(); };

/* --- districts --- */
let dState = { layer: 'total', div: '' };
V.districts = () => {
  const ds = districtScores(); const W = dWeights();
  return page('districts', 'All 36 districts across six revenue divisions. Map layers draw only on indicators with published district data; layers without data stay grey. Click a district or a table row for its full profile.', `
  <div class="grid g2">
   <div class="card"><div class="bar-row"><label>Map layer <select id="dLayer">${Object.entries(LAYERS).map(([k, l]) => `<option value="${k}" ${k === dState.layer ? 'selected' : ''}>${esc(l.label)}</option>`).join('')}</select></label></div><div id="dMap">${renderMap(dState.layer)}</div></div>
   <div class="card"><h2>Ranking weights</h2><p class="tiny">Indicators are min–max normalised (log scale for counts). A district with missing inputs is scored only on what exists; its coverage is shown separately and it is never given a zero.</p>
    ${DDIMS.map(dm => `<div class="slider"><span>${esc(dm.h)}${D.districts.every(d => dm.v(d) == null) ? ' <span class="na">(no data)</span>' : D.districts.some(d => dm.v(d) == null) ? ' <span class="tiny">(partial)</span>' : ''}</span><input type="range" min="0" max="50" value="${W[dm.k]}" data-dw="${dm.k}"><span class="score" id="dwv-${dm.k}">${W[dm.k]}</span></div>`).join('')}
    <div class="bar-row"><button class="hbtn" id="dwReset">Reset weights</button></div></div>
  </div>
  <div class="bar-row"><select id="dDiv"><option value="">All divisions</option>${D.divisions.map(v => `<option ${v === dState.div ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select><input type="search" id="dFind" placeholder="Filter districts…">${expBtns('dist')}<button class="hbtn" data-go="#compare">Compare districts →</button></div>
  <div id="dTbl">${distTable()}</div>`);
};
function distTable() {
  const ds = districtScores(); const f = ($('#dFind') || {}).value || '';
  const rows = D.districts.filter(d => (!dState.div || d.division === dState.div) && (!f || (d.name + d.aliases.join(' ')).toLowerCase().includes(f.toLowerCase())));
  return table('dist', [{ h: '★', v: d => P.bookmarks['district:' + d.id] ? 1 : 0, html: d => star('district:' + d.id) }, { h: 'District', v: d => d.name, html: d => `<b>${esc(d.name)}</b>${d.aliases.length ? `<div class="tiny">formerly ${esc(d.aliases.join(', '))}</div>` : ''}` }, { h: 'Division', v: d => d.division }, { h: 'Registrations (Dec 2023)', num: 1, v: d => d.udyam_dec2023.total, html: d => inr(d.udyam_dec2023.total) }, { h: 'State share %', num: 1, v: d => d.share_of_state_pct }, { h: 'Micro', num: 1, v: d => d.udyam_dec2023.micro, html: d => inr(d.udyam_dec2023.micro) }, { h: 'Small', num: 1, v: d => d.udyam_dec2023.small, html: d => inr(d.udyam_dec2023.small) }, { h: 'Medium', num: 1, v: d => d.udyam_dec2023.medium, html: d => inr(d.udyam_dec2023.medium) }, { h: 'S+M share %', num: 1, v: d => d.small_medium_share_pct }, { h: 'ODOP products', v: d => d.odop.length, csv: d => d.odop.join('; '), html: d => `<span title="${esc(d.odop.join(', '))}">${d.odop.length}</span>` }, { h: 'Export share FY25 %', num: 1, v: d => d.exports_fy25 && d.exports_fy25.share_pct, html: d => d.exports_fy25 && d.exports_fy25.share_pct != null ? d.exports_fy25.share_pct + '%' : '<span class="tiny">—</span>' }, { h: 'Score', num: 1, v: d => ds[d.id].score, html: d => ds[d.id].score == null ? '—' : ds[d.id].score.toFixed(1) }, { h: 'Score coverage', num: 1, v: d => ds[d.id].coverage, html: d => `<span class="cov" style="width:60px" title="${ds[d.id].coverage.toFixed(0)}%"><i style="width:${ds[d.id].coverage}%"></i></span>` }], rows, { onRow: d => openDistrict(d.name) });
}
V.districts.after = () => {
  bindMap($('#dMap'), n => openDistrict(n));
  $('#dLayer').onchange = e => { dState.layer = e.target.value; $('#dMap').innerHTML = renderMap(dState.layer); bindMap($('#dMap'), n => openDistrict(n)); };
  $('#dDiv').onchange = e => { dState.div = e.target.value; $('#dTbl').innerHTML = distTable(); };
  $('#dFind').oninput = () => $('#dTbl').innerHTML = distTable();
  $$('[data-dw]').forEach(r => r.oninput = () => { const W = dWeights(); W[r.dataset.dw] = +r.value; P.dweights = W; $('#dwv-' + r.dataset.dw).textContent = r.value; _ds = null; save(); $('#dTbl').innerHTML = distTable(); if (dState.layer === 'score') { $('#dMap').innerHTML = renderMap('score'); bindMap($('#dMap'), n => openDistrict(n)); } });
  $('#dwReset').onclick = () => { P.dweights = null; _ds = null; save(); route(); };
};
function distExportBlock(d) {
  const e = d.exports_fy25; if (!e) return '<p class="na small">No district export data.</p>';
  const rank = D.districts.filter(x => x.exports_fy25 && x.exports_fy25.share_pct != null).sort((a, b) => b.exports_fy25.share_pct - a.exports_fy25.share_pct).findIndex(x => x.id === d.id) + 1;
  const ex = ((D.exports || {}).exporters || []).filter(x => x.district === d.name);
  return `<dl class="dl"><dt>Share of state export value</dt><dd>${e.share_pct != null ? `<b>${e.share_pct}%</b> (rank ${rank} of the ten listed) · ${esc(e.period)}` : '<span class="muted">Not in the FY2024-25 top ten</span>'} ${chip(e.status)} ${e.source ? srcLinks(e.source) : ''}</dd>${e.share_pct != null && D.exports ? `<dt>Indicative value</dt><dd>about US$${(e.share_pct / 100 * D.exports.usd_series.values_mn[3] / 1000).toFixed(1)} bn of the state's US$65.9 bn in FY2024-25 <span class="chip st-Estimated">∑ Estimated</span></dd>` : ''}${ex.length ? `<dt>Exporter examples</dt><dd>${ex.map(x => `${esc(x.name)} (${esc(x.product)}) ${chip(x.status)} ${x.source ? srcLinks(x.source) : ''}`).join('<br>')}</dd>` : ''}</dl><p class="tiny">${esc(e.note)}</p>`;
}
function openDistrict(name) {
  const d = distByName(name); if (!d) return; const u = d.udyam_dec2023; const ds = districtScores()[d.id];
  const est = D.estates.filter(e => e.district === d.name);
  const rank = D.districts.slice().sort((a, b) => b.udyam_dec2023.total - a.udyam_dec2023.total).findIndex(x => x.id === d.id) + 1;
  const sib = name === 'Mumbai City' ? `<p class="small">Also open <a href="#" data-open="district:${distByName('Mumbai Suburban').id}">Mumbai Suburban</a> (shares the map polygon).</p>` : '';
  const opps = D.opportunities.filter(o => o.pilot_district.includes(d.name.replace('Chhatrapati Sambhajinagar', 'Chh. Sambhajinagar')) || o.pilot_district.includes(d.name));
  const strengths = [];
  if (rank <= 8) strengths.push(`Large enterprise base — rank ${rank} of 36 by registrations`);
  if (d.small_medium_share_pct >= 3) strengths.push(`Higher share of small/medium (scaled) firms: ${d.small_medium_share_pct}%`);
  if (est.length) strengths.push(`Established industrial estates: ${est.map(e => e.name).join(', ')}`);
  if (d.odop.length >= 5) strengths.push(`Diverse ODOP basket (${d.odop.length} products)`);
  const body = `${sib}
  <div class="grid g3"><div class="card tight kpi"><div class="l">Registrations</div><div class="v">${inr(u.total)}</div><div class="m">${chip(u.status)} to 04.12.2023</div></div><div class="card tight kpi"><div class="l">State share</div><div class="v">${d.share_of_state_pct}%</div><div class="m">rank ${rank}/36</div></div><div class="card tight kpi"><div class="l">Ranking score</div><div class="v">${ds.score == null ? '—' : ds.score.toFixed(1)}</div><div class="m">coverage ${ds.coverage.toFixed(0)}%</div></div></div>
  <h3>Enterprise indicators</h3><dl class="dl"><dt>Micro / Small / Medium</dt><dd>${inr(u.micro)} / ${inr(u.small)} / ${inr(u.medium)}</dd><dt>Population</dt><dd class="small">${esc(u.population)} · ${srcLinks(u.source)}</dd>
  ${d.fy2223 ? `<dt>FY2022-23 new registrations</dt><dd>${inr(d.fy2223.total)} — manufacturing ${inr(d.fy2223.manufacturing)} (${d.fy2223.mfg_share_pct}%), services ${inr(d.fy2223.services)}, trading ${inr(d.fy2223.trading)} ${chip('Verified')} ${srcLinks('S25')}</dd>` : '<dt>Sector split</dt><dd><span class="na">Data unavailable</span> — FY23 district rows retrieved only for six districts (S25 page truncated)</dd>'}</dl>
  ${hbar([{ k: 'Micro', v: u.micro }, { k: 'Small', v: u.small }, { k: 'Medium', v: u.medium }], { label: 'Enterprise size', width: 460 })}
  <h3>Exports</h3>${distExportBlock(d)}
  <h3>Industrial profile</h3><p><b>ODOP / export-hub products (2022 booklet):</b> ${d.odop.map(x => `<span class="tag">${esc(x)}</span>`).join('')} ${srcLinks(d.odop_source)}</p>${d.odop_2026 ? `<p><b>ODOP focus products (Lok Sabha, 10.02.2026):</b> ${d.odop_2026.products.map(x => `<span class="tag">${esc(x)}</span>`).join('')} ${chip(d.odop_2026.status)} ${srcLinks(d.odop_2026.source)}</p>` : ''}
  <p><b>Major industrial estates (reference list):</b> ${est.length ? est.map(e => `<a href="#" data-open="estate:${e.id}">${esc(e.name)}</a> — ${esc(e.specialisation)}`).join('<br>') : '<span class="muted">None in the reference list — MIDC land bank should be checked.</span>'}</p>
  <h3>Analyst assessment</h3><div class="small"><b>Observed strengths</b><ul class="clean">${strengths.map(s => `<li>${esc(s)}</li>`).join('') || '<li class="muted">Insufficient data to state strengths with confidence.</li>'}</ul>
  <b>Opportunities linked to this district</b><ul class="clean">${opps.map(o => `<li><a href="#" data-open="opp:${o.id}">${esc(o.name)}</a></li>`).join('') || '<li class="muted">None proposed as pilot yet.</li>'}</ul>
  <b>Recommended first approach</b><p>${d.udyam_dec2023.total > 100000 ? 'Engage through the District Industries Centre and the main estate association; anchor on a verified local problem (exports, credit or digital adoption) before proposing technology.' : 'Smaller base: approach through the District Industries Centre and the RAMP Business Facilitation Centre; ODOP products are the natural entry point.'} <span class="chip st-Analyst">✎ Analyst</span></p></div>
  ${xnetDistrictBlock(d.name)}
  <h3>Not available in this release</h3><table>${Object.entries(d.unavailable).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="small muted">Held by: ${esc(v)}</td></tr>`).join('')}</table>
  <h3>Officials</h3><p class="small">Collector, ZP CEO, GM-DIC, Lead District Manager, NABARD DDM and District Skill Development Officer: <span class="na">names not verified</span>. Posts change frequently; check the Collectorate website and latest GAD orders before outreach.</p>
  ${crmQuickAdd('district:' + d.id, d.name + ' district')}`;
  openDrawer(`<div class="crumb">${esc(d.division)} division › District</div><h2>${star('district:' + d.id)} ${esc(d.name)}</h2>${d.aliases.length ? `<div class="tiny">Historical name: ${esc(d.aliases.join(', '))}</div>` : ''}`, body);
  bindQuickAdd();
}

/* --- compare --- */
let cmpSel = ['Pune', 'Nashik', 'Nagpur'];
V.compare = () => page('compare', 'Select up to five districts. Only indicators with district data are compared; unavailable indicators are listed so differences in data coverage are visible.', `
  <div class="card"><div class="bar-row">${D.districts.map(d => `<label class="pill"><input type="checkbox" data-cmp="${esc(d.name)}" ${cmpSel.includes(d.name) ? 'checked' : ''}> ${esc(d.name)}</label>`).join(' ')}</div></div>
  <div id="cmpOut"></div>`);
function cmpRender() {
  const ds = cmpSel.map(n => distByName(n)); const sc = districtScores();
  if (!ds.length) { $('#cmpOut').innerHTML = '<p class="muted">Pick at least one district.</p>'; return; }
  const rows = [['Registrations (Dec 2023)', d => d.udyam_dec2023.total, inr], ['Micro', d => d.udyam_dec2023.micro, inr], ['Small', d => d.udyam_dec2023.small, inr], ['Medium', d => d.udyam_dec2023.medium, inr], ['Small+medium share %', d => d.small_medium_share_pct, v => v + '%'], ['State share %', d => d.share_of_state_pct, v => v + '%'], ['Manufacturing share, FY23 new regs', d => d.fy2223 ? d.fy2223.mfg_share_pct : null, v => v + '%'], ['ODOP products', d => d.odop.length, String], ['Industrial estates (reference)', d => d.estates.length, String], ['Ranking score', d => sc[d.id].score, v => v.toFixed(1)], ['Score coverage %', d => sc[d.id].coverage, v => v.toFixed(0) + '%'], ['Export share FY25 % (unverified)', d => d.exports_fy25 ? d.exports_fy25.share_pct : null, v => v + '%'], ['Credit-deposit ratio', () => null, String], ['Government funding received', () => null, String], ['Skill availability', () => null, String]];
  TBL.cmp = null;
  let s = '<div class="card"><div class="bar-row"><button class="hbtn" id="cmpCsv">Export comparison (CSV)</button></div><div class="tbl-wrap short"><table><thead><tr><th>Indicator</th>' + ds.map(d => `<th class="num">${esc(d.name)}</th>`).join('') + '</tr></thead><tbody>';
  rows.forEach(([h, f, fm]) => { s += `<tr><td>${esc(h)}</td>` + ds.map(d => { const v = f(d); return `<td class="num">${v == null ? '<span class="na">unavailable</span>' : esc(fm(v))}</td>`; }).join('') + '</tr>'; });
  s += '</tbody></table></div></div><div class="grid g2" style="margin-top:12px">';
  s += `<div class="card"><h2>Registrations</h2>${hbar(ds.map(d => ({ k: d.name, v: d.udyam_dec2023.total })), { label: 'Registrations' })}</div><div class="card"><h2>Small + medium share (%)</h2>${hbar(ds.map(d => ({ k: d.name, v: d.small_medium_share_pct })), { valueFmt: v => v + '%', label: 'Scale share' })}</div></div>`;
  const big = ds.slice().sort((a, b) => b.udyam_dec2023.total - a.udyam_dec2023.total);
  s += `<div class="card" style="margin-top:12px"><h2>Analytical reading</h2><p class="small">${esc(big[0].name)} has the largest registered base (${inr(big[0].udyam_dec2023.total)})${big.length > 1 ? `, ${(big[0].udyam_dec2023.total / big[big.length - 1].udyam_dec2023.total).toFixed(1)}× ${esc(big[big.length - 1].name)}` : ''}. The small+medium share is the better proxy for firms able to buy enterprise software or export. Export shares exist only for the ten largest exporting districts (FY2024-25, unverified FIEO profile); credit and funding are unavailable at district level, so most of the comparison rests on registration data (Dec 2023). <span class="chip st-Analyst">✎ Analyst</span></p></div>`;
  $('#cmpOut').innerHTML = s;
  $('#cmpCsv').onclick = () => download('district_comparison.csv', '﻿' + [['Indicator', ...ds.map(d => d.name)], ...rows.map(([h, f]) => [h, ...ds.map(d => f(d) ?? 'unavailable')])].map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\r\n'), 'text/csv');
}
V.compare.after = () => { $$('[data-cmp]').forEach(c => c.onchange = () => { if (c.checked) { if (cmpSel.length >= 5) { c.checked = false; toast('Up to five districts'); return; } cmpSel.push(c.dataset.cmp); } else cmpSel = cmpSel.filter(x => x !== c.dataset.cmp); cmpRender(); }); cmpRender(); };

/* --- clusters --- */
V.clusters = () => page('clusters', 'Major industrial areas and ODOP product clusters. The estate list is an analyst reference (location and specialisation) — unit counts, anchors and MIDC officers were not researched and are marked unavailable. Cross-district corridors are not double-counted because enterprise counts here are district-level only.', `
  <div class="bar-row"><select id="eDiv"><option value="">All divisions</option>${D.divisions.map(v => `<option>${esc(v)}</option>`).join('')}</select>${expBtns('est')}</div>
  <div id="eTbl">${estTable('')}</div>
  <div class="card" style="margin-top:12px"><h2>ODOP / Districts-as-Export-Hubs product explorer</h2><div class="bar-row"><input type="search" id="odopQ" placeholder="Find a product, e.g. turmeric, cashew, auto"></div><div id="odopOut"></div><p class="tiny">${srcLinks('S24')} lists 131 products across 36 districts; district websites cite 72 (S45, DIC Nashik) — the lists differ by edition. Treat as product themes, not cluster statistics.</p></div>
  <div class="card" style="margin-top:12px"><h2>MIDC infrastructure facts</h2><ul class="clean small"><li>4,095 built-up sheds allotted in 67 industrial areas and 3,003 galas in 82 areas. ${srcLinks('S40')}</li><li>Greenfield areas proposed at Dighi–Mangaon and Khalapur (Raigad), 4,450 acres. ${srcLinks('S40')}</li><li>Number of industrial areas: 289 vs 300 on different MIDC pages — ${chip('Disputed')} ${srcLinks('S23')}</li><li>Industry associations in Nagpur asked MIDC (Sept 2026) for more delegation to regional offices and faster grievance redressal. ${srcLinks('S41')}</li></ul></div>`);
function estTable(f) { return table('est', [{ h: 'Estate / area', v: e => e.name, html: e => `<b>${esc(e.name)}</b>` }, { h: 'District', v: e => e.district }, { h: 'Division', v: e => e.division }, { h: 'Specialisation', v: e => e.specialisation }, { h: 'Units', v: e => e.units, html: () => '<span class="na">unavailable</span>' }, { h: 'Status', v: e => e.status, html: e => chip(e.status) }], D.estates.filter(e => !f || e.division === f), { onRow: e => openEntity('estate:' + e.id) }); }
V.clusters.after = () => { $('#eDiv').onchange = e => $('#eTbl').innerHTML = estTable(e.target.value); const f = () => { const q = $('#odopQ').value.toLowerCase().trim(); const hits = D.districts.filter(d => !q || d.odop.some(p => p.toLowerCase().includes(q))); $('#odopOut').innerHTML = hits.map(d => `<div style="margin:4px 0"><a href="#" data-open="district:${d.id}"><b>${esc(d.name)}</b></a>: ${d.odop.map(p => `<span class="tag" ${q && p.toLowerCase().includes(q) ? 'style="border-color:var(--accent);color:var(--accent)"' : ''}>${esc(p)}</span>`).join('')}</div>`).join('') || '<p class="muted">No district lists that product.</p>'; }; $('#odopQ').oninput = f; f(); };

/* --- sector --- */
V.sector = () => {
  const rows = D.districts.filter(d => d.fy2223).map(d => ({ name: d.name, Manufacturing: d.fy2223.manufacturing, Services: d.fy2223.services, Trading: d.fy2223.trading }));
  return page('sector', 'What is known about the sector mix. The official district/sector table was retrieved only for six large districts for FY2022-23 new registrations; a statewide split of the cumulative stock is not published in the sources found.', `
  <div class="grid g2"><div class="card"><h2>FY2022-23 new registrations by activity — six largest districts</h2><div class="legend"><span style="--c:var(--series-1)">Manufacturing</span><span style="--c:var(--series-2)">Services</span><span style="--c:var(--series-3)">Trading</span></div>${stacked(rows, ['Manufacturing', 'Services', 'Trading'], ['var(--series-1)', 'var(--series-2)', 'var(--series-3)'], { label: 'Activity mix' })}<div class="tiny">${chip('Verified')} ${srcLinks('S25')} · Population: new Udyam registrations in FY2022-23.</div></div>
  <div class="card"><h2>Reading the evidence</h2><ul class="clean small"><li>Manufacturing is about <b>one in five</b> new registrations even in Pune, Thane and Mumbai — the earlier 37% claim is not supported.</li><li>Trading dominates new registrations in Pune and Ahilyanagar; services lead in Thane and Mumbai Suburban.</li><li>Sector themes by district come from ODOP lists: engineering/auto (Pune, Nashik, Chh. Sambhajinagar, Kolhapur), chemicals/pharma (Thane, Raigad, Palghar), agro-processing (Marathwada, Vidarbha), textiles (Solapur, Ichalkaranji/Kolhapur, Nagpur, Dhule).</li><li>Enterprise counts per manufacturing sub-sector (NIC level) are <span class="na">unavailable</span> — request the Udyam NIC-wise extract from the Office of DC(MSME).</li></ul></div></div>
  ${D.exports ? `<div class="card" style="margin-top:12px"><h2>What the state exports — FY2024-25 sector mix (₹ crore)</h2>${hbar(D.exports.sectors_fy25.rows.map(r => ({ k: r.k, v: r.v, t: (100 * r.v / D.exports.sectors_fy25.total_cr).toFixed(1) + '% of ₹' + inr(D.exports.sectors_fy25.total_cr) + ' cr' })), { valueFmt: v => '₹' + inr(Math.round(v)) + ' cr', label: 'Export sectors FY25' })}<div class="tiny">${chip(D.exports.sectors_fy25.status)} ${srcLinks(D.exports.sectors_fy25.source)} · ${esc(D.exports.sectors_fy25.note)} Export value is all firms, not only MSMEs.</div></div>` : ''}`);
};

/* --- government --- */
V.government = () => {
  const ppl = id => { const p = D.people.find(x => x.id === id); return p ? `<a href="#" data-open="person:${p.id}">${esc(p.name)}</a>` : ''; };
  return page('government', 'Who sets policy, who holds the budget and who implements. Chains below follow verified postings; the decision-authority steps are a generic map that must be checked against the relevant GR, scheme guideline and delegation of financial powers before use.', `
  <div class="grid g2"><div class="card"><h2>Industries & MSME chain (Dec 2026)</h2>
   <div class="small" style="line-height:2">
   <b>Political oversight</b>: CM ${ppl('P01')} (also Finance & Planning) → Minister, Industries ${ppl('P04')} → MoS Industries ${ppl('P05')}<br>
   <b>Administration</b>: Chief Secretary ${ppl('P07')} → Principal Secretary (Industries) ${ppl('P08')}<br>
   → <a href="#" data-open="inst:I02">Commissionerate of Industries</a> — Development Commissioner (Industries) ${ppl('P09')}<br>
   → <a href="#" data-open="inst:I03">Commissionerate of MSME</a> — Commissioner & MD MSSIDC ${ppl('P11')}<br>
   → <a href="#" data-open="inst:I04">Commissionerate of Services</a> — <span class="na">head not verified</span><br>
   → <a href="#" data-open="inst:I05">MIDC</a> — CEO ${ppl('P10')}<br>
   → District Industries Centres (36) — <span class="na">GMs not verified</span></div></div>
  <div class="card"><h2>Central government touchpoints</h2><ul class="clean small"><li>Ministry of MSME — MoS ${ppl('P19')}; RAMP, PMEGP, CGTMSE, ZED, Udyam ${srcLinks('S04')}</li><li>Department of Commerce — MoS ${ppl('P20')}; Districts as Export Hubs, DEPCs ${srcLinks('S09')}</li><li>Field offices: MSME-DFO Mumbai and Nagpur; MSME Extension Centre Waluj; Solapur approved ${srcLinks('S12')}</li><li>Overlaps: RAMP (central) is implemented by MSSIDC (state); ODOP lists are kept by both DGFT and the state Directorate; PMEGP runs through KVIC/KVIB and DICs.</li></ul></div></div>
  <div class="card" style="margin-top:12px"><h2>Decision-authority map — generic, to be verified per scheme</h2>
  ${table('auth', [{ h: 'Step', v: r => r[0] }, { h: 'Usually performed by', v: r => r[1] }, { h: 'Verify in', v: r => r[2] }], [['Recommends a project', 'Implementing agency / Commissionerate; District committee for district schemes', 'Scheme guideline'], ['Prepares DPR', 'Implementing agency or appointed consultant (PMC)', 'Work order / RFP'], ['Administrative sanction', 'Administrative department (Industries) — above thresholds, cabinet', 'GR on mahagovt GR portal'], ['Financial sanction / release', 'Finance Department within budget head; RAMP: Ministry of MSME release to State Nodal Agency', 'GR, release orders, Delegation of Financial Powers Rules'], ['Issues tender', 'Implementing agency (e.g. MSSIDC, MIDC) on MahaTenders / GeM', 'mahatenders.gov.in, GeM'], ['Evaluates bidders', 'Tender committee of implementing agency', 'Tender document'], ['Implements', 'Agency + selected vendor', 'Contract'], ['Monitors', 'PMU / Commissionerate; RAMP: State Programme Implementation Unit + Ministry M&E', 'Scheme guideline'], ['Releases payment', 'Implementing agency (DDO)', 'Contract milestones'], ['Audits', 'CAG / Accountant General; internal audit', 'CAG reports']], { short: 1 })}
  <p class="tiny"><span class="chip st-Analyst">✎ Analyst</span> Generic Maharashtra public-procurement sequence; not derived from a specific GR in this release.</p></div>
  <div class="card" style="margin-top:12px"><h2>Institutions</h2>${table('inst', [{ h: 'Institution', v: r => r.name }, { h: 'Level', v: r => r.level }, { h: 'Role', v: r => r.role }, { h: 'Status', v: r => r.status, html: r => chip(r.status) }, { h: 'Source', v: r => r.source, html: r => srcLinks(r.source) }], D.institutions, { onRow: r => openEntity('inst:' + r.id), short: 1 })}</div>`);
};

/* --- people --- */
V.people = () => page('people', 'Publicly documented office-holders only. No personal contacts were collected; two official office addresses are shown where the department publishes them. Posts change often — every record shows its status and source.', `
  <div class="bar-row"><select id="pK"><option value="">All</option><option>Political</option><option>Bureaucrat</option></select><select id="pS"><option value="">Any status</option>${['Verified', 'Corroborated', 'Historical', 'Unverified'].map(s => `<option>${s}</option>`).join('')}</select>${expBtns('ppl')}</div>
  <div id="pTbl">${peopleTable()}</div>
  <div class="card" style="margin-top:12px"><h2>District & divisional posts — not yet verified (${D.positions.length})</h2><p class="small muted">216 posts across 36 districts (Collector, ZP CEO, GM-DIC, Lead District Manager, NABARD DDM, District Skill Development Officer) are listed with names left blank. Fill them through the Data Quality Centre import, citing the order or website.</p>
  <div class="bar-row"><select id="posD"><option value="">Pick a district</option>${D.districts.map(d => `<option>${esc(d.name)}</option>`).join('')}</select>${expBtns('pos')}</div><div id="posT">${posTable('')}</div></div>`);
function peopleTable() { const k = ($('#pK') || {}).value || '', s = ($('#pS') || {}).value || ''; return table('ppl', [{ h: '★', v: p => 0, html: p => star('person:' + p.id) }, { h: 'Name', v: p => p.name, html: p => `<b>${esc(p.name)}</b>${p.origin ? ' <span class="pill">imported</span>' : ''}` }, { h: 'Designation', v: p => p.designation }, { h: 'Type', v: p => p.kind }, { h: 'Service / party', v: p => p.affiliation }, { h: 'Level', v: p => p.level }, { h: 'Status', v: p => p.status, html: p => chip(p.status) }, { h: 'Source', v: p => p.source, html: p => srcLinks(p.source) }], merged('people').filter(p => (!k || p.kind === k) && (!s || p.status === s)), { onRow: p => openEntity('person:' + p.id) }); }
function posTable(d) { return table('pos', [{ h: 'District', v: r => r.district }, { h: 'Post', v: r => r.role }, { h: 'Name', v: r => r.name, html: () => '<span class="na">unavailable</span>' }, { h: 'Where to verify', v: r => r.where }], D.positions.filter(r => !d || r.district === d), { short: 1 }); }
V.people.after = () => { $('#pK').onchange = $('#pS').onchange = () => $('#pTbl').innerHTML = peopleTable(); $('#posD').onchange = e => $('#posT').innerHTML = posTable(e.target.value); };

/* --- network --- */
V.network = () => page('network', 'Documented institutional relationships. Solid lines come from a cited source; dashed lines are analytical associations (opportunity → relevant scheme or contact). No personal relationships are inferred.', `
  <div class="bar-row">${['Person', 'Institution', 'Scheme', 'Opportunity'].map(t => `<label class="pill"><input type="checkbox" data-nt="${t}" checked> ${t}</label>`).join(' ')}<label class="pill"><input type="checkbox" id="nAnal" checked> analytical links</label></div>
  <div class="card"><div id="net"></div><div class="legend"><span style="--c:var(--series-1)">Person</span><span style="--c:var(--series-2)">Institution</span><span style="--c:var(--series-3)">Scheme</span><span style="--c:#7c5cd6">Opportunity</span></div><p class="tiny">Hover a line to see its label and source; click a node to open it.</p></div>`);
function netData() {
  const N = [], E = []; const add = (id, label, t) => N.push({ id, label, t });
  ['P01', 'P04', 'P05', 'P07', 'P08', 'P09', 'P10', 'P11', 'P19', 'P20'].forEach(id => { const p = D.people.find(x => x.id === id); add('person:' + id, p.name, 'Person'); });
  D.institutions.forEach(i => add('inst:' + i.id, i.name.replace(/\(.*?\)/g, '').trim(), 'Institution'));
  ['SC01', 'SC02', 'SC05', 'SC14', 'SC16', 'SC13'].forEach(id => add('scheme:' + id, D.schemes.find(s => s.id === id).name.replace(/\(.*?\)/g, '').trim(), 'Scheme'));
  D.opportunities.slice(0, 8).forEach(o => add('opp:' + o.id, o.name, 'Opportunity'));
  const e = (a, b, l, s) => E.push({ a, b, l, s });
  e('person:P04', 'inst:I01', 'Administratively oversees (minister)', 'S22'); e('person:P05', 'inst:I05', 'Vice-Chairman', 'S23'); e('person:P08', 'inst:I01', 'Heads administration', 'S16');
  e('person:P09', 'inst:I02', 'Heads', 'S20'); e('person:P11', 'inst:I03', 'Heads', 'S17'); e('person:P11', 'inst:I06', 'MD (ex officio)', 'S16'); e('person:P10', 'inst:I05', 'CEO', 'S19');
  e('person:P07', 'inst:I01', 'Chief Secretary — coordinates', 'S18'); e('person:P01', 'inst:I01', 'Political head of government', 'S21'); e('person:P19', 'inst:I11', 'Minister of State', 'S01'); e('person:P20', 'inst:I13', 'Minister of State (Commerce)', 'S09');
  e('inst:I01', 'inst:I02', 'Administrative control', 'S16'); e('inst:I01', 'inst:I03', 'Administrative control', 'S16'); e('inst:I01', 'inst:I04', 'Administrative control', 'S16'); e('inst:I02', 'inst:I07', 'Controls', 'S16'); e('inst:I02', 'inst:I08', 'Controls', 'S16');
  e('inst:I11', 'scheme:SC01', 'Funds', 'S04'); e('inst:I14', 'scheme:SC01', 'Funds (loan)', 'S06'); e('inst:I06', 'scheme:SC01', 'Implements (State Nodal Agency)', 'S05'); e('inst:I17', 'scheme:SC01', 'Participates in (accelerator)', 'S05');
  e('inst:I11', 'scheme:SC02', 'Funds', 'S27'); e('inst:I16', 'scheme:SC05', 'Implements', 'S26'); e('inst:I13', 'scheme:SC14', 'Implements', 'S45'); e('inst:I09', 'scheme:SC14', 'Implements (district)', 'S45'); e('inst:I01', 'scheme:SC16', 'Administers', 'S14'); e('inst:I11', 'scheme:SC13', 'Administers', 'S39');
  D.opportunities.slice(0, 8).forEach(o => { o.schemes.forEach(s => { if (N.find(n => n.id === 'scheme:' + s)) e('opp:' + o.id, 'scheme:' + s, 'Relevant to', null); }); if (/MSME Commissionerate|Commissionerate of MSME/.test(o.department)) e('opp:' + o.id, 'inst:I03', 'Relevant to', null); if (/MSSIDC/.test(o.department)) e('opp:' + o.id, 'inst:I06', 'Relevant to', null); if (/MIDC/.test(o.department)) e('opp:' + o.id, 'inst:I05', 'Relevant to', null); if (/SLBC/.test(o.department)) e('opp:' + o.id, 'inst:I10', 'Relevant to', null); });
  return { N, E };
}
function drawNet() {
  const { N: N0, E: E0 } = netData(); const types = $$('[data-nt]').filter(c => c.checked).map(c => c.dataset.nt); const anal = $('#nAnal').checked;
  const N = N0.filter(n => types.includes(n.t)); const ids = new Set(N.map(n => n.id)); const E = E0.filter(e => ids.has(e.a) && ids.has(e.b) && (anal || e.s));
  const W = 1000; const col = { Person: 'var(--series-1)', Institution: 'var(--series-2)', Scheme: 'var(--series-3)', Opportunity: '#7c5cd6' };
  // deterministic layered layout: each column ordered by the mean position of its neighbours
  const order = ['Person', 'Institution', 'Scheme', 'Opportunity']; const pos = {}; const rowH = 30;
  const cols = order.map(t => N.filter(n => n.t === t));
  const maxN = Math.max(...cols.map(c => c.length), 1); const H2 = maxN * rowH + 40;
  const nb = id => E.filter(e => e.a === id || e.b === id).map(e => e.a === id ? e.b : e.a);
  cols.forEach((g, ci) => {
    if (ci > 0) g.sort((a, b) => { const m = n => { const ys = nb(n.id).filter(x => pos[x]).map(x => pos[x].y); return ys.length ? ys.reduce((p, q) => p + q, 0) / ys.length : 1e6; }; return m(a) - m(b); });
    const off = (H2 - g.length * rowH) / 2;
    g.forEach((n, i) => pos[n.id] = { x: [10, 265, 520, 745][ci], y: off + i * rowH + rowH / 2 });
  });
  const H = H2;
  let s = `<svg viewBox="-10 0 ${W + 20} ${H}" width="100%">`;
  E.forEach(e => { const a = pos[e.a], b = pos[e.b]; s += `<path d="M${a.x},${a.y} C${(a.x + b.x) / 2},${a.y} ${(a.x + b.x) / 2},${b.y} ${b.x},${b.y}" fill="none" stroke="${e.s ? 'var(--line-2)' : '#7c5cd6'}" stroke-width="2" ${e.s ? '' : 'stroke-dasharray="4 4"'} opacity=".9" data-tip="${esc(e.l)}<br>${e.s ? 'Source ' + e.s : 'Analytical association'}"/>`; });
  N.forEach(n => { const p = pos[n.id]; s += `<g data-open="${n.id}" style="cursor:pointer"><circle cx="${p.x}" cy="${p.y}" r="7" fill="${col[n.t]}" stroke="var(--surface-1)" stroke-width="2"/><text x="${p.x + 11}" y="${p.y + 4}" text-anchor="start" style="fill:var(--text-primary);font-size:10.5px;stroke:var(--surface-1);stroke-width:3px;paint-order:stroke;stroke-linejoin:round">${esc(n.label.length > 38 ? n.label.slice(0, 36) + '…' : n.label)}</text></g>`; });
  $('#net').innerHTML = s + '</svg>';
}
V.network.after = () => { $$('[data-nt]').forEach(c => c.onchange = drawNet); $('#nAnal').onchange = drawNet; drawNet(); };

/* --- schemes --- */
V.schemes = () => page('schemes', 'Operational and announced schemes relevant to Maharashtra MSMEs. Discontinued or superseded schemes are labelled; a related scheme is never taken to mean money is available for a proposal.', `
  <div class="bar-row"><select id="sO"><option value="">Central & State</option><option value="Central">Central</option><option value="State">State</option></select><select id="sS"><option value="">Any status</option><option>Active</option><option>Announced</option><option>Superseded</option></select><select id="sC"><option value="">Any confidence</option>${['Verified', 'Corroborated', 'Historical', 'Unverified'].map(s => `<option>${s}</option>`).join('')}</select>${expBtns('sch')}</div><div id="sTbl">${schTable()}</div>
  <p class="tiny">Not yet profiled: MSME Competitive LEAN, MSME Innovative, Procurement & Marketing Support, International Cooperation, textile incentives, apprenticeship and energy-efficiency schemes. Budget allocations and district-wise beneficiaries per scheme are mostly unavailable.</p>`);
function schTable() { const o = ($('#sO') || {}).value || '', s = ($('#sS') || {}).value || '', c = ($('#sC') || {}).value || ''; return table('sch', [{ h: '★', v: () => 0, html: r => star('scheme:' + r.id) }, { h: 'Scheme', v: r => r.name, html: r => `<b>${esc(r.name)}</b>` }, { h: 'Owner', v: r => r.owner }, { h: 'Status', v: r => r.status }, { h: 'Implementing agency', v: r => r.agency }, { h: 'Maharashtra data', v: r => r.maharashtra }, { h: 'Private-sector role', v: r => r.private_role }, { h: 'Confidence', v: r => r.confidence, html: r => chip(r.confidence) }, { h: 'Source', v: r => r.source, html: r => srcLinks(r.source) }], merged('schemes').filter(r => (!o || r.owner.includes(o)) && (!s || r.status.includes(s)) && (!c || r.confidence === c)), { onRow: r => openEntity('scheme:' + r.id) }); }
V.schemes.after = () => { ['#sO', '#sS', '#sC'].forEach(id => $(id).onchange = () => $('#sTbl').innerHTML = schTable()); };

/* --- RAMP --- */
V.ramp = () => page('ramp', 'Raising and Accelerating MSME Performance in Maharashtra. Two official counts of beneficiaries exist on different bases; both are shown and not added together.', `
  <div class="grid g4">${kpi('M19', 'Beneficiaries (Ministry count)')}
   <div class="card kpi"><div class="l">Beneficiaries (State count)</div><div class="v">1.85 lakh</div><div class="m">${chip('Corroborated')} July 2026 · ${srcLinks('S05')}</div></div>
   ${kpi('M20', 'Funds received by Maharashtra')}
   <div class="card kpi"><div class="l">Programme window</div><div class="v">Mar 2027</div><div class="m">${chip('Corroborated')} ${srcLinks('S05')}</div></div></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h2>Reported interventions in Maharashtra (MSSIDC, July 2026)</h2>${hbar([{ k: 'Unique MSMEs covered', v: 94000 }, { k: 'Women / SC-ST capacity building', v: 42000 }, { k: 'Skill vouchers (youth)', v: 10000 }, { k: 'Entrepreneur upskilling', v: 8800 }, { k: 'Recruit-Train-Deploy youth', v: 6000 }, { k: 'Export-ready MSMEs (buyer meets)', v: 1527 }, { k: 'Govt officials trained', v: 120 }], { label: 'RAMP Maharashtra outputs' })}<div class="tiny">${chip('Corroborated')} ${srcLinks('S05')} · reported as "over" / "about" figures; 98% micro, 68% women-led, 24% SC/ST among covered MSMEs.</div></div>
  <div class="card"><h2>Programme structure</h2><dl class="dl"><dt>National outlay</dt><dd>₹6,062.45 cr (World Bank ₹3,750 cr + GoI ₹2,312.45 cr) ${srcLinks('S06')}</dd><dt>All-state SIP approvals</dt><dd>₹3,031.77 cr gap funding (Dec 2025) ${srcLinks('S04')}</dd><dt>World Bank claimed</dt><dd>US$257.23 mn / ₹2,156.6 cr against DLIs ${srcLinks('S04')}</dd><dt>State Nodal Agency</dt><dd><a href="#" data-open="inst:I06">MSSIDC</a> — MD is ex-officio Commissioner MSME (${D.people.find(p => p.id === 'P11').name})</dd><dt>Strategic Investment Plan</dt><dd><span class="na">Maharashtra SIP value & components not retrieved</span></dd><dt>Business Facilitation Centres</dt><dd>All 36 districts (reported) ${srcLinks('S05')}</dd><dt>Partners</dt><dd>IIM Mumbai (export accelerator) ${srcLinks('S05')}</dd><dt>Consultants</dt><dd><span class="na">No consultant appointment documented in sources reviewed.</span> Big Four involvement is not shown without a contract or work order.</dd><dt>DLIs</dt><dd>National MSME reform agenda; Centre–State collaboration; and others ${srcLinks('S06')}</dd></dl></div></div>
  <div class="card" style="margin-top:12px"><h2>Gaps where a technology or industry-led skilling partner could participate</h2>
  ${table('rampgap', [{ h: 'Area', v: r => r[0] }, { h: 'Evidence', v: r => r[1] }, { h: 'Stage', v: r => r[2] }, { h: 'Legitimate route', v: r => r[3] }], [['Export readiness training & documentation', '1,527 export-ready MSMEs; export workshops under way', 'Under implementation', 'Empanelment as training partner via MSSIDC RFP / IIM accelerator'], ['Digital solutions for MSMEs', 'MD statement: soft interventions incl. digital solutions preferred', 'Concept → implementation', 'Respond to MSSIDC EoI; propose pilot within approved SIP head'], ['Skilling (Recruit-Train-Deploy, vouchers)', '6,000 RTD youth; 10,000 vouchers', 'Under implementation', 'Training-partner empanelment'], ['Impact assessment (final phase)', 'MSSIDC plans assessment of growth, formalisation, jobs', 'Planned', 'Evaluation RFP — consulting/research partners'], ['Post-RAMP continuity (after Mar 2027)', 'Funding window ends', 'Not started', 'Concept note to MSME Commissionerate for state funding']], { short: 1 })}
  <p class="tiny"><span class="chip st-Analyst">✎ Analyst</span> Stages are inferred from reported activity; no tender or work order was verified. Pending procurements, unspent allocations and district-level interventions are <span class="na">unavailable</span>.</p></div>`);

/* --- money --- */
V.money = () => {
  const cols = [['total_outlay', 'Total outlay'], ['budget_estimate', 'BE'], ['revised_estimate', 'RE'], ['admin_sanction', 'Admin sanction'], ['financial_sanction', 'Fin. sanction'], ['funds_released', 'Released'], ['contract_value', 'Contract'], ['actual_expenditure', 'Actual exp.'], ['committed_expenditure', 'Committed'], ['unspent_balance', 'Unspent'], ['utilisation_pct', 'Util. %']];
  return page('money', 'Budgets, sanctions, releases and spending kept in separate fields — they are never added together. Central money that flows through state agencies is shown once, at its source. Every record shows its financial year and source.', `
  <div class="warnbox small">Do not read a large budget as an accessible opportunity. Guarantee cover (CGTMSE) and loan reimbursements (World Bank) are not government expenditure.</div>
  <div class="card"><h2>Flow: funding source → department → scheme → agency (RAMP example)</h2>
  <svg viewBox="0 0 900 150" width="100%">${[['World Bank loan ₹3,750 cr', 'S06'], ['GoI ₹2,312.45 cr', 'S06']].map((t, i) => `<rect x="10" y="${20 + i * 60}" width="190" height="40" rx="6" fill="var(--accent-soft)" stroke="var(--line-2)"/><text x="20" y="${45 + i * 60}" style="fill:var(--text-primary)">${t[0]}</text>`).join('')}
  <rect x="250" y="50" width="190" height="40" rx="6" fill="var(--accent-soft)" stroke="var(--line-2)"/><text x="260" y="75" style="fill:var(--text-primary)">Ministry of MSME (RAMP)</text>
  <rect x="490" y="50" width="190" height="40" rx="6" fill="var(--accent-soft)" stroke="var(--line-2)"/><text x="500" y="75" style="fill:var(--text-primary)">MSSIDC ₹189.49 cr received</text>
  <rect x="730" y="50" width="160" height="40" rx="6" fill="var(--surface-2)" stroke="var(--line-2)" stroke-dasharray="4 3"/><text x="740" y="75">Vendors / beneficiaries ?</text>
  <path d="M200,40 C225,40 225,70 250,70 M200,100 C225,100 225,70 250,70 M440,70 H490 M680,70 H730" stroke="var(--series-1)" stroke-width="2" fill="none"/></svg>
  <div class="tiny">Vendor-level flows are unavailable — no RAMP contracts were verified. ${srcLinks('S04;S05;S06')}</div></div>
  <div class="bar-row">${expBtns('money')}</div>
  ${table('money', [{ h: 'Record', v: r => r.name, html: r => `<b>${esc(r.name)}</b><div class="tiny">${esc(r.funding_source)} · ${esc(r.department)}</div>` }, { h: 'FY / period', v: r => r.fy }].concat(cols.map(([k, h]) => ({ h, num: 1, v: r => r[k], html: r => r[k] == null ? '<span class="tiny">—</span>' : (k === 'utilisation_pct' ? r[k] + '%' : crore(r[k])) }))).concat([{ h: 'Status', v: r => r.status, html: r => chip(r.status) }, { h: 'Source', v: r => r.source, html: r => srcLinks(r.source) }, { h: 'Note', v: r => r.note }]), D.money, { onRow: r => openEntity('money:' + r.id) })}
  <div class="tiny">"—" = not published for that record (never zero). Verified on ${esc(D.meta.research_cutoff)}. Department-wise Demands for Grants 2026-27 for Industries were not retrieved.</div>`);
};

/* --- projects --- */
V.projects = () => page('projects', 'Existing, announced and proposed MSME-related initiatives. No live tender was verified in this release, so the live-tender list is empty; anticipated opportunities are never shown as confirmed procurement.', `
  <div class="grid g3"><div class="card kpi"><div class="l">Live tenders (verified)</div><div class="v">0</div><div class="m">Search mahatenders.gov.in, GeM, CPPP and import</div></div><div class="card kpi"><div class="l">Tracked initiatives</div><div class="v">${merged('projects').length}</div><div class="m">announced / operational / historical</div></div><div class="card kpi"><div class="l">Imported by you</div><div class="v">${P.imports.projects.length}</div><div class="m">kept separate from research</div></div></div>
  <div class="bar-row" style="margin-top:12px">${expBtns('prj')}<button class="hbtn" id="tplBtn">Download tender CSV template</button><button class="hbtn" id="impBtn">Import tenders / projects (CSV or JSON)</button></div>
  ${table('prj', [{ h: '★', v: () => 0, html: r => star('project:' + r.id) }, { h: 'Initiative', v: r => r.name, html: r => `<b>${esc(r.name)}</b>${r.origin ? ' <span class="pill">imported</span>' : ''}` }, { h: 'Owner', v: r => r.owner }, { h: 'District', v: r => r.district }, { h: 'Funding', v: r => r.funding }, { h: 'Stage', v: r => r.stage }, { h: 'Tender ref', v: r => r.tender_ref, html: r => r.tender_ref ? esc(r.tender_ref) : '<span class="tiny">—</span>' }, { h: 'Deadline', v: r => r.deadline, html: r => r.deadline ? esc(r.deadline) : '<span class="tiny">—</span>' }, { h: 'Status', v: r => r.status, html: r => chip(r.status) }, { h: 'Source', v: r => r.source, html: r => srcLinks(r.source) }], merged('projects'), { onRow: r => openEntity('project:' + r.id) })}`);
const TENDER_COLS = ['id', 'name', 'tender_ref', 'owner', 'district', 'funding', 'estimated_value', 'awarded_value', 'stage', 'deadline', 'source', 'status', 'live'];
V.projects.after = () => { $('#tplBtn').onclick = () => download('tender_import_template.csv', TENDER_COLS.join(',') + '\r\nT001,Example — replace,MIDC/2027/01,MIDC,Pune,MIDC,,,Published,2027-01-31,https://mahatenders.gov.in/...,Verified,true\r\n', 'text/csv'); $('#impBtn').onclick = () => startImport('projects'); };

/* --- tech --- */
V.tech = () => page('tech', 'State of digital adoption among Maharashtra MSMEs. No Maharashtra-specific, recent, independent survey of software adoption was found; the earlier report\'s percentages were national vendor surveys and are not used. What exists is shown, and the evidence gap is itself an opportunity.', `
  <div class="grid g2"><div class="card"><h2>Evidence status by technology area</h2>${table('techev', [{ h: 'Area', v: r => r[0] }, { h: 'Maharashtra evidence', v: r => r[1] }, { h: 'Status', v: r => r[2], html: r => chip(r[2]) }], [['Accounting / GST / e-invoicing', 'GST e-invoicing mandatory above turnover thresholds (national rule); MSME adoption share not published', 'Unavailable'], ['ERP / MES / WMS / TMS', 'No statewide survey found', 'Unavailable'], ['Customs & trade compliance, export documentation', 'RAMP export training covers documentation for 1,527 export-ready MSMEs', 'Corroborated'], ['Digital payments', 'No state MSME split found', 'Unavailable'], ['E-commerce / ONDC / GeM', 'GeM 25% MSE procurement target (national)', 'Verified'], ['Digital loan applications', 'Included in RAMP training topics', 'Corroborated'], ['AI / GenAI, IoT, Industry 4.0', 'No statewide measure', 'Unavailable'], ['Computer / internet use (8.79% / 7.18%)', 'From an old national survey quoted in prior report', 'Historical']], { short: 1 })}</div>
  <div class="card"><h2>Reasons for poor adoption — documented vs assumed</h2><ul class="clean small"><li><b>Documented:</b> RAMP's emphasis on training in digital loan applications, GeM and taxation shows capability gaps among micro firms (98% of covered MSMEs are micro). ${srcLinks('S05')}</li><li><b>Documented:</b> Industry associations ask for faster MIDC services and delegation — a service-delivery gap. ${srcLinks('S41')}</li><li><b>Commonly cited, not verified for Maharashtra:</b> cost, digital skills, fragmented software, lack of implementation support, vernacular interfaces, data-security concerns. <span class="chip st-Analyst">✎ Analyst</span></li></ul>
  <h3>Policy levers to test</h3><ul class="clean small"><li>State-supported SaaS / software vouchers — none found in MIISP 2025 summaries; MSME policy still pending (PwC).</li><li>Shared cluster platforms through MIDC estates or CFCs (MSE-CDP).</li><li>MSME centres in every district (Budget 2026-27) as delivery points.</li></ul></div></div>
  <div class="card" style="margin-top:12px"><h2>Digital-transformation opportunity heatmap — proxy</h2><p class="small muted">Without adoption data, this ranks districts by the number of small and medium enterprises (firms most able to buy business software). It is a demand proxy, not an adoption measure.</p>${renderMap('smcount')}</div>`);
V.tech.after = () => bindMap($('#main'), n => openDistrict(n));

/* --- credit --- */
V.credit = () => page('credit', 'Maharashtra\'s MSME financing picture from SLBC, RBI-via-Parliament and CGTMSE data. District credit-deposit ratios are published quarterly by SLBC but were not extracted for all districts.', `
  <div class="grid g4">${kpi('M14')}${kpi('M15')}${kpi('M16')}${kpi('M17')}</div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h2>Concessional credit disbursed to MSMEs by SCBs (₹ cr)</h2>${columns(['2022-23', '2023-24', '2024-25'], [326353.90, 438730.12, 464031.77], { valueFmt: (v, ax) => ax ? (v / 100000).toFixed(1) + 'L' : crore(v), label: 'Concessional MSME credit' })}<div class="tiny">${chip('Verified')} ${srcLinks('S12')}</div></div>
  <div class="card"><h2>CGTMSE guarantees approved — Maharashtra</h2>${columns(['2022-23', '2023-24', '2024-25'], [66055, 129892, 238128], { label: 'CGTMSE guarantees', valueFmt: (v, ax) => ax ? (v / 1000).toFixed(0) + 'k' : inr(v) })}<div class="tiny">Amounts: ₹11,926 cr → ₹23,359 cr → ₹39,989 cr. ${chip('Corroborated')} ${srcLinks('S26')}</div></div></div>
  <div class="card" style="margin-top:12px"><h2>What the numbers say — and what they do not</h2><ul class="clean small"><li>State CD ratio is ~98%, but SLBC flagged <b>Gadchiroli at ~35%</b>: credit is concentrated in the Mumbai–Pune belt. ${srcLinks('S37')}</li><li>MSME is 66.1% of the 2025-26 priority-sector credit plan. ${srcLinks('S03')}</li><li>Guarantee volumes more than tripled in two years — lender processing capacity and documentation are likely constraints. <span class="chip st-Analyst">✎ Analyst</span></li><li>Delayed payments: ₹31,039 cr pending on Samadhaan nationally (Dec 2025); Maharashtra MSEFC data <span class="na">unavailable</span>. ${srcLinks('S39')}</li><li>Not found: Maharashtra MSME credit gap, loan rejection rates, TReDS participation, NBFC share, MUDRA state totals for 2025-26.</li></ul></div>
  <div class="card" style="margin-top:12px"><h2>Partnership themes with lenders</h2><p class="small">Digital onboarding, automated document processing, invoice verification, ERP-linked and supply-chain finance, export trade finance. Lead institutions to approach: SLBC convenor (Bank of Maharashtra), SIDBI, CGTMSE member lenders. <span class="chip st-Analyst">✎ Analyst</span></p></div>`);

/* --- exports --- */
V.exports = () => {
  const X = D.exports; const u = X.usd_series, n = X.inr_series;
  const ch = u.values_mn.map((v, i) => i ? ((v / u.values_mn[i - 1] - 1) * 100).toFixed(2) + '%' : '—');
  const dist = D.districts.filter(d => d.exports_fy25 && d.exports_fy25.share_pct != null).sort((a, b) => b.exports_fy25.share_pct - a.exports_fy25.share_pct);
  return page('exports', 'Merchandise exports from Maharashtra: the five-year trend, what is exported and to whom, where the value is recorded, the MSME share, and how to read the numbers. Updated from a research brief of 15 December 2026 that was checked claim by claim; anything not confirmed is marked Unverified.', `
  <div class="grid g4">${kpi('M29', 'Exports FY2025-26')}${kpi('M30', 'Share of India FY26')}${kpi('M32', 'Share of India\'s MSME exports')}${kpi('M33', 'MSME exports FY23')}</div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h2>Merchandise exports, US$ bn (FY22 to FY26)</h2>${columns(u.years, u.values_mn.map(v => v / 1000), { valueFmt: v => '$' + v.toFixed(1) + ' bn', label: 'Exports USD', note: u.years.map((y, i) => ({ t: 'Change on previous year: ' + ch[i] })) })}<div class="tiny">FY26 recovered about US$4.2 bn but stayed about 4.1% below FY22; five-year CAGR -1.04%. ${chip(u.status)} ${srcLinks(u.source)}</div></div>
  <div class="card"><h2>Exports in rupees (₹ lakh crore)</h2>${columns(n.years, n.values_cr.map(v => v / 100000), { valueFmt: v => '₹' + v.toFixed(2) + ' L cr', label: 'Exports INR', note: [{}, {}, {}, {}, { t: 'April–November 2025 only. Partial year: do not compare with full years.', c: 'var(--seq-2)' }] })}<div class="tiny">*Partial year. ${chip(n.status)} ${srcLinks(n.source)} · ${esc(n.note)}</div></div></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h2>Where the export value is recorded — top ten districts, FY2024-25</h2>${hbar(dist.map(d => ({ k: d.name, v: d.exports_fy25.share_pct, t: 'about US$' + (d.exports_fy25.share_pct / 100 * u.values_mn[3] / 1000).toFixed(1) + ' bn (estimated)' })), { valueFmt: v => v + '%', label: 'District export shares' })}<div class="tiny">Top three ${X.district_concentration.top3_pct}% · top five ${X.district_concentration.top5_pct}% · top ten ${X.district_concentration.top10_pct}%. ${chip(X.district_concentration.status)} ${srcLinks(X.district_concentration.source)} · ${esc(X.district_concentration.note)} <a href="#districts" data-layer="exportshare">Map layer in District Explorer →</a></div></div>
  <div class="card"><h2>What is exported — FY2024-25 (₹ crore)</h2>${hbar(X.sectors_fy25.rows.map(r => ({ k: r.k, v: r.v, t: (100 * r.v / X.sectors_fy25.total_cr).toFixed(1) + '% share' })), { valueFmt: v => '₹' + inr(Math.round(v)) + ' cr', label: 'Export sectors FY25' })}<div class="tiny">Total ₹${inr(X.sectors_fy25.total_cr)} cr. ${chip(X.sectors_fy25.status)} ${srcLinks(X.sectors_fy25.source)}</div></div></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h2>Where it goes — top destinations, FY2024-25 (% of state exports)</h2>${hbar(X.destinations_fy25.rows.map(r => ({ k: r.k, v: r.v })), { valueFmt: v => v + '%', label: 'Destinations' })}<div class="tiny">Top ten destinations ${X.destinations_fy25.top10_pct}%; US and UAE together about 30.8%. ${chip(X.destinations_fy25.status)} ${srcLinks(X.destinations_fy25.source)} · ${esc(X.destinations_fy25.note)}</div></div>
  <div class="card"><h2>How many exporters are MSMEs?</h2><dl class="dl"><dt>Maharashtra MSME exporters</dt><dd><span class="na">No verified count or district split is published.</span></dd><dt>Share of India's MSME exports</dt><dd>${fmtVal(M.M32.value, M.M32.unit)} in ${esc(M.M32.period)}, second after Gujarat ${chip(M.M32.status)} ${srcLinks(M.M32.source)}</dd><dt>MSME export value</dt><dd>${fmtVal(M.M33.value, M.M33.unit)} in ${esc(M.M33.period)}, about 33.5% of state exports that year ${chip(M.M33.status)} ${srcLinks(M.M33.source)}</dd><dt>Exporting MSMEs, all India</dt><dd>${inr(M.M34.value)} (${esc(M.M34.period)}) ${chip(M.M34.status)} ${srcLinks(M.M34.source)}</dd><dt>Registered MSMEs, Maharashtra</dt><dd>${fmtVal(M.M01.value, M.M01.unit)} to 28.02.2026, all activities, not only exporters ${srcLinks(M.M01.source)}</dd></dl><div class="warnbox small">Do not multiply the national count by 19.2% to estimate Maharashtra's exporters. A value share is not a share of firms, and the periods differ.</div><p class="tiny">${esc(X.counting_method)}</p></div></div>
  <div class="card" style="margin-top:12px"><h2>Exporter examples (a starting list, not a ranking)</h2>${table('exprs', [{ h: 'Firm', v: r => r.name }, { h: 'Location', v: r => r.place }, { h: 'Product', v: r => r.product }, { h: 'Evidence', v: r => r.evidence }, { h: 'MSME status', v: r => r.msme }, { h: 'Status', v: r => r.status, html: r => chip(r.status) }, { h: 'Source', v: r => r.source, html: r => r.source ? srcLinks(r.source) : '<span class="tiny">not confirmed</span>' }], X.exporters, { short: 1 })}<p class="tiny">Directory listings and awards do not prove shipments in the latest year. Confirm legal name, site, products, recent exports and Udyam status before treating any firm as a sales lead.</p></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h2>Reading the numbers</h2><ul class="clean small">${X.caveats.map(c => `<li>${esc(c)}</li>`).join('')}</ul><h3>Where Maharashtra stands</h3><ul class="clean small"><li>Second to Gujarat in FY26 (US$110.6 bn, 25.0%); Tamil Nadu third at US$59.3 bn and growing 13.7%. ${srcLinks('S103')}</li><li>Every district has export-hub products identified, and District Export Promotion Committees exist. ${srcLinks('S45')}</li><li>Export Promotion Policy 2023: up to ₹50 cr for export-oriented projects and ₹100 cr for export parks; check eligibility and current guidelines. ${srcLinks('S10')}</li><li>RAMP reverse buyer–seller meets: 171 buyers, 3,461 meetings, 1,527 export-ready MSMEs. ${srcLinks('S05')}</li></ul>
  <p class="small"><a href="#exportnet"><b>Export Facilitation Network →</b></a> which government office serves each district.</p></div>
  <div class="card"><h2>Suggested 90-day validation <span class="chip st-Analyst">✎ Analyst</span></h2>${table('xval', [{ h: 'Period', v: r => r.period }, { h: 'Output', v: r => r.output }], X.validation_plan, { short: 1 })}<p class="small">Focus order from the brief: (1) Mumbai–Pune exporter operations in engineering, pharma and jewellery; (2) Nashik and coastal agri-food (grapes, raisins, pomegranate, mango); (3) Kolhapur, Solapur and interior clusters through a DIC or association workshop. Targets for a pilot, not observed counts.</p><p class="tiny">${esc(X.brief)}. Claim-by-claim results are in <a href="#changed">What Has Changed</a>.</p></div></div>
  <div class="card" style="margin-top:12px"><h2>Districts with export products but small scaled-firm bases</h2><p class="small muted">These districts have several export-hub products but few small/medium firms — a proxy for "export potential without export capacity" (needs documentation, compliance and logistics support). <span class="chip st-Analyst">✎ Analyst</span></p>${hbar(D.districts.filter(d => d.odop.length >= 4).sort((a, b) => (a.udyam_dec2023.small + a.udyam_dec2023.medium) - (b.udyam_dec2023.small + b.udyam_dec2023.medium)).slice(0, 10).map(d => ({ k: d.name, v: d.udyam_dec2023.small + d.udyam_dec2023.medium, t: d.odop.length + ' export-hub products' })), { label: 'Small+medium firms in product-rich districts', width: 1000 })}</div>`);
};
V.exports.after = () => { const l = $('[data-layer]'); if (l) l.onclick = () => { dState.layer = l.dataset.layer; }; };

/* --- export facilitation network --- */
const XN = D.export_network || [];
const XCATS = [...new Set(XN.map(x => x.category))];
const RA_COL = { X04: 'var(--series-1)', X05: 'var(--series-2)', X06: 'var(--series-3)' };
function xnServes(x, dn) { return x.serves && x.serves.includes(dn); }
function xnFor(dn) { return { ra: XN.find(x => x.category.startsWith('DGFT') && xnServes(x, dn)), here: XN.filter(x => x.district === dn), statewide: XN.filter(x => x.serves && x.serves.length === 36 && x.district !== dn) }; }
function xnRow(x) { return `<li><a href="#" data-open="xnet:${x.id}">${esc(x.name)}</a> <span class="tiny">${esc(x.category)}${x.city ? ' · ' + esc(x.city) : ''}</span> ${chip(x.status)}</li>`; }
function xnetDistrictBlock(dn) {
  if (!XN.length) return '';
  const f = xnFor(dn);
  return `<h3>Export support for this district</h3><dl class="dl"><dt>DGFT office</dt><dd>${f.ra ? `<a href="#" data-open="xnet:${f.ra.id}">${esc(f.ra.name)}</a> ${chip(f.ra.status)}` : '<span class="na">Not mapped</span>'}</dd><dt>District Export Promotion Committee</dt><dd>Chaired by the Collector; prepares the District Export Action Plan ${srcLinks('S70')}</dd><dt>Offices located in the district</dt><dd>${f.here.length ? '<ul class="clean">' + f.here.map(xnRow).join('') + '</ul>' : '<span class="muted">None in the network list. Statewide bodies below still serve the district.</span>'}</dd></dl><p class="small"><a href="#exportnet">Open the Export Facilitation Network →</a></p>`;
}
function openXnet(id) {
  const x = XN.find(r => r.id === id); if (!x) return;
  const servesTxt = !x.serves || !x.serves.length ? '<span class="na">Not published</span>' : x.serves.length === 36 ? 'All 36 districts' : x.serves.map(n => `<a href="#" data-open="district:${distByName(n).id}">${esc(n)}</a>`).join(', ');
  openDrawer(`<div class="crumb">Export facilitation · ${esc(x.category)}</div><h2>${star('xnet:' + x.id)} ${esc(x.name)}</h2>`, `<p>${esc(x.what)}</p><dl class="dl"><dt>How an MSME uses it</dt><dd>${esc(x.msme_use)}</dd><dt>Run by</dt><dd>${esc(x.owner)}</dd><dt>Address</dt><dd>${x.address && !/^Not /.test(x.address) ? esc(x.address) : '<span class="na">' + esc(x.address || 'Not captured') + '</span>'}</dd><dt>Official email</dt><dd>${x.email ? esc(x.email) : '<span class="na">Not stored</span>'}</dd><dt>Districts served</dt><dd>${servesTxt}</dd><dt>As of</dt><dd>${esc(x.as_of)}</dd><dt>Status</dt><dd>${chip(x.status)} ${srcLinks(x.source)}</dd></dl>${x.note ? `<div class="note small">${esc(x.note)}</div>` : ''}<p class="tiny">No phone numbers are stored. Confirm addresses on the official site before visiting.</p>${crmQuickAdd('xnet:' + x.id, x.name)}`);
  bindQuickAdd();
}
function xnMap() {
  let s = `<svg class="map" viewBox="0 0 ${MAP.W} ${MAP.H.toFixed(0)}" width="100%" role="img" aria-label="Maharashtra districts by DGFT Regional Authority">`;
  MAP.paths.forEach(p => { const dn = p.name === 'Mumbai' ? 'Mumbai City' : (distByName(p.name) || {}).name; const f = dn ? xnFor(dn) : null; const ra = f && f.ra; const nm = p.name === 'Mumbai' ? 'Mumbai City + Mumbai Suburban' : dn || p.name; const here = f ? (p.name === 'Mumbai' ? XN.filter(x => ['Mumbai City', 'Mumbai Suburban'].includes(x.district)).length : f.here.length) : 0; s += `<path d="${p.d}" fill="${ra ? RA_COL[ra.id] : 'var(--nodata)'}" fill-opacity="0.55" data-map="${esc(p.name)}" data-tip="<b>${esc(nm)}</b><br>DGFT: ${esc(ra ? ra.city : 'not mapped')}<br>Listed offices located here: ${here}"/>`; });
  MAP.paths.forEach(p => { if (p.name !== 'Mumbai') s += `<text x="${p.cx}" y="${p.cy}" text-anchor="middle" style="font-size:8.5px;pointer-events:none;fill:var(--text-primary);stroke:var(--surface-1);stroke-width:2.2px;paint-order:stroke;stroke-linejoin:round">${esc((distByName(p.name) || {}).name || p.name).replace('Chhatrapati Sambhajinagar', 'Chh. Sambhajinagar')}</text>`; });
  s += '</svg>';
  const leg = '<div class="legend">' + ['X04', 'X05', 'X06'].map(id => { const r = XN.find(x => x.id === id); return r ? `<span style="--c:${RA_COL[id]}">DGFT ${esc(r.city)} (${r.serves.length} districts)</span>` : ''; }).join('') + '</div>';
  return `<div class="mapwrap">${s}</div>${leg}<div class="tiny">Jurisdiction from HBP 2023 Appendix 1A ${srcLinks('S55;S54')}. Hover a district for the number of listed offices located there; click to open its profile.</div>`;
}
function xnTable(cat, dn) {
  const rows = XN.filter(x => (!cat || x.category === cat) && (!dn || x.district === dn || xnServes(x, dn)));
  return table('xnet', [{ h: 'Office or mechanism', v: r => r.name }, { h: 'Type', v: r => r.category }, { h: 'Location', v: r => r.city }, { h: 'What it does', v: r => r.what }, { h: 'Serves', v: r => !r.serves || !r.serves.length ? 'Not published' : r.serves.length === 36 ? 'All districts' : r.serves.length + ' districts' }, { h: 'Status', v: r => r.status, html: r => chip(r.status) }, { h: 'Source', v: r => r.source, html: r => srcLinks(r.source) }], rows, { onRow: r => openXnet(r.id) });
}
V.exportnet = () => {
  if (!XN.length) return page('exportnet', 'No export facilitation records in this dataset.', '');
  const verified = XN.filter(x => x.status === 'Verified').length;
  return page('exportnet', 'Government and public-sector bodies that help an MSME export: where they are, which districts they serve and what they do. Every record carries a status and source; phone numbers are not stored and only official government emails are shown.', `
  <div class="grid g4"><div class="card kpi"><div class="l">Offices and mechanisms listed</div><div class="v">${XN.length}</div><div class="m">${verified} verified · ${XCATS.length} types</div></div>
  <div class="card kpi"><div class="l">MSME Export Facilitation Centres (India)</div><div class="v">65</div><div class="m">${chip('Verified')} in Ministry field offices · ${srcLinks('S49')}</div></div>
  <div class="card kpi"><div class="l">India Post export centres</div><div class="v">69</div><div class="m">${chip('Verified')} Maharashtra and Goa circle, Jan 2024 · ${srcLinks('S56')}</div></div>
  <div class="card kpi"><div class="l">MSAMB export facility centres</div><div class="v">44</div><div class="m">${chip('Verified')} ${srcLinks('S64')}</div></div></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h2>Which DGFT office serves each district</h2>${xnMap()}</div>
  <div class="card"><h2>Find support for a district</h2><select id="xnD"><option value="">Choose a district…</option>${D.districts.map(d => `<option>${esc(d.name)}</option>`).join('')}</select><div id="xnDOut" style="margin-top:8px"><p class="muted small">Pick a district to see its DGFT office, the offices located there and the statewide bodies that serve it.</p></div></div></div>
  <div class="card" style="margin-top:12px"><h2>All offices and mechanisms</h2><div class="bar-row"><select id="xnC"><option value="">All types</option>${XCATS.map(c => `<option>${esc(c)}</option>`).join('')}</select>${expBtns('xnet')}</div><div id="xnT">${xnTable('', '')}</div></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h2>How an MSME uses this network</h2><ol class="small"><li>Register: IEC with DGFT, then RCMC with the relevant export promotion council or APEDA/Spices Board.</li><li>Learn and plan: MSME-DFO export programmes, the MCCIA-NABARD centre for agri-food, the district committee for local bottlenecks.</li><li>Certify: Export Inspection Agency for notified products and certificates of origin; MSAMB treatment for fruit.</li><li>Ship small: India Post export centres for parcels.</li><li>Get paid safely: ECGC cover; Exim Bank and banks for export credit.</li></ol><span class="chip st-Analyst">✎ Analyst</span></div>
  <div class="card"><h2>Gaps in this release</h2><ul class="clean small"><li>The Ministry has not published which Maharashtra field office hosts an EFC.</li><li>Office-by-office lists of the 69 India Post export centres and 44 MSAMB centres were not extracted.</li><li>Texprocil, SRTEPC and Pharmexcil addresses not confirmed on official pages.</li><li>Customs trade facilitation, ICDs/CFSs, FIEO western region, MSME Technology Centres and MSE-CDP common facility centres were not yet checked.</li><li>DEPC chairs and member secretaries by district not collected.</li></ul></div></div>`);
};
V.exportnet.after = () => {
  $('#xnC').onchange = e => $('#xnT').innerHTML = xnTable(e.target.value, '');
  $('#xnD').onchange = e => { const dn = e.target.value; if (!dn) return; const f = xnFor(dn); $('#xnDOut').innerHTML = `<p><b>${esc(dn)}</b> · <a href="#" data-open="district:${distByName(dn).id}">district profile</a></p><b class="small">DGFT office</b><ul class="clean">${f.ra ? xnRow(f.ra) : '<li class="na">Not mapped</li>'}</ul><b class="small">Located in the district</b><ul class="clean">${f.here.map(xnRow).join('') || '<li class="muted small">None in the list</li>'}</ul><b class="small">Statewide bodies that also serve it (${f.statewide.length})</b><ul class="clean">${f.statewide.map(xnRow).join('')}</ul>`; };
  bindMap($('#main'), n => openDistrict(n));
};

/* --- skills --- */
V.skills = () => page('skills', 'Skilling and employment evidence. District skill-gap studies, ITI capacity and placement outcomes were not retrieved; RAMP provides the only programme-level numbers found.', `
  <div class="grid g4">${kpi('M21')}<div class="card kpi"><div class="l">RAMP Recruit-Train-Deploy youth</div><div class="v">6,000+</div><div class="m">${chip('Corroborated')} ${srcLinks('S05')}</div></div><div class="card kpi"><div class="l">RAMP skill vouchers</div><div class="v">10,000</div><div class="m">${chip('Corroborated')} ${srcLinks('S05')}</div></div><div class="card kpi"><div class="l">Female LFPR</div><div class="v">40.1%</div><div class="m">${chip('Verified')} PLFS 2023-24 · ${srcLinks('S03')}</div></div></div>
  <div class="card" style="margin-top:12px"><h2>Institutions to map (not yet populated)</h2><p class="small">Maharashtra State Skill Development Society, Directorate of Vocational Education & Training (ITIs), district skill development officers, NSDC, Logistics Sector Skill Council and other SSCs, universities, polytechnics, industry training partners. Cost per trainee, completion and placement outcomes: <span class="na">unavailable</span>.</p>
  <h3>District-wise skilling opportunities (analytical)</h3>${table('skillopp', [{ h: 'Theme', v: r => r[0] }, { h: 'Where demand is likely', v: r => r[1] }, { h: 'Basis', v: r => r[2] }], [['Export-import procedures & customs documentation', 'Districts with many ODOP products: Ratnagiri, Sindhudurg, Nashik, Sangli, Solapur', 'ODOP lists (S24)'], ['Logistics, warehousing & freight forwarding', 'Thane/Bhiwandi, Raigad, Palghar, Nagpur (MIHAN)', 'Logistics a MIISP services sector (S14)'], ['ERP operation & digital business management', 'Districts with most small/medium firms: Pune, Mumbai, Thane, Nashik, Nagpur, Kolhapur', 'Udyam size data (S02)'], ['Financial & digital-loan literacy', 'Marathwada and Vidarbha micro-heavy districts', 'RAMP training topics (S05)'], ['AI literacy for MSMEs', 'Pune, Mumbai, Thane (services-heavy new registrations)', 'FY23 sector mix (S25)']], { short: 1 })}<p class="tiny"><span class="chip st-Analyst">✎ Analyst</span></p></div>`);

/* --- associations --- */
V.associations = () => page('associations', 'Associations offer a route to many MSMEs at once. Names are listed where confident; leadership, membership and contact details were not researched and are left blank rather than guessed.', `
  <div class="bar-row">${expBtns('assoc')}</div>
  ${table('assoc', [{ h: '★', v: () => 0, html: r => star('assoc:' + r.id) }, { h: 'Organisation', v: r => r.name, html: r => `<b>${esc(r.name)}</b>` }, { h: 'Coverage', v: r => r.coverage }, { h: 'Type', v: r => r.type }, { h: 'President', v: r => r.president, html: () => '<span class="na">not researched</span>' }, { h: 'Status', v: r => r.status, html: r => chip(r.status) }], D.associations, { onRow: r => openEntity('assoc:' + r.id) })}
  <div class="card" style="margin-top:12px"><h2>Association-based route to MSMEs</h2><ol class="small"><li>Start with the regional body nearest the pilot: VIA (Nagpur), CMIA/MASSIA (Chh. Sambhajinagar), NIMA (Nashik), MCCIA (Pune), TSSIA (Thane).</li><li>Offer a member session on a verified pain point (export documentation, scheme access, receivables).</li><li>Run a 10–20 firm cohort; measure before/after.</li><li>Take cohort results to the MSME Commissionerate as evidence for a district pilot.</li></ol><p class="tiny"><span class="chip st-Analyst">✎ Analyst</span></p></div>`);

/* --- partners --- */
V.partners = () => page('partners', 'Consultants, system integrators and implementation partners working with Maharashtra departments. No contract, work order or appointment was verified in this release, so no firm is shown as appointed. Use the import function to add documented records.', `
  <div class="card"><h2>Relationship classes</h2>${table('rel', [{ h: 'Class', v: r => r[0] }, { h: 'Meaning', v: r => r[1] }, { h: 'Typical examples (categories, not named firms)', v: r => r[2] }], [['Competitor', 'Bids for the same scope', 'Large SIs, GovTech product firms'], ['Channel partner', 'Resells or bundles your product', 'ERP resellers, industry associations'], ['Implementation partner', 'Joint bidder or sub-contractor', 'PMCs, system integrators'], ['Institutional partner', 'Lends credibility / delivery', 'IIMs, IITs, SSCs, EPCs'], ['Potential customer', 'Buys from you', 'MSSIDC, MIDC, DICs, banks']], { short: 1 })}</div>
  <div class="warnbox small" style="margin-top:12px">Big Four and other consultancies are known to work with state governments on MSME programmes nationally, but appointment in Maharashtra RAMP or MIISP work was <b>not documented</b> in sources reviewed. Check the RAMP Annexure on "external agencies engaged by States" (Rajya Sabha, Aug 2024) and MSSIDC tender results.</div>`);

/* --- radar --- */
let radarLens = '';
V.radar = () => {
  const W = oWeights();
  return page('radar', 'Ranked business and government-intervention opportunities. Each is an analyst concept built on verified problems; parameter ratings are analyst judgements (0–10) and can be read in each card. Change the weights and the ranking recalculates.', `
  <div class="grid g2"><div class="card"><h2>Weights (total <span id="owT">${W.reduce((a, b) => a + b, 0)}</span>; scores are normalised to the total)</h2>${D.opp_params.map((p, i) => `<div class="slider"><span>${esc(p)}</span><input type="range" min="0" max="30" value="${W[i]}" data-ow="${i}"><span class="score" id="ow${i}">${W[i]}</span></div>`).join('')}<div class="bar-row"><button class="hbtn" id="owReset">Reset to initial weights</button></div></div>
  <div class="card"><h2>Prioritisation matrix</h2><div id="matrix"></div></div></div>
  <div class="bar-row" style="margin-top:12px"><select id="lens"><option value="">All lenses</option>${Object.keys(OPP_LENS).map(k => `<option ${k === radarLens ? 'selected' : ''}>${k}</option>`).join('')}</select>${expBtns('opp')}</div><div id="oppT"></div>`);
};
function radarDraw() {
  const rows = D.opportunities.filter(o => !radarLens || OPP_LENS[radarLens](o));
  $('#oppT').innerHTML = table('opp', [{ h: '★', v: () => 0, html: o => star('opp:' + o.id) }, { h: 'Opportunity', v: o => o.name, html: o => `<b>${esc(o.name)}</b><div class="tiny">${esc(o.type)} · ${esc(o.capability)}</div>` }, { h: 'Score', num: 1, v: o => oppScore(o), html: o => `<span class="score">${oppScore(o).toFixed(1)}</span>` }, { h: 'Class', v: o => oppClass(o) }, { h: 'Confidence', v: o => o.confidence }, { h: 'Pilot', v: o => o.pilot_district }, { h: 'First contact', v: o => o.first_contact }], rows, { onRow: o => openOpp(o.id) });
  const t = TBL.opp; t.sort = 2; t.asc = false; $('#tw-opp').innerHTML = tableInner('opp');
  const classes = ['Immediate pursuit', 'Strategic pursuit', 'Partnership-led pursuit', 'Long-term exploration', 'Monitor', 'Insufficient evidence', 'Not recommended'];
  $('#matrix').innerHTML = classes.map(c => { const os = rows.filter(o => oppClass(o) === c); return `<div style="margin:4px 0"><b class="small">${c}</b> <span class="tiny">(${os.length})</span><div>${os.map(o => `<a href="#" data-open="opp:${o.id}" class="tag">${esc(o.name)}</a>`).join('') || '<span class="tiny">—</span>'}</div></div>`; }).join('') + `<p class="tiny">Rules: low-confidence concepts below 60 are “Insufficient evidence”; Immediate ≥ 67 with time-to-pilot ≥ 7 and at least medium confidence; Partnership-led ≥ 60 where delivery needs a partner; Strategic ≥ 64; Exploration ≥ 56; Monitor ≥ 48.</p>`;
}
V.radar.after = () => { $$('[data-ow]').forEach(r => r.oninput = () => { const W = oWeights(); W[+r.dataset.ow] = +r.value; P.weights = W; $('#ow' + r.dataset.ow).textContent = r.value; $('#owT').textContent = W.reduce((a, b) => a + b, 0); save(); radarDraw(); }); $('#owReset').onclick = () => { P.weights = null; save(); route(); }; $('#lens').onchange = e => { radarLens = e.target.value; radarDraw(); }; radarDraw(); };
function openOpp(id) {
  const o = D.opportunities.find(x => x.id === id); const W = oWeights();
  const sch = o.schemes.map(s => D.schemes.find(x => x.id === s)).filter(Boolean);
  const body = `<div class="grid g3"><div class="card tight kpi"><div class="l">Score</div><div class="v">${oppScore(o).toFixed(1)}</div><div class="m">${esc(oppClass(o))}</div></div><div class="card tight kpi"><div class="l">Confidence</div><div class="v" style="font-size:16px">${esc(o.confidence)}</div><div class="m">in evidence</div></div><div class="card tight kpi"><div class="l">Capability</div><div class="v" style="font-size:13px">${esc(o.capability)}</div></div></div>
  <dl class="dl"><dt>Type / lens</dt><dd>${esc(o.type)}</dd><dt>Problem & evidence</dt><dd>${esc(o.evidence)}</dd><dt>Relevant department</dt><dd>${esc(o.department)}</dd><dt>Related schemes</dt><dd>${sch.map(s => `<a href="#" data-open="scheme:${s.id}">${esc(s.name)}</a>`).join('<br>') || '—'}</dd><dt>Pilot district(s)</dt><dd>${esc(o.pilot_district)}</dd><dt>Recommended first contact</dt><dd>${esc(o.first_contact)}</dd><dt>Cost</dt><dd>${esc(o.cost_note)}</dd></dl>
  <h3>Score build-up</h3>${table('ob', [{ h: 'Parameter', v: r => r.p }, { h: 'Rating (0–10)', num: 1, v: r => r.r }, { h: 'Weight', num: 1, v: r => r.w }], D.opp_params.map((p, i) => ({ p, r: o.params[i], w: W[i] })), { short: 1 })}
  <h3>Engagement roadmap</h3><ol class="small"><li><b>Prepare:</b> one-page concept note with the evidence above and a pilot scope of 3–6 months.</li><li><b>First meeting:</b> ${esc(o.first_contact)} — ask for the formal route (EoI, pilot approval or RFP) rather than a commitment.</li><li><b>Validate:</b> run a small cohort through an industry association in ${esc(o.pilot_district)}.</li><li><b>Formalise:</b> submit pilot proposal; follow procurement rules (GeM / MahaTenders) for any paid work.</li></ol>
  <p class="small"><b>Likely objections:</b> budget head not available; preference for open tender; data-sharing concerns. <b>Evidence to bring:</b> cohort results, cost per MSME served, alignment to MIISP 2025 / RAMP goals.</p>
  <div class="bar-row no-print"><button class="hbtn" id="oEmail">Draft introductory email</button><button class="hbtn" id="oBrief">Five-minute meeting brief</button><button class="hbtn primary" id="oAdd">Add to pipeline</button></div><pre class="out hidden" id="oOut"></pre>
  <p class="tiny"><span class="chip st-Analyst">✎ Analyst concept</span> No government allocation is implied by a related scheme.</p>`;
  openDrawer(`<div class="crumb">Opportunity card</div><h2>${star('opp:' + o.id)} ${esc(o.name)}</h2>`, body);
  const out = $('#oOut');
  $('#oEmail').onclick = () => { out.classList.remove('hidden'); out.textContent = `Subject: ${o.name} — proposal for a pilot in ${o.pilot_district.split(',')[0]}\n\nDear Sir/Madam,\n\nI lead business development at Softlink Global, a Mumbai-based logistics and trade technology company, and Softlink Academy.\n\nWe have been studying ${o.evidence.charAt(0).toLowerCase() + o.evidence.slice(1)}.\n\nWe would value 20 minutes to share a short concept for a time-bound pilot in ${o.pilot_district}, aligned with ${sch.map(s => s.name).join(' / ') || 'current state priorities'}, and to understand the appropriate formal route.\n\nWith regards,\nArun Ashan\nDirector – Business Development, Softlink Global Pvt. Ltd.`; };
  $('#oBrief').onclick = () => { out.classList.remove('hidden'); out.textContent = `MEETING BRIEF — ${o.name}\nWho: ${o.first_contact}\nWhy them: ${o.department}\nProblem (evidence): ${o.evidence}\nAsk: guidance on formal route + nomination of a nodal officer for a pilot\nOffer: 3–6 month pilot in ${o.pilot_district}; outcome metrics agreed upfront\nObjections to expect: budget head; open-tender preference; data sharing\nBring: concept note, cohort plan, references\nNext step to request: written direction / EoI / pilot approval`; };
  $('#oAdd').onclick = () => { P.crm.push({ id: 'C' + Date.now(), title: o.name, link: 'opp:' + o.id, stage: 'Shortlisted', next: 'Concept note to ' + o.first_contact, due: '', owner: '', value: '', prob: '', priority: 'High', notes: [], created: new Date().toISOString() }); logChange('Added opportunity to pipeline: ' + o.name); save(); toast('Added to pipeline'); };
}

/* --- planner (CRM) --- */
const STAGES = ['Research', 'Shortlisted', 'Introduction Required', 'Meeting Scheduled', 'Discussion Completed', 'Concept Note', 'Pilot Proposal', 'Formal Procurement', 'Won', 'Lost', 'On Hold'];
V.planner = () => page('planner', 'Your personal pipeline. Everything here is stored only in this browser and kept separate from researched data. Use Backup regularly; Restore brings it back on any device.', `
  ${storageOK ? '' : '<div class="warnbox">Browser storage is unavailable here — changes last only until you close the page. Use Backup.</div>'}
  <div class="bar-row"><button class="hbtn primary" id="crmNew">New record</button><button class="hbtn" id="crmExp">Export pipeline (CSV)</button><button class="hbtn" id="bk2">Backup (JSON)</button><button class="hbtn" id="rs2">Restore</button></div>
  <div class="kan" id="kan"></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h2>Bookmarks</h2><div id="bms"></div></div><div class="card"><h2>Activity log</h2><div id="lg" class="small" style="max-height:260px;overflow:auto"></div></div></div>`);
function kanDraw() {
  $('#kan').innerHTML = STAGES.map(s => { const cs = P.crm.filter(c => c.stage === s); return `<div class="kcol" data-stage="${s}"><h4>${s}<span>${cs.length}</span></h4>${cs.map(c => `<div class="kcard" draggable="true" data-cid="${c.id}"><b>${esc(c.title)}</b><span class="tiny">${esc(c.next || '')}${c.due ? ' · due ' + esc(c.due) : ''}${c.owner ? ' · ' + esc(c.owner) : ''}</span><span class="tiny">${c.priority ? esc(c.priority) + ' priority' : ''}${c.value ? ' · ₹' + esc(c.value) + ' cr' : ''}${c.prob ? ' · ' + esc(c.prob) + '%' : ''}</span></div>`).join('')}</div>`; }).join('');
  $$('.kcard').forEach(k => { k.ondragstart = e => e.dataTransfer.setData('text', k.dataset.cid); k.onclick = () => crmEdit(k.dataset.cid); });
  $$('.kcol').forEach(col => { col.ondragover = e => { e.preventDefault(); col.classList.add('over'); }; col.ondragleave = () => col.classList.remove('over'); col.ondrop = e => { e.preventDefault(); const c = P.crm.find(x => x.id === e.dataTransfer.getData('text')); if (c) { c.stage = col.dataset.stage; logChange(`Moved “${c.title}” to ${c.stage}`); save(); kanDraw(); } }; });
  const bm = Object.keys(P.bookmarks); $('#bms').innerHTML = bm.length ? '<ul class="clean">' + bm.map(k => { const e = ENT.find(x => x.key === k); return `<li><a href="#" data-open="${esc(k)}">${esc(e ? e.label : k)}</a> <span class="tiny">${esc(e ? e.type : '')}</span></li>`; }).join('') + '</ul>' : '<p class="muted small">Use ★ on any record to bookmark it.</p>';
  $('#lg').innerHTML = P.log.length ? P.log.map(l => `<div><span class="tiny">${esc(l.t.slice(0, 16).replace('T', ' '))}</span> ${esc(l.msg)}</div>`).join('') : '<p class="muted">No activity yet.</p>';
}
function crmEdit(id) {
  const c = id ? P.crm.find(x => x.id === id) : { id: 'C' + Date.now(), title: '', link: '', stage: 'Research', next: '', due: '', owner: '', value: '', prob: '', priority: 'Medium', notes: [], created: new Date().toISOString(), contact: '', proposal: '', feedback: '', docs: '' };
  openDrawer(`<div class="crumb">Personal record</div><h2>${id ? 'Edit' : 'New'} engagement</h2>`, `<div class="form">
   <label class="full">Title<input id="f_title" value="${esc(c.title)}"></label>
   <label>Stage<select id="f_stage">${STAGES.map(s => `<option ${s === c.stage ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
   <label>Priority<select id="f_priority">${['High', 'Medium', 'Low'].map(s => `<option ${s === c.priority ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
   <label>Next action<input id="f_next" value="${esc(c.next)}"></label><label>Due date<input type="date" id="f_due" value="${esc(c.due)}"></label>
   <label>Responsible team member<input id="f_owner" value="${esc(c.owner)}"></label><label>Personal contact (your own)<input id="f_contact" value="${esc(c.contact || '')}"></label>
   <label>Potential value (₹ cr)<input id="f_value" value="${esc(c.value)}"></label><label>Probability (%)<input id="f_prob" value="${esc(c.prob)}"></label>
   <label class="full">Proposal submitted / feedback<textarea id="f_feedback" rows="2">${esc(c.feedback || '')}</textarea></label>
   <label class="full">Documents & links<textarea id="f_docs" rows="2">${esc(c.docs || '')}</textarea></label>
   <label class="full">Add meeting note<textarea id="f_note" rows="3" placeholder="Date, attendees, outcome"></textarea></label></div>
   <p class="small">Expected commercial value: <b>${c.value && c.prob ? '₹' + (parseFloat(c.value) * parseFloat(c.prob) / 100).toFixed(2) + ' cr' : '—'}</b> ${c.link ? ` · linked to <a href="#" data-open="${esc(c.link)}">record</a>` : ''}</p>
   <div class="bar-row"><button class="hbtn primary" id="f_save">Save</button>${id ? '<button class="hbtn" id="f_del">Delete</button>' : ''}</div>
   <h3>Engagement history</h3>${(c.notes || []).map(n => `<div class="card tight" style="margin:4px 0"><span class="tiny">${esc(n.t.slice(0, 16).replace('T', ' '))}</span><div class="small">${esc(n.text)}</div></div>`).join('') || '<p class="muted small">No notes yet.</p>'}`);
  $('#f_save').onclick = () => { ['title', 'stage', 'priority', 'next', 'due', 'owner', 'contact', 'value', 'prob', 'feedback', 'docs'].forEach(k => c[k] = $('#f_' + k).value); const n = $('#f_note').value.trim(); if (n) (c.notes = c.notes || []).unshift({ t: new Date().toISOString(), text: n }); if (!c.title) { toast('Title required'); return; } if (!id) P.crm.push(c); logChange((id ? 'Updated ' : 'Created ') + c.title); save(); closeDrawer(); if ($('#kan')) kanDraw(); };
  if (id) $('#f_del').onclick = () => { if (!confirmInline('#f_del')) return; P.crm = P.crm.filter(x => x.id !== id); logChange('Deleted ' + c.title); save(); closeDrawer(); kanDraw(); };
}
function confirmInline(sel) { const b = $(sel); if (b.dataset.armed) return true; b.dataset.armed = 1; b.textContent = 'Click again to delete'; return false; }
V.planner.after = () => { kanDraw(); $('#crmNew').onclick = () => crmEdit(null); $('#bk2').onclick = backup; $('#rs2').onclick = () => startImport('backup'); $('#crmExp').onclick = () => download('pipeline.csv', '﻿' + [['Title', 'Stage', 'Priority', 'Next', 'Due', 'Owner', 'Value cr', 'Prob %', 'Linked record']].concat(P.crm.map(c => [c.title, c.stage, c.priority, c.next, c.due, c.owner, c.value, c.prob, c.link])).map(r => r.map(x => '"' + String(x ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n'), 'text/csv'); };

/* --- idea lab --- */
V.idealab = () => page('idealab', 'Structured proposal builder. This is a transparent template — it does not call an AI service. It combines your selections with researched facts from the dataset; edit the output before use.', `
  <div class="card"><div class="form">
   <label>District<select id="il_d">${D.districts.map(d => `<option>${esc(d.name)}</option>`).join('')}</select></label>
   <label>Industry / product<select id="il_i"></select></label>
   <label>Government department<select id="il_g">${D.institutions.filter(i => ['State', 'District', 'Central'].includes(i.level)).map(i => `<option>${esc(i.name)}</option>`).join('')}</select></label>
   <label>Target beneficiary<select id="il_b">${['Micro manufacturers', 'First-time exporters', 'Women-led micro enterprises', 'Logistics MSMEs (forwarders, CHAs, transporters)', 'Cluster / estate members', 'ITI / polytechnic students'].map(x => `<option>${x}</option>`).join('')}</select></label>
   <label>Identified problem<select id="il_p">${['Low export readiness & documentation skills', 'Low adoption of business software / ERP', 'Difficulty discovering and applying for schemes', 'Delayed payments & working-capital stress', 'Weak credit documentation', 'Skill gaps in logistics & trade'].map(x => `<option>${x}</option>`).join('')}</select></label>
   <label>Existing scheme<select id="il_s">${D.schemes.map(s => `<option>${esc(s.name)}</option>`).join('')}</select></label>
   <label>Technology capability<select id="il_t">${['Export-import compliance platform (existing)', 'Logistics ERP (existing)', 'Training & certification (Softlink Academy, existing)', 'AI document processing (new / partner)', 'Scheme eligibility engine (new build)', 'Shared cluster SaaS (new / partner)'].map(x => `<option>${x}</option>`).join('')}</select></label>
   <label>Funding mechanism<select id="il_f">${['State scheme budget head (to be confirmed)', 'RAMP state allocation (to March 2027)', 'CSR co-funding', 'Beneficiary fee with subsidy', 'Lender-funded (embedded)'].map(x => `<option>${x}</option>`).join('')}</select></label>
   <label class="full">Implementation partner<input id="il_pp" placeholder="e.g. regional industry association, IIM, SSC"></label>
  </div><div class="bar-row"><button class="hbtn primary" id="il_go">Generate proposal outline</button><button class="hbtn" id="il_cp">Copy</button><button class="hbtn" id="il_dl">Download .md</button></div></div>
  <pre class="out" id="il_out">Choose options and generate.</pre>`);
V.idealab.after = () => {
  const fillI = () => { const d = distByName($('#il_d').value); $('#il_i').innerHTML = d.odop.map(x => `<option>${esc(x)}</option>`).join(''); }; $('#il_d').onchange = fillI; fillI();
  $('#il_go').onclick = () => {
    const d = distByName($('#il_d').value), g = id => $(id).value; const s = D.schemes.find(x => x.name === g('#il_s'));
    $('#il_out').textContent = `# Proposal outline — ${g('#il_p')} in ${d.name}\n\n## 1. Background\n${d.name} (${d.division} division) had ${inr(d.udyam_dec2023.total)} Udyam registrations to Dec 2023 (${d.share_of_state_pct}% of the state; ${d.small_medium_share_pct}% small/medium) [S02]. Export-hub/ODOP products include ${d.odop.slice(0, 5).join(', ')} [S24].\n\n## 2. Problem statement\n${g('#il_p')} among ${g('#il_b').toLowerCase()} in the ${g('#il_i')} value chain.\n\n## 3. Supporting evidence\n- State exports fell from US$72.4 bn (FY23) to US$65.9 bn (FY25) [S09].\n- 94.3 lakh Udyam+UAP registrations, 97% micro [S01, S03].\n- RAMP Maharashtra prioritises soft interventions: skills, market access, digital solutions [S05].\n- [Add district-specific evidence: DIC data, association survey, cohort baseline]\n\n## 4. Proposed intervention\n${g('#il_t')} delivered with ${g('#il_pp') || '[implementation partner]'}; structured as a time-bound pilot.\n\n## 5. Government alignment\n${g('#il_g')}; scheme: ${s.name} (${s.status}) [${s.source || 'verify'}]. Alignment does not imply available funds.\n\n## 6. Beneficiary profile\n${g('#il_b')} — target cohort 50–200 enterprises for the pilot.\n\n## 7. Pilot scope\n3–6 months; one taluka/estate in ${d.name}; baseline and endline survey.\n\n## 8. Implementation phases\n1. Mobilise via DIC + association (month 1)\n2. Onboard & train cohort (months 2–3)\n3. Measure & report (months 4–6)\n4. Scale decision\n\n## 9. Indicative budget\n[To be estimated after scoping — analyst estimate, not a government allocation]\n\n## 10. Funding options\n${g('#il_f')}.\n\n## 11. Governance\nSteering: ${g('#il_g')} nominee + partner + DIC GM. Monthly review.\n\n## 12. Outcome indicators\nEnterprises onboarded; active users at 90 days; time/cost saved per transaction; first-time exporters; scheme applications filed/approved.\n\n## 13. Risks\nLow adoption; data-sharing approval; budget head availability; officer transfers.\n\n## 14. Sustainability model\nSubscription/fee with tapering subsidy; association-led delivery; lender co-funding.\n\n## 15. Scaling strategy\nReplicate across ${d.division} division, then districts with similar ODOP profiles.\n\n— Generated from MAHA-MSME 360 dataset (cut-off ${D.meta.research_cutoff}). Template-based; verify before submission.`;
  };
  $('#il_cp').onclick = () => { navigator.clipboard && navigator.clipboard.writeText($('#il_out').textContent).then(() => toast('Copied'), () => toast('Copy blocked — select the text manually')); };
  $('#il_dl').onclick = () => download('proposal_outline.md', $('#il_out').textContent, 'text/markdown');
};

/* --- deliverables --- */
V.briefs = () => {
  const ranked = D.opportunities.slice().sort((a, b) => oppScore(b) - oppScore(a));
  return page('briefs', 'Executive intelligence summary, ranked opportunities, priority stakeholders, pilot concepts and a 90-day plan — generated from the dataset and current weights.', `
  <div class="card"><h2>Executive intelligence summary</h2><ul class="clean">
   <li><b>Position:</b> Largest registered MSME base in India — 94.3 lakh Udyam+UAP registrations (13% of India) — but its share is falling as other states formalise faster. ${srcLinks('S01')}</li>
   <li><b>Concentration:</b> MMR + Pune hold 47.5% of registrations; Gadchiroli's credit-deposit ratio (~35%) shows the periphery problem. ${srcLinks('S02;S37')}</li>
   <li><b>Structure:</b> 97% micro; manufacturing only about one in five new registrations even in industrial districts. ${srcLinks('S03;S25')}</li>
   <li><b>Exports:</b> Down about 9% FY23→FY25 while Tamil Nadu and Telangana gain — the clearest structural challenge. ${srcLinks('S09;S29')}</li>
   <li><b>Government priorities:</b> MIISP 2025 (₹70.5 lakh cr investment, 50 lakh jobs), new MSME Commissionerate, MSME centres in every district, Invest Maharashtra. ${srcLinks('S15;S16;S34')}</li>
   <li><b>Funding:</b> RAMP ends March 2027 (₹189.49 cr received by Maharashtra); credit flow strong (₹4.64 lakh cr concessional MSME credit FY25; CGTMSE ×3.6 in two years). ${srcLinks('S05;S12;S26')}</li>
   <li><b>Digital gap:</b> No reliable state measure of MSME software adoption — itself a gap a district intelligence platform can fill.</li>
   <li><b>Best openings:</b> export enablement and trade-documentation skilling (aligns with RAMP's soft interventions and Softlink capabilities).</li></ul></div>
  <div class="card" style="margin-top:12px"><h2>Strategic opportunities (ranked, ${ranked.length} developed)</h2><p class="small muted">The brief asked for 25; 15 are developed with evidence. Ten further themes are listed without scoring because evidence is thinner: cooperative-bank core digitisation; GeM bid-support desks; packaging & labelling compliance for agro-ODOP; cold-chain booking for Konkan fisheries; e-way bill/GST compliance-as-a-service; ESG/CBAM readiness for engineering exporters; ONDC seller onboarding; MSE-CDP CFC software; women-SHG micro-enterprise bookkeeping; customs-broker workforce certification.</p>${ranked.map((o, i) => `<div style="margin:4px 0">${i + 1}. <a href="#" data-open="opp:${o.id}">${esc(o.name)}</a> — <span class="score">${oppScore(o).toFixed(0)}</span> <span class="tiny">${esc(oppClass(o))}</span></div>`).join('')}</div>
  <div class="card" style="margin-top:12px"><h2>Priority institutional stakeholders</h2><p class="small muted">${D.people.filter(p => ['Verified', 'Corroborated'].includes(p.status)).length} named office-holders are verified; the rest of the list of 50 is institutional posts whose holders must be confirmed before outreach.</p>${table('stk', [{ h: '#', v: r => r.i }, { h: 'Stakeholder', v: r => r.n }, { h: 'Why relevant', v: r => r.w }, { h: 'Appropriate engagement', v: r => r.e }], stakeholders(), { short: 1 })}${expBtns('stk')}</div>
  <div class="card" style="margin-top:12px"><h2>Top 10 pilot concepts</h2>${table('pilots', [{ h: 'Pilot', v: o => o.name }, { h: 'District', v: o => o.pilot_district }, { h: 'Department', v: o => o.department }, { h: 'Beneficiaries', v: o => o.type === 'Softlink Academy' ? 'Students, MSME staff' : 'MSMEs in cohort (50–200)' }, { h: 'Scope', v: () => '3–6 months, one taluka/estate' }, { h: 'Estimated cost', v: () => 'Not estimated — scoping needed' }, { h: 'Funding route', v: o => o.schemes.map(s => (D.schemes.find(x => x.id === s) || {}).name).join('; ') || 'State budget head to identify' }, { h: 'Outcomes', v: () => 'Onboarded, active at 90 days, cost/time saved' }], ranked.slice(0, 10), { short: 1, onRow: o => openOpp(o.id) })}</div>
  <div class="card" style="margin-top:12px"><h2>Personal 90-day action plan</h2><div class="grid g3">
   <div><h3>Days 1–30 · Validate & map</h3><ul class="clean small"><li>Confirm current holders: MSME Commissioner, Commissioner of Services, GM-DICs in 3 pilot districts.</li><li>Pull SLBC district CD ratios and DGCI&S district exports into the app.</li><li>Request MSSIDC's RAMP SIP components and upcoming EoIs.</li><li>Meet one regional association (VIA / CMIA / NIMA) per pilot district.</li></ul></div>
   <div><h3>Days 31–60 · Present & partner</h3><ul class="clean small"><li>Concept presentations: export enablement + trade-documentation skill labs to the MSME Commissionerate.</li><li>Institutional partnership: IIM Mumbai (RAMP accelerator) / Logistics SSC.</li><li>Lender conversation on credit-documentation automation (SLBC convenor, SIDBI).</li></ul></div>
   <div><h3>Days 61–90 · Propose & assess</h3><ul class="clean small"><li>Formal pilot proposal for one district with outcome metrics.</li><li>Check procurement route (GeM / MahaTenders / EoI) and eligibility.</li><li>Commercial model: base / conservative / optimistic cases.</li><li>Decide go / no-go per opportunity in the Radar.</li></ul></div></div></div>`);
};
function stakeholders() {
  const out = []; let i = 1; const add = (n, w, e) => out.push({ i: i++, n, w, e });
  D.people.filter(p => !['Historical'].includes(p.status)).forEach(p => add(p.name + ' — ' + p.designation, p.kind === 'Political' ? 'Political oversight / policy direction' : 'Administrative ownership of relevant programmes', p.kind === 'Political' ? 'Only via department; policy-level briefing after officials are engaged' : 'Concept note → meeting request through office'));
  D.institutions.forEach(x => add(x.name, x.role, 'Institutional meeting; ask for nodal officer'));
  D.associations.forEach(a => add(a.name, 'Route to member MSMEs (' + a.coverage + ')', 'Member session / cohort pilot'));
  ['GM, DIC Pune', 'GM, DIC Nashik', 'GM, DIC Nagpur', 'GM, DIC Chh. Sambhajinagar', 'GM, DIC Kolhapur', 'Lead District Manager, Pune', 'NABARD DDM, Nashik', 'DGFT RA Mumbai'].forEach(n => add(n + ' (holder not verified)', 'District delivery of schemes/exports/credit', 'Verify holder first'));
  return out.slice(0, 50);
}

/* --- library --- */
V.library = () => page('library', 'Every document used, with organisation, type, publication and retrieval dates. Click to see the records that cite it.', `<div class="bar-row"><input type="search" id="libQ" placeholder="Filter sources…" style="flex:1">${expBtns('lib')}</div><div id="libT">${libTable('')}</div><p class="tiny">Commercial or promotional material is not used as statistical evidence. News items are labelled as such and rated Corroborated at most.</p>`);
function libTable(q) { return table('lib', [{ h: 'ID', v: s => s.id }, { h: 'Title', v: s => s.title }, { h: 'Organisation', v: s => s.org }, { h: 'Type', v: s => s.type }, { h: 'Published', v: s => s.published }, { h: 'Retrieved', v: s => s.retrieved }, { h: 'Link', v: s => s.url, html: s => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">open ↗</a>` : '<span class="tiny">internal</span>' }], D.sources.filter(s => !q || Object.values(s).join(' ').toLowerCase().includes(q.toLowerCase())), { onRow: s => openSource(s.id) }); }
V.library.after = () => $('#libQ').oninput = e => $('#libT').innerHTML = libTable(e.target.value);

/* --- quality --- */
function coverageStats() {
  const fields = ['Enterprise data', 'Industry data', 'Economic data (DDP)', 'Infrastructure', 'Exports', 'Credit', 'Budget data', 'Bureaucratic directory', 'Associations', 'Project intelligence', 'Opportunity assessment'];
  const per = D.districts.map(d => { const f = { 'Enterprise data': d.fy2223 ? 100 : 70, 'Industry data': d.odop.length ? 60 : 0, 'Economic data (DDP)': 0, 'Infrastructure': d.estates.length ? 30 : 0, 'Exports': 0, 'Credit': d.name === 'Gadchiroli' ? 20 : 0, 'Budget data': 0, 'Bureaucratic directory': 0, 'Associations': D.associations.some(a => a.coverage.includes(d.name)) ? 30 : 0, 'Project intelligence': D.projects.some(p => p.district.includes(d.name)) ? 30 : 0, 'Opportunity assessment': D.opportunities.some(o => o.pilot_district.includes(d.name)) ? 60 : 20 }; return { d, f }; });
  const pct = per.reduce((a, x) => a + Object.values(x.f).reduce((p, q) => p + q, 0) / fields.length, 0) / per.length;
  return { fields, per, pct };
}
V.quality = () => {
  const c = coverageStats(); const all = [...D.metrics.map(m => m.status), ...D.people.map(p => p.status), ...D.schemes.map(s => s.confidence), ...D.money.map(m => m.status), ...D.projects.map(p => p.status), ...D.estates.map(e => e.status)];
  const cnt = {}; all.forEach(s => cnt[s] = (cnt[s] || 0) + 1);
  return page('quality', 'What is complete, what is estimated and what is missing. A district profile with gaps is shown as incomplete, never as comprehensive.', `
  <div class="grid g6">${Object.entries(cnt).map(([k, v]) => `<div class="card kpi"><div class="l">${chip(k)}</div><div class="v">${v}</div><div class="m">records</div></div>`).join('')}<div class="card kpi"><div class="l">Officer posts unconfirmed</div><div class="v">${D.positions.length}</div><div class="m">district posts</div></div><div class="card kpi"><div class="l">Live tenders</div><div class="v">0</div><div class="m">none verified</div></div></div>
  <div class="card" style="margin-top:12px"><h2>District research completeness (% of fields populated)</h2><div class="tbl-wrap"><table><thead><tr><th>District</th>${c.fields.map(f => `<th class="num">${esc(f)}</th>`).join('')}</tr></thead><tbody>${c.per.map(x => `<tr><td>${esc(x.d.name)}</td>${c.fields.map(f => `<td class="num" style="background:${x.f[f] === 0 ? 'color-mix(in srgb,var(--critical) 10%,transparent)' : x.f[f] >= 60 ? 'color-mix(in srgb,var(--good) 12%,transparent)' : 'transparent'}">${x.f[f]}%</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="tiny">Percentages are a rubric: 100 = full verified set; 70 = verified but dated (Dec 2023); 60 = partial; 30 = reference only; 0 = not researched.</p></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h2>Coverage & limitations report</h2><ul class="clean small">
   <li><b>Not verified:</b> all 216 district-level officer posts; association leadership; consultant contracts; live tenders.</li>
   <li><b>Unavailable:</b> district exports, DDP, district CD ratios, UAP district split, NIC sector counts, MSME-only state exports after FY23, digital-adoption measures.</li>
   <li><b>Dated:</b> district registrations are to Dec 2023 — the latest district table found. State totals are Nov/Dec 2025.</li>
   <li><b>Disputed:</b> MIDC area count; RAMP beneficiary counts (Ministry vs State); ODOP product count (131 vs 72).</li>
   <li><b>Work needed:</b> Lok Sabha annexures with 2025-26 district data; SLBC agenda (district CD); DGCI&S district exports; GAD transfer orders; MSSIDC tenders; Demands for Grants 2026-27 (Industries).</li></ul></div>
  <div class="card"><h2>Import & update</h2><p class="small">Import a JSON file shaped like the dataset (keys <code>people</code>, <code>projects</code>, <code>schemes</code>) or a CSV built from the templates. Imported rows are tagged “Imported”, de-duplicated by <code>id</code>, and kept apart from researched data. Changes are logged.</p>
   <div class="bar-row"><button class="hbtn" id="qImpP">Import people</button><button class="hbtn" id="qImpS">Import schemes</button><button class="hbtn" id="qImpJ">Import projects</button><button class="hbtn" id="qTplP">People CSV template</button></div>
   <div class="bar-row"><button class="hbtn" id="qDataJ">Download full dataset (JSON)</button><button class="hbtn" id="qSchema">Download JSON schema</button><button class="hbtn" id="qClear">Clear imported rows</button></div>
   <p class="tiny">No live refresh button is provided: government portals block browser fetching (CORS/authentication). Refresh by running the monthly update prompt and importing the result.</p></div></div>
  <div class="card" style="margin-top:12px"><h2>Monthly update playbook & reusable research prompt</h2><ol class="small"><li>Run the prompt below in a new chat with the exported dataset attached.</li><li>Import the returned JSON here (people/projects/schemes), or ask for a rebuilt dataset file.</li><li>Review the “What’s new” diff in the Activity log; spot-check three records against sources.</li><li>Back up personal data before and after.</li></ol><pre class="out" id="upd"></pre><button class="hbtn" id="updCp">Copy prompt</button></div>`);
};
const UPDATE_PROMPT = () => `MAHA-MSME 360 — MONTHLY RESEARCH UPDATE (attach maha_msme_360_data.json)\n\nAct as a research analyst. Using only primary or credible public sources published after ${D.meta.research_cutoff}, update the attached dataset. Do not rebuild the app.\n\n1. Officials: check every record in "people" (Chief Secretary, Principal Secretary Industries, Development Commissioner Industries, Commissioner MSME/MD MSSIDC, MIDC CEO, ministers) against GAD transfer orders and official sites. Add verified district posts (Collector, ZP CEO, GM-DIC, LDM) for: Pune, Nashik, Nagpur, Chhatrapati Sambhajinagar, Kolhapur.\n2. MSME registrations: latest state and district Udyam / UAP figures from Lok Sabha/Rajya Sabha answers or the Udyam dashboard.\n3. Tenders: live MSME-related tenders on mahatenders.gov.in, GeM and MSSIDC/MIDC sites (ref no., value, deadline, URL).\n4. Budgets: Industries Department Demands for Grants and supplementary demands; RAMP releases.\n5. New GRs and policies (MSME policy under MIISP 2025, Commissionerate notifications).\n6. Exports: latest DGCI&S state and district figures.\n\nRules: every value needs value, unit, period, source URL, retrieval date and status (Verified / Corroborated / Estimated / Historical / Unverified / Unavailable). Never invent names, emails or numbers; use null for missing. Return JSON with keys people, projects, schemes (same field names as the attached file) plus a "changes" list describing what changed.`;
V.quality.after = () => {
  $('#upd').textContent = UPDATE_PROMPT(); $('#updCp').onclick = () => navigator.clipboard && navigator.clipboard.writeText(UPDATE_PROMPT()).then(() => toast('Prompt copied'), () => toast('Select the text to copy'));
  $('#qImpP').onclick = () => startImport('people'); $('#qImpS').onclick = () => startImport('schemes'); $('#qImpJ').onclick = () => startImport('projects');
  $('#qTplP').onclick = () => download('people_import_template.csv', 'id,name,designation,kind,affiliation,level,source,status,note\r\nX001,Name,Collector Pune,Bureaucrat,IAS,District,https://...,Verified,from GAD order dated ...\r\n', 'text/csv');
  $('#qDataJ').onclick = () => download('maha_msme_360_data.json', JSON.stringify(D, null, 1), 'application/json');
  $('#qSchema').onclick = () => download('maha_msme_360_schema.json', JSON.stringify(SCHEMA, null, 1), 'application/json');
  $('#qClear').onclick = () => { if (!confirmInline('#qClear')) return; P.imports = { people: [], projects: [], schemes: [] }; logChange('Cleared imported rows'); save(); ENT = entities(); toast('Imported rows cleared'); };
};
const SCHEMA = { $schema: 'https://json-schema.org/draft/2020-12/schema', title: 'MAHA-MSME 360 import', type: 'object', properties: { people: { type: 'array', items: { type: 'object', required: ['id', 'name', 'designation', 'status', 'source'], properties: { id: { type: 'string' }, name: { type: 'string' }, designation: { type: 'string' }, kind: { enum: ['Political', 'Bureaucrat'] }, affiliation: { type: ['string', 'null'] }, level: { type: 'string' }, source: { type: 'string' }, status: { enum: ['Verified', 'Corroborated', 'Estimated', 'Historical', 'Unverified', 'Unavailable'] }, note: { type: 'string' } } } }, projects: { type: 'array', items: { type: 'object', required: ['id', 'name', 'status', 'source'], properties: Object.fromEntries(TENDER_COLS.map(c => [c, { type: ['string', 'number', 'boolean', 'null'] }])) } }, schemes: { type: 'array', items: { type: 'object', required: ['id', 'name', 'owner', 'status', 'source'] } } } };

/* ---------------- import / backup ---------------- */
let importTarget = null;
function startImport(t) { importTarget = t; $('#fileIn').value = ''; $('#fileIn').click(); }
$('#fileIn').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; const txt = await f.text();
  try {
    if (importTarget === 'backup') { const j = JSON.parse(txt); if (!j.personal) throw new Error('Not a MAHA-MSME 360 backup'); P = Object.assign({ bookmarks: {}, crm: [], log: [], imports: { people: [], projects: [], schemes: [] } }, j.personal); logChange('Restored backup from ' + (j.saved || 'file')); save(); _ds = null; ENT = entities(); route(); toast('Backup restored'); return; }
    let rows; if (f.name.endsWith('.csv')) rows = parseCSV(txt); else { const j = JSON.parse(txt); rows = Array.isArray(j) ? j : (j[importTarget] || []); }
    let added = 0, updated = 0; const base = new Set((D[importTarget] || []).map(r => r.id));
    rows.forEach(r => { if (!r.id || !r.name) return; if (r.live === 'true') r.live = true; if (base.has(r.id)) r.id = r.id + '-imp'; const ex = P.imports[importTarget].findIndex(x => x.id === r.id); if (ex >= 0) { P.imports[importTarget][ex] = r; updated++; } else { P.imports[importTarget].push(r); added++; } });
    logChange(`Imported ${importTarget}: ${added} added, ${updated} updated from ${f.name}`); save(); ENT = entities(); route(); toast(`${added} added, ${updated} updated`);
  } catch (err) { toast('Import failed: ' + err.message); }
};
function parseCSV(t) { const rows = []; let row = [], cur = '', q = false; t = t.replace(/^﻿/, ''); for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch; } if (cur || row.length) { row.push(cur); rows.push(row); } const h = rows.shift() || []; return rows.filter(r => r.some(x => x)).map(r => Object.fromEntries(h.map((k, i) => [k.trim(), r[i] === '' ? null : r[i]]))); }
function backup() { download('maha_msme_360_personal_backup_' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ app: 'MAHA-MSME 360', saved: new Date().toISOString(), personal: P }, null, 1), 'application/json'); logChange('Backup downloaded'); }
$('#backupBtn').onclick = backup;

/* ---------------- search results page ---------------- */
let searchQ = ''; V.search = () => { const q = searchQ; const r = search(q); const groups = {}; r.forEach(e => (groups[e.type] = groups[e.type] || []).push(e)); return `<div class="crumb">MAHA-MSME 360 › Search</div><h1>Results for “${esc(q)}”</h1><p class="lede">${r.length} records across ${Object.keys(groups).length} types.</p>` + Object.entries(groups).map(([t, es]) => `<div class="card" style="margin-bottom:10px"><h2>${esc(t)} (${es.length})</h2>${es.map(e => `<div style="margin:3px 0"><a href="#" data-open="${esc(e.key)}">${esc(e.label)}</a> <span class="tiny">${esc(e.sub || '')}</span></div>`).join('')}</div>`).join(''); };

/* ---------------- router & chrome ---------------- */
function route() {
  const k0 = location.hash.replace(/^#\/?/, '').split('/')[0] || 'command'; const k = V[k0] ? k0 : 'command';
  const fn = V[k] || V.command; TBL = {};
  $('#main').innerHTML = fn();
  if (fn.after && k !== 'search') fn.after();
  closeDrawer(); hideTip(); $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.k === k)); $('#main').scrollTop = 0; $('#app').classList.remove('navopen');
}
window.addEventListener('hashchange', route);
$('#navToggle').onclick = () => { if (innerWidth <= 760) $('#app').classList.toggle('navopen'); else { $('#app').classList.toggle('collapsed'); P.views.collapsed = $('#app').classList.contains('collapsed'); save(); } };
function setTheme(t) { document.documentElement.dataset.theme = t; P.views.theme = t; save(); }
$('#themeBtn').onclick = () => { setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); route(); };
document.documentElement.dataset.theme = P.views.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
if (P.views.collapsed) $('#app').classList.add('collapsed');
route();
