// Pills 丹: single-use consumables. Carried in limited slots (run.pillSlots), used for free (no Qi).
// tier 1 = lesser (any realm), 2 = greater (Golden Hearth+), 3 = heavenly (Law Bearer+).
// use(api, target) runs in combat. mapUse(ev) runs on the map (ev = eventApi). passive pills trigger themselves.
export const PILL_TIER_REALM = [0, 1, 4, 7];

export const PILLS = {
  // ---------------- lesser ----------------
  blood_knit: {
    name: 'Blood-Knitting Pill', zh: '续血丹', glyph: '续', tier: 1, price: 40,
    text: 'Heal 25% of your max HP. Usable on the map.',
    use(api) { api.heal(Math.ceil(api.p.maxHp * 0.25), api.p, { raw: true }); },
    mapUse(ev) { ev.hpPct(0.25); },
  },
  iron_bone: {
    name: 'Iron-Bone Pill', zh: '铁骨丹', glyph: '骨', tier: 1, price: 35,
    text: 'Gain 14 Guard (raised by cultivation).',
    use(api) { api.guard(14); },
  },
  gather_qi: {
    name: 'Qi-Gathering Pill', zh: '聚气丹', glyph: '聚', tier: 1, price: 45,
    text: 'Gain 2 Qi.',
    use(api) { api.qi(2); },
  },
  clear_mind: {
    name: 'Clear-Mind Pill', zh: '清心丹', glyph: '清', tier: 1, price: 40,
    text: 'Draw 3 cards.',
    use(api) { api.draw(3); },
  },
  wild_blood: {
    name: 'Wild-Blood Pill', zh: '狂血丹', glyph: '狂', tier: 1, price: 40,
    text: 'Gain 3 Might.',
    use(api) { api.apply(api.p, 'might', 3); },
  },
  flaw_powder: {
    name: 'Flaw-Finding Powder', zh: '破绽散', glyph: '破', tier: 1, price: 30, target: true,
    text: 'Apply 3 Exposed to a foe.',
    use(api, t) { api.apply(t, 'exposed', 3); },
  },
  limp_mist: {
    name: 'Sinew-Softening Mist', zh: '软筋散', glyph: '软', tier: 1, price: 35,
    text: 'Apply 2 Sapped to ALL foes.',
    use(api) { api.applyAll('sapped', 2); },
  },
  // ---------------- greater ----------------
  thunder_fire: {
    name: 'Thunderfire Pill', zh: '雷火丹', glyph: '雷', tier: 2, price: 70,
    text: 'Deal 22 damage to ALL foes (raised by cultivation).',
    use(api) { api.damageAll(22); },
  },
  stillness: {
    name: 'Body-Binding Pill', zh: '定身丹', glyph: '定', tier: 2, price: 75, target: true,
    text: 'Daze a foe: it skips its next action.',
    use(api, t) { api.stun(t, 1); },
  },
  marrow_wash: {
    name: 'Marrow-Washing Pill', zh: '洗髓丹', glyph: '髓', tier: 2, price: 65,
    text: 'Remove all your debuffs. Gain 2 Ward.',
    use(api) {
      const p = api.p;
      for (const k of Object.keys(p.st)) if (api.statusKind(k) === 'debuff') api.setSt(p, k, 0);
      api.apply(p, 'ward', 2);
    },
  },
  veil: {
    name: 'Heaven-Veiling Pill', zh: '遮天丹', glyph: '遮', tier: 2, price: 80,
    text: 'Lose 12 Heaven\'s Gaze. Usable on the map.',
    use(api) { api.gaze(-12); },
    mapUse(ev) { ev.gaze(-12); },
  },
  enlightenment: {
    name: 'Enlightenment Pill', zh: '悟道丹', glyph: '悟', tier: 2, price: 90, mapOnly: true,
    text: 'Map only: refine a random technique.',
    mapUse(ev) { ev.refineRandom(1); },
  },
  // ---------------- heavenly ----------------
  nirvana: {
    name: 'Nirvana Pill', zh: '涅槃丹', glyph: '槃', tier: 3, price: 160, passive: true,
    text: 'Passive: when you would die, it dissolves and you return with 40% HP.',
  },
  void_step: {
    name: 'Void-Stepping Pill', zh: '虚步丹', glyph: '虚', tier: 3, price: 110,
    text: 'Gain 2 Mirage.',
    use(api) { api.apply(api.p, 'intangible', 2); },
  },
  primal_qi: {
    name: 'Primal Origin Pill', zh: '天元丹', glyph: '元', tier: 3, price: 120,
    text: 'Gain 3 Qi and draw 2. Next turn, gain 2 more Qi.',
    use(api) { api.qi(3); api.draw(2); api.nextTurnQi(2); },
  },
  demon_blood: {
    name: 'Demon-Blood Pill', zh: '魔血丹', glyph: '魔', tier: 3, price: 90,
    text: 'Lose 20% of your HP. Gain 7 Might and 2 Hidden Edge.',
    use(api) { api.loseHp(api.p, Math.ceil(api.p.hp * 0.2)); api.apply(api.p, 'might', 7); api.apply(api.p, 'echoBlade', 2); },
  },
};

for (const [id, p] of Object.entries(PILLS)) p.id = id;
export const PILL_LIST = Object.values(PILLS);
