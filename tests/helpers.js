// Shared test helpers (not a test file itself).
import { createCombat, makeApi } from '../src/core/combat.js';
import { makeRngState } from '../src/core/rng.js';
import { newMeta } from '../src/core/meta.js';

/** Build a combat with sensible defaults. deck: array of card ids. */
export function mkCombat(o = {}) {
  const deck = (o.deck || ['palm', 'palm', 'palm', 'palm', 'breath', 'breath', 'breath', 'breath']).map((id) => (typeof id === 'string' ? { id, up: null } : id));
  return createCombat({
    deck,
    hp: o.hp ?? 500,
    maxHp: o.maxHp ?? o.hp ?? 500,
    realm: o.realm || 1,
    relics: o.relics || [],
    law: o.law || null,
    domain: o.domain || null,
    constitution: o.constitution || null,
    daoSeed: o.daoSeed || null,
    gaze: o.gaze || 0,
    enemies: o.enemies || ['bandit'],
    kind: o.kind || 'battle',
    rng: makeRngState(o.seed || 'test-seed'),
    hpMul: o.hpMul || 1,
    dmgMul: o.dmgMul || 1,
    flags: o.flags || {},
    pills: o.pills || [],
    decrees: o.decrees || [],
  });
}

/** Replace the hand with fresh instances of the given card ids. Returns the hand. */
export function setHand(c, ids) {
  c.hand = ids.map((id) => (typeof id === 'string' ? { id, up: null, cuid: c.uidc++ } : { ...id, cuid: c.uidc++ }));
  return c.hand;
}

export function handIndex(c, id) { return c.hand.findIndex((x) => x.id === id); }

export function api(c) { return makeApi(c); }

/** Damage log entries (to a given key) since a log index. */
export function dmgSince(c, from, to) {
  return c.log.slice(from).filter((e) => e.k === 'dmg' && (!to || e.to === to));
}

export function fullMeta() {
  const meta = newMeta();
  meta.unlocked.paths = ['sword', 'blood', 'time', 'soul', 'fortune'];
  return meta;
}

export const clone = (x) => JSON.parse(JSON.stringify(x));
