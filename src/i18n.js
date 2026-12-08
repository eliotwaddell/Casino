// Gettext-style i18n: the English string is the key. Locale tables map English -> translation.
// Content (cards, relics...) carries `zh` names; a content overlay (locales/content.<lang>.js) may override text by id.
import { ZH } from './locales/zh.js';

const TABLES = { zh: ZH };
let lang = 'en';

export function setLang(l) { lang = TABLES[l] || l === 'en' ? l : 'en'; document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en'; }
export function getLang() { return lang; }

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
