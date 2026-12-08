// Soul Path 魂 — Spirits (act at end of your turn), Empower, Sacrifice.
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
