// Gettext-style i18n: the English string is the key. Locale tables map English -> translation.
// Content (cards, relics...) carries `zh` names; a content overlay (locales/content.<lang>.js) overrides text by kind+id.
// Dynamic strings built by game logic (event results, chronicle lines, combat messages) are translated by tx():
// exact match first, then templates whose {0}, {1}... slots capture names/numbers (names are localized recursively).
import { ZH } from './locales/zh.js';
import { CONTENT_ZH } from './locales/content.zh.js';
import * as D from './data/index.js';
import { RECOLLECTIONS, ACHIEVEMENTS } from './data/recollections.js';

const TABLES = { zh: ZH };
const OVERLAYS = { get zh() { return CONTENT_ZH; } }; // getter: content.zh.js imports tx (module cycle)
let lang = 'en';

export function setLang(l) {
  lang = TABLES[l] || l === 'en' ? l : 'en';
  if (typeof document !== 'undefined') document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en';
}
export function getLang() { return lang; }
export function isZh() { return lang === 'zh'; }

/** translate; {name} placeholders filled from vars */
export function t(s, vars) {
  let out = (lang !== 'en' && TABLES[lang] && TABLES[lang][s]) || s;
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return out;
}

/** pick localized name for a content object with {name, zh} */
export function tn(obj) {
  if (!obj) return '';
  if (lang === 'zh' && obj.zh) return obj.zh;
  return obj.name;
}
/** the Chinese subtitle shown next to an English name; empty when the UI is already Chinese */
export function tz(obj) { return !obj || lang === 'zh' ? '' : obj.zh || ''; }

/**
 * Content text from the overlay: ct('cards', 'palm', 'text', d.text).
 * Returns the fallback (English) when the UI is English or the overlay has no entry.
 */
export function ct(kind, id, field, fallback) {
  if (lang === 'en') return fallback;
  const o = OVERLAYS[lang];
  const e = o && o[kind] && o[kind][id];
  const v = e && field ? e[field] : e;
  return v == null || v === '' ? fallback : v;
}
/** raw overlay entry (or null) */
export function cto(kind, id) {
  if (lang === 'en') return null;
  const o = OVERLAYS[lang];
  return (o && o[kind] && o[kind][id]) || null;
}

/** localized glossary entry for a keyword given in either language: {name, text} or null */
export function kwEntry(k, glossary) {
  if (lang === 'en') return glossary[k] ? { name: k, text: glossary[k] } : null;
  const kw = OVERLAYS[lang].keywords || {};
  if (kw[k]) return { name: kw[k].zh, text: kw[k].text };
  for (const [en, e] of Object.entries(kw)) if (e.zh === k) return { name: e.zh, text: e.text };
  return glossary[k] ? { name: k, text: glossary[k] } : null;
}

// ------------------------------------------------------------ dynamic strings
const cache = {};
function index(l) {
  if (cache[l]) return cache[l];
  const o = OVERLAYS[l];
  const exact = new Map();
  const tpl = [];
  const add = (en, zh) => {
    if (!en || zh == null) return;
    if (/\{\d+\}/.test(en)) {
      const parts = en.split(/\{(\d+)\}/);
      let re = '^';
      const order = [];
      for (let i = 0; i < parts.length; i++) {
        if (i % 2) { re += '(.+?)'; order.push(Number(parts[i])); } else re += parts[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }
      tpl.push({ re: new RegExp(re + '$', 's'), zh, order, lit: en.replace(/\{\d+\}/g, '').length });
    } else exact.set(en, zh);
  };
  for (const [en, zh] of Object.entries(o.strings || {})) add(en, zh);
  for (const ev of Object.values(o.events || {})) for (const [en, zh] of Object.entries(ev.r || {})) add(en, zh);
  tpl.sort((a, b) => b.lit - a.lit);
  // names of every piece of content (English -> localized)
  const names = new Map();
  const nm = (obj, zh) => { if (obj && obj.name && (zh || obj.zh)) names.set(obj.name, zh || obj.zh); };
  for (const c of D.CARD_LIST) {
    nm(c);
    if (c.zh) names.set(c.name + '+', c.zh + '+');
    const up = (o.cards && o.cards[c.id] && o.cards[c.id].up) || {};
    for (const [k, u] of Object.entries(c.upgrades || {})) if (u.name && up[k] && up[k].name) names.set(u.name, up[k].name);
  }
  for (const set of [D.PILLS || {}, D.DECREES || {}, D.RELICS, D.ENEMIES, D.STATUSES, D.SPIRITS, D.LAWS, D.DOMAINS, D.CONSTITUTIONS, D.ORIGINS, D.PATHS, RECOLLECTIONS]) for (const x of Object.values(set)) nm(x);
  for (const x of [...D.REALMS, ...D.CONFLUENCES]) nm(x);
  for (const a of ACHIEVEMENTS) { const z = o.achievements && o.achievements[a.id]; if (z) { names.set(a.name, z.name); exact.set(a.text, z.text); } }
  for (const [k, v] of Object.entries(o.names || {})) names.set(k, v);
  return (cache[l] = { exact, tpl, names });
}

function arg(a, I, depth) {
  if (/^[-+]?[\d,.]+%?$/.test(a)) return a;
  if (I.names.has(a)) return I.names.get(a);
  const r = txIn(a, I, depth + 1);
  return r;
}
function txIn(s, I, depth) {
  if (I.exact.has(s)) return I.exact.get(s);
  if (I.names.has(s)) return I.names.get(s);
  if (depth > 3) return s;
  for (const T of I.tpl) {
    const m = T.re.exec(s);
    if (!m) continue;
    return T.zh.replace(/\{(\d+)\}/g, (x, i) => { const k = T.order.indexOf(Number(i)); return k < 0 ? x : arg(m[k + 1], I, depth); });
  }
  // a comma-separated list of known pieces ("A, B, and found 2 ...")
  if (s.includes(', ')) {
    const end = s.endsWith('.') ? '.' : '';
    const parts = (end ? s.slice(0, -1) : s).split(', ');
    const out = parts.map((p) => txIn(p, I, depth + 1));
    if (out.every((p, i) => p !== parts[i])) return out.join('，') + (end ? '。' : '');
  }
  return s;
}

/** translate a dynamic English string (exact, template or content name); returns it unchanged if unknown */
export function tx(s) {
  if (lang === 'en' || s == null || typeof s !== 'string' || !OVERLAYS[lang]) return s;
  return txIn(s, index(lang), 0);
}
/** the string tables used by tx (tests) */
export function _txIndex(l = 'zh') { return index(l); }
