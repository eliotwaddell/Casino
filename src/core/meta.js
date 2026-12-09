// Persistent profile across lives: the Unwritten Page.
import { CARDS, RELICS, ENEMIES, CONFLUENCES, REALMS, ORIGINS, CONSTITUTIONS, PATHS, DECREES, DECREE_UNLOCK_LIVES } from '../data/index.js';
import { decreeInk } from '../data/decrees.js';
import { Rng, makeRngState } from './rng.js';
import { RECOLLECTIONS, ACHIEVEMENTS } from '../data/recollections.js';
import { sovereignTitle } from './title.js';

export const META_VERSION = 1;

export function newMeta() {
  return {
    v: META_VERSION, created: Date.now(), lives: 0, ink: 0, inkTotal: 0,
    unlocked: { paths: ['sword', 'blood'], origins: ['orphan', 'cultist'], consts: ['common_root'], recollections: {} },
    codex: { cards: {}, relics: {}, enemies: {}, confs: {}, events: {} },
    history: [], pastLives: [], best: { realm: 0, maxHit: 0 }, scrutinyMax: 0, achievements: {}, titles: [],
    endings: {}, daily: {}, settings: { sound: false, music: false, fast: false, lang: 'en', reduceMotion: false },
    seen: { intro: false, tutorial: {} },
  };
}

export function migrateMeta(m) {
  if (!m || typeof m !== 'object') return newMeta();
  const base = newMeta();
  const out = { ...base, ...m, unlocked: { ...base.unlocked, ...(m.unlocked || {}) }, codex: { ...base.codex, ...(m.codex || {}) }, settings: { ...base.settings, ...(m.settings || {}) }, seen: { ...base.seen, ...(m.seen || {}) } };
  out.v = META_VERSION;
  return out;
}

/** Heaven's Scrutiny (ascension) modifiers */
export function scrutinyMods(level = 0) {
  const L = level;
  return {
    hpMul: 1 + (L >= 1 ? 0.08 : 0) + (L >= 8 ? 0.07 : 0),
    dmgMul: 1 + (L >= 4 ? 0.1 : 0) + (L >= 8 ? 0.05 : 0),
    eliteMul: L >= 2 ? 1.12 : 1,
    bossMul: L >= 5 ? 1.12 : 1,
    startCurse: L >= 3,
    healMul: L >= 6 ? 0.7 : 1,
    startGaze: L >= 7 ? 15 : 0,
    stoneMul: L >= 7 ? 0.85 : 1,
    breakHeal: L >= 9 ? 0.5 : 1,
  };
}
export const SCRUTINY_TEXT = [
  'Heaven has not noticed you.',
  'Foes have more HP.',
  'Elites are stronger.',
  'Begin each life with a Heart Demon.',
  'Foes strike harder.',
  'Tribulations are stronger.',
  'Healing is weaker.',
  'Heaven watches from birth (15 Gaze). Fewer spirit stones.',
  'Foes are tougher still.',
  'Breakthroughs heal only half your HP.',
];

export function codexSee(meta, kind, id) { if (!meta.codex[kind][id]) meta.codex[kind][id] = 1; else meta.codex[kind][id]++; }

/** Called when a life ends. Returns summary {ink, lines, title, unlocked[]} and mutates meta. */
export function concludeLife(meta, run) {
  const out = run.end.outcome;
  const lines = [];
  let ink = 0;
  const realmInk = (run.realm - 1) * 7 + Math.max(0, run.realm - 4) * 4;
  ink += realmInk; if (realmInk) lines.push([`Realm reached: ${REALMS[run.realm - 1].name}`, realmInk]);
  const el = run.stats.elites * 2; ink += el; if (el) lines.push([`Elites defeated (${run.stats.elites})`, el]);
  const tr = run.stats.tribs * 3; ink += tr; if (tr) lines.push([`Tribulations endured (${run.stats.tribs})`, tr]);
  let newConf = 0;
  meta.inked = meta.inked || {};
  for (const id of run.confFound) if (!meta.inked[id]) { newConf++; meta.inked[id] = true; }
  if (newConf) { ink += newConf * 5; lines.push([`New Confluences inked (${newConf})`, newConf * 5]); }
  if (out === 'sovereign') { ink += 60; lines.push(['Ascended as Sovereign', 60]); }
  if (out === 'transcend') { ink += 150; lines.push(['Tore the Ledger of Heaven', 150]); }
  if (run.scrutiny > 0 && ink > 0) { const b = Math.round(ink * 0.1 * run.scrutiny); ink += b; lines.push([`Heaven's Scrutiny ${run.scrutiny}`, b]); }
  const decreeBase = ink;
  for (const id of run.decrees || []) {
    if (!DECREES[id]) continue;
    const b = decreeInk(id, decreeBase);
    ink += b; lines.push([`Heavenly Decree: ${DECREES[id].name}`, b]);
  }
  if (ink < 3) { lines.push(['A life, however brief', 3 - ink]); ink = 3; }

  // codex
  for (const c of run.deck) codexSee(meta, 'cards', c.id);
  for (const r of run.relics) codexSee(meta, 'relics', r);
  for (const id of run.confFound) codexSee(meta, 'confs', id);
  for (const id of run.flags.seenEvents || []) codexSee(meta, 'events', id);
  for (const id of run.flags.enemiesSeen || []) codexSee(meta, 'enemies', id);

  meta.lives++;
  meta.ink += ink;
  meta.inkTotal += ink;
  meta.best.realm = Math.max(meta.best.realm, run.realm);
  meta.best.maxHit = Math.max(meta.best.maxHit, run.stats.maxHit);

  const unlocked = [];
  // narrative unlocks (free)
  const freeUnlock = (key, text) => { if (!meta.unlocked.recollections[key]) { meta.unlocked.recollections[key] = true; applyRecollection(meta, key); unlocked.push(text); } };
  if (meta.lives === 1) freeUnlock('path_time', 'The Page remembers an hourglass. The Time path is open to you.');
  if (run.realm >= 3) freeUnlock('path_soul', 'A lantern flickers in the margin of the Page. The Soul path is open to you.');
  if (run.realm >= 5) freeUnlock('path_fortune', 'Dice rattle somewhere in the Ledger\'s binding. The Fortune path is open to you.');
  if (meta.lives === DECREE_UNLOCK_LIVES) unlocked.push('The Ordinance tires of reconciling you, and offers terms. Heavenly Decrees may now be accepted before a new life.');

  let title = null;
  if (out === 'sovereign' || out === 'transcend') {
    title = sovereignTitle(run);
    meta.titles.unshift({ ...title, at: Date.now(), life: meta.lives, outcome: out });
    meta.endings[out] = (meta.endings[out] || 0) + 1;
    if (run.scrutiny >= meta.scrutinyMax && meta.scrutinyMax < 9) { meta.scrutinyMax = run.scrutiny + 1; unlocked.push(`Heaven's Scrutiny ${meta.scrutinyMax} is now available. Heaven has noticed you.`); }
  }
  const entry = {
    life: meta.lives, at: Date.now(), seed: run.seed, daily: run.daily, origin: run.origin, constitution: run.constitution,
    realm: run.realm, outcome: out, deathBy: run.deathBy || null, path: dominant(run), deck: run.deck.map((c) => c.id + (c.up ? '+' + c.up : '')),
    relics: run.relics.slice(), decrees: (run.decrees || []).slice(), gaze: run.gaze, scrutiny: run.scrutiny, title: title ? title.name : null, stats: { ...run.stats }, ink,
    chronicle: run.chronicle.slice(-12),
  };
  meta.history.unshift(entry);
  if (meta.history.length > 60) meta.history.length = 60;
  meta.pastLives.unshift({ life: meta.lives, realm: run.realm, origin: run.origin, deck: run.deck.map((c) => ({ id: c.id, up: c.up })), path: entry.path, deathBy: entry.deathBy, outcome: out });
  if (meta.pastLives.length > 5) meta.pastLives.length = 5;
  if (run.daily) {
    const prev = meta.daily[run.daily];
    if (!prev || prev.realm < run.realm) meta.daily[run.daily] = { realm: run.realm, outcome: out };
  }
  // achievements
  for (const a of ACHIEVEMENTS) {
    if (!meta.achievements[a.id] && a.check(run, meta)) { meta.achievements[a.id] = Date.now(); unlocked.push(`Achievement — ${a.name}: ${a.text}`); }
  }
  return { ink, lines, title, unlocked, entry };
}

function dominant(run) {
  let best = 'neutral', bv = 0;
  for (const [p, v] of Object.entries(run.paths)) if (v > bv) { best = p; bv = v; }
  return best;
}

export function canBuyRecollection(meta, id) {
  const R = RECOLLECTIONS[id];
  if (!R || meta.unlocked.recollections[id]) return false;
  if (R.req && !R.req(meta)) return false;
  return meta.ink >= R.cost;
}
export function buyRecollection(meta, id) {
  if (!canBuyRecollection(meta, id)) return false;
  meta.ink -= RECOLLECTIONS[id].cost;
  meta.unlocked.recollections[id] = true;
  applyRecollection(meta, id);
  return true;
}
export function applyRecollection(meta, id) {
  const R = RECOLLECTIONS[id];
  if (!R) return;
  const u = meta.unlocked;
  if (R.path && !u.paths.includes(R.path)) u.paths.push(R.path);
  if (R.origin && !u.origins.includes(R.origin)) u.origins.push(R.origin);
  if (R.constitution && !u.consts.includes(R.constitution)) u.consts.push(R.constitution);
}

/** Heavenly Decrees are offered once the Ordinance has reconciled your death enough times. */
export function decreesUnlocked(meta) { return (meta.lives || 0) >= DECREE_UNLOCK_LIVES; }
/** The Daily Trial's Decrees: 1–2, seeded by the date alone (independent of the trial's other rolls). */
export function dailyDecrees(date) {
  const r = new Rng(makeRngState('daily-decrees:' + date));
  return r.sample(Object.keys(DECREES), r.chance(0.5) ? 2 : 1);
}

export function availableOrigins(meta) { return Object.keys(ORIGINS).filter((id) => meta.unlocked.origins.includes(id)); }
export function availableConsts(meta) { return Object.keys(CONSTITUTIONS).filter((id) => meta.unlocked.consts.includes(id)); }

/** cards the player may "remember" at the start of a life: cards seen in previous decks, non-rare first */
export function rememberedPool(meta) {
  return Object.keys(meta.codex.cards).filter((id) => CARDS[id] && CARDS[id].path !== 'curse' && CARDS[id].rarity !== 'starter' && CARDS[id].rarity !== 'special');
}

export function codexCounts(meta) {
  const real = (o, all) => Object.keys(o).filter((k) => all[k]).length;
  return {
    cards: [real(meta.codex.cards, CARDS), Object.values(CARDS).filter((c) => c.rarity !== 'special').length],
    relics: [real(meta.codex.relics, RELICS), Object.keys(RELICS).length],
    confs: [Object.keys(meta.codex.confs).length, CONFLUENCES.length],
    enemies: [real(meta.codex.enemies, ENEMIES), Object.keys(ENEMIES).length],
  };
}
void PATHS;
