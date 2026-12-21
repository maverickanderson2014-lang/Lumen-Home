'use strict';
/* Lumen — an iPhone-style home screen for Android. UI layer (runs in a WebView). */

// ---------------------------------------------------------------- basics
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const N = window.Native || null;
function nat(fn, ...a) {
  try { if (N && typeof N[fn] === 'function') return N[fn](...a); } catch (e) { console.warn('native', fn, e); }
  return null;
}
function natJ(fn, ...a) {
  const r = nat(fn, ...a);
  if (r == null || r === '') return null;
  try { return JSON.parse(r); } catch (e) { return null; }
}
const haptic = k => nat('haptic', k || 'light');
const LS = {
  get(k, d) { try { const v = localStorage.getItem('lumen.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('lumen.' + k, JSON.stringify(v)); } catch (e) {} }
};
const uid = () => Math.random().toString(36).slice(2, 9);

// ---------------------------------------------------------------- glyphs (original drawings)
const P = {
  search: 'M10 3a7 7 0 015.6 11.2l4.6 4.6-1.4 1.4-4.6-4.6A7 7 0 1110 3zm0 2a5 5 0 100 10 5 5 0 000-10z',
  plane: 'M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z',
  bt: 'M11 2h1.2l5.6 5.5-4.3 4.5 4.3 4.5L12.2 22H11v-7.6l-4 4-1.4-1.4 5-5-5-5L7 5.6l4 4zm2 3.3v4.4l2.2-2.2zm0 9v4.4l2.2-2.2z',
  antenna: 'M12 3a2 2 0 011 3.7V21h-2V6.7A2 2 0 0112 3zM6.3 4.3l1.4 1.4a6 6 0 000 8.6l-1.4 1.4a8 8 0 010-11.4zm11.4 0a8 8 0 010 11.4l-1.4-1.4a6 6 0 000-8.6z',
  wifi: 'M12 20.6l-3.1-3.8a5 5 0 016.2 0zM6.6 14l-2-2.4a11.6 11.6 0 0114.8 0l-2 2.4a8.5 8.5 0 00-10.8 0zM2.3 9.3L.3 6.9a18.3 18.3 0 0123.4 0l-2 2.4a15.2 15.2 0 00-19.4 0z',
  moon: 'M14.5 2.5a9.5 9.5 0 107 15.9 8 8 0 01-7-15.9z',
  rot: 'M12 3a9 9 0 018.9 7.5h-2.1A7 7 0 006.1 8.2L8.5 9.6H2.7V3.8l1.8 1.1A9 9 0 0112 3zm-1.6 8.2v-.7a1.6 1.6 0 013.2 0v.7h.6v4.6H9.8v-4.6zm1-.7v.7h1.2v-.7a.6.6 0 00-1.2 0zM12 21a9 9 0 01-8.9-7.5h2.1a7 7 0 0012.7 2.3l-2.4-1.4h5.8v5.8l-1.8-1.1A9 9 0 0112 21z',
  sun: 'M12 7a5 5 0 110 10 5 5 0 010-10zM11 1h2v3h-2zm0 19h2v3h-2zM1 11h3v2H1zm19 0h3v2h-3zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4zm12.1 12.1l1.4-1.4 2.1 2.1-1.4 1.4zM4.2 18.4l2.1-2.1 1.4 1.4-2.1 2.1zM16.3 6.3l2.1-2.1 1.4 1.4-2.1 2.1z',
  speaker: 'M3 9h4l5-4v14l-5-4H3zm12.5-.5a5 5 0 010 7l-1.4-1.4a3 3 0 000-4.2zm2.9-2.9a9 9 0 010 12.8L17 17a7 7 0 000-9.9z',
  torch: 'M7 2h10v4l-2 4v11a1 1 0 01-1 1h-4a1 1 0 01-1-1V10L7 6zm4 10v3h2v-3z',
  timer: 'M9 1h6v2H9zm3 3a9 9 0 110 18 9 9 0 010-18zm0 2a7 7 0 100 14 7 7 0 000-14zm-1 2h2v5.4l3 1.7-1 1.7-4-2.3z',
  calc: 'M6 2h12a2 2 0 012 2v16a2 2 0 01-2 2H6a2 2 0 01-2-2V4a2 2 0 012-2zm1 3v4h10V5zm0 7v2h2v-2zm4 0v2h2v-2zm4 0v2h2v-2zm-8 4v2h2v-2zm4 0v2h2v-2zm4 0v2h2v-2z',
  camera: 'M9 4h6l1.5 2H20a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2h3.5zm3 4a4.5 4.5 0 100 9 4.5 4.5 0 000-9zm0 2a2.5 2.5 0 110 5 2.5 2.5 0 010-5z',
  play: 'M7 4l13 8-13 8z',
  pause: 'M6 4h4v16H6zm8 0h4v16h-4z',
  next: 'M2 5l9.5 7L2 19zm10 0l9.5 7-9.5 7z',
  prev: 'M22 5l-9.5 7 9.5 7zm-10 0L2.5 12l9.5 7z',
  gear: 'M10.5 2h3l.5 2.6 1.9.8 2.2-1.5 2.1 2.1-1.5 2.2.8 1.9 2.5.4v3l-2.5.5-.8 1.9 1.5 2.2-2.1 2.1-2.2-1.5-1.9.8-.5 2.5h-3l-.5-2.5-1.9-.8-2.2 1.5-2.1-2.1 1.5-2.2-.8-1.9L2 13.5v-3l2.6-.5.8-1.9-1.5-2.2L6 3.8l2.2 1.5 1.9-.8zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z',
  plus: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
  x: 'M6.4 5L12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z',
  chevR: 'M9 5l7 7-7 7-1.4-1.4 5.6-5.6-5.6-5.6z',
  chevL: 'M15 5l1.4 1.4-5.6 5.6 5.6 5.6L15 19l-7-7z',
  lock: 'M7 10V7a5 5 0 0110 0v3h1a1 1 0 011 1v10a1 1 0 01-1 1H6a1 1 0 01-1-1V11a1 1 0 011-1zm2 0h6V7a3 3 0 00-6 0z',
  unlock: 'M7 10V7a5 5 0 019.6-2l-1.8.9A3 3 0 009 7v3h9a1 1 0 011 1v10a1 1 0 01-1 1H6a1 1 0 01-1-1V11a1 1 0 011-1z',
  bell: 'M12 2a6 6 0 016 6v5l2 3v1H4v-1l2-3V8a6 6 0 016-6zm-2 17h4a2 2 0 01-4 0z',
  info: 'M12 2a10 10 0 110 20 10 10 0 010-20zm0 2a8 8 0 100 16 8 8 0 000-16zm-1 6h2v7h-2zm0-4h2v2h-2z',
  minusC: 'M12 2a10 10 0 110 20 10 10 0 010-20zm0 2a8 8 0 100 16 8 8 0 000-16zM7 11h10v2H7z',
  grid: 'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z',
  photo: 'M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zm1 2v9l4-4 3 3 3-4 4 5V7zm3 1.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3z',
  globe: 'M12 2a10 10 0 110 20 10 10 0 010-20zM4.1 11H8c.1-2.3.6-4.4 1.4-6A8 8 0 004.1 11zM10 11h4c-.1-2.4-.8-4.6-2-6-1.2 1.4-1.9 3.6-2 6zm6 0h3.9a8 8 0 00-5.3-6c.8 1.6 1.3 3.7 1.4 6zM4.1 13a8 8 0 005.3 6c-.8-1.6-1.3-3.7-1.4-6zm5.9 0c.1 2.4.8 4.6 2 6 1.2-1.4 1.9-3.6 2-6zm6 0c-.1 2.3-.6 4.4-1.4 6a8 8 0 005.3-6z',
  loc: 'M21 3L3 10.5l7.5 3 3 7.5z',
  pencil: 'M15.6 3.6l4.8 4.8L8.8 20H4v-4.8zm0 2.8L6 16v2h2l9.6-9.6z',
  battery: 'M3 7h15a1 1 0 011 1v8a1 1 0 01-1 1H3a1 1 0 01-1-1V8a1 1 0 011-1zm1 2v6h8V9zm16.5 1.5H22v3h-1.5z',
  bolt: 'M13 2L4 14h6l-1 8 9-12h-6z',
  home: 'M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z',
  phone: 'M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2zm0 3v13h10V5zm4 14.5h2V21h-2z',
  eye: 'M12 5c5 0 9 4.5 10 7-1 2.5-5 7-10 7S3 14.5 2 12c1-2.5 5-7 10-7zm0 3a4 4 0 100 8 4 4 0 000-8zm0 2a2 2 0 110 4 2 2 0 010-4z',
  cal: 'M7 2h2v2h6V2h2v2h2a2 2 0 012 2v13a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2h2zm-2 7v10h14V9z',
  drop: 'M12 2s7 7.6 7 12.5a7 7 0 01-14 0C5 9.6 12 2 12 2z',
  text: 'M5 4h14v3h-2V6h-4v12h2v2H9v-2h2V6H7v1H5z',
  layers: 'M12 3l10 5-10 5L2 8zm-7.4 8.6L12 15.3l7.4-3.7L22 13l-10 5-10-5zm0 4.5L12 19.8l7.4-3.7L22 17.5l-10 5-10-5z',
  trash: 'M9 2h6l1 2h4v2H4V4h4zM5 7h14l-1 14a1 1 0 01-1 1H7a1 1 0 01-1-1zm4 3v9h2v-9zm4 0v9h2v-9z',
  music: 'M20 3v12.5a3.5 3.5 0 11-2-3.2V7l-8 2v8.5a3.5 3.5 0 11-2-3.2V5z',
  check: 'M9.5 16.2L4.8 11.5 3.4 12.9l6.1 6.1L21 7.5l-1.4-1.4z'
};
function ic(name, size = 22, extra = '') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" ${extra}><path fill-rule="evenodd" d="${P[name] || ''}"/></svg>`;
}

// Squircle mask (continuous corners, superellipse n≈5), original path.
(function makeSquircle() {
  const n = 5, pts = [];
  for (let i = 0; i < 96; i++) {
    const t = (i / 96) * Math.PI * 2;
    const c = Math.cos(t), s = Math.sin(t);
    const x = 50 + 50 * Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
    const y = 50 + 50 * Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
    pts.push(x.toFixed(2) + ' ' + y.toFixed(2));
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='M${pts.join(' L')} Z'/></svg>`;
  document.documentElement.style.setProperty('--squircle', `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`);
})();

// ---------------------------------------------------------------- state
const S = {
  mode: location.hash === '#lock' ? 'lock' : 'home',
  apps: [], byId: {}, byPkg: {},
  defaults: {},
  status: {},
  notifs: [],
  badges: {},
  media: null,
  events: null,
  weather: LS.get('weather', null),
  insets: { top: 28, bottom: 20, kb: 0 },
  layout: null,
  cur: 1,
  edit: false,
  els: new Map(),
  layers: [],
  drag: null,
  launched: false,
  g: {},
  settings: Object.assign({
    theme: 'auto', wallpaper: 'aurora', labels: true, units: 'F', clock24: false,
    newApps: 'home', city: null, lockPreviews: false, battPct: false, solid: false, haptics: true
  }, LS.get('settings', {}))
};
function saveSettings() { LS.set('settings', S.settings); }
function saveLayout() { LS.set('layout', S.layout); }

const SETTINGS_APP = { id: 'lumen:settings', pkg: 'lumen', cls: 'settings', label: 'Lumen Settings', internal: true, cat: -1, installed: 0, updated: 0 };
const CAT = { 0: 'Games', 1: 'Entertainment', 2: 'Entertainment', 3: 'Photo & Video', 4: 'Social', 5: 'News & Reading', 6: 'Travel', 7: 'Productivity', 8: 'Utilities' };

// ---------------------------------------------------------------- geometry
const GEO = {};
function computeGeo() {
  const W = window.innerWidth, H = window.innerHeight;
  const T = Math.max(S.insets.top || 0, 0), Bn = Math.max(S.insets.bottom || 0, 8);
  const icon = Math.round(clamp(W * 0.155, 50, 68));
  const stH = Math.max(T, 30);
  const sbH = stH + 6;
  const dockH = icon + 36;
  const dockTop = H - (Bn + 6) - dockH;
  const gridTop = sbH + 14;
  const gridBottom = dockTop - 48;
  const Ah = gridBottom - gridTop;
  const rows = clamp(Math.floor(Ah / (icon + 34)), 4, 7);
  const cols = 4;
  const pad = Math.round(W * 0.06);
  const cw = (W - 2 * pad) / cols;
  const ch = Ah / rows;
  Object.assign(GEO, { W, H, T, Bn, icon, stH, sbH, dockH, dockTop, gridTop, Ah, rows, cols, pad, cw, ch });
  const r = document.documentElement.style;
  r.setProperty('--W', W + 'px');
  r.setProperty('--ic', icon + 'px');
  r.setProperty('--cw', cw + 'px');
  r.setProperty('--T', T + 'px');
  r.setProperty('--B', Bn + 'px');
  r.setProperty('--stH', stH + 'px');
  r.setProperty('--sbH', sbH + 'px');
  r.setProperty('--kb', (S.insets.kb || 0) + 'px');
}
function cellXY(c, r) {
  const yOff = (GEO.ch - (GEO.icon + 22)) / 2;
  return [GEO.pad + c * GEO.cw, GEO.gridTop + r * GEO.ch + Math.max(0, yOff)];
}
function widgetBox(w, h) {
  return [(w - 1) * GEO.cw + GEO.icon, (h - 1) * GEO.ch + GEO.icon];
}

// ---------------------------------------------------------------- apps & icons
function loadApps() {
  const list = natJ('apps') || [];
  list.sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));
  S.apps = list;
  S.byId = { [SETTINGS_APP.id]: SETTINGS_APP };
  S.byPkg = {};
  for (const a of list) { S.byId[a.id] = a; if (!S.byPkg[a.pkg]) S.byPkg[a.pkg] = a; }
  S.defaults = natJ('defaults') || S.defaults || {};
}
function appCategory(a) {
  if (a.internal) return 'Utilities';
  const l = (a.label + ' ' + a.pkg).toLowerCase();
  if (/bank|pay|wallet|cash|money|venmo|finance|invest|crypto|credit/.test(l)) return 'Finance';
  if (/shop|store|amazon|ebay|cart|walmart|target|temu|shein|etsy/.test(l) && !/play store|vending|appstore/.test(l)) return 'Shopping';
  if (/health|fit|workout|step|sleep|run|yoga|medic/.test(l)) return 'Health & Fitness';
  if (/game|craft|clash|roblox|puzzle|chess/.test(l)) return 'Games';
  if (CAT[a.cat]) return CAT[a.cat];
  if (/music|spotify|podcast|radio|sound/.test(l)) return 'Entertainment';
  if (/video|tv|movie|netflix|youtube|hulu|stream|twitch/.test(l)) return 'Entertainment';
  if (/chat|message|social|insta|snap|tiktok|discord|whatsapp|facebook|twitter|threads|reddit/.test(l)) return 'Social';
  if (/map|travel|uber|lyft|airline|hotel|trip/.test(l)) return 'Travel';
  if (/mail|docs|drive|office|notes|calendar|sheet|slide|keep|task|outlook|word|excel/.test(l)) return 'Productivity';
  if (/camera|photo|gallery|edit/.test(l)) return 'Photo & Video';
  if (/news|read|book|kindle/.test(l)) return 'News & Reading';
  if (/learn|school|edu|class|duolingo/.test(l)) return 'Education';
  return 'Utilities';
}
function hue(s) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 360; }
function genIcon(a) {
  const h = hue(a.pkg || a.label || 'x');
  return `<div class="gen" style="background:linear-gradient(150deg,hsl(${h},70%,58%),hsl(${(h + 40) % 360},70%,42%))">${esc((a.label || '?').trim().charAt(0).toUpperCase())}</div>`;
}
function settingsIconSrc() {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#9aa0ab'/><stop offset='1' stop-color='#5f6470'/></linearGradient></defs><rect width='100' height='100' fill='url(#g)'/><g transform='translate(14 14) scale(3)' fill='#e9ebef'><path fill-rule='evenodd' d='${P.gear}'/></g><circle cx='50' cy='50' r='6' fill='#6d727d'/></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
function calendarIcon() {
  const d = new Date();
  const dow = d.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase();
  return `<div class="gen" style="background:#fff;flex-direction:column;color:#000;line-height:1"><span style="color:#ff3b30;font-size:calc(var(--ic)*.17);font-weight:600;margin-bottom:calc(var(--ic)*.02)">${dow}</span><span style="font-size:calc(var(--ic)*.52);font-weight:300;letter-spacing:-1px">${d.getDate()}</span></div>`;
}
function clockIcon() {
  const d = new Date();
  const m = d.getMinutes(), h = d.getHours() % 12, s = d.getSeconds();
  const ticks = Array.from({ length: 12 }, (_, i) => `<rect x='49' y='9' width='2' height='7' rx='1' fill='#fff' opacity='.9' transform='rotate(${i * 30} 50 50)'/>`).join('');
  return `<div class="gen" style="background:#fff"><svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="46" fill="#111"/>${ticks}
  <rect x="47.5" y="27" width="5" height="26" rx="2.5" fill="#fff" transform="rotate(${h * 30 + m / 2} 50 50)"/>
  <rect x="48.5" y="15" width="3" height="38" rx="1.5" fill="#fff" transform="rotate(${m * 6} 50 50)"/>
  <g style="transform-origin:50px 50px;animation:spin 60s linear infinite;animation-delay:-${s}s"><rect x="49.3" y="12" width="1.4" height="46" fill="#ff9f0a"/></g>
  <circle cx="50" cy="50" r="3" fill="#ff9f0a"/></svg></div>`;
}
function iconInner(a) {
  if (!a) return genIcon({ label: '?', pkg: '?' });
  if (a.internal) return `<img src="${settingsIconSrc()}" alt="">`;
  const d = S.defaults || {};
  if (d.calendar && a.pkg === d.calendar) return calendarIcon();
  if (d.clock && a.pkg === d.clock) return clockIcon();
  if (!N) return genIcon(a);
  return `<img src="/icon/${a.pkg}/${a.cls}?v=${a.updated || 0}" alt="" loading="eager" decoding="async" onerror="this.outerHTML=window.__gen(this)" data-id="${esc(a.id)}">`;
}
window.__gen = img => genIcon(S.byId[img.dataset.id] || { label: '?', pkg: '?' });
function smallIcon(a) {
  // for folder minis
  if (!a) return '';
  if (a.internal) return `<img src="${settingsIconSrc()}" alt="">`;
  if (!N) return genIcon(a);
  return `<img src="/icon/${a.pkg}/${a.cls}?v=${a.updated || 0}" alt="" decoding="async" onerror="this.outerHTML=window.__gen(this)" data-id="${esc(a.id)}">`;
}
const styleTag = document.createElement('style');
styleTag.textContent = '@keyframes spin{to{transform:rotate(360deg)}}';
document.head.appendChild(styleTag);

// ---------------------------------------------------------------- layout model
function itemKey(it) { return it.t === 'a' ? 'a:' + it.id : (it.t === 'f' ? 'f:' : 'w:') + it.uid; }
function itemSize(it) { return it.t === 'w' ? (it.s === 'm' ? [4, 2] : [2, 2]) : [1, 1]; }
function pack(items, cols = GEO.cols, rows = GEO.rows) {
  const occ = Array.from({ length: rows }, () => Array(cols).fill(false));
  const out = [], over = [];
  for (const it of items) {
    const [w, h] = itemSize(it);
    let placed = false;
    for (let r = 0; r <= rows - h && !placed; r++) {
      for (let c = 0; c <= cols - w && !placed; c += (w > 1 ? 2 : 1)) {
        let ok = true;
        for (let y = r; y < r + h && ok; y++) for (let x = c; x < c + w; x++) if (occ[y][x]) { ok = false; break; }
        if (ok) {
          for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) occ[y][x] = true;
          out.push({ it, c, r, w, h });
          placed = true;
        }
      }
    }
    if (!placed) over.push(it);
  }
  return { out, over };
}
function normalize() {
  const L = S.layout;
  for (let p = 0; p < L.pages.length; p++) {
    const { over } = pack(L.pages[p]);
    if (over.length) {
      L.pages[p] = L.pages[p].filter(it => !over.includes(it));
      if (!L.pages[p + 1]) L.pages[p + 1] = [];
      L.pages[p + 1] = over.concat(L.pages[p + 1]);
    }
  }
  if (!S.drag) L.pages = L.pages.filter(p => p.length);
  if (!L.pages.length) L.pages.push([]);
  // folders with one app become the app
  const fix = list => list.map(it => (it.t === 'f' && it.items.length === 1) ? { t: 'a', id: it.items[0] } : it).filter(it => !(it.t === 'f' && !it.items.length));
  L.pages = L.pages.map(fix);
  L.dock = L.dock.filter(it => it.t !== 'w').slice(0, 4);
  S.cur = clamp(S.cur, 1, L.pages.length + 1);
}
function allLayoutIds() {
  const ids = new Set();
  const add = it => { if (it.t === 'a') ids.add(it.id); else if (it.t === 'f') it.items.forEach(i => ids.add(i)); };
  S.layout.pages.forEach(p => p.forEach(add));
  S.layout.dock.forEach(add);
  return ids;
}
function defaultLayout() {
  const d = S.defaults || {};
  const used = new Set();
  const byPkg = p => (p && S.byPkg[p]) ? S.byPkg[p] : null;
  const take = a => { if (!a || used.has(a.id)) return null; used.add(a.id); return { t: 'a', id: a.id }; };
  const dock = [];
  for (const p of [d.phone, d.browser, d.sms, d.music, d.camera, d.contacts]) {
    if (dock.length >= 4) break;
    const it = take(byPkg(p));
    if (it) dock.push(it);
  }
  const p1 = [{ t: 'w', k: 'weather', s: 's', uid: uid() }, { t: 'w', k: 'calendar', s: 's', uid: uid() }];
  for (const p of [d.photos, d.camera, d.mail, d.clock, d.maps, d.calendar, d.store, d.calculator, d.contacts, d.settings]) {
    const it = take(byPkg(p));
    if (it) p1.push(it);
  }
  p1.push({ t: 'a', id: SETTINGS_APP.id });
  used.add(SETTINGS_APP.id);
  const rest = S.apps.filter(a => !used.has(a.id));
  const sys = rest.filter(a => a.sys);
  const mine = rest.filter(a => !a.sys);
  const pages = [p1];
  let page2 = [];
  if (sys.length > 1) page2.push({ t: 'f', uid: uid(), name: 'Utilities', items: sys.map(a => a.id) });
  else mine.push(...sys);
  page2 = page2.concat(mine.map(a => ({ t: 'a', id: a.id })));
  pages.push(page2);
  return { pages, dock, known: S.apps.map(a => a.id).concat([SETTINGS_APP.id]) };
}
function syncLayout() {
  if (!S.layout) {
    S.layout = LS.get('layout', null);
    if (!S.layout || !S.layout.pages) S.layout = defaultLayout();
  }
  const L = S.layout;
  L.known = L.known || [];
  const known = new Set(L.known);
  const valid = id => !!S.byId[id];
  // drop uninstalled apps
  const clean = list => list.map(it => {
    if (it.t === 'f') return Object.assign({}, it, { items: it.items.filter(valid) });
    return it;
  }).filter(it => it.t === 'w' || (it.t === 'a' ? valid(it.id) : it.items.length > 0));
  L.pages = L.pages.map(clean);
  L.dock = clean(L.dock);
  // add newly installed apps
  if (S.apps.length) {
    const fresh = S.apps.filter(a => !known.has(a.id));
    if (fresh.length && S.settings.newApps === 'home') {
      const inLayout = allLayoutIds();
      for (const a of fresh) if (!inLayout.has(a.id)) {
        if (!L.pages.length) L.pages.push([]);
        L.pages[L.pages.length - 1].push({ t: 'a', id: a.id });
      }
    }
    L.known = Array.from(new Set(L.known.filter(valid).concat(S.apps.map(a => a.id)).concat([SETTINGS_APP.id])));
  }
  normalize();
  saveLayout();
}

// ---------------------------------------------------------------- element factory
function badgeFor(it) {
  if (!S.badges) return 0;
  if (it.t === 'a') { const a = S.byId[it.id]; return a ? (S.badges[a.pkg] || 0) : 0; }
  if (it.t === 'f') return it.items.reduce((n, id) => n + (S.byId[id] ? (S.badges[S.byId[id].pkg] || 0) : 0), 0);
  return 0;
}
function folderIconHTML(f) {
  const cells = f.items.slice(0, 9).map(id => smallIcon(S.byId[id])).join('');
  return `<div class="fico">${cells}</div>`;
}
function itemHTML(it) {
  const b = badgeFor(it);
  const badge = b ? `<div class="badge">${b > 99 ? '99+' : b}</div>` : '';
  if (it.t === 'a') {
    const a = S.byId[it.id];
    return `<div class="app"><div class="ico"><div class="minus"></div>${badge}${iconInner(a)}</div><div class="lbl">${esc(a ? a.label : '')}</div></div>`;
  }
  if (it.t === 'f') {
    return `<div class="app"><div class="ico"><div class="minus"></div>${badge}${folderIconHTML(it)}</div><div class="lbl">${esc(it.name)}</div></div>`;
  }
  const [w, h] = itemSize(it);
  const [bw, bh] = widgetBox(w, h);
  const wd = widgetHTML(it.k, it.s);
  return `<div style="--ww:${bw}px;--wh:${bh}px;position:relative"><div class="minus"></div><div class="wdg ${wd.cls}" data-wk="${it.k}" data-ws="${it.s}">${wd.html}</div></div><div class="wlbl">${esc(WIDGETS[it.k] ? WIDGETS[it.k].name : '')}</div>`;
}
function sig(it) {
  // signature for deciding when to rebuild an element's inner HTML
  if (it.t === 'a') return 'a' + it.id + '|' + badgeFor(it) + '|' + (S.byId[it.id] ? S.byId[it.id].label : '');
  if (it.t === 'f') return 'f' + it.name + '|' + it.items.slice(0, 9).join(',') + '|' + badgeFor(it);
  return 'w' + it.k + it.s + GEO.cw.toFixed(1) + GEO.ch.toFixed(1);
}
function getEl(it) {
  const key = itemKey(it);
  let e = S.els.get(key);
  if (!e) {
    e = el('div', 'it nt');
    e.dataset.key = key;
    S.els.set(key, e);
  }
  const s = sig(it);
  if (e.dataset.sig !== s) {
    e.innerHTML = itemHTML(it);
    e.dataset.sig = s;
  }
  e._it = it;
  return e;
}

// ---------------------------------------------------------------- rendering
const home = $('#home'), track = $('#track'), dockEl = $('#dock'), pill = $('#pill'), wall = $('#wall');
let pageEls = [];

function render() {
  computeGeo();
  const L = S.layout;
  const W = GEO.W;
  const total = L.pages.length + 2;
  track.style.width = (W * total) + 'px';
  // page containers: [today][home...][library]
  while (pageEls.length < total) { const p = el('div', 'page'); track.appendChild(p); pageEls.push(p); }
  while (pageEls.length > total) { pageEls.pop().remove(); }
  pageEls.forEach((p, i) => {
    p.style.left = (i * W) + 'px';
    p.dataset.kind = i === 0 ? 'today' : (i === total - 1 ? 'library' : 'home');
  });
  const dragKey = S.drag ? itemKey(S.drag.item) : null;
  const seen = new Set();
  L.pages.forEach((items, pi) => {
    const pageEl = pageEls[pi + 1];
    pageEl.classList.remove('scrollhost');
    const { out } = pack(items);
    for (const o of out) {
      const e = getEl(o.it);
      const key = itemKey(o.it);
      seen.add(key);
      if (key === dragKey) continue;
      if (e.parentNode !== pageEl) { e.classList.add('nt'); pageEl.appendChild(e); }
      const [x, y] = cellXY(o.c, o.r);
      const nx = o.it.t === 'w' ? x + (GEO.cw - GEO.icon) / 2 : x;
      e.style.transform = `translate(${nx}px,${y}px)`;
      e._loc = { where: 'page', p: pi, i: items.indexOf(o.it) };
    }
  });
  // dock
  const dn = L.dock.length;
  const Wd = W - 24, slot = Wd / 4;
  const start = (Wd - dn * slot) / 2;
  L.dock.forEach((it, i) => {
    const e = getEl(it);
    const key = itemKey(it);
    seen.add(key);
    if (key === dragKey) return;
    if (e.parentNode !== dockEl) { e.classList.add('nt'); dockEl.appendChild(e); }
    const x = start + slot * i + (slot - GEO.cw) / 2;
    e.style.transform = `translate(${x}px,18px)`;
    e._loc = { where: 'dock', i };
  });
  for (const [k, e] of S.els) {
    if (!seen.has(k)) { e.remove(); S.els.delete(k); }
  }
  // enable transitions after first placement
  requestAnimationFrame(() => { for (const e of S.els.values()) if (!e.classList.contains('dragging')) e.classList.remove('nt'); });
  if (!S.drag) { renderToday(); renderLibrary(); }
  renderDots();
  if (!S.drag || !S.pageAnim) setTrack(-S.cur * W, true);
}

function setTrack(x, instant) {
  S.trackX = x;
  track.style.transform = `translate3d(${x}px,0,0)`;
  // dock hides on Today and App Library
  const pos = -x / GEO.W;
  const last = S.layout.pages.length + 1;
  let hide = 0;
  if (pos < 1) hide = 1 - pos;
  else if (pos > last - 1) hide = pos - (last - 1);
  hide = clamp(hide, 0, 1);
  dockEl.style.transition = instant ? 'none' : '';
  dockEl.style.transform = hide ? `translateY(${hide * 140}%)` : '';
  pill.style.opacity = String(1 - clamp(hide * 1.6, 0, 1));
  pill.style.pointerEvents = hide > 0.5 ? 'none' : '';
}

function renderDots() {
  const total = S.layout.pages.length + 2;
  let h = '<div class="dots">';
  for (let i = 0; i < total; i++) {
    const cls = i === 0 ? 'dot today' : (i === total - 1 ? 'dot lib' : 'dot');
    h += `<div class="${cls}${i === S.cur ? ' on' : ''}">${i === 0 ? ic('search', 10, 'style="fill:currentColor;opacity:.6"') : ''}</div>`;
  }
  h += '</div>';
  pill.innerHTML = h + `<div class="srch">${ic('search', 14)}<span>Search</span></div>`;
}
function showDots(on) {
  clearTimeout(S.dotT);
  if (on) pill.classList.add('showdots');
  else S.dotT = setTimeout(() => pill.classList.remove('showdots'), 1100);
}

// ---------------------------------------------------------------- time helpers
function fmtTime(d, withAp) {
  let h = d.getHours(), m = d.getMinutes();
  if (S.settings.clock24) return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return h + ':' + String(m).padStart(2, '0') + (withAp ? ' ' + ap : '');
}
function fmtDateLong(d) { return d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }); }
function ago(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// ---------------------------------------------------------------- weather
const WX = {
  0: ['Clear', 'sun'], 1: ['Mostly Clear', 'sun'], 2: ['Partly Cloudy', 'partly'], 3: ['Cloudy', 'cloud'],
  45: ['Fog', 'fog'], 48: ['Fog', 'fog'], 51: ['Drizzle', 'rain'], 53: ['Drizzle', 'rain'], 55: ['Drizzle', 'rain'],
  56: ['Freezing Drizzle', 'rain'], 57: ['Freezing Drizzle', 'rain'], 61: ['Light Rain', 'rain'], 63: ['Rain', 'rain'],
  65: ['Heavy Rain', 'rain'], 66: ['Freezing Rain', 'rain'], 67: ['Freezing Rain', 'rain'], 71: ['Light Snow', 'snow'],
  73: ['Snow', 'snow'], 75: ['Heavy Snow', 'snow'], 77: ['Snow', 'snow'], 80: ['Showers', 'rain'], 81: ['Showers', 'rain'],
  82: ['Heavy Showers', 'rain'], 85: ['Snow Showers', 'snow'], 86: ['Snow Showers', 'snow'], 95: ['Thunderstorms', 'storm'],
  96: ['Thunderstorms', 'storm'], 99: ['Thunderstorms', 'storm']
};
function wIcon(code, day, size = 24) {
  const k = (WX[code] || ['', 'cloud'])[1];
  const sun = `<circle cx="12" cy="12" r="5" fill="#ffd60a"/>${Array.from({ length: 8 }, (_, i) => `<rect x="11.2" y="1.5" width="1.6" height="3.2" rx=".8" fill="#ffd60a" transform="rotate(${i * 45} 12 12)"/>`).join('')}`;
  const moon = `<path d="M14 3a9 9 0 106.8 14.6A7.5 7.5 0 0114 3z" fill="#fff"/>`;
  const cloud = (y = 0, c = '#fff') => `<path transform="translate(0 ${y})" d="M7 19a4.5 4.5 0 01-.6-9A6 6 0 0118 9.4 4.8 4.8 0 0117.5 19z" fill="${c}"/>`;
  let g = '';
  if (k === 'sun') g = day ? sun : moon;
  else if (k === 'partly') g = `<g transform="translate(4 -3) scale(.7)">${day ? sun : moon}</g>` + cloud(2);
  else if (k === 'cloud') g = cloud(-1);
  else if (k === 'fog') g = cloud(-3) + `<rect x="4" y="19" width="16" height="1.6" rx=".8" fill="#fff"/><rect x="6" y="22" width="12" height="1.6" rx=".8" fill="#fff"/>`;
  else if (k === 'rain') g = cloud(-4) + [6, 11, 16].map(x => `<rect x="${x}" y="17" width="1.8" height="5" rx=".9" fill="#64d2ff" transform="rotate(15 ${x} 19)"/>`).join('');
  else if (k === 'snow') g = cloud(-4) + [7, 12, 17].map(x => `<circle cx="${x}" cy="20" r="1.4" fill="#fff"/>`).join('');
  else if (k === 'storm') g = cloud(-4) + `<path d="M12.5 14l-3 5h2.5l-1 4 4-6h-2.6l1.4-3z" fill="#ffd60a"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24">${g}</svg>`;
}
async function getCoords() {
  if (S.settings.city) return S.settings.city;
  const loc = natJ('location');
  if (loc && loc.lat != null) return { lat: loc.lat, lon: loc.lon, name: null };
  return null;
}
async function refreshWeather(force) {
  const w = S.weather;
  if (!force && w && Date.now() - w.at < 20 * 60 * 1000 && w.units === S.settings.units) return;
  const c = await getCoords();
  if (!c) return;
  try {
    const u = S.settings.units === 'C' ? 'celsius' : 'fahrenheit';
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&temperature_unit=${u}&timezone=auto&forecast_days=2`;
    const r = await fetch(url);
    const j = await r.json();
    let name = c.name;
    if (!name) {
      try {
        const g = await (await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${c.lat}&longitude=${c.lon}&localityLanguage=en`)).json();
        name = g.city || g.locality || g.principalSubdivision || 'My Location';
      } catch (e) { name = (w && w.name) || 'My Location'; }
    }
    const nowIdx = Math.max(0, j.hourly.time.findIndex(t => new Date(t).getTime() > Date.now()) - 1);
    const hours = [];
    for (let i = nowIdx; i < nowIdx + 6 && i < j.hourly.time.length; i++) {
      hours.push({ t: j.hourly.time[i], temp: Math.round(j.hourly.temperature_2m[i]), code: j.hourly.weather_code[i], day: j.hourly.is_day[i] });
    }
    S.weather = {
      at: Date.now(), units: S.settings.units, name,
      temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, day: j.current.is_day,
      hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0]), hours
    };
    LS.set('weather', S.weather);
    refreshWidgets();
  } catch (e) { console.warn('weather', e); }
}

// ---------------------------------------------------------------- widgets
const WIDGETS = {
  weather: { name: 'Weather', sizes: ['s', 'm'] },
  calendar: { name: 'Calendar', sizes: ['s', 'm'] },
  battery: { name: 'Batteries', sizes: ['s', 'm'] },
  clock: { name: 'Clock', sizes: ['s'] },
  media: { name: 'Music', sizes: ['m'] }
};
function nextEvents() {
  if (S.events == null || Date.now() - (S.eventsAt || 0) > 5 * 60 * 1000) {
    const r = nat('events', 7);
    S.eventsAt = Date.now();
    if (r === 'perm') S.events = 'perm';
    else { try { S.events = JSON.parse(r || '[]'); } catch (e) { S.events = []; } }
  }
  return S.events;
}
function evTime(e) {
  if (e.allDay) return 'All day';
  const b = new Date(e.begin);
  const today = new Date().toDateString() === b.toDateString();
  return (today ? '' : b.toLocaleDateString(undefined, { weekday: 'short' }) + ' ') + fmtTime(b, true);
}
function cssColor(i) { if (i == null) return 'var(--blue)'; const u = i >>> 0; return '#' + (u & 0xffffff).toString(16).padStart(6, '0'); }
function ringSVG(pct, size, stroke, color) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="rgba(120,120,128,.25)" stroke-width="${stroke}" fill="none"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="${stroke}" fill="none" stroke-linecap="round" stroke-dasharray="${c * pct / 100} ${c}"/></svg>`;
}
function widgetHTML(k, s) {
  const now = new Date();
  if (k === 'weather') {
    const w = S.weather;
    if (!w) {
      return { cls: 'w-weather', html: `<div class="ww-col"><div class="ww-city">Weather ${ic('loc', 11, 'style="fill:#fff"')}</div><div style="margin-top:auto;font-size:13px;font-weight:600;line-height:1.3">${S.settings.city || (S.status.locPerm) ? 'Loading…' : 'Tap to set your location'}</div></div>` };
    }
    const kind = (WX[w.code] || ['', 'cloud'])[1];
    let cls = 'w-weather' + (!w.day ? ' night' : kind === 'rain' || kind === 'storm' ? ' rain' : kind === 'cloud' || kind === 'fog' ? ' cloud' : kind === 'snow' ? ' snow' : '');
    const cond = (WX[w.code] || ['—'])[0];
    if (s === 'm') {
      const hrs = (w.hours || []).map((h, i) => `<div class="ww-h"><span>${i === 0 ? 'Now' : new Date(h.t).toLocaleTimeString(undefined, { hour: 'numeric' }).replace(/\s?([AP])M/i, '$1M').replace(':00', '')}</span>${wIcon(h.code, h.day, 22)}<span>${h.temp}°</span></div>`).join('');
      return { cls, html: `<div class="ww-col"><div style="display:flex;justify-content:space-between"><div><div class="ww-city">${esc(w.name)} ${S.settings.city ? '' : ic('loc', 11, 'style="fill:#fff"')}</div><div class="ww-temp" style="font-size:40px">${w.temp}°</div></div><div style="text-align:right;display:flex;flex-direction:column;align-items:flex-end">${wIcon(w.code, w.day, 22)}<div class="ww-cond" style="margin-top:6px">${cond}</div><div class="ww-hl">H:${w.hi}° L:${w.lo}°</div></div></div><div class="ww-hours">${hrs}</div></div>` };
    }
    return { cls, html: `<div class="ww-col"><div class="ww-city">${esc(w.name)} ${S.settings.city ? '' : ic('loc', 11, 'style="fill:#fff"')}</div><div class="ww-temp">${w.temp}°</div><div style="margin-top:auto">${wIcon(w.code, w.day, 20)}<div class="ww-cond" style="margin-top:3px">${cond}</div><div class="ww-hl">H:${w.hi}° L:${w.lo}°</div></div></div>` };
  }
  if (k === 'calendar') {
    const ev = nextEvents();
    const dow = now.toLocaleDateString(undefined, { weekday: 'long' });
    if (ev === 'perm') {
      return { cls: 'w-cal', html: `<div class="ww-col"><div class="wc-dow">${dow}</div><div class="wc-day">${now.getDate()}</div><div class="wc-none">Tap to show your events</div></div>` };
    }
    const list = (ev || []).slice(0, s === 'm' ? 3 : 2);
    const evs = list.length ? list.map(e => `<div class="wc-ev" style="border-color:${cssColor(e.color)}"><b>${esc(e.title)}</b><span>${evTime(e)}</span></div>`).join('') : '<div class="wc-none">No more events today</div>';
    if (s === 'm') {
      return { cls: 'w-cal', html: `<div style="display:flex;gap:16px;height:100%"><div style="width:30%"><div class="wc-dow">${dow}</div><div class="wc-day">${now.getDate()}</div></div><div style="flex:1;min-width:0;display:flex;flex-direction:column">${evs}</div></div>` };
    }
    return { cls: 'w-cal', html: `<div class="ww-col"><div class="wc-dow">${dow}</div><div class="wc-day">${now.getDate()}</div><div style="margin-top:auto">${list.length ? list.slice(0, 1).map(e => `<div class="wc-ev" style="border-color:${cssColor(e.color)}"><b>${esc(e.title)}</b><span>${evTime(e)}</span></div>`).join('') : '<div class="wc-none">No more events today</div>'}</div></div>` };
  }
  if (k === 'battery') {
    const p = S.status.battery != null ? S.status.battery : 100;
    const col = S.status.charging ? 'var(--green)' : p <= 20 ? 'var(--red)' : 'var(--green)';
    if (s === 'm') {
      return { cls: 'w-batt', html: `<div style="display:flex;align-items:center;gap:18px;width:100%"><div class="ring">${ringSVG(p, 74, 7, col)}<div class="ring-txt">${ic('phone', 26, 'style="fill:var(--txt)"')}</div></div><div><div style="font-size:30px;font-weight:600">${p}%</div><div style="font-size:13px;color:var(--sub);font-weight:500">${S.status.charging ? 'Charging' : 'This phone'}</div></div></div>` };
    }
    return { cls: 'w-batt', html: `<div class="ring">${ringSVG(p, 96, 9, col)}<div class="ring-txt" style="flex-direction:column">${S.status.charging ? ic('bolt', 16, 'style="fill:var(--green)"') : ''}${p}%</div></div>` };
  }
  if (k === 'clock') {
    const m = now.getMinutes(), h = now.getHours() % 12, sec = now.getSeconds();
    const nums = Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * 30 * Math.PI / 180; return `<text x="${50 + 36 * Math.sin(a)}" y="${50 - 36 * Math.cos(a) + 4.5}" text-anchor="middle" font-size="12" font-weight="600" fill="currentColor">${i + 1}</text>`; }).join('');
    return { cls: 'w-clock', html: `<svg viewBox="0 0 100 100" width="100%" height="100%" style="color:var(--txt)"><circle cx="50" cy="50" r="48" fill="none"/>${nums}
      <rect x="48" y="26" width="4" height="27" rx="2" fill="currentColor" transform="rotate(${h * 30 + m / 2} 50 50)"/>
      <rect x="48.7" y="14" width="2.6" height="39" rx="1.3" fill="currentColor" transform="rotate(${m * 6 + sec / 10} 50 50)"/>
      <g style="transform-origin:50px 50px;animation:spin 60s linear infinite;animation-delay:-${sec}s"><rect x="49.4" y="12" width="1.2" height="48" fill="#ff9f0a"/></g><circle cx="50" cy="50" r="2.6" fill="#ff9f0a"/></svg>` };
  }
  if (k === 'media') {
    const m = S.media;
    if (!m) return { cls: 'w-media', html: `<div class="wm-top"><div class="wm-art" style="display:flex;align-items:center;justify-content:center">${ic('music', 26, 'style="fill:#fff;opacity:.8"')}</div><div style="min-width:0"><div class="wm-t">Not Playing</div><div class="wm-a">${S.status.notifAccess ? 'Play something to control it here' : 'Allow notification access in Lumen Settings'}</div></div></div>` };
    const art = m.art ? `style="background-image:url('/media/art?${encodeURIComponent(m.title)}')"` : '';
    return { cls: 'w-media', html: `<div class="wm-top"><div class="wm-art" ${art}></div><div style="min-width:0"><div class="wm-t">${esc(m.title || 'Unknown')}</div><div class="wm-a">${esc(m.artist)}</div></div></div><div class="wm-ctl"><button data-mc="prev">${ic('prev', 26)}</button><button data-mc="toggle">${ic(m.playing ? 'pause' : 'play', 32)}</button><button data-mc="next">${ic('next', 26)}</button></div>` };
  }
  return { cls: '', html: '' };
}
function refreshWidgets() {
  $$('.wdg[data-wk]').forEach(w => {
    const d = widgetHTML(w.dataset.wk, w.dataset.ws);
    w.className = 'wdg ' + d.cls;
    w.innerHTML = d.html;
  });
}
function widgetTap(k) {
  if (k === 'weather') {
    if (!S.weather && !S.settings.city) {
      if (!S.status.locPerm) nat('requestPerm', 'location');
      else openSettings('weather');
      return;
    }
    nat('openUrl', 'https://www.google.com/search?q=weather');
  } else if (k === 'calendar') {
    if (S.events === 'perm') { nat('requestPerm', 'calendar'); return; }
    nat('special', 'calendar');
  } else if (k === 'battery') nat('panel', 'battery');
  else if (k === 'clock') nat('special', 'alarm');
  else if (k === 'media') {
    if (!S.status.notifAccess) { nat('panel', 'notifAccess'); return; }
    if (S.media && S.byPkg[S.media.pkg]) launchApp(S.byPkg[S.media.pkg]);
    else nat('special', 'music');
  }
}

// ---------------------------------------------------------------- today view & app library
function recents() { return LS.get('recents', []).map(id => S.byId[id]).filter(Boolean); }
function suggestions(n = 4) {
  const r = recents();
  const out = r.slice(0, n);
  for (const a of S.apps) { if (out.length >= n) break; if (!out.includes(a)) out.push(a); }
  return out;
}
function miniAppHTML(a) {
  if (!a) return '';
  const b = S.badges[a.pkg] || 0;
  return `<div class="app" data-app="${esc(a.id)}"><div class="ico">${b ? `<div class="badge">${b}</div>` : ''}${iconInner(a)}</div><div class="lbl">${esc(a.label)}</div></div>`;
}
function renderToday() {
  const p = pageEls[0];
  if (!p) return;
  const d = new Date();
  const ws = (k, s) => { const w = widgetHTML(k, s); return `<div class="wdg ${w.cls}" data-wk="${k}" data-ws="${s}" style="--ww:100%;--wh:${s === 'm' ? GEO.icon + GEO.ch : (GEO.W - 32 - 14) / 2}px">${w.html}</div>`; };
  const half = (GEO.W - 32 - 14) / 2;
  const html = `<div class="scrollpage"><div class="today-in">
    <div class="tsearch" data-act="spot">${ic('search', 16)}<span>Search</span></div>
    <div class="today-date"><small>${d.toLocaleDateString(undefined, { weekday: 'long' })}</small>${d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}</div>
    <div class="today-w">${ws('weather', 'm')}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px">
      <div class="wdg ${widgetHTML('calendar', 's').cls}" data-wk="calendar" data-ws="s" style="--ww:100%;--wh:${half}px">${widgetHTML('calendar', 's').html}</div>
      <div class="wdg ${widgetHTML('battery', 's').cls}" data-wk="battery" data-ws="s" style="--ww:100%;--wh:${half}px">${widgetHTML('battery', 's').html}</div>
    </div>
    <div class="today-w">${ws('media', 'm')}</div>
    <div class="sugg"><h4>Suggestions</h4><div class="sugg-row">${suggestions(4).map(miniAppHTML).join('')}</div></div>
  </div></div>`;
  const keep = p.querySelector('.scrollpage');
  const st = keep ? keep.scrollTop : 0;
  p.innerHTML = html;
  const np = p.querySelector('.scrollpage');
  if (np) np.scrollTop = st;
}
function libraryGroups() {
  const groups = {};
  const visible = S.apps.concat([SETTINGS_APP]);
  for (const a of visible) {
    const c = appCategory(a);
    (groups[c] = groups[c] || []).push(a);
  }
  const out = [];
  const sug = suggestions(4);
  if (sug.length) out.push(['Suggestions', sug]);
  const recent = S.apps.slice().sort((a, b) => (b.installed || 0) - (a.installed || 0)).slice(0, 4);
  if (recent.length) out.push(['Recently Added', recent]);
  const order = ['Social', 'Entertainment', 'Productivity', 'Photo & Video', 'Games', 'Finance', 'Shopping', 'Health & Fitness', 'Travel', 'News & Reading', 'Education', 'Utilities'];
  for (const k of order) if (groups[k] && groups[k].length) out.push([k, groups[k]]);
  return out;
}
function renderLibrary() {
  const p = pageEls[pageEls.length - 1];
  if (!p) return;
  const groups = libraryGroups();
  const tile = ([name, apps], gi) => {
    let inner;
    if (apps.length <= 4) inner = apps.map(a => `<div class="ico" data-app="${esc(a.id)}">${iconInner(a)}</div>`).join('');
    else inner = apps.slice(0, 3).map(a => `<div class="ico" data-app="${esc(a.id)}">${iconInner(a)}</div>`).join('') +
      `<div class="lib-mini" data-cat="${gi}">${apps.slice(3, 7).map(smallIcon).join('')}</div>`;
    return `<div class="lib-tile"><div class="lib-box">${inner}</div><div class="lib-name">${esc(name)}</div></div>`;
  };
  const keep = p.querySelector('.scrollpage');
  const st = keep ? keep.scrollTop : 0;
  p.innerHTML = `<div class="scrollpage"><div class="lib-in"><div class="lib-search" data-act="libsearch">${ic('search', 16)}<span>App Library</span></div><div class="lib-grid">${groups.map(tile).join('')}</div></div></div>`;
  S.libGroups = groups;
  const np = p.querySelector('.scrollpage');
  if (np) np.scrollTop = st;
}

// ---------------------------------------------------------------- status bar
function sigBars(level, on = true) {
  let h = '';
  const hs = [4, 6.5, 9, 11.5];
  for (let i = 0; i < 4; i++) h += `<rect x="${i * 4.6}" y="${12 - hs[i]}" width="3.2" height="${hs[i]}" rx="1" opacity="${on && i < level ? 1 : .32}"/>`;
  return `<svg width="18" height="12" viewBox="0 0 18 12">${h}</svg>`;
}
function wifiGlyph(level) {
  const op = i => (i < level ? 1 : .32);
  return `<svg width="16" height="12" viewBox="0 0 24 18"><path opacity="${op(0)}" d="M12 17.6l-3.1-3.8a5 5 0 016.2 0z"/><path opacity="${op(1)}" d="M6.6 11l-2-2.4a11.6 11.6 0 0114.8 0l-2 2.4a8.5 8.5 0 00-10.8 0z"/><path opacity="${op(2)}" d="M2.3 6.3L.3 3.9a18.3 18.3 0 0123.4 0l-2 2.4a15.2 15.2 0 00-19.4 0z"/></svg>`;
}
function battGlyph() {
  const p = S.status.battery != null ? S.status.battery : 100;
  const chg = !!S.status.charging;
  const pct = S.settings.battPct ? `<span>${p}</span>` : '';
  return `<div class="batt ${chg ? 'chg' : p <= 20 ? 'low' : ''}">${pct}<div class="batt-body"><div class="batt-fill" style="width:${Math.max(6, p)}%"></div>${chg ? `<div class="batt-bolt">${ic('bolt', 10, 'style="fill:currentColor"')}</div>` : ''}</div></div>`;
}
function statusRightHTML() {
  const s = S.status;
  let h = '';
  if (s.airplane) h += ic('plane', 15);
  else {
    if (s.hasSim !== false) h += sigBars(s.signal != null ? s.signal : 4, s.hasSim !== false);
    if (s.onWifi) h += wifiGlyph((s.wifiLevel != null ? s.wifiLevel : 3) + 1);
    else if (s.onCell) h += `<span style="font-size:13px;font-weight:600">5G</span>`;
  }
  return h + battGlyph();
}
function renderStatus() {
  const st = $('#status');
  if (!st) return;
  st.innerHTML = `<div>${fmtTime(new Date())}</div><div class="sb-r">${statusRightHTML()}</div>`;
}
function loadStatus() {
  const s = natJ('status');
  if (s) S.status = s;
  else if (!N) S.status = Object.assign({ battery: 82, charging: false, onWifi: true, wifiLevel: 3, signal: 3, hasSim: true, carrier: 'Carrier', volume: .5, brightness: .6, dark: matchMedia('(prefers-color-scheme: dark)').matches }, S.status);
  applyTheme();
  renderStatus();
}

// ---------------------------------------------------------------- theme & wallpaper
const WALLS = ['aurora', 'ocean', 'dune', 'meadow', 'bloom', 'graphite', 'ember'];
const LIGHT_WALLS = ['bloom'];
function applyTheme() {
  const t = S.settings.theme;
  const dark = t === 'dark' || (t === 'auto' && !!S.status.dark);
  document.body.classList.toggle('dark', dark);
  document.body.classList.toggle('solid', !!S.settings.solid);
  document.body.classList.toggle('nolabels', !S.settings.labels);
  const lightWall = LIGHT_WALLS.includes(S.settings.wallpaper) && !dark;
  document.body.classList.toggle('dkwall', lightWall);
  const st = $('#status');
  if (st) st.classList.toggle('dk', lightWall);
  nat('navBarLight', lightWall);
}
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('lumen', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function wpPut(blob) {
  const db = await idb();
  return new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(blob, 'wallpaper'); tx.oncomplete = res; tx.onerror = rej; });
}
async function wpGet() {
  try {
    const db = await idb();
    const blob = await new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get('wallpaper'); q.onsuccess = () => res(q.result); q.onerror = rej; });
    return blob ? URL.createObjectURL(blob) : null;
  } catch (e) { return null; }
}
let wpURL = null;
async function applyWallpaper() {
  const id = S.settings.wallpaper;
  wall.className = '';
  wall.style.backgroundImage = '';
  if (id === 'photo') {
    if (!wpURL) wpURL = await wpGet();
    if (wpURL) wall.style.backgroundImage = `url("${wpURL}")`;
    else wall.classList.add('wp-aurora');
  } else wall.classList.add('wp-' + (WALLS.includes(id) ? id : 'aurora'));
  applyTheme();
}
function pickPhoto() {
  const inp = el('input');
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    try {
      const img = await createImageBitmap(f);
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9));
      await wpPut(blob);
      if (wpURL) URL.revokeObjectURL(wpURL);
      wpURL = URL.createObjectURL(blob);
      S.settings.wallpaper = 'photo';
      saveSettings();
      applyWallpaper();
      toast('Wallpaper set');
      if (S.settingsRefresh) S.settingsRefresh();
    } catch (e) { toast("Couldn't open that picture"); }
  };
  inp.click();
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(S.toastT);
  S.toastT = setTimeout(() => t.classList.remove('on'), 2200);
}

// ---------------------------------------------------------------- spring helper
function spring(from, to, v, onStep, onDone, k = 300, c = 34) {
  let x = from, vel = v, last = performance.now();
  const id = {};
  const step = now => {
    if (id.stop) return;
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    const f = -k * (x - to) - c * vel;
    vel += f * dt;
    x += vel * dt;
    if (Math.abs(x - to) < 0.4 && Math.abs(vel) < 10) { onStep(to); onDone && onDone(); return; }
    onStep(x);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return id;
}
function velocity(samples) {
  if (samples.length < 2) return [0, 0];
  const a = samples[0], b = samples[samples.length - 1];
  const dt = (b[0] - a[0]) / 1000 || 0.016;
  return [(b[1] - a[1]) / dt, (b[2] - a[2]) / dt];
}

// ---------------------------------------------------------------- paging
function goPage(i, v = 0) {
  const last = S.layout.pages.length + 1;
  i = clamp(i, 0, last);
  const changed = i !== S.cur;
  S.cur = i;
  if (S.pageAnim) S.pageAnim.stop = true;
  S.pageAnim = spring(S.trackX, -i * GEO.W, v, x => setTrack(x), () => { S.pageAnim = null; showDots(false); });
  $$('#pill .dot').forEach((d, k) => d.classList.toggle('on', k === i));
  if (changed && (i === 0 || i === last)) { if (i === 0) refreshWidgets(); }
}

// ---------------------------------------------------------------- launching
function launchApp(a, fromEl) {
  if (!a) return;
  if (a.internal) { openSettings(); return; }
  const r = fromEl ? (fromEl.querySelector('.ico') || fromEl).getBoundingClientRect() : { left: GEO.W / 2 - 30, top: GEO.H / 2 - 30, width: 60, height: 60 };
  const rec = LS.get('recents', []).filter(x => x !== a.id);
  rec.unshift(a.id);
  LS.set('recents', rec.slice(0, 16));
  S.launched = true;
  if (!N) { toast('Opening ' + a.label); return; }
  nat('launch', a.pkg, a.cls, r.left, r.top, r.width, r.height);
}
function playReturn() {
  home.classList.add('returning');
  wall.classList.add('zoom');
  void home.offsetWidth;
  requestAnimationFrame(() => {
    home.classList.remove('returning');
    wall.classList.remove('zoom');
  });
}

// ---------------------------------------------------------------- gestures on the home screen
const G = S.g;
function itemFromTarget(t) { const e = t && t.closest && t.closest('.it'); return e && e._it ? e : null; }
function clearPress() { $$('.pressed').forEach(e => e.classList.remove('pressed')); }

home.addEventListener('pointerdown', e => {
  if (G.id != null && G.id !== e.pointerId) return;
  if (S.layers.length) return;
  G.id = e.pointerId;
  G.x0 = G.x = e.clientX; G.y0 = G.y = e.clientY;
  G.t0 = performance.now();
  G.mode = null;
  G.samples = [[G.t0, G.x, G.y]];
  G.itEl = itemFromTarget(e.target);
  G.target = e.target;
  G.lp = false;
  G.onMinus = !!(e.target.closest && e.target.closest('.minus'));
  G.startX = S.trackX;
  try { home.setPointerCapture(e.pointerId); } catch (err) {}
  if (S.pageAnim) { S.pageAnim.stop = true; S.pageAnim = null; }
  const pressable = e.target.closest && (e.target.closest('.it .ico, .it .wdg, .sugg .app, .lib-box .ico, .lib-mini, .wdg, .tsearch, .lib-search, #pill'));
  G.pressable = pressable;
  if (pressable && !S.edit) pressable.classList.add('pressed');
  clearTimeout(G.lpT);
  const onHome = S.cur >= 1 && S.cur <= S.layout.pages.length;
  if (G.itEl && !S.edit && (onHome || G.itEl.parentNode === dockEl)) {
    G.lpT = setTimeout(() => { G.lp = true; clearPress(); openItemMenu(G.itEl); }, 480);
  } else if (!G.itEl && !S.edit && onHome && !G.pressable && e.clientY > GEO.sbH + 10) {
    G.lpT = setTimeout(() => { G.lp = true; enterEdit(); }, 650);
  }
});

home.addEventListener('pointermove', e => {
  if (e.pointerId !== G.id) return;
  G.x = e.clientX; G.y = e.clientY;
  const now = performance.now();
  G.samples.push([now, G.x, G.y]);
  while (G.samples.length > 2 && now - G.samples[0][0] > 90) G.samples.shift();
  const dx = G.x - G.x0, dy = G.y - G.y0;
  const dist = Math.hypot(dx, dy);
  if (!G.mode) {
    if (dist < 9) return;
    clearTimeout(G.lpT);
    clearPress();
    if (G.lp && G.itEl && S.menu) {
      closeLayer(S.menu, true);
      enterEdit();
      startDrag(G.itEl, e.clientX, e.clientY);
      G.mode = 'drag';
    } else if (G.lp) {
      G.mode = 'none';
    } else if (S.edit && G.itEl && !G.onMinus) {
      startDrag(G.itEl, e.clientX, e.clientY);
      G.mode = 'drag';
    } else if (G.y0 < GEO.sbH + 36 && dy > 0 && !S.edit) {
      G.mode = G.x0 > GEO.W * 0.55 ? 'cc' : 'nc';
      G.mode === 'cc' ? openCC(0) : openNC(0);
    } else if (Math.abs(dx) > Math.abs(dy) * 1.1) {
      G.mode = 'page';
      showDots(true);
    } else if (dy > 0 && S.cur >= 1 && S.cur <= S.layout.pages.length && !S.edit) {
      G.mode = 'spot';
      openSpot({ pull: true });
    } else {
      G.mode = 'none';
    }
  }
  if (G.mode === 'page') {
    const last = S.layout.pages.length + 1;
    let x = G.startX + dx;
    const min = -last * GEO.W, max = 0;
    if (x > max) x = max + (x - max) * 0.35;
    if (x < min) x = min + (x - min) * 0.35;
    setTrack(x, true);
    const ci = Math.round(-x / GEO.W);
    $$('#pill .dot').forEach((d, k) => d.classList.toggle('on', k === ci));
  } else if (G.mode === 'drag') {
    moveDrag(e.clientX, e.clientY);
  } else if (G.mode === 'spot') {
    pullSpot(clamp(dy / 140, 0, 1));
  } else if (G.mode === 'cc') {
    pullCC(clamp(dy / 220, 0, 1));
  } else if (G.mode === 'nc') {
    pullNC(dy);
  }
});

function endGesture(e, cancelled) {
  if (e.pointerId !== G.id) return;
  G.id = null;
  clearTimeout(G.lpT);
  const [vx, vy] = velocity(G.samples || []);
  const dx = G.x - G.x0, dy = G.y - G.y0;
  const mode = G.mode;
  G.mode = null;
  setTimeout(clearPress, 60);
  if (mode === 'page') {
    let target = S.cur;
    const pos = -S.trackX / GEO.W;
    if (Math.abs(vx) > 380) target = vx < 0 ? Math.ceil(pos - 0.02) : Math.floor(pos + 0.02);
    else target = Math.round(pos);
    if (Math.abs(target - S.cur) > 1) target = S.cur + Math.sign(target - S.cur);
    goPage(target, vx);
    return;
  }
  if (mode === 'drag') { endDrag(); return; }
  if (mode === 'spot') { releaseSpot(vy); return; }
  if (mode === 'cc') { releaseCC(dy, vy); return; }
  if (mode === 'nc') { releaseNC(dy, vy); return; }
  if (mode || cancelled || G.lp) return;
  handleTap(G.target);
}
home.addEventListener('pointerup', e => endGesture(e, false));
home.addEventListener('pointercancel', e => endGesture(e, true));

function handleTap(t) {
  if (!t || !t.closest) return;
  if (S.edit) {
    const m = t.closest('.minus');
    const itEl = itemFromTarget(t);
    if (m && itEl) { askRemove(itEl._it); return; }
    if (itEl && itEl._it.t === 'f') { openFolder(itEl); return; }
    const ea = t.closest('[data-act]');
    if (ea) { doAct(ea.dataset.act); return; }
    if (!itEl) exitEdit();
    return;
  }
  const act = t.closest('[data-act]');
  if (act) { doAct(act.dataset.act); return; }
  if (t.closest('#pill')) { openSpot({}); return; }
  const mc = t.closest('[data-mc]');
  if (mc) { nat('mediaCmd', mc.dataset.mc); haptic(); setTimeout(loadMedia, 350); return; }
  const mini = t.closest('.lib-mini');
  if (mini) { const g = S.libGroups[+mini.dataset.cat]; if (g) openList(g[0], g[1]); return; }
  const da = t.closest('[data-app]');
  if (da) { launchApp(S.byId[da.dataset.app], da); return; }
  const itEl = itemFromTarget(t);
  if (itEl) {
    const it = itEl._it;
    if (it.t === 'a') launchApp(S.byId[it.id], itEl);
    else if (it.t === 'f') openFolder(itEl);
    else if (it.t === 'w') widgetTap(it.k);
    return;
  }
  const w = t.closest('.wdg[data-wk]');
  if (w) { widgetTap(w.dataset.wk); return; }
}
function doAct(a) {
  if (a === 'spot') openSpot({});
  else if (a === 'libsearch') openSpot({ lib: true });
  else if (a === 'done') exitEdit();
  else if (a === 'editmenu') openEditMenu();
}

// ---------------------------------------------------------------- edit mode (jiggle)
function enterEdit() {
  if (S.edit) return;
  S.edit = true;
  haptic('medium');
  document.body.classList.add('edit');
  home.classList.add('edit');
  if (S.cur < 1) goPage(1);
  if (S.cur > S.layout.pages.length) goPage(S.layout.pages.length);
}
function exitEdit() {
  if (!S.edit) return;
  S.edit = false;
  home.classList.remove('edit');
  document.body.classList.remove('edit');
  normalize();
  saveLayout();
  render();
}
$('#editBar').innerHTML = `<button class="ebtn" data-act="editmenu">Edit</button><button class="ebtn" data-act="done">Done</button>`;
function openEditMenu() {
  menuSheet([
    { label: 'Add Widget', icon: 'plus', fn: openWidgetGallery },
    { label: 'Wallpaper & Settings', icon: 'gear', fn: () => openSettings() }
  ], { x: 16, y: GEO.sbH + 40, alignLeft: true });
}
function findLoc(it) {
  const L = S.layout;
  for (let p = 0; p < L.pages.length; p++) { const i = L.pages[p].indexOf(it); if (i >= 0) return { where: 'page', p, i }; }
  const d = L.dock.indexOf(it);
  if (d >= 0) return { where: 'dock', i: d };
  return null;
}
function removeAt(loc) {
  if (!loc) return;
  if (loc.where === 'page') S.layout.pages[loc.p].splice(loc.i, 1);
  else if (loc.where === 'dock') S.layout.dock.splice(loc.i, 1);
}
function askRemove(it) {
  if (it.t === 'w') {
    alertBox('Remove Widget?', 'Removing this widget will not delete any data.', [
      { label: 'Remove', red: true, fn: () => { removeAt(findLoc(it)); normalize(); saveLayout(); render(); } },
      { label: 'Cancel', bold: true }
    ]);
    return;
  }
  if (it.t === 'f') {
    alertBox(`Remove “${it.name}”?`, 'The apps inside will stay in your App Library.', [
      { label: 'Remove from Home Screen', red: true, fn: () => { removeAt(findLoc(it)); normalize(); saveLayout(); render(); } },
      { label: 'Cancel', bold: true }
    ]);
    return;
  }
  const a = S.byId[it.id];
  const btns = [];
  if (a && !a.internal) btns.push({ label: 'Delete App', red: true, fn: () => nat('uninstall', a.pkg) });
  btns.push({ label: 'Remove from Home Screen', fn: () => { removeAt(findLoc(it)); normalize(); saveLayout(); render(); toast('Still in your App Library'); } });
  btns.push({ label: 'Cancel', bold: true });
  alertBox(`Remove “${a ? a.label : 'App'}”?`, 'Removing from Home Screen will keep the app in your App Library.', btns);
}

// ---------------------------------------------------------------- drag & drop
function startDrag(itEl, x, y) {
  const it = itEl._it;
  const r = itEl.getBoundingClientRect();
  const loc = findLoc(it);
  if (!loc) return;
  S.drag = { it, item: it, el: itEl, offX: x - r.left, offY: y - r.top, merge: null, mergeT: null, edgeT: null, loc };
  itEl.classList.add('dragging', 'nt');
  home.appendChild(itEl);
  itEl.style.transform = `translate(${r.left}px,${r.top}px)`;
  haptic();
}
function cellAt(x, y) {
  const c = Math.floor((x - GEO.pad) / GEO.cw);
  const r = Math.floor((y - GEO.gridTop) / GEO.ch);
  return [clamp(c, 0, GEO.cols - 1), clamp(r, 0, GEO.rows - 1)];
}
function moveDrag(x, y) {
  const D = S.drag;
  if (!D) return;
  D.el.style.transform = `translate(${x - D.offX}px,${y - D.offY}px)`;
  const L = S.layout;
  const it = D.item;
  const overDock = y > GEO.dockTop - 8 && it.t !== 'w';
  // edge paging
  const edge = x < 18 ? -1 : x > GEO.W - 18 ? 1 : 0;
  if (edge && !D.edgeT) {
    D.edgeT = setTimeout(() => {
      D.edgeT = null;
      const target = S.cur + edge;
      if (target < 1) return;
      if (target > L.pages.length) L.pages.push([]);
      const cur = findLoc(it);
      removeAt(cur);
      L.pages[target - 1].push(it);
      render();
      goPage(target);
      haptic();
    }, 650);
  } else if (!edge && D.edgeT) { clearTimeout(D.edgeT); D.edgeT = null; }

  const cur = findLoc(it);
  if (overDock) {
    setMerge(null);
    const n = L.dock.length + (cur && cur.where === 'dock' ? 0 : 1);
    if (n > 4) return;
    const Wd = GEO.W - 24, slot = Wd / 4, start = 12 + (Wd - n * slot) / 2;
    const idx = clamp(Math.floor((x - start) / slot), 0, n - 1);
    if (cur && cur.where === 'dock' && cur.i === idx) return;
    removeAt(cur);
    L.dock.splice(idx, 0, it);
    render();
    return;
  }
  if (S.cur < 1 || S.cur > L.pages.length) return;
  const pIdx = S.cur - 1;
  const items = L.pages[pIdx];
  const others = items.filter(o => o !== it);
  const { out } = pack(others);
  const [c, r] = cellAt(x, y);
  const hit = out.find(o => c >= o.c && c < o.c + o.w && r >= o.r && r < o.r + o.h);
  // merge into folder?
  if (hit && it.t === 'a' && hit.it.t !== 'w') {
    const [hx, hy] = cellXY(hit.c, hit.r);
    const cx = hx + GEO.cw / 2, cy = hy + GEO.icon / 2;
    if (Math.abs(x - cx) < GEO.icon * 0.38 && Math.abs(y - cy) < GEO.icon * 0.42) {
      if (!D.merge || D.merge !== hit.it) {
        setMerge(null);
        D.mergeT = setTimeout(() => setMerge(hit.it), 260);
        D.mergeCand = hit.it;
      }
      return;
    }
  }
  setMerge(null);
  let idx = hit ? others.indexOf(hit.it) : others.length;
  if (hit && it.t === 'a' && hit.it.t !== 'w') {
    const [hx] = cellXY(hit.c, hit.r);
    if (x > hx + GEO.cw / 2) idx += 1;
  }
  if (cur && cur.where === 'page' && cur.p === pIdx) {
    const currentIdx = others.length ? items.indexOf(it) : 0;
    if (currentIdx === idx) return;
  }
  removeAt(cur);
  L.pages[pIdx] = L.pages[pIdx].filter(o => o !== it);
  L.pages[pIdx].splice(clamp(idx, 0, L.pages[pIdx].length), 0, it);
  render();
}
function setMerge(target) {
  const D = S.drag;
  if (!D) return;
  if (!target) { clearTimeout(D.mergeT); D.mergeT = null; D.mergeCand = null; }
  if (D.merge === target) return;
  if (D.merge) { const e = S.els.get(itemKey(D.merge)); if (e) e.classList.remove('merge'); }
  D.merge = target;
  if (target) { const e = S.els.get(itemKey(target)); if (e) e.classList.add('merge'); haptic(); }
}
function endDrag() {
  const D = S.drag;
  if (!D) return;
  clearTimeout(D.edgeT); clearTimeout(D.mergeT);
  const L = S.layout;
  const it = D.item;
  const dropRect = D.el.getBoundingClientRect();
  if (D.merge) {
    const tgt = D.merge;
    const tEl = S.els.get(itemKey(tgt));
    if (tEl) tEl.classList.remove('merge');
    removeAt(findLoc(it));
    if (tgt.t === 'f') {
      tgt.items.push(it.id);
    } else {
      const loc = findLoc(tgt);
      const a1 = S.byId[tgt.id], a2 = S.byId[it.id];
      const name = a1 && a2 && appCategory(a1) === appCategory(a2) ? appCategory(a1) : 'Folder';
      const f = { t: 'f', uid: uid(), name, items: [tgt.id, it.id] };
      if (loc.where === 'page') L.pages[loc.p][loc.i] = f; else L.dock[loc.i] = f;
    }
    D.el.remove();
    S.els.delete(itemKey(it));
    S.drag = null;
    haptic('medium');
    normalize(); saveLayout(); render();
    return;
  }
  S.drag = null;
  D.el.classList.remove('dragging');
  // fly from the drop point into its new slot
  const loc = findLoc(it);
  const parent = loc && loc.where === 'dock' ? dockEl : pageEls[(loc ? loc.p : 0) + 1];
  if (parent) {
    const pr = parent.getBoundingClientRect();
    parent.appendChild(D.el);
    D.el.classList.add('nt');
    D.el.style.transform = `translate(${dropRect.left - pr.left}px,${dropRect.top - pr.top}px)`;
    void D.el.offsetWidth;
  }
  normalize(); saveLayout(); render();
}

// ---------------------------------------------------------------- generic layers
function openLayer(node, opts = {}) {
  const layer = el('div', 'layer');
  if (!opts.noShade) layer.appendChild(el('div', 'shade'));
  layer.appendChild(node);
  $('#ov').appendChild(layer);
  S.layers.push(layer);
  layer._opts = opts;
  if (!opts.manual) requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('on')));
  return layer;
}
function closeLayer(layer, instant) {
  if (!layer || !layer.parentNode) return;
  S.layers = S.layers.filter(l => l !== layer);
  if (layer === S.menu) S.menu = null;
  if (layer._opts && layer._opts.onClose) layer._opts.onClose(layer);
  layer.classList.remove('on');
  if (instant) { layer.remove(); return; }
  layer.style.pointerEvents = 'none';
  setTimeout(() => layer.remove(), layer._opts && layer._opts.outMs || 380);
}
function closeTop() {
  const l = S.layers[S.layers.length - 1];
  if (!l) return false;
  if (l._opts && l._opts.close) l._opts.close(); else closeLayer(l);
  return true;
}
function closeAll() { while (S.layers.length) { const l = S.layers[S.layers.length - 1]; if (l._opts && l._opts.close) l._opts.close(true); else closeLayer(l, true); if (S.layers.includes(l)) closeLayer(l, true); } }
function alertBox(title, text, buttons) {
  const box = el('div', 'alert', `<h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}`);
  const layer = openLayer(box);
  layer.querySelector('.shade').style.background = 'rgba(0,0,0,.25)';
  buttons.forEach(b => {
    const btn = el('button', (b.red ? 'red ' : '') + (b.bold ? 'bold' : ''), esc(b.label));
    btn.onclick = () => { closeLayer(layer); if (b.fn) setTimeout(b.fn, 120); };
    box.appendChild(btn);
  });
  layer.querySelector('.shade').onclick = () => closeLayer(layer);
  haptic();
}
function menuSheet(items, pos) {
  const wrap = el('div', 'ctx-wrap');
  const menu = el('div', 'ctx-menu');
  menu.style.position = 'fixed';
  menu.style.left = (pos.alignLeft ? pos.x : Math.max(12, pos.x - 250)) + 'px';
  menu.style.top = pos.y + 'px';
  menu.style.setProperty('--ox', pos.alignLeft ? '0%' : '100%');
  menu.style.transform = 'scale(.3)';
  menu.style.opacity = '0';
  items.forEach(m => {
    const row = el('div', 'ctx-item' + (m.red ? ' red' : ''), `<span>${esc(m.label)}</span>${m.icon ? ic(m.icon, 20) : ''}`);
    row.onclick = () => { closeLayer(layer); if (m.fn) setTimeout(m.fn, 150); };
    menu.appendChild(row);
  });
  wrap.appendChild(menu);
  const layer = openLayer(wrap);
  layer.querySelector('.shade').style.background = 'rgba(0,0,0,.08)';
  layer.querySelector('.shade').onclick = () => closeLayer(layer);
  requestAnimationFrame(() => requestAnimationFrame(() => { menu.style.transform = 'scale(1)'; menu.style.opacity = '1'; }));
  return layer;
}

// ---------------------------------------------------------------- context menu (long press)
function openItemMenu(itEl) {
  const it = itEl._it;
  haptic('heavy');
  const icoEl = itEl.querySelector('.ico') || itEl.querySelector('.wdg');
  const r = icoEl.getBoundingClientRect();
  const wrap = el('div', 'ctx-wrap');
  wrap.style.inset = '0';
  wrap.style.position = 'fixed';
  const clone = icoEl.cloneNode(true);
  clone.classList.remove('pressed');
  clone.classList.add('ctx-icon');
  Object.assign(clone.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', position: 'fixed', margin: 0 });
  if (clone.classList.contains('wdg')) clone.style.setProperty('--ww', r.width + 'px'), clone.style.setProperty('--wh', r.height + 'px');
  const m = clone.querySelector('.minus'); if (m) m.remove();
  wrap.appendChild(clone);
  const menu = el('div', 'ctx-menu');
  const items = [];
  if (it.t === 'a') {
    const a = S.byId[it.id];
    if (a && !a.internal) items.push({ label: 'App Info', icon: 'info', fn: () => nat('appInfo', a.pkg) });
    items.push({ label: 'Edit Home Screen', icon: 'grid', fn: enterEdit });
    items.push({ label: 'Remove App', icon: 'minusC', red: true, fn: () => askRemove(it) });
  } else if (it.t === 'f') {
    items.push({ label: 'Rename', icon: 'pencil', fn: () => openFolder(S.els.get(itemKey(it)), true) });
    items.push({ label: 'Edit Home Screen', icon: 'grid', fn: enterEdit });
    items.push({ label: 'Remove Folder', icon: 'minusC', red: true, fn: () => askRemove(it) });
  } else {
    const sizes = (WIDGETS[it.k] || {}).sizes || [];
    if (sizes.length > 1) items.push({ label: it.s === 's' ? 'Make Bigger' : 'Make Smaller', icon: 'layers', fn: () => { it.s = it.s === 's' ? 'm' : 's'; normalize(); saveLayout(); render(); } });
    items.push({ label: 'Edit Home Screen', icon: 'grid', fn: enterEdit });
    items.push({ label: 'Remove Widget', icon: 'minusC', red: true, fn: () => askRemove(it) });
  }
  items.forEach(mi => {
    const row = el('div', 'ctx-item' + (mi.red ? ' red' : ''), `<span>${esc(mi.label)}</span>${ic(mi.icon, 20)}`);
    row.onclick = ev => { ev.stopPropagation(); closeLayer(layer); if (mi.fn) setTimeout(mi.fn, 160); };
    menu.appendChild(row);
  });
  const mh = items.length * 44;
  const below = r.bottom + 14 + mh < GEO.H - GEO.Bn - 10;
  const left = r.left + r.width / 2 < GEO.W / 2;
  Object.assign(menu.style, {
    position: 'fixed',
    top: (below ? r.bottom + 12 : r.top - 12 - mh) + 'px',
    left: (left ? Math.max(12, r.left) : Math.min(GEO.W - 262, r.right - 250)) + 'px'
  });
  menu.style.setProperty('--ox', left ? '10%' : '90%');
  menu.style.setProperty('--oy', below ? '0%' : '100%');
  menu.style.transform = 'scale(.25)';
  menu.style.opacity = '0';
  wrap.appendChild(menu);
  const layer = openLayer(wrap);
  S.menu = layer;
  itEl.style.opacity = '0';
  layer._opts.onClose = () => { itEl.style.opacity = ''; };
  layer.querySelector('.shade').onclick = () => closeLayer(layer);
  wrap.addEventListener('click', ev => { if (ev.target === wrap) closeLayer(layer); });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    menu.style.transform = 'scale(1)';
    menu.style.opacity = '1';
    clone.style.transform = 'scale(1.08)';
  }));
}

// ---------------------------------------------------------------- folders & app groups
function openFolder(itEl, rename) {
  if (!itEl || !itEl._it) return;
  const f = itEl._it;
  openGroup({ title: f.name, ids: f.items, from: (itEl.querySelector('.ico') || itEl).getBoundingClientRect(), folder: f, rename: !!rename });
}
function openList(title, apps) {
  openGroup({ title, ids: apps.map(a => a.id), from: { left: GEO.W / 2 - 30, top: GEO.H / 2 - 30, width: 60, height: 60 } });
}
function openGroup(o) {
  const node = el('div');
  node.style.cssText = 'position:absolute;inset:0';
  const title = el('input', 'folder-title');
  title.value = o.title;
  title.readOnly = !(o.folder && (S.edit || o.rename));
  title.spellcheck = false;
  const card = el('div', 'folder-card');
  const grid = el('div', 'folder-grid');
  const fill = () => {
    grid.innerHTML = o.ids.map(id => {
      const a = S.byId[id];
      if (!a) return '';
      const b = S.badges[a.pkg] || 0;
      return `<div class="app" data-fapp="${esc(id)}"><div class="ico">${o.folder && S.edit ? '<div class="minus" style="display:flex"></div>' : ''}${b && !S.edit ? `<div class="badge">${b}</div>` : ''}${iconInner(a)}</div><div class="lbl">${esc(a.label)}</div></div>`;
    }).join('');
  };
  fill();
  card.appendChild(grid);
  node.appendChild(card);
  node.appendChild(title);
  if (S.edit) node.classList.add('edit');
  let closing = false;
  const layer = openLayer(node, { manual: true, close: instant => close(instant), outMs: 420 });
  // geometry: grow out of the icon
  card.style.transition = 'none';
  card.style.transform = 'translate(-50%,-50%)';
  const cr = card.getBoundingClientRect();
  const fr = o.from;
  const dx = (fr.left + fr.width / 2) - (cr.left + cr.width / 2);
  const dy = (fr.top + fr.height / 2) - (cr.top + cr.height / 2);
  const sc = fr.width / cr.width;
  const startT = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${sc})`;
  card.style.transform = startT;
  card.style.opacity = '0.4';
  title.style.top = (cr.top - 62) + 'px';
  title.style.opacity = '0';
  void card.offsetWidth;
  card.style.transition = '';
  requestAnimationFrame(() => {
    layer.classList.add('on');
    card.style.transform = 'translate(-50%,-50%)';
    card.style.opacity = '1';
    title.style.opacity = '1';
    if (o.rename) { title.focus(); title.select(); nat('showKeyboard'); title.classList.add('editing'); }
  });
  function commitName() {
    if (o.folder && title.value.trim()) { o.folder.name = title.value.trim().slice(0, 30); saveLayout(); render(); }
  }
  function close(instant) {
    if (closing) return;
    closing = true;
    commitName();
    title.blur();
    nat('hideKeyboard');
    card.style.transform = startT;
    card.style.opacity = '0';
    title.style.opacity = '0';
    closeLayer(layer, instant);
  }
  title.addEventListener('focus', () => { if (!title.readOnly) title.classList.add('editing'); });
  title.addEventListener('blur', () => { title.classList.remove('editing'); commitName(); });
  title.addEventListener('keydown', e => { if (e.key === 'Enter') { title.blur(); nat('hideKeyboard'); } });
  title.addEventListener('click', () => { if (o.folder && S.edit) { title.readOnly = false; title.focus(); nat('showKeyboard'); } });
  layer.querySelector('.shade').addEventListener('click', () => close());
  node.addEventListener('click', e => {
    if (e.target === node) { close(); return; }
    const m = e.target.closest('.minus');
    const appEl = e.target.closest('[data-fapp]');
    if (!appEl) return;
    const id = appEl.dataset.fapp;
    if (m && o.folder) {
      o.folder.items = o.folder.items.filter(x => x !== id);
      o.ids = o.folder.items;
      const p = clamp(S.cur - 1, 0, S.layout.pages.length - 1);
      S.layout.pages[p].push({ t: 'a', id });
      normalize(); saveLayout(); render();
      if (!o.folder.items.length || o.folder.items.length === 1) close(); else fill();
      return;
    }
    if (!S.edit) { launchApp(S.byId[id], appEl); setTimeout(() => close(true), 250); }
  });
  // press feedback
  node.addEventListener('pointerdown', e => { const a = e.target.closest('[data-fapp] .ico'); if (a && !S.edit) a.classList.add('pressed'); });
  node.addEventListener('pointerup', () => setTimeout(clearPress, 80));
  node.addEventListener('pointercancel', clearPress);
}

// ---------------------------------------------------------------- spotlight search
const SYS_SHORTCUTS = [
  { k: ['wifi', 'wi-fi', 'internet', 'network'], label: 'Wi-Fi', sub: 'Settings', icon: 'wifi', color: '#0a84ff', fn: () => nat('panel', 'wifi') },
  { k: ['bluetooth', 'headphones', 'earbuds'], label: 'Bluetooth', sub: 'Settings', icon: 'bt', color: '#0a84ff', fn: () => nat('panel', 'bt') },
  { k: ['battery', 'charge', 'power'], label: 'Battery', sub: 'Settings', icon: 'battery', color: '#30d158', fn: () => nat('panel', 'battery') },
  { k: ['display', 'brightness', 'screen'], label: 'Display & Brightness', sub: 'Settings', icon: 'sun', color: '#0a84ff', fn: () => nat('panel', 'display') },
  { k: ['sound', 'volume', 'ringtone', 'vibrate'], label: 'Sounds', sub: 'Settings', icon: 'speaker', color: '#ff375f', fn: () => nat('panel', 'sound') },
  { k: ['airplane', 'flight'], label: 'Airplane Mode', sub: 'Settings', icon: 'plane', color: '#ff9f0a', fn: () => nat('panel', 'airplane') },
  { k: ['location', 'gps'], label: 'Location', sub: 'Settings', icon: 'loc', color: '#0a84ff', fn: () => nat('panel', 'location') },
  { k: ['settings', 'android'], label: 'Phone Settings', sub: 'Settings', icon: 'gear', color: '#8e8e93', fn: () => nat('panel', 'settings') },
  { k: ['wallpaper', 'lumen', 'home screen', 'theme', 'dark mode', 'lock screen'], label: 'Lumen Settings', sub: 'Wallpaper, look and permissions', icon: 'gear', color: '#636366', fn: () => openSettings() },
  { k: ['flashlight', 'torch', 'light'], label: 'Flashlight', sub: 'Turn on or off', icon: 'torch', color: '#8e8e93', fn: () => { nat('setTorch', !S.status.torch); setTimeout(loadStatus, 200); } }
];
function calcEval(q) {
  const s = q.replace(/×|x/gi, '*').replace(/÷/g, '/').replace(/\^/g, '**').replace(/,/g, '');
  if (!/^[\d\s+\-*/().%]+$/.test(s) || !/\d/.test(s) || !/[+\-*/%]/.test(s.replace(/^\s*-/, ''))) return null;
  try {
    const v = Function('"use strict";return (' + s.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)') + ')')();
    if (typeof v !== 'number' || !isFinite(v)) return null;
    return Math.round(v * 1e10) / 1e10;
  } catch (e) { return null; }
}
function matchApps(q) {
  q = q.toLowerCase().trim();
  if (!q) return [];
  const all = S.apps.concat([SETTINGS_APP]);
  const scored = [];
  for (const a of all) {
    const l = a.label.toLowerCase();
    let s = -1;
    if (l === q) s = 100;
    else if (l.startsWith(q)) s = 80;
    else if (l.split(/\s+/).some(w => w.startsWith(q))) s = 60;
    else if (l.includes(q)) s = 40;
    else if (a.pkg.toLowerCase().includes(q.replace(/\s/g, ''))) s = 15;
    if (s >= 0) scored.push([s + (recents().indexOf(a) >= 0 ? 5 : 0), a]);
  }
  return scored.sort((x, y) => y[0] - x[0]).map(x => x[1]);
}
function openSpot(o) {
  if (S.spot) return;
  const node = el('div', 'spot', `<div class="spot-top"><div class="spot-field">${ic('search', 18)}<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${o.lib ? 'App Library' : 'Search'}" enterkeyhint="go"></div><button class="spot-cancel">Cancel</button></div><div class="spot-res"></div>`);
  const layer = openLayer(node, { manual: true, close: instant => closeSpot(instant) });
  const sp = S.spot = { layer, node, o, p: 0, input: node.querySelector('input'), top: node.querySelector('.spot-top'), res: node.querySelector('.spot-res'), shade: layer.querySelector('.shade') };
  sp.input.addEventListener('input', () => renderSpot());
  sp.input.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const first = sp.res.querySelector('[data-sact],[data-app]');
      if (first) first.click();
    }
  });
  node.querySelector('.spot-cancel').onclick = () => closeSpot();
  sp.shade.onclick = () => closeSpot();
  sp.res.addEventListener('click', e => {
    const a = e.target.closest('[data-app]');
    if (a) { launchApp(S.byId[a.dataset.app], a); setTimeout(() => closeSpot(true), 300); return; }
    const s = e.target.closest('[data-sact]');
    if (s) {
      const v = s.dataset.sact;
      const q = sp.input.value.trim();
      if (v === 'web') nat('openUrl', 'https://www.google.com/search?q=' + encodeURIComponent(q));
      else if (v.startsWith('sys:')) SYS_SHORTCUTS[+v.slice(4)].fn();
      else if (v === 'calc') { navigator.clipboard && navigator.clipboard.writeText(s.dataset.val).catch(() => {}); toast('Copied ' + s.dataset.val); return; }
      closeSpot(true);
    }
  });
  sp.res.addEventListener('scroll', () => { nat('hideKeyboard'); sp.input.blur(); }, { passive: true });
  renderSpot();
  if (o.pull) pullSpot(0); else finishSpot();
}
function pullSpot(p) {
  const sp = S.spot; if (!sp) return;
  sp.p = p;
  sp.shade.style.transition = 'none';
  sp.shade.style.opacity = p;
  sp.top.style.transition = 'none';
  sp.top.style.transform = `translateY(${(1 - p) * -40}px)`;
  sp.top.style.opacity = p;
  sp.res.style.transition = 'none';
  sp.res.style.opacity = p;
  home.style.transition = 'none';
  home.style.transform = `translateY(${p * 30}px)`;
}
function releaseSpot(vy) {
  const sp = S.spot; if (!sp) return;
  if (sp.p > 0.3 || vy > 450) finishSpot(); else closeSpot();
}
function finishSpot() {
  const sp = S.spot; if (!sp) return;
  for (const e of [sp.shade, sp.top, sp.res]) { e.style.transition = ''; }
  home.style.transition = '';
  requestAnimationFrame(() => {
    sp.layer.classList.add('on');
    sp.shade.style.opacity = '';
    sp.top.style.transform = 'none';
    sp.top.style.opacity = '1';
    sp.res.style.opacity = '1';
    home.style.transform = '';
    home.classList.add('sunk');
  });
  sp.input.focus();
  nat('showKeyboard');
  haptic();
}
function closeSpot(instant) {
  const sp = S.spot; if (!sp) return;
  S.spot = null;
  sp.input.blur();
  nat('hideKeyboard');
  home.classList.remove('sunk');
  home.style.transition = '';
  home.style.transform = '';
  for (const e of [sp.shade, sp.top, sp.res]) e.style.transition = '';
  sp.shade.style.opacity = '0';
  sp.top.style.transform = 'translateY(-40px)';
  sp.top.style.opacity = '0';
  sp.res.style.opacity = '0';
  closeLayer(sp.layer, instant);
}
function spotAppGrid(apps) {
  return `<div class="spot-apps">${apps.map(a => `<div class="app" data-app="${esc(a.id)}"><div class="ico">${iconInner(a)}</div><div class="lbl">${esc(a.label)}</div></div>`).join('')}</div>`;
}
function renderSpot() {
  const sp = S.spot; if (!sp) return;
  const q = sp.input.value.trim();
  let h = '';
  if (sp.o.lib) {
    const all = (q ? matchApps(q) : S.apps.concat([SETTINGS_APP]).slice().sort((a, b) => a.label.localeCompare(b.label)));
    let letter = '';
    h += '<div class="spot-card alist" style="margin-top:8px">';
    for (const a of all) {
      const L = /[a-z]/i.test(a.label[0]) ? a.label[0].toUpperCase() : '#';
      if (!q && L !== letter) { letter = L; h += `<div class="alpha-h">${L}</div>`; }
      h += `<div class="spot-row" data-app="${esc(a.id)}"><div class="ico">${iconInner(a)}</div><div class="sr-t">${esc(a.label)}</div></div>`;
    }
    h += '</div>';
    sp.res.innerHTML = h;
    return;
  }
  if (!q) {
    h += `<div class="spot-h"><span>Suggestions</span></div><div class="spot-card">${spotAppGrid(suggestions(8).slice(0, 8))}</div>`;
    sp.res.innerHTML = h;
    return;
  }
  const apps = matchApps(q);
  const calc = calcEval(q);
  if (calc != null) h += `<div class="spot-h"><span>Calculator</span></div><div class="spot-card"><div class="spot-calc" data-sact="calc" data-val="${calc}">= ${calc.toLocaleString(undefined, { maximumFractionDigits: 10 })}</div></div>`;
  if (apps.length) {
    const top = apps[0];
    h += `<div class="spot-h"><span>Top Hit</span></div><div class="spot-card"><div class="spot-row tophit" data-app="${esc(top.id)}"><div class="ico">${iconInner(top)}</div><div><div class="sr-t">${esc(top.label)}</div><div class="sr-s">App</div></div></div></div>`;
    if (apps.length > 1) h += `<div class="spot-h"><span>Apps</span></div><div class="spot-card">${spotAppGrid(apps.slice(1, 9))}</div>`;
  }
  const ql = q.toLowerCase();
  const sys = SYS_SHORTCUTS.map((s, i) => [s, i]).filter(([s]) => s.k.some(k => k.startsWith(ql) || ql.startsWith(k)));
  if (sys.length) h += `<div class="spot-h"><span>Settings</span></div><div class="spot-card">${sys.map(([s, i]) => `<div class="spot-row" data-sact="sys:${i}"><div class="sr-i" style="background:${s.color}">${ic(s.icon, 22)}</div><div><div class="sr-t">${esc(s.label)}</div><div class="sr-s">${esc(s.sub)}</div></div></div>`).join('')}</div>`;
  h += `<div class="spot-h"><span>Search the Web</span></div><div class="spot-card"><div class="spot-row" data-sact="web"><div class="sr-i" style="background:#8e8e93">${ic('globe', 22)}</div><div class="sr-t">${esc(q)}</div></div></div>`;
  sp.res.innerHTML = h;
}

// ---------------------------------------------------------------- control center
function ccHTML() {
  const s = S.status, m = S.media;
  const art = m && m.art ? `style="background-image:url('/media/art?${encodeURIComponent(m.title || '')}')"` : '';
  return `<div class="cc-status"><div>${esc(s.carrier || '')}</div><div class="sb-r">${statusRightHTML()}</div></div>
  <div class="cc-in"><div class="cc-grid">
    <div class="ccm big"><div class="conn">
      <div class="cbtn o ${s.airplane ? 'on' : ''}" data-cc="airplane">${ic('plane', 26)}</div>
      <div class="cbtn g ${s.onCell ? 'on' : ''}" data-cc="cell">${ic('antenna', 26)}</div>
      <div class="cbtn ${s.wifi ? 'on' : ''}" data-cc="wifi">${ic('wifi', 24)}</div>
      <div class="cbtn ${s.bt ? 'on' : ''}" data-cc="bt">${ic('bt', 26)}</div>
    </div></div>
    <div class="ccm big ccmedia" data-cc="mediaopen">
      <div style="display:flex;gap:10px;align-items:center;min-width:0"><div class="art" ${art}></div><div style="min-width:0;flex:1"><div class="t">${esc(m ? m.title || 'Unknown' : 'Not Playing')}</div><div class="a">${esc(m ? m.artist : '')}</div></div></div>
      <div class="ctl"><button data-cc="prev">${ic('prev', 24)}</button><button data-cc="toggle">${ic(m && m.playing ? 'pause' : 'play', 30)}</button><button data-cc="next">${ic('next', 24)}</button></div>
    </div>
    <div class="ccm rot ${s.rotationLocked ? 'on-w' : ''}" data-cc="rot">${ic('rot', 30)}</div>
    <div class="ccm moon ${s.dnd ? 'on-w' : ''}" data-cc="dnd">${ic('moon', 28)}</div>
    <div class="ccm h2" style="grid-column:3;grid-row:3 / span 2"><div class="slider ${(s.brightness != null ? s.brightness : .5) > .18 ? 'lit' : ''}" data-sl="bright"><div class="fill" style="height:${Math.round((s.brightness != null ? s.brightness : .5) * 100)}%"></div><div class="sicon">${ic('sun', 26)}</div></div></div>
    <div class="ccm h2" style="grid-column:4;grid-row:3 / span 2"><div class="slider ${(s.volume != null ? s.volume : .5) > .18 ? 'lit' : ''}" data-sl="vol"><div class="fill" style="height:${Math.round((s.volume != null ? s.volume : .5) * 100)}%"></div><div class="sicon">${ic('speaker', 26)}</div></div></div>
    <div class="ccm w2 ccwide" style="grid-column:1 / span 2;grid-row:4" data-cc="lumen"><div class="ci">${ic('gear', 20)}</div><span>Lumen Settings</span></div>
    <div class="ccm torch ${s.torch ? 'on-w' : ''}" data-cc="torch">${ic('torch', 28)}</div>
    <div class="ccm" data-cc="timer">${ic('timer', 28)}</div>
    <div class="ccm" data-cc="calc">${ic('calc', 28)}</div>
    <div class="ccm" data-cc="camera">${ic('camera', 28)}</div>
  </div><div class="cc-hint">Swipe up to close</div></div>`;
}
function openCC(p0) {
  if (S.cc) return;
  loadStatus();
  const node = el('div', 'cc', ccHTML());
  const layer = openLayer(node, { manual: true, close: instant => closeCC(instant) });
  S.cc = { layer, node, p: 0, shade: layer.querySelector('.shade') };
  wireCC(node);
  pullCC(p0 || 0);
  if (p0 == null) finishCC();
}
function ccRefresh() {
  if (!S.cc) return;
  loadStatus();
  const node = S.cc.node;
  if (node.querySelector('.slider.active')) return;
  const inn = node.querySelector('.cc-in');
  const keep = inn.getAttribute('style');
  node.innerHTML = ccHTML();
  node.querySelector('.cc-in').setAttribute('style', keep || '');
}
function pullCC(p) {
  const c = S.cc; if (!c) return;
  c.p = p;
  const inn = c.node.querySelector('.cc-in');
  c.shade.style.transition = 'none';
  c.shade.style.opacity = p;
  inn.style.transition = 'none';
  inn.style.transform = `translateY(${(1 - p) * -60}px) scale(${0.85 + 0.15 * p})`;
  inn.style.opacity = p;
  c.node.querySelector('.cc-status').style.opacity = p;
  $('#status').style.opacity = 1 - p;
}
function releaseCC(dy, vy) { const c = S.cc; if (!c) return; if (c.p > 0.28 || vy > 500) finishCC(); else closeCC(); }
function finishCC() {
  const c = S.cc; if (!c) return;
  const inn = c.node.querySelector('.cc-in');
  c.shade.style.transition = ''; inn.style.transition = '';
  requestAnimationFrame(() => {
    c.layer.classList.add('on');
    c.shade.style.opacity = '';
    inn.style.transform = 'none';
    inn.style.opacity = '1';
    c.node.querySelector('.cc-status').style.opacity = '1';
  });
  $('#status').style.opacity = '0';
  haptic();
  clearInterval(S.ccT);
  S.ccT = setInterval(ccRefresh, 2000);
}
function closeCC(instant) {
  const c = S.cc; if (!c) return;
  S.cc = null;
  clearInterval(S.ccT);
  const inn = c.node.querySelector('.cc-in');
  c.shade.style.transition = ''; inn.style.transition = '';
  c.shade.style.opacity = '0';
  inn.style.transform = 'translateY(-60px) scale(.85)';
  inn.style.opacity = '0';
  $('#status').style.opacity = '';
  closeLayer(c.layer, instant);
}
function wireCC(node) {
  let sy = null, st = 0, moved = false, slider = null, sv = 0, sh = 1, lastSend = 0;
  node.addEventListener('pointerdown', e => {
    sy = e.clientY; st = performance.now(); moved = false;
    const mod = e.target.closest('.ccm, .cbtn');
    if (mod) mod.classList.add('press');
    const sl = e.target.closest('.slider');
    if (sl) {
      if (sl.dataset.sl === 'bright' && S.status.canWrite === false) {
        toast('Allow Lumen to change settings, then come back');
        nat('panel', 'write');
        return;
      }
      slider = sl; sl.classList.add('active');
      sh = sl.getBoundingClientRect().height;
      sv = parseFloat(sl.querySelector('.fill').style.height) / 100 || 0;
      sl.setPointerCapture(e.pointerId);
    }
  });
  node.addEventListener('pointermove', e => {
    if (sy == null) return;
    const dy = e.clientY - sy;
    if (Math.abs(dy) > 8) { moved = true; $$('.press', node).forEach(x => x.classList.remove('press')); }
    if (slider) {
      const v = clamp(sv - dy / sh, 0, 1);
      slider.querySelector('.fill').style.height = (v * 100) + '%';
      slider.classList.toggle('lit', v > 0.18);
      const now = performance.now();
      if (now - lastSend > 45) {
        lastSend = now;
        if (slider.dataset.sl === 'vol') nat('setVolume', v); else nat('setBrightness', v);
      }
      if ((v === 0 || v === 1) && !slider._edge) { slider._edge = true; haptic(); }
      if (v > 0 && v < 1) slider._edge = false;
      slider._v = v;
      return;
    }
    const inn = node.querySelector('.cc-in');
    if (dy < 0) { inn.style.transition = 'none'; inn.style.transform = `translateY(${dy * 0.5}px) scale(${1 + dy / 2000})`; }
  });
  const up = e => {
    if (sy == null) return;
    const dy = e.clientY - sy;
    sy = null;
    $$('.press', node).forEach(x => x.classList.remove('press'));
    if (slider) {
      if (slider._v != null) { if (slider.dataset.sl === 'vol') nat('setVolume', slider._v); else nat('setBrightness', slider._v); }
      slider.classList.remove('active');
      slider = null;
      return;
    }
    const inn = node.querySelector('.cc-in');
    inn.style.transition = '';
    if (dy < -60) { closeCC(); return; }
    inn.style.transform = 'none';
    if (moved) return;
    const b = e.target.closest('[data-cc]');
    if (!b) { if (!e.target.closest('.ccm')) closeCC(); return; }
    ccAction(b.dataset.cc);
  };
  node.addEventListener('pointerup', up);
  node.addEventListener('pointercancel', up);
}
function ccAction(a) {
  haptic();
  const after = () => setTimeout(ccRefresh, 250);
  switch (a) {
    case 'airplane': nat('panel', 'airplane'); break;
    case 'cell': nat('panel', 'internet'); break;
    case 'wifi': nat('panel', 'wifi'); break;
    case 'bt': nat('panel', 'bt'); break;
    case 'prev': case 'next': case 'toggle': nat('mediaCmd', a); setTimeout(() => { loadMedia(); ccRefresh(); }, 400); return;
    case 'mediaopen': if (!S.status.notifAccess) { toast('Allow notification access to control music'); nat('panel', 'notifAccess'); } else if (S.media && S.byPkg[S.media.pkg]) { launchApp(S.byPkg[S.media.pkg]); closeCC(true); } return;
    case 'rot': if (nat('toggleRotation') === 'perm') toast('Allow Lumen to change settings, then try again'); after(); return;
    case 'dnd': if (nat('toggleDnd') === 'perm') toast('Allow Do Not Disturb access, then try again'); after(); return;
    case 'torch': nat('setTorch', !S.status.torch); after(); return;
    case 'timer': nat('special', 'timer'); closeCC(true); return;
    case 'calc': nat('special', 'calculator'); closeCC(true); return;
    case 'camera': nat('special', 'camera'); closeCC(true); return;
    case 'lumen': closeCC(); setTimeout(() => openSettings(), 200); return;
  }
  if (!N) toast('Opens your phone setting');
}

// ---------------------------------------------------------------- notifications & lock screen look
function loadNotifs() {
  const n = natJ('notifications');
  S.notifs = Array.isArray(n) ? n : (N ? [] : S.notifs);
  const b = {};
  for (const x of S.notifs) if (!x.ongoing && !x.media) b[x.pkg] = (b[x.pkg] || 0) + 1;
  S.badges = b;
  if (S.mode === 'home' && S.layout) { if (!S.drag) render(); }
  refreshLists();
}
function loadMedia() {
  S.media = natJ('media');
  refreshWidgets();
  if (S.cc) ccRefresh();
  refreshLists();
}
function notifCard(n, lockMode) {
  const a = S.byPkg[n.pkg] || { label: n.app, pkg: n.pkg };
  const hide = lockMode && !S.settings.lockPreviews;
  return `<div class="ncard" data-key="${esc(n.key)}" data-clear="${n.clearable ? 1 : 0}"><div class="ico">${iconInner(a)}</div><div class="nb"><div class="nh"><span>${esc(n.app)}</span><span>${ago(n.time)}</span></div>${hide ? '<div class="nx">Notification</div>' : `<div class="nt">${esc(n.title)}</div><div class="nx">${esc(n.text)}</div>`}</div></div>`;
}
function mediaLockHTML() {
  const m = S.media;
  if (!m || !m.title) return '';
  const art = m.art ? `style="background-image:url('/media/art?${encodeURIComponent(m.title)}')"` : '';
  return `<div class="media-lk"><div class="ml-top"><div class="art" ${art}></div><div style="min-width:0"><div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.title)}</div><div style="opacity:.7;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.artist)}</div></div></div><div class="ctl"><button data-mc="prev">${ic('prev', 26)}</button><button data-mc="toggle">${ic(m.playing ? 'pause' : 'play', 32)}</button><button data-mc="next">${ic('next', 26)}</button></div></div>`;
}
function complicationsHTML() {
  const out = [];
  const p = S.status.battery != null ? S.status.battery : 100;
  out.push(`<div class="lk-c">${ringSVG(p, 30, 3.5, '#fff')}<small style="margin-top:2px">${p}%</small></div>`);
  if (S.weather) out.push(`<div class="lk-c">${wIcon(S.weather.code, S.weather.day, 22)}<span>${S.weather.temp}°</span></div>`);
  const ev = Array.isArray(S.events) ? S.events.find(e => !e.allDay && e.begin > Date.now() - 3600e3) : null;
  if (ev) out.push(`<div class="lk-c wide"><small>${esc(evTime(ev))}</small><span style="font-size:13px;max-width:130px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(ev.title)}</span></div>`);
  return out.join('');
}
function listHTML(lockMode) {
  const list = S.notifs.filter(n => !n.media && !n.ongoing);
  if (!N || S.status.notifAccess !== false) {
    if (!list.length) return mediaLockHTML() + (lockMode ? '' : '<div class="nc-empty">No Older Notifications</div>');
    return mediaLockHTML() + (lockMode ? '' : `<div class="nc-hd"><span>Notifications</span><div class="nc-x" data-clearall="1">${ic('x', 16)}</div></div>`) + list.map(n => notifCard(n, lockMode)).join('');
  }
  return `<div class="ncard" data-perm="1"><div class="nb"><div class="nt">Show your notifications here</div><div class="nx">Tap to let Lumen read notifications. This also turns on app badges and music controls.</div></div></div>`;
}
function lockScreenHTML(lockMode) {
  const d = new Date();
  return `<div class="nc-in">
    <div class="lk-top">${lockMode ? `<div class="lk-lock">${ic('lock', 18)}</div>` : ''}
      <div class="lk-date">${esc(fmtDateLong(d))}</div>
      <div class="lk-time">${fmtTime(d)}</div>
      <div class="lk-wid">${complicationsHTML()}</div>
    </div>
    <div class="nlist">${listHTML(lockMode)}</div>
    ${lockMode ? `<div class="lk-bot"><div class="lk-btn ${S.status.torch ? 'on' : ''}" data-lk="torch">${ic('torch', 24)}</div><div class="lk-btn" data-lk="camera">${ic('camera', 24)}</div></div><div class="lk-hint">Swipe up to open<div class="homebar"></div></div>` : `<div class="lk-hint">Swipe up to close<div class="homebar"></div></div>`}
  </div>`;
}
function refreshLists() {
  if (S.nc) { const l = S.nc.node.querySelector('.nlist'); if (l) l.innerHTML = listHTML(false); }
  if (S.mode === 'lock') {
    const l = $('#lock .nlist'); if (l) l.innerHTML = listHTML(true);
    const w = $('#lock .lk-wid'); if (w) w.innerHTML = complicationsHTML();
  }
}
function tickLockClock() {
  $$('.lk-time').forEach(e => e.textContent = fmtTime(new Date()));
  $$('.lk-date').forEach(e => e.textContent = fmtDateLong(new Date()));
}

// a vertical swipe container with swipe-to-clear cards
function wireSheetGestures(root, opts) {
  let g = null;
  root.addEventListener('pointerdown', e => {
    const card = e.target.closest('.ncard');
    const inList = e.target.closest('.nlist');
    g = { x0: e.clientX, y0: e.clientY, card, inList, mode: null, samples: [[performance.now(), e.clientX, e.clientY]], lpT: null, t: e.target };
    const lk = e.target.closest('.lk-btn');
    if (lk) {
      g.lk = lk;
      g.lpT = setTimeout(() => { lk.classList.add('press'); haptic('heavy'); g.lkFired = true; opts.lockButton && opts.lockButton(lk.dataset.lk, lk); setTimeout(() => lk.classList.remove('press'), 260); }, 380);
    }
  });
  root.addEventListener('pointermove', e => {
    if (!g) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    g.samples.push([performance.now(), e.clientX, e.clientY]);
    if (g.samples.length > 6) g.samples.shift();
    if (!g.mode) {
      if (Math.hypot(dx, dy) < 9) return;
      clearTimeout(g.lpT);
      if (g.card && Math.abs(dx) > Math.abs(dy) && g.card.dataset.clear === '1') g.mode = 'card';
      else if (!g.inList || (dy < 0 && g.inList.scrollHeight <= g.inList.clientHeight + 2)) g.mode = 'vert';
      else g.mode = 'none';
    }
    if (g.mode === 'card') { g.card.style.transition = 'none'; g.card.style.transform = `translateX(${Math.min(0, dx)}px)`; }
    else if (g.mode === 'vert') opts.onMove && opts.onMove(dy);
  });
  const up = e => {
    if (!g) return;
    clearTimeout(g.lpT);
    const [vx, vy] = velocity(g.samples);
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    const mode = g.mode, gg = g;
    g = null;
    if (mode === 'card') {
      gg.card.style.transition = '';
      if (dx < -110 || vx < -700) {
        gg.card.classList.add('gone');
        haptic();
        nat('dismissNotif', gg.card.dataset.key);
        setTimeout(() => gg.card.remove(), 400);
      } else gg.card.style.transform = '';
      return;
    }
    if (mode === 'vert') { opts.onEnd && opts.onEnd(dy, vy); return; }
    if (mode || gg.lkFired) return;
    if (e.type === 'pointercancel') return;
    const t = gg.t;
    if (t.closest('[data-clearall]')) { nat('dismissAll'); haptic(); $$('.ncard', root).forEach(c => c.classList.add('gone')); setTimeout(loadNotifs, 450); return; }
    if (t.closest('[data-perm]')) { nat('panel', 'notifAccess'); return; }
    const mc = t.closest('[data-mc]');
    if (mc) { nat('mediaCmd', mc.dataset.mc); haptic(); setTimeout(loadMedia, 400); return; }
    const card = t.closest('.ncard[data-key]');
    if (card) { opts.openNotif && opts.openNotif(card.dataset.key); return; }
    if (gg.lk) { toast('Press and hold'); return; }
    opts.onTap && opts.onTap(t);
  };
  root.addEventListener('pointerup', up);
  root.addEventListener('pointercancel', up);
}

function openNC(dy0) {
  if (S.nc) return;
  loadNotifs();
  const node = el('div', 'nc', `<div class="nc-bg"></div>${lockScreenHTML(false)}`);
  const bg = node.querySelector('.nc-bg');
  bg.className = 'nc-bg ' + wall.className;
  bg.style.backgroundImage = wall.style.backgroundImage;
  bg.style.backgroundSize = 'cover';
  bg.style.backgroundPosition = 'center';
  bg.style.filter = 'blur(24px) brightness(.8) saturate(1.3)';
  bg.style.transform = 'scale(1.15)';
  const layer = openLayer(node, { manual: true, noShade: true, close: instant => closeNC(instant) });
  S.nc = { layer, node, inn: node.querySelector('.nc-in'), bg };
  wireSheetGestures(node, {
    onMove: dy => { if (dy < 0) { S.nc.inn.style.transition = 'none'; S.nc.inn.style.transform = `translateY(${dy}px)`; } },
    onEnd: (dy, vy) => { if (dy < -GEO.H * 0.18 || vy < -600) closeNC(); else { S.nc.inn.style.transition = ''; S.nc.inn.style.transform = 'none'; } },
    openNotif: key => { nat('openNotif', key); closeNC(true); }
  });
  layer.classList.add('on');
  if (dy0 != null) pullNC(dy0); else finishNC();
}
function pullNC(dy) {
  const n = S.nc; if (!n) return;
  const H = GEO.H;
  n.inn.style.transition = 'none';
  n.inn.style.transform = `translateY(${Math.min(0, -H + dy * 1.15)}px)`;
  n.bg.style.transition = 'none';
  n.bg.style.opacity = clamp(dy / (H * 0.5), 0, 1);
  $('#status').style.opacity = 1 - clamp(dy / 120, 0, 1);
}
function releaseNC(dy, vy) { if (!S.nc) return; if (dy > GEO.H * 0.2 || vy > 600) finishNC(); else closeNC(); }
function finishNC() {
  const n = S.nc; if (!n) return;
  n.inn.style.transition = ''; n.bg.style.transition = 'opacity .35s';
  requestAnimationFrame(() => { n.inn.style.transform = 'none'; n.bg.style.opacity = '1'; });
  $('#status').style.opacity = '0';
  haptic();
}
function closeNC(instant) {
  const n = S.nc; if (!n) return;
  S.nc = null;
  n.inn.style.transition = ''; n.bg.style.transition = 'opacity .4s';
  n.inn.style.transform = `translateY(${-GEO.H}px)`;
  n.bg.style.opacity = '0';
  $('#status').style.opacity = '';
  closeLayer(n.layer, instant);
}

// the lock screen look (separate full-screen window shown over the phone's own lock)
function renderLock() {
  const root = $('#lock');
  root.innerHTML = lockScreenHTML(true);
  const inn = root.querySelector('.nc-in');
  if (!root._wired) {
    root._wired = true;
    wireSheetGestures(root, {
      onMove: dy => { const i = root.querySelector('.nc-in'); if (dy < 0) { i.style.transition = 'none'; i.style.transform = `translateY(${dy}px)`; i.style.opacity = 1 + dy / (GEO.H * 0.8); } },
      onEnd: (dy, vy) => {
        const i = root.querySelector('.nc-in');
        i.style.transition = 'transform .45s var(--ease-s), opacity .35s';
        if (dy < -GEO.H * 0.16 || vy < -550) {
          i.style.transform = `translateY(${-GEO.H}px)`;
          i.style.opacity = '0';
          wall.style.transition = 'transform .5s var(--ease-s)';
          wall.style.transform = 'scale(1.1)';
          haptic();
          setTimeout(() => { nat('unlock'); if (!N) setTimeout(resetLock, 900); }, 160);
        } else { i.style.transform = 'none'; i.style.opacity = '1'; }
      },
      openNotif: key => nat('openNotif', key),
      lockButton: (k, b) => {
        if (k === 'torch') { const on = !S.status.torch; nat('setTorch', on); S.status.torch = on; b.classList.toggle('on', on); }
        else if (k === 'camera') nat('special', 'securecamera');
      }
    });
  }
  return inn;
}
function resetLock() {
  wall.style.transform = '';
  loadStatus(); loadNotifs(); loadMedia();
  nextEvents();
  renderLock();
}

// ---------------------------------------------------------------- sheets (settings, widgets, welcome)
function openSheet(title, build, opts = {}) {
  const node = el('div', 'sheet', `<div class="sheet-hd">${esc(title)}<button class="done">Done</button></div><div class="sheet-bd"></div>`);
  const layer = openLayer(node, { close: () => close() });
  const bd = node.querySelector('.sheet-bd');
  const shade = layer.querySelector('.shade');
  shade.style.background = 'rgba(0,0,0,.35)';
  shade.style.backdropFilter = 'none';
  shade.style.webkitBackdropFilter = 'none';
  function close() { S.settingsRefresh = null; nat('hideKeyboard'); closeLayer(layer); if (opts.onClose) opts.onClose(); }
  node.querySelector('.done').onclick = close;
  shade.onclick = close;
  const refresh = () => { const st = bd.scrollTop; bd.innerHTML = ''; build(bd, close); bd.scrollTop = st; };
  refresh();
  // pull the header down to close
  const hd = node.querySelector('.sheet-hd');
  let y0 = null;
  hd.addEventListener('pointerdown', e => { y0 = e.clientY; node.style.transition = 'none'; hd.setPointerCapture(e.pointerId); });
  hd.addEventListener('pointermove', e => { if (y0 != null) node.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
  hd.addEventListener('pointerup', e => { if (y0 == null) return; const d = e.clientY - y0; y0 = null; node.style.transition = ''; if (d > 120) { node.style.transform = ''; close(); } else node.style.transform = 'none'; });
  return { layer, refresh, close };
}
function grp(title, footer) {
  const wrap = el('div');
  if (title) wrap.appendChild(el('div', 'grp-t', esc(title)));
  const g = el('div', 'grp');
  wrap.appendChild(g);
  if (footer) wrap.appendChild(el('div', 'grp-f', esc(footer)));
  return { wrap, g };
}
function row(g, o) {
  const r = el('div', 'row');
  let h = '';
  if (o.icon) h += `<div class="ri" style="background:${o.color || '#8e8e93'}">${ic(o.icon, 18)}</div>`;
  h += `<span class="${o.cls || ''}">${esc(o.label)}</span>`;
  if (o.toggle != null) h += `<div class="tog ${o.toggle ? 'on' : ''}"></div>`;
  else if (o.seg) h += `<div class="seg">${o.seg.map(([v, l]) => `<button data-v="${esc(v)}" class="${v === o.value ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
  else if (o.right != null || o.chev) h += `<div class="rt">${o.right != null ? o.right : ''}${o.chev ? ic('chevR', 16) : ''}</div>`;
  r.innerHTML = h;
  if (o.toggle != null) r.onclick = () => { const t = r.querySelector('.tog'); const v = !t.classList.contains('on'); t.classList.toggle('on', v); haptic(); o.onChange && o.onChange(v); };
  else if (o.seg) r.querySelectorAll('.seg button').forEach(b => b.onclick = () => { r.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b)); haptic(); o.onChange && o.onChange(b.dataset.v); });
  else if (o.onClick) r.onclick = o.onClick;
  g.appendChild(r);
  return r;
}
function setS(k, v) { S.settings[k] = v; saveSettings(); }
const okMark = on => on ? `<span class="check">On</span>` : 'Off';

function openSettings(section) {
  loadStatus();
  const sh = openSheet('Lumen Settings', (bd) => {
    const s = S.status;
    // setup
    let G1 = grp('Set Up', 'Lumen needs these Android permissions to act like a full home screen. Each one opens the right Android page.');
    row(G1.g, { icon: 'home', color: '#0a84ff', label: 'Default home app', right: s.isDefault ? '<span class="check">Lumen</span>' : 'Choose', chev: true, onClick: () => nat('panel', 'home') });
    row(G1.g, { icon: 'bell', color: '#ff3b30', label: 'Notification access', right: okMark(s.notifAccess), chev: true, onClick: () => nat('panel', 'notifAccess') });
    row(G1.g, { icon: 'sun', color: '#0a84ff', label: 'Brightness & rotation control', right: okMark(s.canWrite), chev: true, onClick: () => nat('panel', 'write') });
    row(G1.g, { icon: 'moon', color: '#5e5ce6', label: 'Do Not Disturb control', right: okMark(s.dndAccess), chev: true, onClick: () => nat('panel', 'dndAccess') });
    row(G1.g, { icon: 'loc', color: '#0a84ff', label: 'Location for weather', right: okMark(s.locPerm), chev: true, onClick: () => s.locPerm ? nat('panel', 'appinfo') : nat('requestPerm', 'location') });
    row(G1.g, { icon: 'cal', color: '#ff3b30', label: 'Calendar events', right: okMark(s.calPerm), chev: true, onClick: () => s.calPerm ? nat('panel', 'appinfo') : nat('requestPerm', 'calendar') });
    bd.appendChild(G1.wrap);

    // lock screen
    const G2 = grp('Lock Screen', 'Shows the Lumen lock screen each time the screen turns off. Swipe up on it, then Android asks for your PIN or fingerprint as usual. Needs "Display over other apps".');
    row(G2.g, { icon: 'lock', color: '#1c1c1e', label: 'Lumen lock screen', toggle: !!s.lockLook, onChange: v => {
      const r = nat('setLockLook', v);
      if (r === 'overlay') toast('Turn on "Display over other apps" for Lumen, then come back and turn this on');
      setTimeout(() => { loadStatus(); sh.refresh(); }, 400);
    } });
    row(G2.g, { icon: 'eye', color: '#8e8e93', label: 'Show previews on lock screen', toggle: !!S.settings.lockPreviews, onChange: v => setS('lockPreviews', v) });
    bd.appendChild(G2.wrap);

    // wallpaper
    const G3 = grp('Wallpaper');
    const wp = el('div', 'wps');
    const cur = S.settings.wallpaper;
    wp.innerHTML = WALLS.map(w => `<div class="wp-th wp-${w} ${cur === w ? 'on' : ''}" data-wp="${w}"></div>`).join('') +
      `<div class="wp-th ${cur === 'photo' ? 'on' : ''}" data-wp="photo" style="display:flex;align-items:center;justify-content:center;background:var(--fill)${cur === 'photo' && wpURL ? `;background-image:url('${wpURL}')` : ''}">${ic('photo', 26, 'style="fill:var(--blue)"')}</div>`;
    wp.onclick = e => {
      const t = e.target.closest('[data-wp]');
      if (!t) return;
      if (t.dataset.wp === 'photo') { pickPhoto(); return; }
      setS('wallpaper', t.dataset.wp);
      applyWallpaper();
      haptic();
      wp.querySelectorAll('.wp-th').forEach(x => x.classList.toggle('on', x === t));
    };
    G3.g.appendChild(wp);
    row(G3.g, { icon: 'photo', color: '#ff9f0a', label: 'Choose a Photo…', chev: true, onClick: pickPhoto });
    bd.appendChild(G3.wrap);

    // appearance
    const G4 = grp('Appearance');
    row(G4.g, { label: 'Look', seg: [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], value: S.settings.theme, onChange: v => { setS('theme', v); applyTheme(); } });
    row(G4.g, { label: 'Reduce see-through effects', toggle: !!S.settings.solid, onChange: v => { setS('solid', v); applyTheme(); } });
    row(G4.g, { label: 'App names on Home Screen', toggle: !!S.settings.labels, onChange: v => { setS('labels', v); applyTheme(); } });
    row(G4.g, { label: 'Battery percentage', toggle: !!S.settings.battPct, onChange: v => { setS('battPct', v); renderStatus(); } });
    row(G4.g, { label: '24-hour time', toggle: !!S.settings.clock24, onChange: v => { setS('clock24', v); renderStatus(); refreshWidgets(); } });
    G4.g.classList.add('noi');
    bd.appendChild(G4.wrap);

    // home screen
    const G5 = grp('Home Screen');
    row(G5.g, { label: 'New apps', seg: [['home', 'Home Screen'], ['library', 'App Library']], value: S.settings.newApps, onChange: v => setS('newApps', v) });
    row(G5.g, { label: 'Add a widget', chev: true, cls: 'blue', onClick: openWidgetGallery });
    row(G5.g, { label: 'Reset Home Screen layout', cls: 'red', onClick: () => alertBox('Reset Home Screen?', 'Your apps go back to the starting layout. Nothing is deleted.', [
      { label: 'Reset', red: true, fn: () => { LS.set('layout', null); S.layout = null; S.els.forEach(e => e.remove()); S.els.clear(); syncLayout(); render(); toast('Home Screen reset'); } },
      { label: 'Cancel', bold: true }]) });
    G5.g.classList.add('noi');
    bd.appendChild(G5.wrap);

    // weather
    const G6 = grp('Weather', S.settings.city ? 'Using the city you set.' : 'Using your phone’s location. Set a city if you prefer.');
    row(G6.g, { label: 'Units', seg: [['F', '°F'], ['C', '°C']], value: S.settings.units, onChange: v => { setS('units', v); refreshWeather(true); } });
    const cityRow = el('div', 'row');
    cityRow.innerHTML = `<input class="txtin" placeholder="City (leave empty for my location)" value="${esc(S.settings.city ? S.settings.city.name : '')}" enterkeyhint="search">`;
    const cin = cityRow.querySelector('input');
    cin.addEventListener('focus', () => nat('showKeyboard'));
    cin.addEventListener('keydown', async e => {
      if (e.key !== 'Enter') return;
      const q = cin.value.trim();
      nat('hideKeyboard'); cin.blur();
      if (!q) { setS('city', null); S.weather = null; refreshWeather(true); sh.refresh(); return; }
      try {
        const j = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(q))).json();
        const r = j.results && j.results[0];
        if (!r) { toast("Couldn't find that city"); return; }
        setS('city', { lat: r.latitude, lon: r.longitude, name: r.name });
        S.weather = null;
        await refreshWeather(true);
        toast('Weather set to ' + r.name);
        sh.refresh();
      } catch (err) { toast('No internet right now'); }
    });
    G6.g.appendChild(cityRow);
    G6.g.classList.add('noi');
    bd.appendChild(G6.wrap);

    const G7 = grp('About');
    row(G7.g, { label: 'Lumen', right: 'Version ' + esc(nat('version') || 'preview') });
    row(G7.g, { label: 'Phone settings', chev: true, onClick: () => nat('panel', 'settings') });
    row(G7.g, { label: 'Show welcome again', chev: true, onClick: () => { sh.close(); setTimeout(openWelcome, 400); } });
    G7.g.classList.add('noi');
    bd.appendChild(G7.wrap);
    if (section === 'weather') setTimeout(() => cityRow.scrollIntoView({ block: 'center' }), 450);
  });
  S.settingsRefresh = () => { loadStatus(); sh.refresh(); };
}

function openWidgetGallery() {
  openSheet('Add Widget', (bd, close) => {
    const g = el('div');
    g.style.cssText = 'display:flex;flex-direction:column;gap:22px;padding-top:10px';
    for (const k of Object.keys(WIDGETS)) {
      for (const s of WIDGETS[k].sizes) {
        const w = widgetHTML(k, s);
        const wpx = s === 'm' ? GEO.W - 32 : (GEO.W - 32) / 2 - 7;
        const hpx = s === 'm' ? GEO.icon + GEO.ch : wpx;
        const card = el('div', '', `<div style="display:flex;align-items:center;gap:14px"><div class="wdg ${w.cls}" style="--ww:${wpx}px;--wh:${hpx}px;pointer-events:none">${w.html}</div>${s === 's' ? `<div><div style="font-weight:600;font-size:17px">${WIDGETS[k].name}</div><div style="color:var(--sub);font-size:14px">Small</div></div>` : ''}</div>${s === 'm' ? `<div style="font-weight:600;font-size:17px;margin-top:8px">${WIDGETS[k].name} <span style="color:var(--sub);font-weight:400;font-size:14px">Medium</span></div>` : ''}<button class="bigbtn" style="margin-top:10px;height:42px;font-size:15px">Add Widget</button>`);
        card.querySelector('button').onclick = () => {
          const p = clamp(S.cur - 1, 0, S.layout.pages.length - 1);
          S.layout.pages[p].unshift({ t: 'w', k, s, uid: uid() });
          normalize(); saveLayout(); render();
          haptic('success');
          close();
          refreshWeather();
        };
        g.appendChild(card);
      }
    }
    bd.appendChild(g);
  });
}

function openWelcome() {
  loadStatus();
  const sh = openSheet('Welcome', (bd, close) => {
    const s = S.status;
    const hero = el('div', 'welcome-hero', `<div style="width:84px;height:84px;margin:0 auto;border-radius:22.5%;-webkit-mask-image:var(--squircle);mask-image:var(--squircle);-webkit-mask-size:100% 100%;background:linear-gradient(135deg,#3a7bff,#7a4dff 55%,#ff5e9c);display:flex;align-items:center;justify-content:center"><svg width="52" height="52" viewBox="0 0 108 108"><path fill="#fff" fill-opacity=".25" d="M54 30a24 24 0 100 48 24 24 0 000-48z"/><path fill="#fff" fill-rule="evenodd" d="M54 34a20 20 0 100 40 20 20 0 000-40zm0 6a14 14 0 110 28 14 14 0 010-28z"/><circle cx="54" cy="54" r="7" fill="#fff"/></svg></div><h1>Welcome to Lumen</h1><p>Your new home screen. A few quick steps let it work like a full phone home screen.</p>`);
    bd.appendChild(hero);
    const G1 = grp('Quick Setup');
    row(G1.g, { icon: 'home', color: '#0a84ff', label: '1. Make Lumen your home app', right: s.isDefault ? '<span class="check">Done</span>' : '', chev: !s.isDefault, onClick: () => nat('panel', 'home') });
    row(G1.g, { icon: 'bell', color: '#ff3b30', label: '2. Notifications & badges', right: s.notifAccess ? '<span class="check">Done</span>' : '', chev: !s.notifAccess, onClick: () => nat('panel', 'notifAccess') });
    row(G1.g, { icon: 'loc', color: '#30d158', label: '3. Weather for your area', right: s.locPerm ? '<span class="check">Done</span>' : '', chev: !s.locPerm, onClick: () => nat('requestPerm', 'location') });
    row(G1.g, { icon: 'cal', color: '#ff9f0a', label: '4. Calendar events', right: s.calPerm ? '<span class="check">Done</span>' : '', chev: !s.calPerm, onClick: () => nat('requestPerm', 'calendar') });
    row(G1.g, { icon: 'lock', color: '#1c1c1e', label: '5. Lumen lock screen (optional)', right: s.lockLook ? '<span class="check">Done</span>' : '', chev: !s.lockLook, onClick: () => { const r = nat('setLockLook', true); if (r === 'overlay') toast('Turn on "Display over other apps", then tap this again'); setTimeout(() => { loadStatus(); sh.refresh(); }, 400); } });
    bd.appendChild(G1.wrap);
    const tips = grp('How It Works', null);
    tips.g.classList.add('noi');
    [['Swipe down on the home screen', 'Search'], ['Swipe down from top right', 'Control Center'], ['Swipe down from top left', 'Notifications'], ['Swipe left past the last page', 'App Library'], ['Touch and hold an app', 'Menu and Edit mode']].forEach(([a, b]) => row(tips.g, { label: a, right: esc(b) }));
    bd.appendChild(tips.wrap);
    const go = el('button', 'bigbtn', 'Get Started');
    go.onclick = () => { LS.set('welcomed', true); close(); refreshWeather(true); S.events = null; refreshWidgets(); };
    bd.appendChild(go);
  }, { onClose: () => LS.set('welcomed', true) });
  S.settingsRefresh = () => { loadStatus(); sh.refresh(); };
}

// ---------------------------------------------------------------- events from Android
window.onNative = (type, data) => {
  switch (type) {
    case 'home':
      if (S.mode === 'lock') return;
      if (S.layers.length) { closeAll(); return; }
      if (S.edit) { exitEdit(); return; }
      if (S.cur !== 1) goPage(1);
      break;
    case 'back':
      if (closeTop()) return;
      if (S.edit) { exitEdit(); return; }
      if (S.cur !== 1) goPage(1);
      break;
    case 'resume':
      loadStatus();
      loadNotifs();
      loadMedia();
      S.events = null;
      if (S.mode === 'lock') { resetLock(); return; }
      if (S.launched) { S.launched = false; playReturn(); }
      refreshWidgets();
      refreshWeather();
      if (S.settingsRefresh) S.settingsRefresh();
      break;
    case 'pause':
      if (S.spot) closeSpot(true);
      break;
    case 'apps':
      loadApps(); syncLayout(); render();
      break;
    case 'status':
      loadStatus();
      if (S.mode === 'home') refreshBatteryBits();
      break;
    case 'notifs': clearTimeout(S.nT); S.nT = setTimeout(loadNotifs, 120); break;
    case 'media': clearTimeout(S.mT); S.mT = setTimeout(loadMedia, 150); break;
    case 'perm':
      loadStatus(); S.events = null; refreshWidgets(); refreshWeather(true);
      if (S.settingsRefresh) S.settingsRefresh();
      break;
    case 'insets':
      if (data && typeof data === 'object') {
        const changed = data.top !== S.insets.top || data.bottom !== S.insets.bottom;
        S.insets = data;
        document.documentElement.style.setProperty('--kb', (data.kb || 0) + 'px');
        if (changed) { if (S.mode === 'home' && S.layout) render(); else computeGeo(); }
      }
      break;
    case 'lock': resetLock(); break;
    case 'relock': {
      const i = $('#lock .nc-in');
      if (i) { i.style.transform = 'none'; i.style.opacity = '1'; }
      wall.style.transform = '';
      break;
    }
    case 'toast': toast(data); break;
  }
};
function refreshBatteryBits() {
  $$('.wdg[data-wk="battery"]').forEach(w => { const d = widgetHTML('battery', w.dataset.ws); w.innerHTML = d.html; });
}

// ---------------------------------------------------------------- start
function minuteTick() {
  renderStatus();
  tickLockClock();
  if (S.mode === 'home') {
    // live calendar & clock icons
    for (const e of S.els.values()) {
      const it = e._it;
      if (it && it.t === 'a') {
        const a = S.byId[it.id];
        if (a && (a.pkg === S.defaults.clock || a.pkg === S.defaults.calendar)) { e.dataset.sig = ''; getEl(it); }
      }
    }
    refreshWidgets();
  }
}
function init() {
  const ins = natJ('insets');
  if (ins) S.insets = ins;
  if (S.mode === 'lock') document.body.classList.add('lockmode');
  loadStatus();
  computeGeo();
  applyWallpaper();
  if (S.mode === 'lock') {
    loadApps(); loadNotifs(); loadMedia(); nextEvents();
    renderLock();
  } else {
    loadApps();
    syncLayout();
    render();
    loadNotifs();
    loadMedia();
    refreshWeather();
    if (!LS.get('welcomed', false)) setTimeout(openWelcome, 700);
  }
  const now = new Date();
  setTimeout(() => { minuteTick(); setInterval(minuteTick, 60000); }, (60 - now.getSeconds()) * 1000 + 50);
  setInterval(() => { if (!document.hidden) { loadStatus(); if (S.mode === 'home') refreshBatteryBits(); } }, 20000);
  window.addEventListener('resize', () => { if (S.mode === 'home') render(); else computeGeo(); });
  document.addEventListener('contextmenu', e => e.preventDefault());
}
if (document.fonts && document.fonts.load) {
  Promise.race([document.fonts.load('600 16px Inter'), new Promise(r => setTimeout(r, 400))]).then(init, init);
} else init();
