// Statuses live on entities as st[key] = stacks. Hooks receive (api, s, payload) with s = {owner, n, id, def}.
// kind: buff | debuff | power. decay: lose 1 stack at end of owner's turn. scales: applied amount scales with potency.

export const STATUSES = {
  might: { name: 'Might', zh: '劲', kind: 'buff', allowNegative: true, desc: (n) => `Attacks deal ${n >= 0 ? '+' : ''}${n} damage per hit (before cultivation).` },
  sapped: { name: 'Sapped', zh: '虚', kind: 'debuff', decay: true, desc: (n) => `Deals 25% less attack damage. ${n} turn(s).` },
  exposed: { name: 'Exposed', zh: '破', kind: 'debuff', decay: true, desc: (n) => `Takes 50% more attack damage. ${n} turn(s).` },
  frail: { name: 'Frail', zh: '脆', kind: 'debuff', decay: true, desc: (n) => `Gains 25% less Guard. ${n} turn(s).` },
  bleed: {
    name: 'Bleed', zh: '血', kind: 'debuff', scales: true,
    desc: (n) => `At the start of its turn, loses ${n} HP, then Bleed falls by 1.`,
    onTurnStart(api, s) {
      if (!s.owner.isPlayer) return;
      api.log({ k: 'bleedtick', to: 'p', n: s.n });
      api.loseHp(s.owner, s.n);
      s.owner.st.bleed = Math.max(0, s.n - 1);
      if (!s.owner.st.bleed) delete s.owner.st.bleed;
    },
  },
  regen: {
    name: 'Regeneration', zh: '愈', kind: 'buff',
    desc: (n) => `At the end of your turn, heal ${n} HP, then Regeneration falls by 1.`,
    onTurnEnd(api, s) {
      if (!s.owner.isPlayer) return;
      api.heal(s.n, s.owner, { raw: true });
      s.owner.st.regen = s.n - 1;
      if (!s.owner.st.regen) delete s.owner.st.regen;
    },
  },
  bristle: { name: 'Bristle', zh: '棘', kind: 'buff', desc: (n) => `When struck by an attack, deals ${n} damage back.` },
  ward: { name: 'Ward', zh: '护', kind: 'buff', desc: (n) => `Negates the next ${n} debuff(s).` },
  fortify: { name: 'Fortify', zh: '固', kind: 'buff', decay: true, desc: (n) => `Guard does not expire. ${n} turn(s).` },
  stunned: { name: 'Dazed', zh: '眩', kind: 'debuff', desc: () => 'Skips its next action.' },
  intangible: { name: 'Mirage', zh: '幻', kind: 'buff', decay: true, desc: (n) => `HP loss from each hit is reduced to 1. ${n} turn(s).` },
  // --- sword ---
  intent: { name: 'Sword Intent', zh: '剑意', kind: 'buff', desc: (n) => `${n} Sword Intent. Released by finishers.` },
  echoBlade: { name: 'Hidden Edge', zh: '藏锋', kind: 'buff', desc: (n) => `Your next ${n} Attack(s) are played twice.` },
  unbroken: { name: 'Unbroken Line', zh: '连绵', kind: 'power', desc: (n) => `Each turn begins with ${n * 2} Edge.` },
  swordHeart: {
    name: 'Sword Heart', zh: '剑心', kind: 'power', desc: (n) => `Whenever you play an Attack, gain ${n} Sword Intent.`,
    onCardPlayed(api, s, { def }) { if (s.owner.isPlayer && def.type === 'attack') api.apply(api.p, 'intent', s.n); },
  },
  flowing: { name: 'Flowing Form', zh: '行云', kind: 'power', desc: () => 'Every card you play adds Edge, not only Attacks.' },
  // --- blood ---
  bloodMoon: {
    name: 'Blood Moon Rite', zh: '血月祭', kind: 'power', desc: (n) => `Whenever you lose HP during your turn, deal ${n * 3} damage to a random foe.`,
    onPlayerHpLost(api, s) { if (s.owner.isPlayer && api.c.phase === 'player') api.damage(null, 3 * s.n); },
  },
  boilingBlood: {
    name: 'Boiling Blood', zh: '沸血', kind: 'power', desc: (n) => `Whenever you lose HP, gain ${n} Might this combat.`,
    onPlayerHpLost(api, s) { if (s.owner.isPlayer) api.apply(api.p, 'might', s.n); },
  },
  undying: {
    name: 'Undying Blood', zh: '不死血', kind: 'power', desc: () => 'The next time you would die, heal to 40% HP instead.',
    onPlayerDying(api, s) {
      if (!s.owner.isPlayer) return;
      const p = api.p; p.hp = Math.ceil(p.maxHp * 0.4); delete p.st.undying;
      api.log({ k: 'text', msg: 'Your blood refuses to stop.' });
    },
  },
  hemophage: {
    name: 'Crimson Communion', zh: '血契', kind: 'power', desc: (n) => `Whenever a foe loses HP to Bleed, heal ${n}.`,
  },
  // --- time ---
  resonance: {
    name: 'Resonant Echo', zh: '回响', kind: 'power', desc: (n) => `Whenever you play an Echo copy, draw ${n} card(s).`,
    onCardPlayed(api, s, { inst }) { if (s.owner.isPlayer && inst.echoCopy) api.draw(s.n); },
  },
  eternalReturn: {
    name: 'Eternal Return', zh: '永劫回归', kind: 'power', desc: (n) => `The first ${n} card(s) you play each turn are played twice.`,
    extraPlays(api, s, { def }) {
      if (!s.owner.isPlayer || def.type === 'power') return 0;
      return api.c.turnPlays.length < s.n ? 1 : 0;
    },
  },
  doubleNext: { name: 'Doubled Moment', zh: '重时', kind: 'buff', desc: (n) => `Your next ${n} card(s) are played twice.` },
  hourglassGuard: {
    name: 'Turning Sand', zh: '流沙', kind: 'buff', desc: (n) => `At the start of your next turn, gain ${n} Guard.`,
    onTurnStart(api, s) { if (s.owner.isPlayer) { api.guard(s.n, api.p, { raw: true }); delete api.p.st.hourglassGuard; } },
  },
  // --- soul ---
  lanternFeed: {
    name: 'Lantern Oil', zh: '灯油', kind: 'power', desc: (n) => `At the start of your turn, summon ${n} Ember Wisp(s).`,
    onTurnStart(api, s) { if (s.owner.isPlayer) for (let i = 0; i < s.n; i++) api.summon('wisp', 1); },
  },
  legion: { name: 'Nameless Legion', zh: '无名军', kind: 'power', desc: (n) => `You may keep ${n} more spirits.` },
  multitude: { name: 'Procession', zh: '百鬼', kind: 'power', desc: () => 'Your spirits act twice each turn.' },
  // --- fortune ---
  luck: { name: 'Luck', zh: '运', kind: 'buff', desc: (n) => `${n} Luck. Each Luck tilts Omens toward success.` },
  // --- fortune (omen hooks are read by omen() in cards/fortune.js) ---
  loadedDice: {
    name: 'Loaded Dice', zh: '灌铅骰', kind: 'power', desc: (n) => `The first ${n} Omen(s) you roll each turn always succeed.`,
  },
  rigged: { name: 'Rigged', zh: '做局', kind: 'buff', desc: (n) => `Your next ${n} Omen(s) are certain to succeed.` },
  secondChance: {
    name: 'Second Glance', zh: '再卜', kind: 'buff', desc: (n) => `This turn, the next ${n} failed Omen(s) are rolled again.`,
    onTurnEnd(api, s) { if (s.owner.isPlayer) delete s.owner.st.secondChance; },
  },
  favoured: {
    name: 'Heaven\'s Favourite', zh: '天眷', kind: 'power', desc: (n) => `Successful Omens also grant ${n} Luck.`,
    onOmen(api, s, { ok }) { if (ok && s.owner.isPlayer) api.apply(api.p, 'luck', s.n); },
  },
  luckDebt: {
    name: 'Luck Debt', zh: '运债', kind: 'debuff', desc: (n) => `At the start of your turn, repay ${n} Luck. Lose 3 HP for each Luck you cannot repay.`,
    onTurnStart(api, s) {
      if (!s.owner.isPlayer) return;
      const pay = Math.min(s.n, api.st(api.p, 'luck'));
      const short = s.n - pay;
      delete api.p.st.luckDebt;
      if (pay) api.apply(api.p, 'luck', -pay);
      if (short) { api.say('Heaven collects its debt.'); api.loseHp(api.p, 3 * short); }
    },
  },
  // --- neutral powers ---
  ironskin: { name: 'Iron Skin', zh: '铁皮', kind: 'power', desc: () => 'Guard no longer fades between turns.' },
  defiance: {
    name: 'Defiance', zh: '逆天', kind: 'power', desc: (n) => `Your attacks deal +${n}% damage for every 10 Heaven's Gaze.`,
    mulAttack(api, s, { src }) { return src && src.isPlayer && s.owner.isPlayer ? 1 + (s.n / 100) * Math.floor(api.gazeNow() / 10) : 1; },
  },
  meditation: { name: 'Still Mind', zh: '静心', kind: 'power', desc: (n) => `At the start of your turn, draw ${n} more card(s).` },
  // --- enemy-specific ---
  enrage: {
    name: 'Enrage', zh: '怒', kind: 'buff', desc: (n) => `Whenever you play a Skill, gains ${n} Might.`,
    onCardPlayed(api, s, { def }) { if (!s.owner.isPlayer && def.type === 'skill') api.apply(s.owner, 'might', s.n, { src: s.owner }); },
  },
  ordained: {
    name: 'Ordained', zh: '天定', kind: 'buff', desc: (n) => `Takes at most ${n} HP damage per hit.`,
  },
  vengeance: {
    name: 'Vengeance', zh: '怨', kind: 'buff', desc: (n) => `When it dies, deals ${n} damage to you.`,
    onEnemyDeath(api, s, { e }) { if (e === s.owner) api.damage(api.p, s.n, { raw: true, src: null }); },
  },
  regrow: {
    name: 'Regrowth', zh: '生', kind: 'buff', desc: (n) => `Heals ${n} HP at the start of its turn.`,
    onOwnerTurnStart(api, s) { const e = s.owner; const h = Math.min(e.maxHp - e.hp, s.n); if (h > 0) { e.hp += h; api.log({ k: 'heal', to: e.uid, n: h, hp: e.hp }); } },
  },
  thunder: {
    name: 'Heavenly Thunder', zh: '天雷', kind: 'buff', desc: (n) => `At the start of your turn, Heaven strikes you for ${n}.`,
    onTurnStart(api, s) { if (!s.owner.isPlayer) api.damage(api.p, s.n, { raw: true, src: null }); },
  },
};
