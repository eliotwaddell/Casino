// Sword Path 剑 — Edge (Attacks already played this turn), Sword Intent (persistent), Release (finishers).
const P = 'sword';
const intent = (api) => api.st(api.p, 'intent');

export const SWORD = [
  {
    id: 'sw_flicker', name: 'Flickering Blade', zh: '闪刃', path: P, type: 'attack', rarity: 'starter', cost: 1, target: 'enemy',
    vals: { dmg: 4 }, text: 'Deal {dmg} damage twice.', upgrades: { a: { vals: { dmg: 6 } } },
    play(api, { v, target }) { api.attack(target, v.dmg, { hits: 2 }); },
  },
  {
    id: 'sw_swallow', name: 'Rising Swallow', zh: '燕起', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 6, per: 3 }, text: 'Deal {dmg} damage, +{per} per [Edge].',
    upgrades: { a: { vals: { dmg: 7, per: 4 } }, b: { name: 'Falling Swallow', vals: { dmg: 12, per: 1 } } },
    play(api, { v, target }) { api.attack(target, v.dmg + v.per * api.edge()); },
  },
  {
    id: 'sw_drawn', name: 'Drawn Sword Stance', zh: '拔剑式', path: P, type: 'skill', rarity: 'starter', cost: 1, target: 'none',
    vals: { blk: 5, i: 2 }, text: 'Gain {blk} Guard. Gain {i} [Sword Intent].', tags: ['guard'],
    upgrades: { a: { vals: { blk: 7, i: 3 } } },
    play(api, { v }) { api.guard(v.blk); api.apply(api.p, 'intent', v.i); },
  },
  {
    id: 'sw_wind', name: 'Cutting Wind', zh: '裂风', path: P, type: 'attack', rarity: 'common', cost: 0, target: 'enemy',
    vals: { dmg: 3, e: 2 }, text: 'Deal {dmg} damage. If [Edge] is {e}+, draw 1.',
    upgrades: { a: { vals: { dmg: 5, e: 1 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); if (api.edge() >= v.e) api.draw(1); },
  },
  {
    id: 'sw_flurry', name: 'Thousand-Cut Flurry', zh: '千刃乱', path: P, type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy',
    vals: { dmg: 3, base: 2 }, text: 'Deal {dmg} damage {base} times, +1 time per [Edge].',
    upgrades: { a: { vals: { dmg: 4 } }, b: { name: 'Thousand-Cut Rain', vals: { dmg: 3, base: 3 }, cost: 1 } },
    play(api, { v, target }) { api.attack(target, v.dmg, { hits: v.base + api.edge() }); },
  },
  {
    id: 'sw_hidden', name: 'Hidden Edge', zh: '藏锋', path: P, type: 'skill', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { n: 1 }, text: 'Your next {n} Attack(s) this combat are played twice.',
    upgrades: { a: { cost: 0 } },
    play(api, { v }) { api.apply(api.p, 'echoBlade', v.n); },
  },
  {
    id: 'sw_gather', name: 'Gathering Intent', zh: '凝意', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { i: 4, d: 1 }, text: 'Gain {i} [Sword Intent]. Draw {d}.',
    upgrades: { a: { vals: { i: 6 } } },
    play(api, { v }) { api.apply(api.p, 'intent', v.i); api.draw(v.d); },
  },
  {
    id: 'sw_release', name: 'Heaven-Splitting Release', zh: '开天斩', path: P, type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy',
    vals: { dmg: 8, per: 3 }, text: 'Deal {dmg} damage +{per} per [Sword Intent]. Remove all Sword Intent.', tags: ['finisher'],
    upgrades: { a: { vals: { dmg: 10, per: 4 } }, b: { name: 'Sheathed Release', vals: { dmg: 8, per: 3 }, text: 'Deal {dmg} damage +{per} per [Sword Intent]. Remove HALF your Sword Intent.' } },
    play(api, { v, target, inst }) {
      const i = intent(api);
      api.c.counters.lastRelease = i;
      api.attack(target, v.dmg + v.per * i);
      const keep = inst.up === 'b' ? Math.floor(i / 2) : 0;
      api.setSt(api.p, 'intent', keep);
    },
  },
  {
    id: 'sw_heart', name: 'Sword Heart', zh: '剑心', path: P, type: 'power', rarity: 'rare', cost: 2, target: 'none',
    vals: { n: 1 }, text: 'Whenever you play an Attack, gain {n} [Sword Intent].',
    upgrades: { a: { cost: 1 } },
    play(api, { v }) { api.apply(api.p, 'swordHeart', v.n); },
  },
  {
    id: 'sw_dawn', name: 'Edge of Dawn', zh: '破晓', path: P, type: 'attack', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { dmg: 5, per: 2 }, text: 'Deal {dmg} damage to ALL foes, +{per} per [Edge].',
    upgrades: { a: { vals: { dmg: 7, per: 3 } } },
    play(api, { v }) { api.attackAll(v.dmg + v.per * api.edge()); },
  },
  {
    id: 'sw_parry', name: 'Parrying Blade', zh: '格剑', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 5, blk: 5 }, text: 'Deal {dmg} damage. Gain {blk} Guard.', tags: ['guard'],
    upgrades: { a: { vals: { dmg: 7, blk: 7 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); api.guard(v.blk); },
  },
  {
    id: 'sw_unbroken', name: 'Unbroken Line', zh: '连绵剑', path: P, type: 'power', rarity: 'rare', cost: 2, target: 'none', realm: 2,
    vals: {}, text: 'Each turn begins with 2 [Edge].', upgrades: { a: { cost: 1 } },
    play(api) { api.apply(api.p, 'unbroken', 1); api.c.edge += 2; },
  },
  {
    id: 'sw_steel', name: 'Intent Made Steel', zh: '意化钢', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 3, per: 2 }, text: 'Gain {blk} Guard, +{per} per [Sword Intent] (before cultivation).', tags: ['guard'],
    upgrades: { a: { vals: { blk: 5, per: 3 } } },
    play(api, { v }) { api.guard(v.blk + v.per * intent(api)); },
  },
  {
    id: 'sw_myriad', name: 'Myriad Swords Return', zh: '万剑归宗', path: P, type: 'attack', rarity: 'rare', cost: 3, target: 'none', realm: 5,
    vals: { dmg: 2 }, text: 'Deal {dmg} damage to random foes once for every Attack you have played this combat.',
    upgrades: { a: { vals: { dmg: 3 } } },
    play(api, { v }) { api.attack(null, v.dmg, { hits: Math.min(60, api.c.stats.attacks), randomEach: true }); },
  },
  {
    id: 'sw_single', name: 'Single Thought Sword', zh: '一念剑', path: P, type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy', realm: 3,
    vals: { dmg: 14 }, text: 'Deal {dmg} damage. If this is the first card you play this turn, deal double.',
    upgrades: { a: { vals: { dmg: 18 } } },
    play(api, { v, target }) { const first = api.c.turnPlays.length === 0; api.attack(target, first ? v.dmg * 2 : v.dmg); },
  },
  {
    id: 'sw_sheath', name: 'Sheath Meditation', zh: '归鞘', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 6, i: 2 }, text: '[Retain]. Gain {blk} Guard. If held through a turn, gain {i} [Sword Intent] when played... and now.', retain: true, tags: ['guard'],
    upgrades: { a: { vals: { blk: 8, i: 3 } } },
    play(api, { v }) { api.guard(v.blk); api.apply(api.p, 'intent', v.i); },
  },
  {
    id: 'sw_severing', name: 'Severing Line', zh: '断线', path: P, type: 'attack', rarity: 'rare', cost: 2, target: 'enemy', realm: 7,
    vals: { dmg: 24 }, text: 'Deal {dmg} damage. Ignores Guard. +4 per [Edge].', tags: ['finisher'],
    upgrades: { a: { vals: { dmg: 32 } } },
    play(api, { v, target }) { api.attack(target, v.dmg + 4 * api.edge(), { pierce: true }); },
  },
  {
    id: 'sw_echo_wind', name: 'Returning Wind Blade', zh: '回风剑', path: P, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { dmg: 7, e: 3 }, text: 'Deal {dmg} damage. If [Edge] is {e}+, return this to your hand.',
    upgrades: { a: { vals: { dmg: 9, e: 2 } } },
    play(api, { v, target, inst }) { api.attack(target, v.dmg); if (api.edge() >= v.e) inst.returnToHand = true; },
  },
  {
    id: 'sw_flowing', name: 'Flowing Cloud Form', zh: '行云式', path: P, type: 'power', rarity: 'uncommon', cost: 1, target: 'none', realm: 4,
    vals: {}, text: 'Every card you play adds [Edge], not only Attacks.', upgrades: { a: { cost: 0 } },
    play(api) { api.apply(api.p, 'flowing', 1); },
  },
  {
    id: 'sw_nine_heavens', name: 'Nine Heavens Sword Rain', zh: '九天剑雨', path: P, type: 'attack', rarity: 'rare', cost: 3, target: 'none', realm: 8,
    vals: { dmg: 6, i: 2 }, text: 'Deal {dmg} damage to ALL foes 9 times. Gain {i} [Sword Intent] per foe struck... per hit.',
    upgrades: { a: { vals: { dmg: 8 } } },
    play(api, { v }) { for (let i = 0; i < 9; i++) { api.attackAll(v.dmg); } api.apply(api.p, 'intent', v.i * 3); },
  },
  {
    id: 'sw_whetted', name: 'Whetted Mind', zh: '砺心', path: P, type: 'skill', rarity: 'common', cost: 0, target: 'none',
    vals: { i: 2 }, text: 'Gain {i} [Sword Intent]. Your next Attack this turn costs 0... no — [Edge] +1.',
    upgrades: { a: { vals: { i: 3 } } },
    play(api, { v }) { api.apply(api.p, 'intent', v.i); api.c.edge++; },
  },
];

// tidy texts that were drafted inline
const T = (id, text) => { SWORD.find((c) => c.id === id).text = text; };
T('sw_sheath', '[Retain]. Gain {blk} Guard and {i} [Sword Intent].');
T('sw_nine_heavens', 'Deal {dmg} damage to ALL foes 9 times. Gain {i}×3 [Sword Intent].');
T('sw_whetted', 'Gain {i} [Sword Intent]. Gain 1 [Edge].');
