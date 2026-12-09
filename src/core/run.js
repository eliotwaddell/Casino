// Run (one life) flow. The run is plain JSON. Every exported action mutates the run; the UI saves afterwards.
import {
  CARDS, CARD_LIST, RELICS, REALMS, PILLS, PILL_LIST, PILL_TIER_REALM, ENCOUNTERS, ENEMIES, ORIGINS, CONSTITUTIONS, LAWS, DOMAINS, PATHS, EVENTS, CONFLUENCES,
  DECREES, DECREE_MAX,
} from '../data/index.js';
import { Rng, makeRngState, newSeed } from './rng.js';
import { createCombat, combatResult } from './combat.js';
import { scrutinyMods } from './meta.js';

export const RUN_VERSION = 2;
const STREAMS = ['map', 'combat', 'loot', 'event', 'misc'];

export function rng(run, stream) { return new Rng(run.rng[stream]); }
export function stoneFactor(run) { return 1 + 0.35 * (run.realm - 1); }
export function realmDef(run) { return REALMS[run.realm - 1]; }

// ---------------------------------------------------------------- run-level rules from treasures and Decrees
/** The `run` blocks of every treasure and Heavenly Decree the life carries. */
export function runMods(run) {
  const out = [];
  for (const id of run.relics) { const x = RELICS[id] && RELICS[id].run; if (x) out.push(x); }
  for (const id of run.decrees || []) { const x = DECREES[id] && DECREES[id].run; if (x) out.push(x); }
  return out;
}
/** true when any treasure/Decree sets `key` */
export function runFlag(run, key) { return runMods(run).some((m) => m[key]); }
/** product of every numeric `key` (multipliers) */
function runMul(run, key) { let m = 1; for (const x of runMods(run)) if (typeof x[key] === 'number') m *= x[key]; return m; }
/** sum of every numeric `key` */
function runSum(run, key) { let n = 0; for (const x of runMods(run)) if (typeof x[key] === 'number') n += x[key]; return n; }
export function hasDecree(run, id) { return !!(run.decrees && run.decrees.includes(id)); }
/** per-life treasure memory (counters shown on chips) */
export function memAdd(run, key, d) { const m = run.relicMem || (run.relicMem = {}); m[key] = (m[key] || 0) + d; return m[key]; }
/** Call a run-level treasure hook (onNode, onLeaveMarket, onRecuperate, afterCombat, onGain). Returns joined strings. */
function relicRunHook(run, hook, ...args) {
  let out = '';
  for (const id of run.relics.slice()) {
    const f = RELICS[id] && RELICS[id].run && RELICS[id].run[hook];
    if (typeof f === 'function') { const r = f(run, RUN_HELPERS, ...args); if (typeof r === 'string') out += r; }
  }
  return out;
}

// ---------------------------------------------------------------- creation
export function newRun(meta, o = {}) {
  const seed = o.seed || newSeed();
  const run = {
    v: RUN_VERSION, seed, daily: o.daily || null, created: Date.now(),
    origin: o.origin || 'orphan', constitution: o.constitution || 'common_root', scrutiny: o.scrutiny || 0,
    decrees: [...new Set(o.decrees || [])].filter((id) => DECREES[id]).slice(0, DECREE_MAX), relicMem: {},
    lifeNo: (meta.lives || 0) + 1, livesBefore: meta.lives || 0,
    hp: 0, maxHp: 0, stones: 0, gaze: 0, renown: 0, infamy: 0,
    deck: [], relics: [], realm: 1, map: null, screen: 'map',
    combat: null, reward: null, event: null, market: null, rest: null, prompt: null, breakthrough: null, end: null,
    law: null, domain: null, daoSeed: null,
    confFound: [], flags: {}, future: [], paths: {},
    unlockedPaths: (meta.unlocked && meta.unlocked.paths) || ['sword', 'blood'],
    stats: { kills: 0, elites: 0, tribs: 0, dmg: 0, maxHit: 0, plays: 0, battles: 0, events: 0, perfect: 0, cardsTaken: 0, removed: 0, stonesEarned: 0, killedRival: 0, forbidden: 0 },
    chronicle: [], rng: {}, uidc: 1, rerolls: 0, pills: [], pillSlots: 3,
    recall: meta.unlocked && meta.unlocked.recollections ? { ...meta.unlocked.recollections } : {},
    pastLife: (meta.pastLives || [])[0] || null,
  };
  for (const s of STREAMS) run.rng[s] = makeRngState(seed + ':' + s);
  const O = ORIGINS[run.origin];
  const C = CONSTITUTIONS[run.constitution];
  run.maxHp = O.hp + ((C.run && C.run.maxHp) || 0) + (C.run && C.run.maxHpPerLife ? Math.min(40, C.run.maxHpPerLife * run.livesBefore) : 0);
  if (runMul(run, 'maxHpMul') !== 1) run.maxHp = Math.max(1, Math.round(run.maxHp * runMul(run, 'maxHpMul')));
  run.hp = run.maxHp;
  run.stones = runFlag(run, 'noStartStones') ? 0 : O.stones + (run.recall.market_memory ? 40 : 0);
  for (const id of O.deck) addCardToDeck(run, id);
  if (O.relic) run.relics.push(O.relic);
  if (O.path) run.paths[O.path] = 3;
  const mods = scrutinyMods(run.scrutiny);
  if (mods.startCurse) addCardToDeck(run, 'curse_demon');
  if (mods.startGaze) run.gaze = mods.startGaze;
  if (runSum(run, 'startGaze')) run.gaze = clampGaze(run.gaze + runSum(run, 'startGaze'));
  if (run.recall.heirloom) {
    const pool = Object.entries(RELICS).filter(([id, r]) => r.rarity === 'common' && !run.relics.includes(id)).map(([id]) => id);
    run.relics.push(rng(run, 'loot').pick(pool));
  }
  if (run.recall.rerolls) run.rerolls = 1;
  chronicle(run, `Life ${run.lifeNo} begins: ${O.name}.`);
  for (const id of run.decrees) chronicle(run, `Accepted the ${DECREES[id].name}.`);
  genMap(run);
  run.screen = o.remembered && run.recall.remembered_technique ? 'remember' : 'map';
  if (run.screen === 'remember') run.rememberOptions = o.remembered;
  return run;
}

export function chronicle(run, text) { run.chronicle.push({ realm: run.realm, text }); if (run.chronicle.length > 80) run.chronicle.shift(); }

export function addCardToDeck(run, id, up = null) {
  if (!up && CARDS[id].upgrades && CARDS[id].path !== 'curse' && run.relics && runFlag(run, 'refineGains')) up = 'a';
  const inst = { uid: run.uidc++, id, up };
  run.deck.push(inst);
  const p = CARDS[id].path;
  if (p && p !== 'neutral' && p !== 'curse') run.paths[p] = (run.paths[p] || 0) + 1;
  return inst;
}
export function removeCardFromDeck(run, uid) {
  const i = run.deck.findIndex((c) => c.uid === uid);
  if (i >= 0) run.deck.splice(i, 1);
}

export function rememberTechnique(run, id) {
  if (id) { addCardToDeck(run, id); chronicle(run, `You remember a technique from a former life: ${CARDS[id].name}.`); }
  run.rememberOptions = null;
  run.screen = 'map';
}

// ---------------------------------------------------------------- map
// ---------------------------------------------------------------- the journey (lifespan & opportunities)
// Each realm is a stretch of your life. Every season you are offered a few drawn opportunities;
// each costs time and yields insight. Once your insight suffices you choose when to face the tribulation:
// rushed (foes harsher), ready, or steady (you enter rested). When your lifespan runs out you must face it.
const NODE_W = { battle: 42, event: 26, elite: 11, market: 8, rest: 9, secret: 6 };
export const OPP = {
  battle: { cost: 1, gain: 1 }, elite: { cost: 1, gain: 2 }, event: { cost: 1, gain: 1 }, secret: { cost: 1, gain: 1 },
  market: { cost: 0, gain: 0 }, rest: { cost: 2, gain: 2 }, enforcer: { cost: 1, gain: 2 }, ambush: { cost: 1, gain: 2 },
};
/** years per season in each realm: the higher you climb, the longer you live and the slower time feels */
export const SEASON_YEARS = [1, 2, 4, 8, 15, 30, 60, 120, 250];
export const START_AGE = 16;

export function genMap(run) {
  const R = realmDef(run);
  const r = rng(run, 'map');
  const need = R.layers;
  const seasons = R.layers + 3;
  const forced = {};
  const slot = () => { const free = []; for (let s = 1; s < need; s++) if (!forced[s]) free.push(s); return free.length ? r.pick(free) : null; };
  if (run.gaze >= 30) { const s = slot(); if (s != null) forced[s] = { type: 'enforcer' }; }
  if (run.infamy >= 3 && run.realm >= 3) { const s = slot(); if (s != null) forced[s] = { type: 'ambush', hunter: 'righteous_avenger' }; }
  if (run.renown >= 3 && run.realm >= 3) { const s = slot(); if (s != null) forced[s] = { type: 'ambush', hunter: 'demon_assassin' }; }
  if (run.age == null) run.age = START_AGE;
  run.map = { season: 0, seasons, insight: 0, need, opps: [], forced, history: [], pos: null, trib: { done: false, id: null }, secrets: runSum(run, 'secrets') || 0 };
  run.map.trib.id = pickTribulation(run);
  drawOpps(run);
}

/**
 * Which Tribulation ends this realm in this life. Each realm lists every Tribulation that may await it
 * (REALMS[].tribulations); one is drawn per life and realm from the run seed on its own derived stream, so
 * the map, combat and loot streams are untouched and a seed (or daily trial) always meets the same one.
 */
export function pickTribulation(run, realm = run.realm) {
  const R = REALMS[realm - 1];
  const list = R.tribulations && R.tribulations.length ? R.tribulations : [R.tribulation];
  return list[new Rng(makeRngState(`${run.seed}:trib:${realm}`)).int(list.length)];
}
/** The Tribulation awaiting at the top of the current map (older saves without one fall back to the draw). */
export function tribulationOf(run) {
  const R = realmDef(run);
  const id = run.map && run.map.trib && run.map.trib.id;
  return id && ENEMIES[id] && (R.tribulations || [R.tribulation]).includes(id) ? id : pickTribulation(run);
}

/** Promise n extra Hidden Realms in this realm's journey: the next Wander opportunities drawn become Hidden Realms
 * (one on offer right now is converted at once). */
export function addSecrets(run, n) {
  if (!run.map || !run.map.opps) return 0;
  const m = run.map;
  m.secrets = (m.secrets || 0) + n;
  for (const o of m.opps) if (m.secrets > 0 && o.type === 'event' && !o.used && run.realm >= 1) { o.type = 'secret'; m.secrets--; }
  return n;
}

export function drawOpps(run) {
  const m = run.map;
  const r = rng(run, 'map');
  const fk = Object.keys(m.forced).find((k) => +k <= m.season && !m.forced[k].done);
  if (fk != null && m.season < m.seasons) { const f = m.forced[fk]; m.opps = [{ type: f.type, i: 0, hunter: f.hunter, forced: fk }]; return; }
  const n = run.realm >= 5 ? 4 : 3;
  const noRest = runFlag(run, 'noRest');
  const types = [];
  if (run.realm === 1 && m.season === 0) types.push('battle', 'battle');
  else {
    while (types.length < n) {
      const t = r.weighted(Object.keys(NODE_W), (k) => {
        if (k === 'elite' && m.season === 0) return 0;
        if (k === 'secret' && run.realm < 2) return 0;
        if (k === 'rest' && m.seasons - m.season < 2) return 0;
        if (k === 'rest' && noRest) return 0;
        const same = types.filter((x) => x === k).length;
        if (same >= (k === 'battle' ? 2 : 1)) return 0;
        return NODE_W[k];
      });
      types.push(t);
    }
    // once you near readiness, a quiet place to prepare is always on offer
    if (noRest) { if (m.insight >= m.need - 2 && !types.includes('market')) types[types.length - 1] = 'market'; }
    else if (m.insight >= m.need - 2 && m.seasons - m.season >= 2 && !types.includes('rest')) types[types.length - 1] = 'rest';
    // promised Hidden Realms (Wanderer's Map) replace Wander opportunities
    for (let k = 0; k < types.length && m.secrets > 0; k++) if (types[k] === 'event') { types[k] = 'secret'; m.secrets--; }
  }
  m.opps = types.map((type, i) => ({ type, i }));
}

/** how ready you are for the tribulation: null (not yet), 'rushed', 'ready', 'steady' or 'withered' (lifespan spent) */
export function tribReadiness(run) {
  const m = run.map;
  if (!m) return null;
  const left = m.seasons - m.season;
  if (left <= 0) return m.insight >= m.need ? (m.insight >= m.need + 2 ? 'steady' : 'ready') : 'withered';
  if (m.insight >= m.need + 2) return 'steady';
  if (m.insight >= m.need) return 'ready';
  if (m.insight >= m.need - 1) return 'rushed';
  return null;
}
export function seasonsLeft(run) { return run.map ? Math.max(0, run.map.seasons - run.map.season) : 0; }
export function ageNow(run) { return Math.floor(run.age == null ? START_AGE : run.age); }

export function availableNodes(run) {
  const m = run.map;
  if (!m || !m.opps) return [];
  const out = [];
  if (seasonsLeft(run) > 0) for (const o of m.opps) if (!o.used && (o.cost == null ? OPP[o.type].cost : o.cost) <= seasonsLeft(run)) out.push({ li: 'opp', i: o.i });
  if (tribReadiness(run) && !(m.opps.length === 1 && m.opps[0].forced != null && seasonsLeft(run) > 0)) out.push({ li: 'trib', i: 0 });
  return out;
}

export function chooseNode(run, li, i) {
  if (run.screen !== 'map') return false;
  const avail = availableNodes(run);
  if (!avail.some((a) => a.li === li && a.i === i)) return false;
  if (li === 'trib') { enterTribulation(run); return true; }
  const m = run.map;
  const node = m.opps.find((o) => o.i === i);
  const spec = OPP[node.type];
  // forced future events (consequences) trigger before the opportunity
  const forced = run.future.find((f) => f.realm <= run.realm && !f.done);
  m.history.push({ type: node.type, season: m.season });
  m.insight += spec.gain;
  if (spec.cost > 0) {
    m.season += spec.cost;
    run.age = (run.age == null ? START_AGE : run.age) + spec.cost * SEASON_YEARS[run.realm - 1];
    if (node.forced != null) m.forced[node.forced].done = true;
    drawOpps(run);
  } else node.used = true;
  const go = { type: node.type, hunter: node.hunter };
  relicRunHook(run, 'onNode', go);
  if (forced) { forced.done = true; forced.then = go; startEvent(run, forced.event); return true; }
  enterNode(run, go);
  return true;
}

function enterNode(run, node) {
  switch (node.type) {
    case 'battle': return startEncounter(run, 'battle');
    case 'elite': return startEncounter(run, 'elite');
    case 'enforcer': return startCombat(run, ['gaze_enforcer'], 'elite', { enforcer: true });
    case 'ambush': return startCombat(run, [node.hunter], 'elite', { ambush: true });
    case 'event': return startEvent(run, pickEvent(run, false));
    case 'secret': return startEvent(run, pickEvent(run, true));
    case 'market': return openMarket(run);
    case 'rest': run.rest = { done: false }; run.screen = 'rest'; return;
    default: throw new Error('node ' + node.type);
  }
}

// ---------------------------------------------------------------- combat
export function startEncounter(run, kind) {
  const enc = ENCOUNTERS[run.realm - 1];
  const r = rng(run, 'map');
  let pool = kind === 'elite' ? enc.elite : enc.battle;
  if (kind === 'battle' && run.stats.battles >= 2 && enc.hard) pool = pool.concat(enc.hard);
  const last = run.flags.lastEnc;
  let grp = r.pick(pool);
  if (pool.length > 1 && JSON.stringify(grp) === last) grp = r.pick(pool);
  run.flags.lastEnc = JSON.stringify(grp);
  startCombat(run, grp, kind);
}

export function enterTribulation(run) {
  const prep = tribReadiness(run) || 'withered';
  run.map.trib.active = true;
  run.map.trib.prep = prep;
  if (prep === 'steady') run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.15));
  const missing = Math.max(0, run.map.need - run.map.insight);
  const bossMul = prep === 'rushed' ? 1.15 : prep === 'withered' ? 1.15 + 0.15 * missing : 1;
  startCombat(run, [tribulationOf(run)], 'boss', { prep, bossMul });
}

export function startCombat(run, enemies, kind, extra = {}) {
  const mods = scrutinyMods(run.scrutiny);
  let hpMul = mods.hpMul;
  let dmgMul = mods.dmgMul;
  const RD = REALMS[run.realm - 1];
  if (kind === 'elite') hpMul *= mods.eliteMul * (RD.eliteHp || 1);
  if (kind === 'boss') { hpMul *= mods.bossMul * (1 + run.gaze / 300) * (RD.bossHp || 1) * (extra.bossMul || 1); }
  else hpMul *= (1 + run.gaze / 700) * (RD.foeHp || 1);
  hpMul *= runMul(run, 'foeHpMul');
  const C = CONSTITUTIONS[run.constitution];
  const c = createCombat({
    deck: run.deck, hp: run.hp, maxHp: run.maxHp, realm: run.realm, relics: run.relics, law: run.law,
    domain: run.domain, constitution: run.constitution, daoSeed: run.daoSeed, gaze: run.gaze,
    lives: run.livesBefore, scrutiny: run.scrutiny, enemies, kind, rng: run.rng.combat.slice(), hpMul, dmgMul, pills: run.pills || [],
    decrees: run.decrees || [], relicMem: run.relicMem || {},
    flags: { stones: run.stones, insightNeeded: run.recall.deeper_insight ? 5 : 7, kills: run.stats.kills, spiritMaxBonus: 0, mainPath: mainPath(run) },
  });
  void C;
  if (kind === 'boss' && run.gaze >= 60) {
    for (const e of c.enemies) if (e.boss) e.st.thunder = Math.round(2 * e.dmgMul);
  }
  run.combat = c;
  run.combatMeta = { kind, enemies, ...extra };
  const seen = run.flags.enemiesSeen || (run.flags.enemiesSeen = []);
  for (const id of enemies) if (!seen.includes(id)) seen.push(id);
  run.screen = 'combat';
}

/** Called once the combat phase is won or lost. */
export function finishCombat(run) {
  const c = run.combat;
  if (!c || (c.phase !== 'won' && c.phase !== 'lost')) return;
  const res = combatResult(c);
  run.rng.combat = c.rng.slice();
  const kind = run.combatMeta.kind;
  run.stats.dmg += res.stats.dmg;
  run.stats.maxHit = Math.max(run.stats.maxHit, res.stats.maxHit);
  run.stats.plays += res.stats.plays;
  run.stats.battles++;
  run.gaze = clampGaze(run.gaze + Math.round(res.gazeGain));
  run.stones = Math.max(0, run.stones + res.stonesGain);
  for (const id of res.confFound) if (!run.confFound.includes(id)) { run.confFound.push(id); chronicle(run, `Discovered the Confluence "${CONFLUENCES.find((x) => x.id === id).name}".`); }
  run.newConfs = res.confFound;
  run.pills = res.pills;
  run.relicMem = res.relicMem || run.relicMem || {};
  run.lastCombat = { stats: res.stats, enemies: run.combatMeta.enemies, kind, turns: res.stats.turns };
  if (!res.won) {
    run.hp = 0;
    const killer = c.enemies.find((e) => e.alive) || c.enemies[0];
    run.deathBy = killer ? ENEMIES[killer.id].name : 'Heaven';
    run.combat = null;
    return endLife(run, 'death');
  }
  run.maxHp = res.maxHp;
  run.hp = Math.min(res.hp, run.maxHp);
  const killed = c.enemies.filter((e) => !e.alive).length;
  run.stats.kills += killed;
  if (kind === 'elite') run.stats.elites++;
  if (run.combatMeta.enemies.some((id) => ENEMIES[id].rival)) { run.stats.killedRival++; run.flags.rivalDefeated = (run.flags.rivalDefeated || 0) + 1; chronicle(run, 'You defeated Bai Zhaoyang, the Ledger\'s chosen.'); run.gaze = clampGaze(run.gaze + 6); }
  // after-combat healing treasures and Decrees
  for (const m of runMods(run)) {
    const h = m.afterCombatHeal;
    if (h) run.hp = Math.min(run.maxHp, run.hp + Math.round(h * realmDef(run).potency * scrutinyMods(run.scrutiny).healMul));
  }
  relicRunHook(run, 'afterCombat', { killed, kind });
  const after = run.combatMeta.after;
  run.combat = null;
  if (kind === 'boss') {
    if (run.combatMeta.enemies[0] === 'the_ledger') return endLife(run, 'transcend');
    return beginBreakthrough(run);
  }
  makeReward(run, kind, after);
}

export function clampGaze(g) { return Math.max(0, Math.min(100, g)); }

// ---------------------------------------------------------------- rewards
function relicStoneMul(run) {
  return runMul(run, 'stoneMul') * scrutinyMods(run.scrutiny).stoneMul;
}

export function makeReward(run, kind, after = {}) {
  const r = rng(run, 'loot');
  const f = stoneFactor(run);
  const base = kind === 'elite' ? r.range(30, 40) : kind === 'boss' ? r.range(60, 75) : r.range(14, 22);
  const stones = Math.round(base * f * relicStoneMul(run));
  run.stones += stones;
  run.stats.stonesEarned += stones;
  let extra = 0;
  if (after.stones) { extra = Math.round(after.stones * f); run.stones += extra; }
  if (after.purge) { run.deck = run.deck.filter((c) => CARDS[c.id].path !== 'curse'); chronicle(run, 'Purged your afflictions.'); }
  const rw = { kind, stones: stones + extra, cards: rollCardChoices(run, kind), relic: null, cardTaken: false, relicTaken: false, purged: !!after.purge };
  if (runFlag(run, 'forkCard')) {
    const fresh = run.unlockedPaths.filter((p) => PATHS[p] && !run.paths[p]);
    const id = fresh.length ? rollCardChoices(run, kind, { n: 1, path: r.pick(fresh) })[0] : null;
    if (id && !rw.cards.includes(id)) rw.cards.push(id);
  }
  if (kind === 'elite' || after.relic) rw.relic = after.relic || rollRelic(run, kind === 'elite' ? null : 'rare');
  if (r.chance(kind === 'elite' ? 0.7 : kind === 'battle' ? 0.35 : 0)) rw.pill = rollPill(run);
  run.reward = rw;
  run.screen = 'reward';
}

export function rewardChoices(run) {
  let n = 3;
  const C = CONSTITUTIONS[run.constitution];
  if (C.run && C.run.rewardChoices) n = C.run.rewardChoices;
  for (const id of run.decrees || []) { const d = DECREES[id] && DECREES[id].run; if (d && d.rewardChoices) n += d.rewardChoices; }
  return n;
}

export function rollCardChoices(run, kind = 'battle', opts = {}) {
  const r = rng(run, 'loot');
  const n = opts.n || rewardChoices(run);
  const out = [];
  const paths = run.unlockedPaths.filter((p) => PATHS[p]);
  const onePath = runFlag(run, 'onePath') ? mainPath(run) : null; // Decree of One Road
  for (let k = 0; k < n * 4 && out.length < n; k++) {
    const rar = opts.rarity || rollRarity(r, kind);
    let path;
    const roll = r.next();
    if (opts.path) path = opts.path;
    else if (roll < 0.18) path = 'neutral';
    else if (onePath) path = onePath;
    else if (roll < 0.33) path = r.pick(paths);
    else path = r.weighted(paths, (p) => 1 + (run.paths[p] || 0) * 2);
    const pool = CARD_LIST.filter((c) => c.path === path && c.rarity === rar && (c.realm || 1) <= run.realm + (opts.sealedOk ? 2 : 0) && !out.includes(c.id));
    if (!pool.length) continue;
    const pick = r.weighted(pool, (c) => ((c.realm || 1) >= run.realm - 1 ? 2 : 1));
    out.push(pick.id);
  }
  return out;
}

function rollRarity(r, kind) {
  const x = r.next();
  if (kind === 'boss') return x < 0.5 ? 'rare' : 'uncommon';
  if (kind === 'elite') return x < 0.17 ? 'rare' : x < 0.6 ? 'uncommon' : 'common';
  return x < 0.07 ? 'rare' : x < 0.4 ? 'uncommon' : 'common';
}

export function rollRelic(run, rarity, pathBias = true) {
  const r = rng(run, 'loot');
  const rar = rarity || (r.next() < 0.5 ? 'common' : r.next() < 0.75 ? 'uncommon' : 'rare');
  const realmOk = (x) => (x.minRealm || 1) <= run.realm; // realm-gated treasures (minRealm) only appear once you reach it
  let pool = Object.entries(RELICS).filter(([id, x]) => x.rarity === rar && realmOk(x) && !run.relics.includes(id) && (!x.path || run.unlockedPaths.includes(x.path)));
  if (!pool.length) pool = Object.entries(RELICS).filter(([id, x]) => ['common', 'uncommon', 'rare'].includes(x.rarity) && realmOk(x) && !run.relics.includes(id));
  if (!pool.length) return null;
  const pick = r.weighted(pool, ([, x]) => (pathBias && x.path && run.paths[x.path] ? 3 : 1) * (x.minRealm ? 2 : 1));
  return pick[0];
}

export function takeRewardCard(run, id) {
  const rw = run.reward;
  if (!rw || rw.cardTaken || !rw.cards.includes(id)) return false;
  addCardToDeck(run, id);
  rw.cardTaken = true;
  run.stats.cardsTaken++;
  return true;
}
export function rerollReward(run) {
  const rw = run.reward;
  if (!rw || rw.cardTaken || run.rerolls <= 0) return false;
  run.rerolls--;
  rw.cards = rollCardChoices(run, rw.kind);
  return true;
}
export function takeRewardRelic(run) {
  const rw = run.reward;
  if (!rw || rw.relicTaken || !rw.relic) return false;
  gainRelic(run, rw.relic);
  rw.relicTaken = true;
  return true;
}
export function gainRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  const R = RELICS[id];
  chronicle(run, `Obtained the treasure ${R.name}.`);
  if (R.run && R.run.maxHp) { run.maxHp += R.run.maxHp; run.hp += R.run.maxHp; }
  if (R.run && typeof R.run.onGain === 'function') R.run.onGain(run, RUN_HELPERS);
}

/** Boss treasures: offered as a pick-one-of-three after the Tribulations of these realms. */
export const BOSS_RELIC_REALMS = [3, 6];
export function rollBossRelics(run, n = 3) {
  const pool = Object.keys(RELICS).filter((id) => RELICS[id].rarity === 'boss' && !run.relics.includes(id));
  return rng(run, 'loot').sample(pool, n);
}
export function takeBossRelic(run, id) {
  const rw = run.reward;
  if (!rw || !rw.bossRelics || rw.bossTaken || !rw.bossRelics.includes(id)) return false;
  rw.bossTaken = id;
  gainRelic(run, id);
  return true;
}
export function leaveReward(run) {
  const rw = run.reward;
  run.reward = null;
  if (rw && rw.next === 'newRealm') { run.screen = 'map'; return; }
  returnToMap(run);
}

export function returnToMap(run) {
  run.screen = 'map';
  // pending scheduled future event as "then" from forced flow
  const f = run.future.find((x) => x.done && x.then && !x.thenDone);
  if (f) { f.thenDone = true; if (f.then.type) enterNode(run, f.then); }
}

// ---------------------------------------------------------------- rest (seclusion)
export function restAction(run, action, arg) {
  if (run.screen !== 'rest' || run.rest.done) return false;
  const used = run.rest.used || (run.rest.used = []);
  if (used.includes(action) || (action === 'heal' && !canRecuperate(run))) return false;
  const mods = scrutinyMods(run.scrutiny);
  if (action === 'heal') {
    const h = Math.round(run.maxHp * 0.3 * mods.healMul);
    run.hp = Math.min(run.maxHp, run.hp + h);
    restSpent(run, 'heal', `You recover ${h} HP.`);
    const extra = relicRunHook(run, 'onRecuperate');
    if (extra) run.rest.lines.push(extra);
  } else if (action === 'refine') {
    run.prompt = { kind: 'refine', count: 1, back: 'rest', source: 'rest' };
    run.screen = 'prompt';
    return true;
  } else if (action === 'contemplate') {
    const main = mainPath(run) || 'neutral';
    run.rest.done = true;
    run.reward = { kind: 'contemplate', stones: 0, cards: rollCardChoices(run, 'elite', { path: main }), relic: null, cardTaken: false, relicTaken: false };
    run.screen = 'reward';
    return true;
  }
  return true;
}
export function leaveRest(run) { run.rest = null; returnToMap(run); }
export function canRecuperate(run) { return !runFlag(run, 'noRecuperate'); }
/** How many different actions a rest site allows (Meditation Mat: 2). */
export function restActions(run) { return Math.max(1, runSum(run, 'restActions')); }
function restSpent(run, action, result) {
  const rs = run.rest;
  (rs.used || (rs.used = [])).push(action);
  (rs.lines || (rs.lines = [])).push(result);
  rs.result = result;
  if (rs.used.length >= restActions(run)) rs.done = true;
}

export function mainPath(run) {
  let best = null, bv = 0;
  for (const [p, v] of Object.entries(run.paths)) if (v > bv && PATHS[p]) { best = p; bv = v; }
  return best;
}

// ---------------------------------------------------------------- deck prompts
/** kinds: remove | refine | transform | duplicate */
export function promptCandidates(run, kind) {
  return run.deck.filter((c) => {
    const d = CARDS[c.id];
    if (kind === 'refine') return !c.up && d.upgrades;
    if (kind === 'duplicate') return d.path !== 'curse';
    if (kind === 'transform') return true;
    return true;
  });
}

export function resolvePrompt(run, uid, branch) {
  const pr = run.prompt;
  if (!pr) return false;
  const inst = run.deck.find((c) => c.uid === uid);
  if (uid != null && !inst) return false;
  if (inst) {
    const d = CARDS[inst.id];
    if (pr.kind === 'remove') { removeCardFromDeck(run, uid); run.stats.removed++; }
    else if (pr.kind === 'refine') {
      if (inst.up || !d.upgrades) return false;
      inst.up = branch === 'b' && d.upgrades.b && run.realm >= 3 ? 'b' : 'a';
    } else if (pr.kind === 'transform') {
      removeCardFromDeck(run, uid);
      const r = rng(run, 'loot');
      const pool = CARD_LIST.filter((c) => c.path !== 'curse' && c.rarity !== 'starter' && c.rarity !== 'special' && (c.realm || 1) <= run.realm && c.id !== inst.id && (c.path === 'neutral' || run.unlockedPaths.includes(c.path)));
      addCardToDeck(run, r.pick(pool).id);
    } else if (pr.kind === 'duplicate') { addCardToDeck(run, inst.id, inst.up); }
  }
  pr.count--;
  if (pr.count > 0 && uid != null) return true;
  run.prompt = null;
  if (pr.back === 'rest') { restSpent(run, 'refine', inst ? `You refine ${CARDS[inst.id].name}.` : 'You sit in silence.'); run.screen = 'rest'; }
  else if (pr.back === 'market') { run.screen = 'market'; }
  else if (pr.back === 'event') { run.screen = 'event'; }
  else returnToMap(run);
  return true;
}

// ---------------------------------------------------------------- market
export function priceOf(run, kind, rarity) {
  const base = { card: { common: 45, uncommon: 70, rare: 120 }, relic: { common: 140, uncommon: 190, rare: 250, special: 300 } }[kind][rarity] || 100;
  let p = base * (1 + 0.22 * (run.realm - 1));
  for (const id of run.relics) { const d = RELICS[id] && RELICS[id].run && RELICS[id].run.discount; if (d) p *= 1 - d; }
  if (run.renown >= 3) p *= 0.9;
  return Math.round(p * runMul(run, 'priceMul'));
}

export function openMarket(run) {
  const r = rng(run, 'loot');
  const cards = [];
  const ids = new Set();
  for (let k = 0; k < 10 && cards.length < 5; k++) {
    const opts = rollCardChoices(run, k < 2 ? 'elite' : 'battle', { n: 1 });
    const id = opts[0];
    if (!id || ids.has(id)) continue;
    ids.add(id);
    cards.push({ id, price: Math.round(priceOf(run, 'card', CARDS[id].rarity) * (0.85 + r.next() * 0.3)), sold: false });
  }
  const pills = [];
  for (let k = 0; k < 6 && pills.length < 3; k++) {
    const id = rollPill(run);
    if (!pills.some((x) => x.id === id)) pills.push({ id, price: pillPrice(run, id), sold: false });
  }
  const relics = [];
  for (let k = 0; k < 2; k++) {
    const id = rollRelic(run, k === 0 ? 'common' : r.chance(0.6) ? 'uncommon' : 'rare');
    if (id && !relics.some((x) => x.id === id)) relics.push({ id, price: priceOf(run, 'relic', RELICS[id].rarity), sold: false });
  }
  run.market = { cards, relics, pills, removePrice: runFlag(run, 'freeRemoval') ? 0 : Math.round((60 + 25 * (run.flags.removals || 0)) * (1 + 0.15 * (run.realm - 1))), removed: false, black: run.infamy >= 2, bought: false };
  if (run.market.black) {
    run.market.forbidden = { id: rng(run, 'loot').pick(['bl_life', 'defy_heaven', 'reverse_meridian', 'bl_undying', 'sw_severing'].filter((x) => CARDS[x])), price: Math.round(priceOf(run, 'card', 'rare') * 0.8), sold: false };
  }
  run.screen = 'market';
}

export function buy(run, kind, idx) {
  const m = run.market;
  if (!m) return false;
  const ok = buyItem(run, m, kind, idx);
  if (ok) m.bought = true;
  return ok;
}
function buyItem(run, m, kind, idx) {
  if (kind === 'card' || kind === 'forbidden') {
    const it = kind === 'card' ? m.cards[idx] : m.forbidden;
    if (!it || it.sold || run.stones < it.price) return false;
    run.stones -= it.price; it.sold = true; addCardToDeck(run, it.id);
    if (kind === 'forbidden') { run.gaze = clampGaze(run.gaze + 4); run.infamy++; }
    return true;
  }
  if (kind === 'relic') {
    const it = m.relics[idx];
    if (!it || it.sold || run.stones < it.price) return false;
    run.stones -= it.price; it.sold = true; gainRelic(run, it.id);
    return true;
  }
  if (kind === 'pill') {
    const it = m.pills && m.pills[idx];
    if (!it || it.sold || run.stones < it.price || !pillRoom(run)) return false;
    run.stones -= it.price; it.sold = true; gainPill(run, it.id);
    return true;
  }
  if (kind === 'remove') {
    if (m.removed || run.stones < m.removePrice) return false;
    run.stones -= m.removePrice; m.removed = true; run.flags.removals = (run.flags.removals || 0) + 1;
    run.prompt = { kind: 'remove', count: 1, back: 'market' };
    run.screen = 'prompt';
    return true;
  }
  return false;
}
export function leaveMarket(run) {
  const m = run.market;
  run.market = null;
  if (m) relicRunHook(run, 'onLeaveMarket', !!m.bought);
  returnToMap(run);
}

// ---------------------------------------------------------------- pills
export function maxPillTier(run) { let t = 1; for (let i = 1; i < PILL_TIER_REALM.length; i++) if (run.realm >= PILL_TIER_REALM[i]) t = i; return t; }
/** Random pill: half the time from the highest tier unlocked by realm, otherwise any unlocked tier. */
export function rollPill(run, tier) {
  const r = rng(run, 'loot');
  const top = maxPillTier(run);
  const want = tier || (r.chance(0.5) ? top : r.int(1, top));
  const pool = PILL_LIST.filter((p) => p.tier === want);
  return r.pick(pool.length ? pool : PILL_LIST.filter((p) => p.tier === 1)).id;
}
export function pillPrice(run, id) {
  let p = PILLS[id].price * (1 + 0.22 * (run.realm - 1));
  for (const rid of run.relics) { const d = RELICS[rid] && RELICS[rid].run && RELICS[rid].run.discount; if (d) p *= 1 - d; }
  if (run.renown >= 3) p *= 0.9;
  return Math.round(p * runMul(run, 'priceMul'));
}
export function pillRoom(run) { return (run.pills || []).length < (run.pillSlots || 3); }
export function gainPill(run, id) {
  if (!run.pills) run.pills = [];
  if (!PILLS[id] || !pillRoom(run)) return false;
  run.pills.push(id);
  return true;
}
export function discardPill(run, idx) { if (!run.pills || !run.pills[idx]) return false; run.pills.splice(idx, 1); return true; }
export function takeRewardPill(run) {
  const rw = run.reward;
  if (!rw || !rw.pill || rw.pillTaken || !pillRoom(run)) return false;
  rw.pillTaken = true;
  return gainPill(run, rw.pill);
}
/** Use a pill outside combat (only pills with mapUse). */
export function canUsePillOnMap(run, idx) {
  const id = run.pills && run.pills[idx];
  const P = id && PILLS[id];
  return !!(P && P.mapUse && !run.combat && (!P.mapScreen || run.screen === 'map'));
}
export function usePillOnMap(run, idx) {
  if (!canUsePillOnMap(run, idx)) return false;
  const id = run.pills[idx];
  const P = PILLS[id];
  run.pills.splice(idx, 1);
  P.mapUse(eventApi(run));
  chronicle(run, `Swallowed a ${P.name}.`);
  return true;
}

// ---------------------------------------------------------------- events
export function pickEvent(run, secret) {
  const r = rng(run, 'event');
  const seen = run.flags.seenEvents || (run.flags.seenEvents = []);
  const pool = EVENTS.filter((ev) => {
    if (!!ev.secret !== !!secret) return false;
    if (ev.forced) return false;
    const [a, b] = ev.realms || [1, 9];
    if (run.realm < a || run.realm > b) return false;
    if (seen.includes(ev.id) && ev.once !== false) return false;
    if (ev.requires && !run.recall[ev.requires]) return false;
    if (ev.cond && !ev.cond(run)) return false;
    return true;
  });
  const ev = r.weighted(pool.length ? pool : EVENTS.filter((e) => e.id === 'ev_quiet_road'), (e) => e.weight || 1);
  return ev.id;
}

export function startEvent(run, id) {
  const ev = EVENTS.find((e) => e.id === id);
  (run.flags.seenEvents || (run.flags.seenEvents = [])).push(id);
  run.stats.events++;
  run.event = { id, page: 'start', result: null, done: false, log: [] };
  run.screen = 'event';
  if (ev.onEnter) ev.onEnter(eventApi(run));
}

export function eventChoices(run) {
  const ev = EVENTS.find((e) => e.id === run.event.id);
  const pg = ev.pages[run.event.page];
  const api = eventApi(run);
  const out = pg.choices.map((ch, i) => ({ i, text: typeof ch.text === 'function' ? ch.text(api) : ch.text, hint: typeof ch.hint === 'function' ? ch.hint(api) : ch.hint, ok: !ch.cond || ch.cond(api) }));
  if (strifeOffered(run)) out.push({ i: pg.choices.length, text: STRIFE_TEXT, hint: STRIFE_HINT, ok: true, strife: true });
  return out;
}
// Decree of Strife: the opening page of every encounter also offers an elite-strength fight.
export const STRIFE_TEXT = 'Draw your blade instead.';
export const STRIFE_HINT = 'Decree of Strife: fight an elite-strength foe for elite spoils.';
function strifeOffered(run) { return runFlag(run, 'eventFight') && run.event && !run.event.done && run.event.page === 'start'; }
export function eventText(run) {
  const ev = EVENTS.find((e) => e.id === run.event.id);
  const pg = ev.pages[run.event.page];
  return typeof pg.text === 'function' ? pg.text(eventApi(run)) : pg.text;
}

export function chooseEvent(run, i) {
  const ev = EVENTS.find((e) => e.id === run.event.id);
  const pg = ev.pages[run.event.page];
  if (i === pg.choices.length && strifeOffered(run)) {
    run.event = null;
    startEncounter(run, 'elite');
    run.combatMeta.strife = true;
    return true;
  }
  const ch = pg.choices[i];
  const api = eventApi(run);
  if (!ch || (ch.cond && !ch.cond(api))) return false;
  const out = ch.do ? ch.do(api) || {} : {};
  if (run.screen === 'end') return true;
  if (typeof out === 'string') { run.event.result = out; run.event.done = true; return true; }
  if (out.goto) { run.event.page = out.goto; run.event.result = out.text || null; return true; }
  if (out.fight) {
    run.event.done = true;
    startCombat(run, out.fight.enemies, out.fight.kind || 'battle', { after: out.fight.after || {} });
    return true;
  }
  if (out.prompt) {
    run.event.result = out.text || null;
    run.event.done = true;
    run.prompt = { kind: out.prompt, count: out.count || 1, back: 'event' };
    run.screen = 'prompt';
    return true;
  }
  if (out.reward) {
    run.event = null;
    run.reward = { kind: 'event', stones: 0, cards: out.reward.cards || [], relic: out.reward.relic || null, cardTaken: false, relicTaken: false };
    run.screen = 'reward';
    return true;
  }
  run.event.result = out.text || '…';
  run.event.done = true;
  return true;
}
export function leaveEvent(run) { run.event = null; returnToMap(run); }

/** The API events use to touch the run. */
export function eventApi(run) {
  const api = {
    run, realm: run.realm,
    r: rng(run, 'event'),
    flag: (k, v) => { if (v === undefined) return run.flags[k]; run.flags[k] = v; },
    stones: (n) => { const v = Math.round(n * (n > 0 ? stoneFactor(run) : stoneFactor(run))); run.stones = Math.max(0, run.stones + v); return Math.abs(v); },
    scaledStones: (n) => Math.round(n * stoneFactor(run)),
    hasStones: (n) => run.stones >= Math.round(n * stoneFactor(run)),
    hp: (n) => { const v = Math.round(n * realmDef(run).potency); run.hp = Math.max(1, Math.min(run.maxHp, run.hp + v)); return Math.abs(v); },
    hpPct: (p) => { const v = Math.round(run.maxHp * p); run.hp = Math.max(1, Math.min(run.maxHp, run.hp + v)); return Math.abs(v); },
    maxHp: (n) => { run.maxHp += n; run.hp = Math.max(1, Math.min(run.maxHp, run.hp + Math.max(0, n))); return n; },
    gaze: (n) => { if (n < 0 && runFlag(run, 'gazeLocked')) return; let g = n; for (const id of run.relics) { const x = RELICS[id] && RELICS[id].run; if (x && x.gazeMul && g > 0) g *= x.gazeMul; } const C = CONSTITUTIONS[run.constitution]; if (C.run && C.run.gazeMul && g > 0) g *= C.run.gazeMul; run.gaze = clampGaze(run.gaze + Math.round(g)); },
    renown: (n) => { run.renown = Math.max(0, run.renown + n); },
    infamy: (n) => { run.infamy = Math.max(0, run.infamy + n); },
    card: (id, up) => { addCardToDeck(run, id, up); return CARDS[id].name; },
    curse: (id) => { addCardToDeck(run, id); return CARDS[id].name; },
    hasCard: (pred) => run.deck.some((c) => pred(CARDS[c.id], c)),
    removeCard: (pred) => { const c = run.deck.find((x) => pred(CARDS[x.id], x)); if (c) removeCardFromDeck(run, c.uid); return c ? CARDS[c.id].name : null; },
    randomCard: (opts = {}) => { const ids = rollCardChoices(run, opts.kind || 'elite', { n: 1, ...opts }); if (ids[0]) addCardToDeck(run, ids[0]); return ids[0] ? CARDS[ids[0]].name : null; },
    cardChoices: (opts = {}) => rollCardChoices(run, opts.kind || 'elite', opts),
    relic: (id) => { const rid = id || rollRelic(run); if (rid) gainRelic(run, rid); return rid ? RELICS[rid].name : null; },
    rollRelic: (rar) => rollRelic(run, rar),
    hasRelic: (id) => run.relics.includes(id),
    schedule: (realm, event) => { run.future.push({ realm, event, done: false }); },
    chronicle: (t) => chronicle(run, t),
    mainPath: () => mainPath(run),
    unlockPath: (p) => { if (!run.unlockedPaths.includes(p)) run.unlockedPaths.push(p); },
    forbidden: () => { run.stats.forbidden++; },
    deckSize: () => run.deck.length,
    refineRandom: (n) => {
      const pool = rng(run, 'event').shuffle(run.deck.filter((c) => !c.up && CARDS[c.id].upgrades));
      const picked = pool.slice(0, n);
      for (const c of picked) c.up = 'a';
      return picked.length;
    },
    die: (cause) => { run.deathBy = cause; endLife(run, 'death'); },
    pill: (id) => { const pid = id || rollPill(run); return gainPill(run, pid) ? PILLS[pid].name : null; },
    /** open a deck prompt (remove/refine/transform/duplicate) that returns to the map */
    prompt: (kind, count = 1) => { run.prompt = { kind, count, back: 'map' }; run.screen = 'prompt'; },
    pastLife: run.pastLife,
  };
  return api;
}

// ---------------------------------------------------------------- breakthrough
export function beginBreakthrough(run) {
  const R = realmDef(run);
  run.stats.tribs++;
  const perfect = R.perfect ? !!R.perfect.check(run) : false;
  if (run.realm >= 9) {
    run.breakthrough = { from: 9, to: 9, final: true, perfect: false };
    run.screen = 'summit';
    return;
  }
  const to = run.realm + 1;
  const T = REALMS[to - 1];
  const bt = { from: run.realm, to, perfect, choice: null, done: false };
  // realm-specific choices
  if (T.id === 'seed') bt.choice = { kind: 'seed', options: Object.entries(run.paths).filter(([p, v]) => v > 0 && PATHS[p] && p !== 'neutral').sort((a, b) => b[1] - a[1]).map(([p]) => p).slice(0, 4) };
  if (T.id === 'law') bt.choice = { kind: 'law', options: pickFrom(run, LAWS, 3) };
  if (T.id === 'domain') bt.choice = { kind: 'domain', options: pickFrom(run, DOMAINS, 3) };
  if (bt.choice && bt.choice.kind === 'seed' && !bt.choice.options.length) bt.choice.options = ['sword'];
  run.breakthrough = bt;
  run.screen = 'breakthrough';
}

function pickFrom(run, table, n) {
  const r = rng(run, 'loot');
  const ids = Object.keys(table).filter((id) => !table[id].path || run.unlockedPaths.includes(table[id].path));
  const chosen = [];
  while (chosen.length < n && ids.length) {
    const pick = r.weighted(ids, (id) => (table[id].path && run.paths[table[id].path] ? 1 + run.paths[table[id].path] : 2));
    chosen.push(pick);
    ids.splice(ids.indexOf(pick), 1);
  }
  return chosen;
}

export function completeBreakthrough(run, choiceId) {
  const bt = run.breakthrough;
  if (!bt || bt.done) return false;
  if (bt.choice && !choiceId) return false;
  if (bt.choice) {
    if (!bt.choice.options.includes(choiceId)) return false;
    if (bt.choice.kind === 'seed') run.daoSeed = choiceId;
    if (bt.choice.kind === 'law') run.law = choiceId;
    if (bt.choice.kind === 'domain') run.domain = choiceId;
  }
  bt.done = true;
  run.realm = bt.to;
  const T = realmDef(run);
  const mods = scrutinyMods(run.scrutiny);
  run.maxHp += T.maxHpGain;
  run.hp = Math.min(run.maxHp, Math.max(run.hp, Math.round(run.hp + run.maxHp * mods.breakHeal)));
  if (runFlag(run, 'fullBreakHeal')) run.hp = run.maxHp;
  run.gaze = clampGaze(run.gaze + Math.round(applyGazeMul(run, bt.perfect ? 8 : 5)));
  chronicle(run, `Broke through to ${T.name} (${T.zh})${bt.perfect ? ' — a Perfect Breakthrough' : ''}.`);
  if (bt.perfect) run.stats.perfect++;
  const rwRelic = bt.perfect ? rollRelic(run, rng(run, 'loot').chance(0.5) ? 'rare' : 'uncommon') : null;
  genMap(run);
  run.breakthrough = null;
  run.reward = { kind: 'boss', stones: 0, cards: rollCardChoices(run, 'boss'), relic: rwRelic, cardTaken: false, relicTaken: false, next: 'newRealm', pill: rollPill(run, maxPillTier(run)) };
  if (BOSS_RELIC_REALMS.includes(bt.from)) { const b = rollBossRelics(run); if (b.length) run.reward.bossRelics = b; }
  const st = Math.round(70 * stoneFactor(run) * relicStoneMul(run));
  run.stones += st; run.reward.stones = st;
  run.screen = 'reward';
  return true;
}

function applyGazeMul(run, g) {
  let x = g;
  for (const id of run.relics) { const m = RELICS[id] && RELICS[id].run && RELICS[id].run.gazeMul; if (m) x *= m; }
  const C = CONSTITUTIONS[run.constitution];
  if (C.run && C.run.gazeMul) x *= C.run.gazeMul;
  return x;
}

// ---------------------------------------------------------------- summit / endings
export function trueEndingReady(run) {
  return run.relics.includes('ledger_corner') && run.gaze >= 90;
}
export function summitChoice(run, choice) {
  if (run.screen !== 'summit') return false;
  if (choice === 'ascend') return endLife(run, 'sovereign');
  if (choice === 'tear' && trueEndingReady(run)) {
    run.hp = run.maxHp;
    startCombat(run, ['the_ledger'], 'boss', { final: true });
    return true;
  }
  return false;
}

export function endLife(run, outcome) {
  run.end = { outcome, realm: run.realm, at: Date.now() };
  run.screen = 'end';
  if (outcome === 'death') chronicle(run, `Died in ${realmDef(run).name}, slain by ${run.deathBy}.`);
  if (outcome === 'sovereign') chronicle(run, 'Ascended the Sovereign\'s seat at the summit of the Nine Realms.');
  if (outcome === 'transcend') chronicle(run, 'Tore the Ledger of Heaven. Wrote a name where none had been.');
  return true;
}

export function abandonRun(run) { run.deathBy = 'your own hand (abandoned)'; return endLife(run, 'death'); }

export { createCombat };

/** What run-level treasure hooks may touch (relics.js cannot import this module). */
const RUN_HELPERS = {
  CARDS, PILLS, memAdd, realmDef, chronicle, stoneFactor, removeCardFromDeck, addSecrets, pillRoom, rollPill, gainPill,
};
