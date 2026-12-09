// Ink-silhouette art: picks an illustration for any game object and renders it as inline SVG.
import { ICONS, ICON_SIZE } from './icons.js';
import * as M from './art-map.js';

function byKeywords(list, text, fallback) {
  const s = text.toLowerCase();
  for (const [k, n] of list) if (s.includes(k)) return n;
  return fallback;
}

export function enemyArt(id, def) {
  return M.ENEMY_ART[id] || byKeywords(M.ENEMY_KEYWORDS, `${id} ${(def && def.name) || ''}`, M.ENEMY_DEFAULT);
}
export function relicArt(id, def) {
  return M.RELIC_ART[id] || byKeywords(M.RELIC_KEYWORDS, `${id} ${(def && def.name) || ''}`, M.RELIC_DEFAULT);
}
export function eventArt(id, ev) {
  return M.EVENT_ART[id] || byKeywords(M.EVENT_KEYWORDS, `${id} ${(ev && ev.title) || ''}`, M.EVENT_DEFAULT);
}
export function pillArt(id) { return M.PILL_ART[id] || M.PILL_DEFAULT; }
export function decreeArt(id) { return M.DECREE_ART[id] || M.UI_ART.decree; }
export function cardArt(id, def) { return M.CARD_ART[id] || pathArt(def && def.path); }
export function pathArt(p) { return M.PATH_ART[p] || M.PATH_ART.neutral; }
export function typeArt(t) { return M.TYPE_ART[t] || M.TYPE_ART.skill; }
export function nodeArt(t) { return M.NODE_ART[t] || M.NODE_ART.event; }
export function intentArt(k) { return M.INTENT_ART[k] || M.INTENT_ART.unknown; }
export function uiArt(k) { return M.UI_ART[k]; }
export function spiritArt(k) { return M.SPIRIT_ART[k] || 'floating-ghost'; }
export const PLAYER_ART = M.PLAYER_ART;
export function realmArt(id) { return M.REALM_ART[id] || 'yin-yang'; }
export const INTRO_ART = M.INTRO_ART;
export function endArt(out) { return M.END_ART[out] || M.END_ART.sovereign; }

/** SVG markup for an icon name (empty string if unknown). */
export function iconSVG(name, cls = '') {
  const body = ICONS[name];
  if (!body) return '';
  return `<svg class="gi ${cls}" viewBox="0 0 ${ICON_SIZE} ${ICON_SIZE}" aria-hidden="true" focusable="false"><g fill="currentColor">${body}</g></svg>`;
}

/** A span element holding the icon. */
export function icon(name, cls = '') {
  const span = document.createElement('span');
  span.className = 'ic' + (cls ? ' ' + cls : '');
  span.innerHTML = iconSVG(name);
  return span;
}
