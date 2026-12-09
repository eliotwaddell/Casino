// Content registry. Every content module registers here; validate() catches broken references at boot and in tests.
import { NEUTRAL } from './cards/neutral.js';
import { SWORD } from './cards/sword.js';
import { BLOOD } from './cards/blood.js';
import { TIME } from './cards/time.js';
import { SOUL } from './cards/soul.js';
import { FORTUNE } from './cards/fortune.js';
import { BODY } from './cards/body.js';
import { STATUSES, bindStatusCards } from './statuses.js';
import { REALMS, bindCards } from './realms.js';
import { PATHS, SPIRITS } from './paths.js';
import { RELICS } from './relics.js';
import { LAWS, DOMAINS, CONSTITUTIONS, ORIGINS } from './fate.js';
import { ENEMIES, ENCOUNTERS } from './enemies.js';
import { CONFLUENCES } from './confluences.js';
import { EVENTS as EVENTS1 } from './events.js';
import { EVENTS2 } from './events2.js';
import { EVENTS3 } from './events3.js';
import { PILLS, PILL_LIST, PILL_TIER_REALM } from './pills.js';
import { DECREES, DECREE_LIST, DECREE_MAX, DECREE_UNLOCK_LIVES } from './decrees.js';

const EVENTS = [...EVENTS1, ...EVENTS2, ...EVENTS3];

export const CARD_LIST = [...NEUTRAL, ...SWORD, ...BLOOD, ...TIME, ...SOUL, ...FORTUNE, ...BODY];
export const CARDS = Object.fromEntries(CARD_LIST.map((c) => [c.id, c]));
bindCards(CARDS);
bindStatusCards(CARDS);

export { PILLS, PILL_LIST, PILL_TIER_REALM };
export { DECREES, DECREE_LIST, DECREE_MAX, DECREE_UNLOCK_LIVES };
export {
  STATUSES, REALMS, PATHS, SPIRITS, RELICS, LAWS, DOMAINS, CONSTITUTIONS, ORIGINS, ENEMIES, ENCOUNTERS, CONFLUENCES, EVENTS,
};

/** Return a list of problems with content (empty = ok). */
export function validateContent() {
  const errs = [];
  const seen = new Set();
  for (const c of CARD_LIST) {
    if (seen.has(c.id)) errs.push(`duplicate card ${c.id}`);
    seen.add(c.id);
    if (!c.name || !c.type || !c.path) errs.push(`card ${c.id} missing name/type/path`);
    if (!PATHS[c.path]) errs.push(`card ${c.id} unknown path ${c.path}`);
    if (c.type !== 'curse' && !c.unplayable && typeof c.play !== 'function') errs.push(`card ${c.id} has no play()`);
    if (!c.text) errs.push(`card ${c.id} has no text`);
    const toks = (c.text || '').match(/\{(\w+)\}/g) || [];
    for (const t of toks) {
      const k = t.slice(1, -1);
      if (!c.vals || !(k in c.vals)) errs.push(`card ${c.id} text token ${k} missing in vals`);
    }
    if (!['starter', 'common', 'uncommon', 'rare', 'special'].includes(c.rarity)) errs.push(`card ${c.id} bad rarity`);
  }
  for (const [id, o] of Object.entries(ORIGINS)) {
    for (const cid of o.deck) if (!CARDS[cid]) errs.push(`origin ${id} unknown card ${cid}`);
    if (o.relic && !RELICS[o.relic]) errs.push(`origin ${id} unknown relic ${o.relic}`);
  }
  for (const [r, enc] of ENCOUNTERS.entries()) {
    for (const kind of ['battle', 'elite', 'hard']) {
      for (const grp of enc[kind] || []) for (const e of grp) if (!ENEMIES[e]) errs.push(`realm ${r + 1} ${kind} unknown enemy ${e}`);
    }
  }
  for (const R of REALMS) {
    for (const id of [R.tribulation, ...(R.tribulations || [])]) if (!ENEMIES[id] || !ENEMIES[id].boss) errs.push(`realm ${R.n} unknown tribulation ${id}`);
    if (R.tribulations && !R.tribulations.includes(R.tribulation)) errs.push(`realm ${R.n} tribulation missing from tribulations`);
  }
  for (const [id, e] of Object.entries(ENEMIES)) {
    if (!e.moves || !Object.keys(e.moves).length) errs.push(`enemy ${id} has no moves`);
    for (const k of [...(e.pattern || []), ...(e.opening || [])]) if (!e.moves[k]) errs.push(`enemy ${id} pattern move ${k} missing`);
    for (const m of Object.values(e.moves)) {
      for (const ad of [].concat(m.add || [])) if (ad && !CARDS[ad.id]) errs.push(`enemy ${id} adds unknown card ${ad.id}`);
      for (const s of [].concat(m.summon || [])) if (s && !ENEMIES[s]) errs.push(`enemy ${id} summons unknown ${s}`);
      for (const k of Object.keys({ ...(m.st || {}), ...(m.debuff || {}), ...(m.stAll || {}) })) if (!STATUSES[k]) errs.push(`enemy ${id} unknown status ${k}`);
    }
    for (const k of Object.keys(e.st || {})) if (!STATUSES[k]) errs.push(`enemy ${id} unknown status ${k}`);
  }
  const cfs = new Set();
  for (const cf of CONFLUENCES) {
    if (cfs.has(cf.id)) errs.push(`duplicate confluence ${cf.id}`);
    cfs.add(cf.id);
    if (!cf.seq && !cf.test) errs.push(`confluence ${cf.id} has no seq/test`);
    for (const p of cf.seq || []) if (p.startsWith('#') && !CARDS[p.slice(1)]) errs.push(`confluence ${cf.id} unknown card ${p}`);
  }
  const evs = new Set();
  for (const ev of EVENTS) {
    if (evs.has(ev.id)) errs.push(`duplicate event ${ev.id}`);
    evs.add(ev.id);
    if (!ev.title || !ev.pages || !ev.pages.start) errs.push(`event ${ev.id} needs title and pages.start`);
    for (const [pk, pg] of Object.entries(ev.pages || {})) {
      if (!pg.choices || !pg.choices.length) errs.push(`event ${ev.id} page ${pk} has no choices`);
    }
  }
  return errs;
}
