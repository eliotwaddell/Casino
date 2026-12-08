// Fortune Path 运 — Omens: seeded rolls tilted by Luck. A failed Omen grants 1 Luck (misfortune accumulates into fortune).
const P = 'fortune';

/** roll an omen. base: success chance 0..1. Each Luck adds 8%. On failure gain 1 Luck. */
export function omen(api, base) {
  const luck = api.st(api.p, 'luck');
  const chance = Math.min(0.95, base + 0.08 * luck);
  const ok = api.rng.next() < chance;
  api.log({ k: 'omen', ok, chance: Math.round(chance * 100) });
  if (!ok) api.apply(api.p, 'luck', 1);
  api.c.counters.omens = (api.c.counters.omens || 0) + 1;
  if (ok) api.c.counters.omenWins = (api.c.counters.omenWins || 0) + 1;
  return ok;
}

export const FORTUNE = [
  {
    id: 'fo_coin', name: 'Copper Coin Toss', zh: '掷铜钱', path: P, type: 'attack', rarity: 'starter', cost: 1, target: 'enemy',
    vals: { dmg: 5, dmg2: 12 }, text: '[Omen] 50%: deal {dmg2} damage. Otherwise deal {dmg}.', tags: ['omen'],
    upgrades: { a: { vals: { dmg: 7, dmg2: 15 } } },
    play(api, { v, target }) { api.attack(target, omen(api, 0.5) ? v.dmg2 : v.dmg); },
  },
  {
    id: 'fo_dice', name: 'Bone Dice', zh: '骨骰', path: P, type: 'skill', rarity: 'starter', cost: 1, target: 'none',
    vals: { blk: 4, blk2: 10 }, text: '[Omen] 50%: gain {blk2} Guard. Otherwise gain {blk} Guard and 1 Luck.', tags: ['omen', 'guard'],
    upgrades: { a: { vals: { blk: 6, blk2: 13 } } },
    play(api, { v }) { if (omen(api, 0.5)) api.guard(v.blk2); else { api.guard(v.blk); api.apply(api.p, 'luck', 1); } },
  },
  {
    id: 'fo_charm', name: 'Lucky Red Charm', zh: '红福符', path: P, type: 'skill', rarity: 'common', cost: 0, target: 'none',
    vals: { l: 2 }, text: 'Gain {l} [Luck].', upgrades: { a: { vals: { l: 3 } } },
    play(api, { v }) { api.apply(api.p, 'luck', v.l); },
  },
  {
    id: 'fo_double', name: 'Double or Nothing', zh: '孤注一掷', path: P, type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy',
    vals: { dmg: 24 }, text: '[Omen] 40%: deal {dmg} damage twice. Otherwise deal nothing.', tags: ['omen'],
    upgrades: { a: { vals: { dmg: 30 } } },
    play(api, { v, target }) { if (omen(api, 0.4)) api.attack(target, v.dmg, { hits: 2 }); },
  },
  {
    id: 'fo_spend', name: 'Cash In the Stars', zh: '兑星', path: P, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { per: 5 }, text: 'Spend all [Luck]: deal {per} damage per Luck spent (before cultivation).', tags: ['finisher'],
    upgrades: { a: { vals: { per: 7 } } },
    play(api, { v, target }) { const l = api.st(api.p, 'luck'); api.setSt(api.p, 'luck', 0); api.attack(target, v.per * l); },
  },
];
