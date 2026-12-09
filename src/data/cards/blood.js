// Blood Path 血 — Offering (pay HP), Bleed, Crimson (stronger at or below half HP), Drain (heal from damage).
import { omen } from './fortune.js';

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

// ---- Phase 5: Blood archetypes.
// Open wounds (Bleed engine): Blood Needle, Wounds That Never Close, Red Rain Returns, Blood Lotus Blooms.
// Brink (live at or below half HP): Cornered Wolf Fang, Blood-Woven Armor, Last Ember.
// Leech (sustain through Drain): Leech-Silk Whip.
// Splash hooks: Blood Lantern (Soul: Summon), Blood-Soaked Dice (Fortune: Omen).
BLOOD.push(
  {
    id: 'bl_needle', name: 'Blood Needle', zh: '血针', path: P, type: 'attack', rarity: 'common', cost: 0, target: 'enemy',
    vals: { dmg: 3, b: 2 }, text: 'Deal {dmg} damage. Apply {b} [Bleed].',
    upgrades: { a: { vals: { dmg: 4, b: 3 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); api.apply(target, 'bleed', v.b); },
  },
  {
    id: 'bl_open_wounds', name: 'Wounds That Never Close', zh: '不愈之伤', path: P, type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { n: 1 }, text: 'Whenever you apply [Bleed] to a foe, apply {n} more.',
    upgrades: { a: { cost: 0 } },
    play(api, { v }) { api.apply(api.p, 'openWounds', v.n); },
  },
  {
    id: 'bl_fang', name: 'Cornered Wolf Fang', zh: '困狼牙', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 7 }, text: 'Deal {dmg} damage. [Crimson]: deal it twice, with [Drain].',
    upgrades: { a: { vals: { dmg: 9 } } },
    play(api, { v, target }) {
      if (api.crimson()) api.attack(target, v.dmg, { hits: 2, drain: 0.5 });
      else api.attack(target, v.dmg);
    },
  },
  {
    id: 'bl_last_ember', name: 'Last Ember', zh: '残烬', path: P, type: 'power', rarity: 'rare', cost: 2, target: 'none', realm: 3,
    vals: { pct: 40 }, text: 'While [Crimson], your Attacks deal +{pct}% damage.',
    upgrades: { a: { cost: 1 } },
    play(api, { v }) { api.apply(api.p, 'lastEmber', v.pct); },
  },
  {
    id: 'bl_red_rain', name: 'Red Rain Returns', zh: '血雨还', path: P, type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    vals: {}, text: 'Whenever you make an [Offering], apply that much [Bleed] to a random foe.',
    upgrades: { a: { cost: 0 } },
    play(api) { api.apply(api.p, 'redRain', 1); },
  },
  {
    id: 'bl_whip', name: 'Leech-Silk Whip', zh: '蛭丝鞭', path: P, type: 'attack', rarity: 'uncommon', cost: 2, target: 'none',
    vals: { dmg: 7 }, text: 'Deal {dmg} damage to ALL foes. [Drain].', tags: ['drain'],
    upgrades: { a: { vals: { dmg: 10 } } },
    play(api, { v }) { api.attackAll(v.dmg, { drain: 0.5 }); },
  },
  {
    id: 'bl_blood_armor', name: 'Blood-Woven Armor', zh: '血织甲', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { hp: 3, blk: 11 }, text: '[Offering] {hp}. Gain {blk} Guard.', tags: ['offering', 'guard'],
    upgrades: {
      a: { vals: { blk: 14 } },
      b: { name: 'Scab Armor', vals: { blk: 8 }, text: '[Offering] {hp}. Gain {blk} Guard and 1 [Fortify].' },
    },
    play(api, { v, inst }) { api.offer(v.hp); api.guard(v.blk); if (inst.up === 'b') api.apply(api.p, 'fortify', 1); },
  },
  {
    id: 'bl_lotus_bloom', name: 'Blood Lotus Blooms', zh: '血莲绽', path: P, type: 'attack', rarity: 'rare', cost: 2, target: 'none', realm: 4,
    vals: { m: 2 }, text: 'Each foe loses HP equal to {m}× its [Bleed]. Then halve its Bleed.', tags: ['finisher'],
    upgrades: { a: { vals: { m: 3 } } },
    play(api, { v }) {
      for (const e of api.enemies()) {
        const b = api.st(e, 'bleed');
        if (!b) continue;
        api.loseHp(e, v.m * b);
        if (e.alive) api.setSt(e, 'bleed', Math.floor(b / 2));
      }
    },
  },
  {
    id: 'bl_blood_lantern', name: 'Blood Lantern', zh: '血灯', path: P, type: 'skill', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { hp: 4, p: 1 }, text: '[Offering] {hp}. [Summon] a Nameless Shade (power {p}).', tags: ['offering', 'summon'],
    upgrades: { a: { vals: { p: 2 } } },
    play(api, { v }) { api.offer(v.hp); api.summon('shade', v.p); },
  },
  {
    id: 'bl_blood_dice', name: 'Blood-Soaked Dice', zh: '浸血骰', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { hp: 2, dmg: 6, dmg2: 14 }, text: '[Offering] {hp}. [Omen] 50%: deal {dmg2} damage. Otherwise deal {dmg}.', tags: ['offering', 'omen'],
    upgrades: { a: { vals: { dmg: 8, dmg2: 18 } } },
    play(api, { v, target }) { api.offer(v.hp); api.attack(target, omen(api, 0.5) ? v.dmg2 : v.dmg); },
  },
);
