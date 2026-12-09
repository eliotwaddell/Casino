// Fortune Path 运 — Omens: seeded rolls tilted by Luck. A failed Omen grants 1 Luck (misfortune accumulates into fortune).
// Omen hooks (statuses on the player and relics): modOmen(api, s, chance) -> chance; onOmen(api, s, { ok, forced }).
// Rigging: 'rigged' stacks force the next Omens to succeed; 'loadedDice' makes the first N Omens each turn succeed;
// 'secondChance' rerolls the next failed Omen this turn.
import { STATUSES } from '../statuses.js';
import { RELICS } from '../relics.js';

const P = 'fortune';

function omenSources(api) {
  const out = [];
  for (const id of api.c.relics) if (RELICS[id]) out.push({ def: RELICS[id], kind: 'relic', id, owner: api.p, n: 1 });
  for (const [k, n] of Object.entries(api.p.st)) if (n && STATUSES[k]) out.push({ def: STATUSES[k], kind: 'status', id: k, owner: api.p, n });
  return out;
}

/** current success chance (0..0.95) of an Omen with base chance `base`, after Luck and hooks */
export function omenChance(api, base) {
  let chance = base + 0.08 * api.st(api.p, 'luck');
  for (const s of omenSources(api)) if (s.def.modOmen) chance = s.def.modOmen(api, s, chance);
  return Math.max(0, Math.min(0.95, chance));
}

/** roll an omen. base: success chance 0..1. Each Luck adds 8%. On failure gain 1 Luck. */
export function omen(api, base) {
  const c = api.c;
  const p = api.p;
  const chance = omenChance(api, base);
  if (c.counters.omenTurnNo !== c.turn) { c.counters.omenTurnNo = c.turn; c.counters.omenTurnCount = 0; c.counters.omenTurnFails = 0; }
  c.counters.omenTurnCount++;
  let ok = false;
  let forced = false;
  if (p.st.rigged) { api.apply(p, 'rigged', -1); ok = true; forced = true; }
  else if (p.st.loadedDice && c.counters.omenTurnCount <= p.st.loadedDice) { ok = true; forced = true; }
  else {
    ok = api.rng.next() < chance;
    if (!ok && p.st.secondChance) { api.apply(p, 'secondChance', -1); api.say('Second glance — the omen is read again.'); ok = api.rng.next() < chance; }
  }
  api.log({ k: 'omen', ok, chance: forced ? 100 : Math.round(chance * 100) });
  if (!ok) { api.apply(p, 'luck', 1); c.counters.omenTurnFails = (c.counters.omenTurnFails || 0) + 1; }
  c.counters.lastOmenOk = ok;
  c.counters.omens = (c.counters.omens || 0) + 1;
  if (ok) c.counters.omenWins = (c.counters.omenWins || 0) + 1;
  for (const s of omenSources(api)) if (s.def.onOmen) s.def.onOmen(api, s, { ok, forced });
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
  // ---- common ----
  {
    id: 'fo_gilded', name: 'Gilded Palm', zh: '金掌', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 7, l: 1 }, text: 'Deal {dmg} damage. Gain {l} [Luck].',
    upgrades: { a: { vals: { dmg: 9, l: 2 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); api.apply(api.p, 'luck', v.l); },
  },
  {
    id: 'fo_coin_rain', name: 'Rain of Coins', zh: '钱雨', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'none',
    vals: { dmg: 3, dmg2: 6 }, text: 'Three times: deal {dmg} damage to a random foe. Each hit is an [Omen] 50%: on success it deals {dmg2} instead.', tags: ['omen'],
    upgrades: { a: { vals: { dmg: 4, dmg2: 8 } } },
    play(api, { v }) { for (let i = 0; i < 3 && !api.over(); i++) api.attack(null, omen(api, 0.5) ? v.dmg2 : v.dmg); },
  },
  {
    id: 'fo_hedge', name: 'Hedge the Bet', zh: '对冲', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 5, per: 1, cap: 10 }, text: 'Gain {blk} Guard, plus {per} more for each [Luck] you hold (counts up to {cap}). Keeps your Luck.', tags: ['guard'],
    upgrades: { a: { vals: { blk: 7, per: 2 } } },
    play(api, { v }) { api.guard(v.blk + v.per * Math.min(v.cap, api.st(api.p, 'luck'))); },
  },
  {
    id: 'fo_tortoise', name: 'Tortoise-Shell Reading', zh: '龟卜', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 6, d: 2 }, text: 'Gain {blk} Guard. [Omen] 50%: draw {d}.', tags: ['omen', 'guard'],
    upgrades: { a: { vals: { blk: 8, d: 3 } } },
    play(api, { v }) { api.guard(v.blk); if (omen(api, 0.5)) api.draw(v.d); },
  },
  {
    id: 'fo_ill_omen', name: 'Ill Omen', zh: '凶兆', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'enemy',
    vals: { ex: 2, sp: 1 }, text: '[Omen] 50%: apply {ex} [Exposed] and {sp} [Sapped]. Otherwise apply {sp} [Sapped].', tags: ['omen'],
    upgrades: { a: { vals: { ex: 3, sp: 2 } } },
    play(api, { v, target }) { if (omen(api, 0.5)) api.apply(target, 'exposed', v.ex); api.apply(target, 'sapped', v.sp); },
  },
  {
    id: 'fo_second_glance', name: 'Second Glance', zh: '再卜', path: P, type: 'skill', rarity: 'common', cost: 0, target: 'none',
    vals: { n: 1, d: 1 }, text: 'This turn, the next {n} failed [Omen](s) are rolled again. Draw {d}.',
    upgrades: { a: { vals: { n: 2 } } },
    play(api, { v }) { api.apply(api.p, 'secondChance', v.n); api.draw(v.d); },
  },
  // ---- uncommon ----
  {
    id: 'fo_loaded', name: 'Loaded Dice', zh: '灌铅骰', path: P, type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { n: 1 }, text: 'The first {n} [Omen](s) you roll each turn always succeed.',
    upgrades: { a: { cost: 0 } },
    play(api, { v }) { api.apply(api.p, 'loadedDice', v.n); },
  },
  {
    id: 'fo_rigged', name: 'Rigged Table', zh: '做局', path: P, type: 'skill', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { n: 2, d: 1 }, text: 'Your next {n} [Omen]s are certain to succeed. Draw {d}.',
    upgrades: { a: { vals: { n: 3 } } },
    play(api, { v }) { api.apply(api.p, 'rigged', v.n); api.draw(v.d); },
  },
  {
    id: 'fo_borrowed', name: 'Borrowed Luck', zh: '借运', path: P, type: 'skill', rarity: 'uncommon', cost: 0, target: 'none',
    vals: { l: 5, debt: 4, hp: 3 }, text: 'Gain {l} [Luck]. Next turn, repay {debt} Luck; lose {hp} HP for each Luck you cannot repay.',
    upgrades: { a: { vals: { l: 7 } } },
    play(api, { v }) { api.apply(api.p, 'luck', v.l); api.apply(api.p, 'luckDebt', v.debt); },
  },
  {
    id: 'fo_alchemy', name: 'Coins into Breath', zh: '化财为气', path: P, type: 'skill', rarity: 'uncommon', cost: 0, target: 'none',
    vals: { max: 6 }, text: 'Draw 1. Then spend up to {max} [Luck]: for every 3 spent, gain 1 Qi and draw 1 more.',
    upgrades: { a: { vals: { max: 9 } } },
    play(api, { v }) {
      api.draw(1);
      const n = Math.floor(Math.min(v.max, api.st(api.p, 'luck')) / 3);
      if (!n) return;
      api.apply(api.p, 'luck', -3 * n);
      api.qi(n); api.draw(n);
    },
  },
  // ---- rare ----
  {
    id: 'fo_jackpot', name: 'Jackpot', zh: '满堂彩', path: P, type: 'attack', rarity: 'rare', cost: 'x', target: 'enemy', realm: 3,
    vals: { dmg: 6, pc: 25 }, text: 'Deal {dmg} damage X times. Then [Omen] {pc}%: JACKPOT — deal it X more times, plus once per 2 [Luck] you hold.', tags: ['omen', 'finisher'],
    upgrades: { a: { vals: { dmg: 8 } } },
    play(api, { v, target, x }) {
      if (x > 0) api.attack(target, v.dmg, { hits: x });
      if (api.over()) return;
      const luck = api.st(api.p, 'luck');
      if (omen(api, v.pc / 100)) {
        api.say('JACKPOT!');
        const hits = x + Math.floor(luck / 2);
        if (hits > 0) api.attack(target, v.dmg, { hits });
      }
    },
  },
  {
    id: 'fo_favoured', name: 'Heaven\'s Favourite', zh: '天眷', path: P, type: 'power', rarity: 'rare', cost: 2, target: 'none', realm: 4,
    vals: { l: 1 }, text: 'Successful [Omen]s also grant {l} [Luck]. Luck now grows whether you win or lose.',
    upgrades: { a: { cost: 1 } },
    play(api, { v }) { api.apply(api.p, 'favoured', v.l); },
  },
  {
    id: 'fo_hundred', name: 'Hundred Omens Strike', zh: '百兆击', path: P, type: 'attack', rarity: 'rare', cost: 2, target: 'enemy', realm: 5,
    vals: { dmg: 3, cap: 15 }, text: 'Deal {dmg} damage once for each [Omen] you have rolled this battle (up to {cap} times).',
    upgrades: { a: { vals: { dmg: 4 } } },
    play(api, { v, target }) { const n = Math.min(v.cap, api.c.counters.omens || 0); if (n > 0) api.attack(target, v.dmg, { hits: n }); },
  },
  {
    id: 'fo_lottery', name: 'Heaven\'s Lottery', zh: '天彩', path: P, type: 'skill', rarity: 'rare', cost: 1, target: 'none', realm: 6,
    vals: { pc: 50, blk: 12, dmg: 15 },
    text: 'Roll three [Omen]s at {pc}%. Prizes stack with each success — 0: gain {blk} Guard. 1: also gain 2 Qi and draw 2. 2: also deal {dmg} damage to ALL foes. 3: JACKPOT — everything twice. [Consume].',
    tags: ['omen'], consume: true,
    upgrades: { a: { vals: { pc: 60 } } },
    play(api, { v }) {
      let wins = 0;
      for (let i = 0; i < 3; i++) if (omen(api, v.pc / 100)) wins++;
      const times = wins === 3 ? 2 : 1;
      if (wins === 3) api.say('Heaven\'s Lottery: JACKPOT!');
      for (let k = 0; k < times && !api.over(); k++) {
        api.guard(v.blk);
        if (wins >= 1) { api.qi(2); api.draw(2); }
        if (wins >= 2) api.attackAll(v.dmg);
      }
    },
  },
];


// ---- Phase 5: Fortune archetypes.
// Many omens (roll often, profit from success): Yarrow Stalks, Auspicious Clouds Descend, Sure Thing, Fortune Deferred.
// Misfortune (profit from failed omens): Calamity Star, Broken Mirror.
// Hoard (sit on a pile of Luck instead of spending it): Three-Legged Golden Toad, Turn Heaven and Earth.
// Splash hooks: Dice Cut From Bone (Blood: Offering), Fox Spirit's Wager (Soul: Summon), Fortune Deferred (Time: Delay).
const fsrc = (id) => ({ type: 'card', id });
FORTUNE.push(
  {
    id: 'fo_yarrow', name: 'Yarrow Stalks', zh: '揲蓍', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 6 }, text: 'Roll two [Omen]s at 50%. Gain {blk} Guard for each success.', tags: ['omen', 'guard'],
    upgrades: { a: { vals: { blk: 8 } } },
    play(api, { v }) { for (let i = 0; i < 2; i++) if (omen(api, 0.5)) api.guard(v.blk); },
  },
  {
    id: 'fo_calamity', name: 'Calamity Star', zh: '灾星照命', path: P, type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { dmg: 5 }, text: 'Whenever an [Omen] fails, deal {dmg} damage to a random foe.',
    upgrades: { a: { cost: 0 } },
    play(api, { v }) { api.apply(api.p, 'calamityStar', v.dmg); },
  },
  {
    id: 'fo_broken_mirror', name: 'Broken Mirror', zh: '破镜', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { pc: 25, dmg: 6, dmg2: 18 }, text: '[Omen] {pc}%: deal {dmg2} damage. Otherwise deal {dmg} damage and draw 1.', tags: ['omen'],
    upgrades: { a: { vals: { dmg: 8, dmg2: 22 } }, b: { name: 'Mended Mirror', vals: { pc: 50, dmg: 6, dmg2: 14 } } },
    play(api, { v, target }) {
      if (omen(api, v.pc / 100)) api.attack(target, v.dmg2);
      else { api.attack(target, v.dmg); api.draw(1); }
    },
  },
  {
    id: 'fo_toad', name: 'Three-Legged Golden Toad', zh: '三足金蟾', path: P, type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { l: 1 }, text: 'At the start of your turn, gain {l} [Luck].',
    upgrades: { a: { innate: true, text: '[Innate]. At the start of your turn, gain {l} [Luck].' } },
    play(api, { v }) { api.apply(api.p, 'goldenToad', v.l); },
  },
  {
    id: 'fo_reversal', name: 'Turn Heaven and Earth', zh: '运转乾坤', path: P, type: 'attack', rarity: 'rare', cost: 2, target: 'enemy', realm: 3,
    vals: { dmg: 8, per: 2, cap: 15 }, text: 'Deal {dmg} damage, +{per} for each [Luck] you hold (counts up to {cap}). Keeps your Luck.',
    upgrades: { a: { vals: { dmg: 10, per: 3 } } },
    play(api, { v, target }) { api.attack(target, v.dmg + v.per * Math.min(v.cap, api.st(api.p, 'luck'))); },
  },
  {
    id: 'fo_deferred', name: 'Fortune Deferred', zh: '来日方长', path: P, type: 'attack', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { dmg: 8, t: 2 }, text: '[Delay] {t}: roll three [Omen]s at 50%. Deal {dmg} damage to ALL foes for each success.', tags: ['delay', 'omen'],
    upgrades: { a: { vals: { dmg: 11 } } },
    play(api, { v }) { api.schedule(v.t, `Fortune Deferred (${v.dmg})`, fsrc('fo_deferred'), { dmg: v.dmg }); },
    onDelay(api, d) { for (let i = 0; i < 3 && !api.over(); i++) if (omen(api, 0.5)) api.attackAll(d.dmg); },
  },
  {
    id: 'fo_bone_dice', name: 'Dice Cut From Bone', zh: '削骨为骰', path: P, type: 'skill', rarity: 'common', cost: 0, target: 'none',
    vals: { hp: 3, l: 3 }, text: '[Offering] {hp}. Gain {l} [Luck].', tags: ['offering'],
    upgrades: { a: { vals: { l: 4 } } },
    play(api, { v }) { api.offer(v.hp); api.apply(api.p, 'luck', v.l); },
  },
  {
    id: 'fo_fox', name: 'Fox Spirit\'s Wager', zh: '狐仙赌约', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { p: 1, p2: 2 }, text: '[Omen] 50%: [Summon] a Hungry Ghost (power {p2}). Otherwise [Summon] an Ember Wisp (power {p}).', tags: ['omen', 'summon'],
    upgrades: { a: { vals: { p: 2, p2: 3 } } },
    play(api, { v }) { if (omen(api, 0.5)) api.summon('ghost', v.p2); else api.summon('wisp', v.p); },
  },
  {
    id: 'fo_auspicious', name: 'Auspicious Clouds Descend', zh: '祥云降', path: P, type: 'power', rarity: 'rare', cost: 2, target: 'none', realm: 4,
    vals: { dmg: 4 }, text: 'Whenever an [Omen] succeeds, deal {dmg} damage to ALL foes.',
    upgrades: { a: { cost: 1 } },
    play(api, { v }) { api.apply(api.p, 'auspicious', v.dmg); },
  },
  {
    id: 'fo_sure_thing', name: 'Sure Thing', zh: '稳操胜券', path: P, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { dmg: 7 }, text: 'Deal {dmg} damage. If your last [Omen] this battle succeeded, deal it twice.',
    upgrades: { a: { vals: { dmg: 9 } } },
    play(api, { v, target }) { api.attack(target, v.dmg, { hits: api.c.counters.lastOmenOk ? 2 : 1 }); },
  },
);
