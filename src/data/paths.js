// Cultivation paths. blossom(api) is the Dao Seed payoff when Insight fills (Realm 6+).
export const PATHS = {
  neutral: { name: 'Qi', zh: '气', color: '#6b6457', desc: 'Universal techniques every cultivator learns.' },
  sword: {
    name: 'Sword', zh: '剑', color: '#3d6f8e',
    desc: 'Chains of attacks. Edge counts each Attack played this turn; Sword Intent gathers to be Released.',
    blossom(api) { api.apply(api.p, 'intent', 8); api.apply(api.p, 'echoBlade', 2); api.say('Your Dao Seed blossoms: every thought becomes a blade.'); },
  },
  blood: {
    name: 'Blood', zh: '血', color: '#9e2a2b',
    desc: 'Pay life for power. Offerings cost HP, Bleed rots foes, Crimson cards awaken below half HP.',
    blossom(api) { api.heal(15); api.apply(api.p, 'might', 3); api.applyAll('bleed', 6); api.say('Your Dao Seed blossoms: the red tide rises.'); },
  },
  time: {
    name: 'Time', zh: '时', color: '#8a6d1f',
    desc: 'Effects that wait and return. Echo cards come back next turn; Delays strike later, harder.',
    blossom(api) {
      for (const it of api.c.timeline) it.in = 1;
      api.apply(api.p, 'doubleNext', 2);
      api.say('Your Dao Seed blossoms: tomorrow arrives at once.');
    },
  },
  soul: {
    name: 'Soul', zh: '魂', color: '#4b5d7a',
    desc: 'Spirits gather around you and act at the end of every turn. Empower them, or burn them.',
    blossom(api) { api.summon('ancestor', 2); api.empower(1); api.say('Your Dao Seed blossoms: the dead answer in ranks.'); },
  },
  fortune: {
    name: 'Fortune', zh: '运', color: '#2f7d5b',
    desc: 'Omens roll the dice of Heaven. Luck tilts every roll; doubled-or-nothing wagers pay out absurdly.',
    blossom(api) { api.apply(api.p, 'luck', 6); api.qi(1); api.say('Your Dao Seed blossoms: Heaven\'s dice are loaded in your favor.'); },
  },
  body: {
    name: 'Body', zh: '体', color: '#8a4f2a',
    desc: 'Be struck, and answer. Tempering hardens with every blow; Retort punishes attackers; Iron Bones keep your Guard, and Bulwark strikes hit with it.',
    blossom(api) {
      api.apply(api.p, 'tempering', 6);
      api.apply(api.p, 'ironBones', 10);
      api.apply(api.p, 'retort', 6);
      api.guard(12);
      api.say('Your Dao Seed blossoms: your flesh becomes the mountain.');
    },
  },
  curse: { name: 'Affliction', zh: '劫', color: '#2b2b2b', desc: 'Burdens laid upon you by Heaven, karma, and forbidden methods.' },
};

// Spirits (Soul path and others). act(api, sp) at end of your turn. sp.power scales.
export const SPIRITS = {
  wisp: {
    name: 'Ember Wisp', zh: '火灵', glyph: '焰',
    desc: (p) => `Deals ${3 * p} damage to a random foe.`,
    act(api, sp) { api.damage(null, 3 * sp.power); },
  },
  sentinel: {
    name: 'Jade Sentinel', zh: '玉卫', glyph: '玉',
    desc: (p) => `Grants you ${3 * p} Guard.`,
    act(api, sp) { api.guard(3 * sp.power); },
  },
  ghost: {
    name: 'Hungry Ghost', zh: '饿鬼', glyph: '饿',
    desc: (p) => `Deals ${2 * p} damage and Saps its target.`,
    act(api, sp) { const t = api.randomEnemy(); if (!t) return; api.damage(t, 2 * sp.power); api.apply(t, 'sapped', 1); },
  },
  moth: {
    name: 'Mending Moth', zh: '愈蛾', glyph: '蛾',
    desc: (p) => `Heals you for ${2 * p}.`,
    act(api, sp) { api.heal(2 * sp.power); },
  },
  lantern: {
    name: 'Lantern Wisp', zh: '魂灯', glyph: '灯',
    desc: (p) => `Your soul's lamp. Deals ${2 * p} damage and grants ${2 * p} Guard.`,
    act(api, sp) { api.damage(null, 2 * sp.power); api.guard(2 * sp.power); },
  },
  ancestor: {
    name: 'Ancestral Shade', zh: '祖灵', glyph: '祖',
    desc: (p) => `Deals ${4 * p} damage to ALL foes.`,
    act(api, sp) { api.damageAll(4 * sp.power); },
  },
  shade: {
    name: 'Nameless Shade', zh: '无名', glyph: '影',
    desc: (p) => `Deals ${3 * p} damage; applies ${p} Bleed.`,
    act(api, sp) { const t = api.randomEnemy(); if (!t) return; api.damage(t, 3 * sp.power); api.apply(t, 'bleed', sp.power); },
  },
  serpent: {
    name: 'Bone Serpent', zh: '骨蛇', glyph: '蛇',
    desc: (p) => `Deals ${3 * p} damage to a random foe, then grows 1 power (at most 4 times).`,
    act(api, sp) {
      api.damage(null, 3 * sp.power);
      if ((sp.grown || 0) < 4) { sp.power++; sp.grown = (sp.grown || 0) + 1; }
    },
  },
  former: {
    name: 'Former Self', zh: '前身', glyph: '我',
    desc: (p) => `A remnant of a dead life. Deals ${5 * p} damage.`,
    act(api, sp) { api.damage(null, 5 * sp.power); },
  },
};
