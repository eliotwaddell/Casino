// Soul Path 魂 — Spirits (act at end of your turn), Empower, Sacrifice.
import { SPIRITS } from '../paths.js';

const P = 'soul';
const src = (id) => ({ type: 'card', id });

export const SOUL = [
  {
    id: 'so_wisp', name: 'Call Ember Wisp', zh: '唤火灵', path: P, type: 'skill', rarity: 'starter', cost: 1, target: 'none',
    vals: { p: 1 }, text: '[Summon] an Ember Wisp (power {p}).', tags: ['summon'],
    upgrades: { a: { vals: { p: 2 } } },
    play(api, { v }) { api.summon('wisp', v.p); },
  },
  {
    id: 'so_sentinel', name: 'Raise Jade Sentinel', zh: '起玉卫', path: P, type: 'skill', rarity: 'starter', cost: 1, target: 'none',
    vals: { blk: 3, p: 1 }, text: 'Gain {blk} Guard. [Summon] a Jade Sentinel (power {p}).', tags: ['summon', 'guard'],
    upgrades: { a: { vals: { blk: 5, p: 2 } } },
    play(api, { v }) { api.guard(v.blk); api.summon('sentinel', v.p); },
  },
  {
    id: 'so_command', name: 'Spirit Command', zh: '令灵', path: P, type: 'skill', rarity: 'uncommon', cost: 1, target: 'none',
    vals: {}, text: 'All your spirits act now.',
    upgrades: { a: { cost: 0 } },
    play(api) { api.actSpirits(1); },
  },
  {
    id: 'so_feed', name: 'Feed the Lantern', zh: '添灯油', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { n: 1, d: 1 }, text: '[Empower] all spirits by {n}. Draw {d}.',
    upgrades: { a: { vals: { n: 1, d: 2 } } },
    play(api, { v }) { api.empower(v.n); api.draw(v.d); },
  },
  {
    id: 'so_shatter', name: 'Shatter Soul', zh: '碎魂', path: P, type: 'attack', rarity: 'uncommon', cost: 0, target: 'none',
    vals: { per: 6 }, text: '[Sacrifice] your strongest spirit: deal {per} damage per power to ALL foes.', tags: ['sacrifice'],
    upgrades: { a: { vals: { per: 8 } } },
    canPlay(api) { return api.spiritCount() > 0; },
    play(api, { v }) {
      const sp = api.p.spirits.slice().sort((a, b) => b.power - a.power)[0];
      if (!sp) return;
      const pw = api.sacrifice(sp);
      api.attackAll(v.per * pw);
    },
  },
  {
    id: 'so_ghost', name: 'Hungry Ghost Pact', zh: '饿鬼契', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { p: 1, s: 1 }, text: '[Summon] a Hungry Ghost (power {p}). Apply {s} [Sapped] to ALL foes.', tags: ['summon'],
    upgrades: { a: { vals: { p: 2 } } },
    play(api, { v }) { api.summon('ghost', v.p); api.applyAll('sapped', v.s); },
  },
  {
    id: 'so_oil', name: 'Undying Lantern Oil', zh: '长明油', path: P, type: 'power', rarity: 'rare', cost: 2, target: 'none',
    vals: {}, text: 'At the start of each turn, [Summon] an Ember Wisp.',
    upgrades: { a: { cost: 1 } },
    play(api) { api.apply(api.p, 'lanternFeed', 1); },
  },
  {
    id: 'so_thousand', name: 'Night of a Thousand Lanterns', zh: '千灯夜', path: P, type: 'skill', rarity: 'rare', cost: 3, target: 'none', realm: 5,
    vals: { p: 1 }, text: '[Summon] 3 Ember Wisps (power {p}). Your spirits act.', tags: ['summon'],
    upgrades: { a: { vals: { p: 2 } } },
    play(api, { v }) { for (let i = 0; i < 3; i++) api.summon('wisp', v.p); api.actSpirits(1); },
  },
  {
    id: 'so_possess', name: 'Possession', zh: '附体', path: P, type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy',
    vals: { per: 4 }, text: 'Deal {per} damage per total spirit power.',
    upgrades: { a: { vals: { per: 6 } } },
    play(api, { v, target }) { api.attack(target, v.per * api.spiritPower()); },
  },
  {
    id: 'so_ancestor', name: 'Ancestral Rite', zh: '祭祖', path: P, type: 'skill', rarity: 'uncommon', cost: 2, target: 'none', realm: 3,
    vals: { p: 1 }, text: '[Summon] an Ancestral Shade (power {p}) that strikes ALL foes.', tags: ['summon'],
    upgrades: { a: { vals: { p: 2 } } },
    play(api, { v }) { api.summon('ancestor', v.p); },
  },
  {
    id: 'so_rend', name: 'Soul Rend', zh: '裂魂', path: P, type: 'attack', rarity: 'starter', cost: 1, target: 'enemy',
    vals: { dmg: 7, ex: 2 }, text: 'Deal {dmg} damage. If you have 3+ spirits, apply {ex} [Exposed].',
    upgrades: { a: { vals: { dmg: 10 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); if (api.spiritCount() >= 3) api.apply(target, 'exposed', v.ex); },
  },
  {
    id: 'so_ward', name: 'Spirit Ward', zh: '灵障', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 4, per: 2 }, text: 'Gain {blk} Guard, +{per} per spirit (before cultivation).', tags: ['guard'],
    upgrades: { a: { vals: { blk: 6, per: 3 } } },
    play(api, { v }) { api.guard(v.blk + v.per * api.spiritCount()); },
  },
  {
    id: 'so_flute', name: 'Bone Flute Lament', zh: '骨笛哀', path: P, type: 'skill', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { s: 2 }, text: 'Apply {s} [Sapped] to ALL foes. [Summon] a Mending Moth.', tags: ['summon'],
    upgrades: { a: { vals: { s: 3 } } },
    play(api, { v }) { api.applyAll('sapped', v.s); api.summon('moth', 1); },
  },
  {
    id: 'so_legion', name: 'Nameless Legion', zh: '无名之军', path: P, type: 'power', rarity: 'rare', cost: 3, target: 'none', realm: 7,
    vals: {}, text: 'You may keep 3 more spirits. [Summon] 3 Nameless Shades.', tags: ['summon'],
    upgrades: { a: { cost: 2 } },
    play(api) { api.apply(api.p, 'legion', 3); for (let i = 0; i < 3; i++) api.summon('shade', 1); },
  },
  {
    id: 'so_feast', name: 'Feast of Souls', zh: '噬魂宴', path: P, type: 'skill', rarity: 'rare', cost: 1, target: 'none',
    vals: {}, text: '[Sacrifice] ALL spirits. Gain 1 Qi and draw 1 for each. [Consume].', tags: ['sacrifice'], consume: true,
    upgrades: { a: { cost: 0 } },
    canPlay(api) { return api.spiritCount() > 0; },
    play(api) { const n = api.spiritCount(); for (const sp of api.p.spirits.slice()) api.sacrifice(sp); api.qi(n); api.draw(n); },
  },
  {
    id: 'so_moth', name: 'Call Mending Moth', zh: '唤愈蛾', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { p: 1, blk: 3 }, text: 'Gain {blk} Guard. [Summon] a Mending Moth (power {p}).', tags: ['summon', 'guard'],
    upgrades: { a: { vals: { p: 2 } } },
    play(api, { v }) { api.guard(v.blk); api.summon('moth', v.p); },
  },
  {
    id: 'so_procession', name: 'Hundred Ghosts Procession', zh: '百鬼夜行', path: P, type: 'power', rarity: 'rare', cost: 3, target: 'none', realm: 8,
    vals: {}, text: 'Your spirits act twice each turn.',
    upgrades: { a: { cost: 2 } },
    play(api) { api.apply(api.p, 'multitude', 1); },
  },
  {
    id: 'so_lantern_strike', name: 'Lantern Strike', zh: '灯击', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 6 }, text: 'Deal {dmg} damage. [Empower] a random spirit by 1.',
    upgrades: { a: { vals: { dmg: 9 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); const sp = api.rng.pick(api.p.spirits); if (sp) sp.power++; },
  },
  {
    id: 'so_mirror', name: 'Soul Mirror', zh: '魂镜', path: P, type: 'skill', rarity: 'uncommon', cost: 1, target: 'none', realm: 4,
    vals: {}, text: '[Summon] a copy of your strongest spirit.', tags: ['summon'],
    upgrades: { a: { cost: 0 } },
    canPlay(api) { return api.spiritCount() > 0; },
    play(api) { const sp = api.p.spirits.slice().sort((a, b) => b.power - a.power)[0]; if (sp) api.summon(sp.id, sp.power); },
  },
];
void src;

// ---- Phase 5: Soul archetypes.
// Host (many small spirits): Chorus of Wisps, Spirit Lash, Rekindle.
// Tall (one great spirit): Raise Bone Serpent, Nurture the Shade, One With the Shade, Hall of Ancestral Tablets.
// Pyre (Sacrifice): Ashes Remember (+ Rekindle).
// Splash hooks: Shades Drink Deep (Blood: Bleed), Ancestor's Murmur (Time: Echo).
const strongest = (api) => api.p.spirits.slice().sort((a, b) => b.power - a.power)[0];
const weakest = (api) => api.p.spirits.slice().sort((a, b) => a.power - b.power);
/** one spirit acts out of turn (as Spirit Command does for all) */
export function actOne(api, sp) {
  const def = SPIRITS[sp.id];
  if (!def || !def.act || api.over()) return;
  api.log({ k: 'spiritact', uid: sp.uid, id: sp.id });
  def.act(api, sp);
}

SOUL.push(
  {
    id: 'so_bone_serpent', name: 'Raise Bone Serpent', zh: '起骨蛇', path: P, type: 'skill', rarity: 'uncommon', cost: 2, target: 'none',
    vals: { p: 1 }, text: '[Summon] a Bone Serpent (power {p}). It grows 1 power each time it acts, up to 4 times.', tags: ['summon'],
    upgrades: { a: { vals: { p: 2 } } },
    play(api, { v }) { api.summon('serpent', v.p); },
  },
  {
    id: 'so_nurture', name: 'Nurture the Shade', zh: '养魂', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 4, n: 2 }, text: 'Gain {blk} Guard. [Empower] your strongest spirit by {n}.', tags: ['guard'],
    upgrades: { a: { vals: { blk: 5, n: 3 } } },
    play(api, { v }) { api.guard(v.blk); const sp = strongest(api); if (sp) api.empower(v.n, (x) => x === sp); },
  },
  {
    id: 'so_chorus', name: 'Chorus of Wisps', zh: '灵唱', path: P, type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { dmg: 3 }, text: 'Whenever you [Summon], deal {dmg} damage to a random foe.',
    upgrades: { a: { cost: 0 } },
    play(api, { v }) { api.apply(api.p, 'chorus', v.dmg); },
  },
  {
    id: 'so_ashes', name: 'Ashes Remember', zh: '灰烬记', path: P, type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { blk: 4, per: 3 }, text: 'Whenever you [Sacrifice] a spirit, gain {blk} Guard and deal {per} damage per its power to a random foe.',
    upgrades: { a: { cost: 0 } },
    play(api) { api.apply(api.p, 'ashes', 1); },
  },
  {
    id: 'so_rekindle', name: 'Rekindle', zh: '复燃', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { p: 1 }, text: '[Sacrifice] your weakest spirit. [Summon] two Ember Wisps (power {p}).', tags: ['sacrifice', 'summon'],
    upgrades: { a: { vals: { p: 2 } } },
    canPlay(api) { return api.spiritCount() > 0; },
    play(api, { v }) {
      const sp = weakest(api)[0];
      if (sp) api.sacrifice(sp);
      api.summon('wisp', v.p); api.summon('wisp', v.p);
    },
  },
  {
    id: 'so_spirit_lash', name: 'Spirit Lash', zh: '灵鞭', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 5, per: 2 }, text: 'Deal {dmg} damage, +{per} per spirit.',
    upgrades: { a: { vals: { dmg: 7, per: 3 } } },
    play(api, { v, target }) { api.attack(target, v.dmg + v.per * api.spiritCount()); },
  },
  {
    id: 'so_one_with', name: 'One With the Shade', zh: '人灵合一', path: P, type: 'power', rarity: 'rare', cost: 2, target: 'none', realm: 3,
    vals: {}, text: 'At the end of your turn, your strongest spirit acts one extra time.',
    upgrades: { a: { cost: 1 } },
    play(api) { api.apply(api.p, 'oneWithShade', 1); },
  },
  {
    id: 'so_shades_drink', name: 'Shades Drink Deep', zh: '影饮', path: P, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { dmg: 5, b: 1 }, text: 'Deal {dmg} damage. Apply {b} [Bleed] for each spirit you have.',
    upgrades: { a: { vals: { dmg: 8 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); const n = api.spiritCount(); if (n) api.apply(target, 'bleed', v.b * n); },
  },
  {
    id: 'so_ancestor_echo', name: 'Ancestor\'s Murmur', zh: '祖音', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { n: 2 }, text: 'Your {n} weakest spirits act. [Echo].', echo: true,
    upgrades: { a: { vals: { n: 3 } } },
    play(api, { v }) { for (const sp of weakest(api).slice(0, v.n)) actOne(api, sp); },
  },
  {
    id: 'so_hall', name: 'Hall of Ancestral Tablets', zh: '宗祠', path: P, type: 'power', rarity: 'rare', cost: 2, target: 'none', realm: 5,
    vals: { n: 1 }, text: 'At the start of your turn, [Empower] your weakest spirit by {n}.',
    upgrades: { a: { cost: 1 } },
    play(api, { v }) { api.apply(api.p, 'ancestralHall', v.n); },
  },
);
