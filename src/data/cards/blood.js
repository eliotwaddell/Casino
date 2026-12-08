// Blood Path 血 — Offering (pay HP), Bleed, Crimson (stronger at or below half HP), Drain (heal from damage).
const P = 'blood';

export const BLOOD = [
  {
    id: 'bl_palm', name: 'Crimson Palm', zh: '赤掌', path: P, type: 'attack', rarity: 'starter', cost: 1, target: 'enemy',
    vals: { dmg: 10, hp: 2 }, text: '[Offering] {hp}. Deal {dmg} damage.', tags: ['offering'],
    upgrades: { a: { vals: { dmg: 14 } } },
    play(api, { v, target }) { api.offer(v.hp); api.attack(target, v.dmg); },
  },
  {
    id: 'bl_veins', name: 'Open the Veins', zh: '开脉', path: P, type: 'skill', rarity: 'starter', cost: 1, target: 'enemy',
    vals: { b: 4 }, text: 'Apply {b} [Bleed].', upgrades: { a: { vals: { b: 6 } } },
    play(api, { v, target }) { api.apply(target, 'bleed', v.b); },
  },
  {
    id: 'bl_hemorrhage', name: 'Hemorrhage', zh: '崩血', path: P, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { m: 2 }, text: 'Deal damage equal to {m}× the target\'s [Bleed] (ignores cultivation).', tags: ['finisher'],
    upgrades: { a: { vals: { m: 3 } } },
    play(api, { v, target }) { api.attack(target, v.m * api.st(target, 'bleed'), { raw: true }); },
  },
  {
    id: 'bl_drink', name: 'Drinking Blade', zh: '饮血刀', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 7 }, text: 'Deal {dmg} damage. [Drain].', tags: ['drain'],
    upgrades: { a: { vals: { dmg: 10 } } },
    play(api, { v, target }) { api.attack(target, v.dmg, { drain: 0.5 }); },
  },
  {
    id: 'bl_price', name: 'Blood Price', zh: '血价', path: P, type: 'skill', rarity: 'common', cost: 0, target: 'none',
    vals: { hp: 3, q: 2 }, text: '[Offering] {hp}. Gain {q} Qi.', tags: ['offering'],
    upgrades: { a: { vals: { hp: 2 } } },
    play(api, { v }) { api.offer(v.hp); api.qi(v.q); },
  },
  {
    id: 'bl_rage', name: 'Crimson Rage', zh: '赤怒', path: P, type: 'skill', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { m: 2, mc: 4 }, text: 'Gain {m} [Might]. [Crimson]: gain {mc} instead.',
    upgrades: { a: { vals: { m: 3, mc: 5 } } },
    play(api, { v }) { api.apply(api.p, 'might', api.crimson() ? v.mc : v.m); },
  },
  {
    id: 'bl_shield', name: 'Sanguine Shield', zh: '血盾', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 7, blkc: 12 }, text: 'Gain {blk} Guard. [Crimson]: gain {blkc} instead.', tags: ['guard'],
    upgrades: { a: { vals: { blk: 9, blkc: 16 } } },
    play(api, { v }) { api.guard(api.crimson() ? v.blkc : v.blk); },
  },
  {
    id: 'bl_leeches', name: 'Thousand Leeches', zh: '千蛭', path: P, type: 'skill', rarity: 'uncommon', cost: 2, target: 'none',
    vals: { b: 3 }, text: 'Apply {b} [Bleed] to ALL foes twice.',
    upgrades: { a: { vals: { b: 5 } } },
    play(api, { v }) { api.applyAll('bleed', v.b); api.applyAll('bleed', v.b); },
  },
  {
    id: 'bl_moon', name: 'Blood Moon Rite', zh: '血月祭', path: P, type: 'power', rarity: 'rare', cost: 2, target: 'none',
    vals: {}, text: 'Whenever you lose HP during your turn, deal 3 damage to a random foe.',
    upgrades: { a: { cost: 1 } },
    play(api) { api.apply(api.p, 'bloodMoon', 1); },
  },
  {
    id: 'bl_life', name: 'Life for Life', zh: '以命换命', path: P, type: 'attack', rarity: 'rare', cost: 2, target: 'enemy',
    vals: { hp: 10, dmg: 32 }, text: '[Offering] {hp}. Deal {dmg} damage.', tags: ['offering'],
    upgrades: { a: { vals: { dmg: 42 } } },
    play(api, { v, target }) { api.offer(v.hp); api.attack(target, v.dmg); },
  },
  {
    id: 'bl_essence', name: 'Heart-Blood Essence', zh: '心血精', path: P, type: 'skill', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { r: 5 }, text: 'Gain {r} [Regeneration]. [Consume].', consume: true,
    upgrades: { a: { vals: { r: 8 } } },
    play(api, { v }) { api.apply(api.p, 'regen', v.r); },
  },
  {
    id: 'bl_boil', name: 'Boiling Blood', zh: '沸血', path: P, type: 'power', rarity: 'rare', cost: 1, target: 'none',
    vals: {}, text: 'Whenever you lose HP, gain 1 [Might].',
    upgrades: { a: { innate: true, text: '[Innate]. Whenever you lose HP, gain 1 [Might].' } },
    play(api) { api.apply(api.p, 'boilingBlood', 1); },
  },
  {
    id: 'bl_tide', name: 'Scarlet Tide', zh: '赤潮', path: P, type: 'attack', rarity: 'uncommon', cost: 2, target: 'none', realm: 4,
    vals: { dmg: 6 }, text: 'Deal {dmg} damage to ALL foes. Apply [Bleed] to each equal to HP you lost this turn.',
    upgrades: { a: { vals: { dmg: 9 } } },
    play(api, { v }) { api.attackAll(v.dmg); const n = api.hpLostTurn(); if (n) api.applyAll('bleed', n, { raw: true }); },
  },
  {
    id: 'bl_exsanguinate', name: 'Exsanguinate', zh: '放血', path: P, type: 'skill', rarity: 'rare', cost: 2, target: 'enemy', realm: 6,
    vals: {}, text: 'Triple the target\'s [Bleed]. [Consume].', consume: true,
    upgrades: { a: { consume: false, text: 'Triple the target\'s [Bleed].' } },
    play(api, { target }) { const b = api.st(target, 'bleed'); if (b) api.apply(target, 'bleed', b * 2, { raw: true }); },
  },
  {
    id: 'bl_undying', name: 'Undying Blood', zh: '不死血', path: P, type: 'power', rarity: 'rare', cost: 2, target: 'none', realm: 7,
    vals: {}, text: 'The next time you would die this combat, heal to 40% HP instead.',
    upgrades: { a: { cost: 1 } },
    play(api) { api.apply(api.p, 'undying', 1); },
  },
  {
    id: 'bl_rupture', name: 'Vein Rupture', zh: '裂脉', path: P, type: 'attack', rarity: 'common', cost: 2, target: 'enemy',
    vals: { dmg: 11, b: 3 }, text: 'Deal {dmg} damage. Apply {b} [Bleed].',
    upgrades: { a: { vals: { dmg: 14, b: 5 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); api.apply(target, 'bleed', v.b); },
  },
  {
    id: 'bl_feast', name: 'Blood Feast', zh: '血宴', path: P, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { dmg: 9, mh: 3 }, text: 'Deal {dmg} damage. If this kills, raise Max HP by {mh} permanently. [Consume].', consume: true,
    upgrades: { a: { vals: { dmg: 12, mh: 4 } } },
    play(api, { v, target }) {
      api.attack(target, v.dmg);
      if (!target.alive) { api.c.flags.maxHpGain = (api.c.flags.maxHpGain || 0) + v.mh; api.p.maxHp += v.mh; api.p.hp += v.mh; api.say(`Max HP +${v.mh}`); }
    },
  },
  {
    id: 'bl_communion', name: 'Crimson Communion', zh: '血契', path: P, type: 'power', rarity: 'uncommon', cost: 1, target: 'none', realm: 3,
    vals: { h: 1 }, text: 'Whenever a foe loses HP to [Bleed], heal {h}.',
    upgrades: { a: { vals: { h: 2 } } },
    play(api, { v }) { api.apply(api.p, 'hemophage', v.h); },
  },
  {
    id: 'bl_scourge', name: 'Self-Scourge', zh: '自鞭', path: P, type: 'skill', rarity: 'common', cost: 0, target: 'none',
    vals: { hp: 2, d: 2 }, text: '[Offering] {hp}. Draw {d}.', tags: ['offering'],
    upgrades: { a: { vals: { d: 3 } } },
    play(api, { v }) { api.offer(v.hp); api.draw(v.d); },
  },
  {
    id: 'bl_red_lotus', name: 'Red Lotus Blooms in Death', zh: '红莲死放', path: P, type: 'attack', rarity: 'rare', cost: 3, target: 'enemy', realm: 8,
    vals: { dmg: 20 }, text: 'Deal {dmg} damage, plus damage equal to HP you are missing. [Drain].', tags: ['drain', 'finisher'],
    upgrades: { a: { cost: 2 } },
    play(api, { v, target }) { api.attack(target, v.dmg, { drain: 0.5 }); api.attack(target, (api.p.maxHp - api.p.hp) / api.potency, { drain: 0.5 }); },
  },
];
