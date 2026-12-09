// Statuses live on entities as st[key] = stacks. Hooks receive (api, s, payload) with s = {owner, n, id, def}.
// kind: buff | debuff | power. decay: lose 1 stack at end of owner's turn. scales: applied amount scales with potency.

import { SPIRITS } from './paths.js';

// card id -> type, bound by index.js (statuses cannot import the card registry without a cycle)
let CARD_TYPES = {};
let CARD_DEFS = {};
export function bindStatusCards(cards) { CARD_DEFS = cards; CARD_TYPES = Object.fromEntries(Object.entries(cards).map(([id, d]) => [id, d.type])); }
// a card instance's printed flag/cost, honouring its upgrade branch (mirrors cardFlag in combat.js without importing it)
function instFlag(inst, key) {
  const d = CARD_DEFS[inst.id];
  if (!d) return undefined;
  const u = inst.up && d.upgrades ? d.upgrades[inst.up] : null;
  return u && key in u ? u[key] : d[key];
}
function instCost(inst) {
  if (inst.free) return 0;
  const c = instFlag(inst, 'cost');
  if (c === 'x') return 2;
  return Math.max(0, (c === undefined ? 1 : c) + (inst.costMod || 0));
}
const playerPhase = (api) => api.c.phase === 'player';

// ---- helpers for the Realm 4–9 foe mechanics below ----
function lampShield(api, s, src, tgt) {
  if (s.owner.isPlayer || tgt !== s.owner || !src || !src.isPlayer) return 1;
  return api.enemies().some((x) => x.id === 'soul_lamp') ? 1 - s.n / 100 : 1;
}
function stillShield(s, src, tgt) {
  if (s.owner.isPlayer || !s.owner.alive || !tgt || tgt.isPlayer || tgt === s.owner || !src || !src.isPlayer) return 1;
  return 1 - s.n / 100;
}
function examine(api, s, tag, next) {
  const e = s.owner;
  if (e.isPlayer || !e.alive) return;
  const played = api.c.turnPlays.filter((r) => r.tags.includes(tag)).length;
  delete e.st[s.id];
  e.st[next] = s.n;
  if (played >= s.n) { api.say(`${e.name}: "Answered."`); api.apply(e, 'exposed', 2, { src: api.p }); } else { api.say(`${e.name}: "Insufficient."`); api.apply(e, 'might', 3, { src: e }); }
}
function invertLaw(s, next) {
  const e = s.owner;
  if (e.isPlayer || !e.alive) return;
  const n = e.st[s.id];
  delete e.st[s.id];
  e.st[next] = n;
}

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
  // --- Phase 5 path powers ---
  honed: {
    name: 'Honed', zh: '砺锋', kind: 'buff',
    desc: (n) => `Your next Attack hit deals +${n} damage (multiplied by cultivation), then Honed is spent.`,
    addAttack(api, s, { src, opts }) { return s.owner.isPlayer && src === s.owner ? s.n * (opts && opts.raw ? 1 : api.potency) : 0; },
    onAttackHit(api, s, { src }) { if (s.owner.isPlayer && src === s.owner) delete s.owner.st.honed; },
  },
  lonePeak: {
    name: 'Lone Peak', zh: '孤峰', kind: 'power', desc: (n) => `The first Attack you play each turn deals +${n}% damage.`,
    mulAttack(api, s, { src }) {
      if (!s.owner.isPlayer || src !== s.owner || !playerPhase(api)) return 1;
      return api.c.turnPlays.some((r) => r.tags.includes('attack')) ? 1 : 1 + s.n / 100;
    },
  },
  swordNet: {
    name: 'Sword Net', zh: '剑网', kind: 'power', desc: (n) => `Your 3rd Attack each turn, and every 3rd after, deals ${n} damage to ALL foes.`,
    onCardPlayed(api, s, { def }) {
      if (!s.owner.isPlayer || def.type !== 'attack') return;
      const k = api.c.turnPlays.filter((r) => r.tags.includes('attack')).length;
      if (k > 0 && k % 3 === 0) api.damageAll(s.n);
    },
  },
  orbitSwords: {
    name: 'Orbiting Swords', zh: '飞剑', kind: 'power', desc: (n) => `At the end of your turn, deal damage equal to half your Sword Intent${n > 1 ? ` (×${n})` : ''} to a random foe.`,
    onTurnEnd(api, s) {
      if (!s.owner.isPlayer) return;
      const half = Math.floor(api.st(s.owner, 'intent') / 2);
      if (half > 0) api.damage(null, half * s.n);
    },
  },
  openWounds: {
    name: 'Open Wounds', zh: '不愈', kind: 'power', desc: (n) => `Whenever you apply Bleed to a foe, apply ${n} more (multiplied by cultivation).`,
    modApply(api, s, { e, key, n, src }) {
      if (!s.owner.isPlayer || key !== 'bleed' || !e || e.isPlayer || !(n > 0) || !src || !src.isPlayer) return n;
      return n + Math.round(s.n * api.potency);
    },
  },
  lastEmber: {
    name: 'Last Ember', zh: '残烬', kind: 'power', desc: (n) => `While at or below half HP, your Attacks deal +${n}% damage.`,
    mulAttack(api, s, { src }) { return s.owner.isPlayer && src === s.owner && api.crimson() ? 1 + s.n / 100 : 1; },
  },
  redRain: {
    name: 'Red Rain', zh: '血雨', kind: 'power', desc: (n) => `Whenever you make an Offering, apply that much Bleed${n > 1 ? ` (×${n})` : ''} to a random foe.`,
    onOffering(api, s, { n }) {
      if (!s.owner.isPlayer || !(n > 0)) return;
      const e = api.randomEnemy();
      if (e) api.apply(e, 'bleed', n * s.n, { raw: true });
    },
  },
  waitingMoon: {
    name: 'Waiting Moon', zh: '候月', kind: 'power', desc: (n) => `Whenever a Delay effect happens, gain ${3 * n} Guard and deal ${3 * n} damage to a random foe.`,
    onDelayedResolve(api, s) {
      if (!s.owner.isPlayer || api.over()) return;
      api.guard(3 * s.n);
      api.damage(null, 3 * s.n);
    },
  },
  unhurried: {
    name: 'Unhurried Heart', zh: '从容', kind: 'power', desc: (n) => `At the end of your turn, your ${n} costliest card(s) in hand are retained.`,
    onTurnEnd(api, s) {
      if (!s.owner.isPlayer) return;
      const cands = api.c.hand.filter((inst) => {
        const d = CARD_DEFS[inst.id];
        return d && d.type !== 'curse' && !inst.fleeting && !instFlag(inst, 'fleeting') && !instFlag(inst, 'unplayable') && !instFlag(inst, 'retain') && !inst.retainOnce;
      });
      cands.sort((a, b) => instCost(b) - instCost(a));
      for (const inst of cands.slice(0, s.n)) inst.retainOnce = true;
    },
  },
  echoHall: {
    name: 'Echoing Hall', zh: '回音廊', kind: 'power', desc: (n) => `Your Echo copies deal +${50 * n}% damage and grant ${3 * n} Guard when played.`,
    mulAttack(api, s, { src }) { return s.owner.isPlayer && src === s.owner && api.c.flags.playingEcho ? 1 + 0.5 * s.n : 1; },
    onCardPlayed(api, s, { inst }) { if (s.owner.isPlayer && inst.echoCopy) api.guard(3 * s.n); },
  },
  calendar: {
    name: 'Calendar of Years', zh: '万年历', kind: 'power', desc: (n) => `Whenever you add an effect to your timeline, deal ${n} damage to ALL foes.`,
    onSchedule(api, s) { if (s.owner.isPlayer && !api.over()) api.damageAll(s.n); },
  },
  chorus: {
    name: 'Chorus of Wisps', zh: '灵唱', kind: 'power', desc: (n) => `Whenever you Summon, deal ${n} damage to a random foe.`,
    onSummon(api, s) { if (s.owner.isPlayer && !api.over()) api.damage(null, s.n); },
  },
  ashes: {
    name: 'Ashes Remember', zh: '灰烬记', kind: 'power', desc: (n) => `Whenever you Sacrifice a spirit, gain ${4 * n} Guard and deal ${3 * n} damage per its power to a random foe.`,
    onSacrifice(api, s, { sp }) {
      if (!s.owner.isPlayer) return;
      api.guard(4 * s.n);
      if (!api.over()) api.damage(null, 3 * s.n * sp.power);
    },
  },
  oneWithShade: {
    name: 'One With the Shade', zh: '人灵合一', kind: 'power', desc: (n) => `At the end of your turn, your strongest spirit acts ${n} extra time(s).`,
    onTurnEnd(api, s) {
      if (!s.owner.isPlayer) return;
      const sp = s.owner.spirits.slice().sort((a, b) => b.power - a.power)[0];
      const def = sp && SPIRITS[sp.id];
      if (!def || !def.act) return;
      for (let i = 0; i < s.n && !api.over(); i++) { api.log({ k: 'spiritact', uid: sp.uid, id: sp.id }); def.act(api, sp); }
    },
  },
  ancestralHall: {
    name: 'Ancestral Hall', zh: '宗祠', kind: 'power', desc: (n) => `At the start of your turn, your weakest spirit gains ${n} power.`,
    onTurnStart(api, s) {
      if (!s.owner.isPlayer) return;
      const sp = s.owner.spirits.slice().sort((a, b) => a.power - b.power)[0];
      if (sp) api.empower(s.n, (x) => x === sp);
    },
  },
  calamityStar: {
    name: 'Calamity Star', zh: '灾星', kind: 'power', desc: (n) => `Whenever an Omen fails, deal ${n} damage to a random foe.`,
    onOmen(api, s, { ok }) { if (!ok && s.owner.isPlayer && !api.over()) api.damage(null, s.n); },
  },
  auspicious: {
    name: 'Auspicious Clouds', zh: '祥云', kind: 'power', desc: (n) => `Whenever an Omen succeeds, deal ${n} damage to ALL foes.`,
    onOmen(api, s, { ok }) { if (ok && s.owner.isPlayer && !api.over()) api.damageAll(s.n); },
  },
  goldenToad: {
    name: 'Golden Toad', zh: '金蟾', kind: 'power', desc: (n) => `At the start of your turn, gain ${n} Luck.`,
    onTurnStart(api, s) { if (s.owner.isPlayer) api.apply(s.owner, 'luck', s.n); },
  },
  hundredRivers: {
    name: 'Hundred Rivers', zh: '百川', kind: 'power', desc: (n) => `Whenever you play a card of a different path than the card before it this turn, gain ${n} Guard.`,
    onCardPlayed(api, s) {
      if (!s.owner.isPlayer) return;
      const tp = api.c.turnPlays;
      if (tp.length >= 2 && tp[tp.length - 1].tags[1] !== tp[tp.length - 2].tags[1]) api.guard(s.n);
    },
  },
  // --- body (Struck = hit by a foe's attack, blocked or not; see the counter in combat.js enemyAct) ---
  tempering: {
    name: 'Tempering', zh: '淬体', kind: 'buff',
    desc: (n) => `${n} Tempering. Hardened by every blow; Body techniques draw on it.`,
  },
  retort: {
    name: 'Retort', zh: '反震', kind: 'buff', scales: true,
    desc: (n) => `Until your next turn, whenever you are struck by an attack, deal ${n} damage back to the attacker.`,
    onPlayerAttacked(api, s, { src, dealt, blocked }) {
      if (s.owner.isPlayer && src && src.alive && dealt + blocked > 0) api.damage(src, s.n, { raw: true });
    },
    onTurnStart(api, s) { if (s.owner.isPlayer) delete s.owner.st.retort; },
  },
  ironBones: {
    name: 'Iron Bones', zh: '铁骨', kind: 'power', scales: true,
    desc: (n) => `At the start of your turn, up to ${n} of the Guard that would fade is kept.`,
    onRoundEnd(api, s) { if (s.owner.isPlayer) api.c.counters.guardAtRoundEnd = s.owner.guard; },
    onTurnStart(api, s) {
      if (!s.owner.isPlayer) return;
      const had = api.c.counters.guardAtRoundEnd || 0;
      api.c.counters.guardAtRoundEnd = 0;
      const back = Math.min(s.n, had - s.owner.guard);
      if (back <= 0) return;
      s.owner.guard += back;
      api.log({ k: 'guard', to: 'p', n: back, guard: s.owner.guard });
    },
  },
  bodyForge: {
    name: 'Hammered Flesh', zh: '锤身', kind: 'power', desc: (n) => `Whenever you are struck by an attack, gain ${n} Tempering.`,
    onPlayerAttacked(api, s, { dealt, blocked }) { if (s.owner.isPlayer && dealt + blocked > 0) api.apply(s.owner, 'tempering', s.n); },
  },
  anvilHeart: {
    name: 'Anvil Heart', zh: '砧心', kind: 'power', desc: (n) => `At the end of your turn, gain ${n} Guard (scales) for each Tempering you hold (counts up to 15).`,
    onTurnEnd(api, s) {
      if (!s.owner.isPlayer) return;
      const t = Math.min(15, api.st(s.owner, 'tempering'));
      if (t > 0) api.guard(s.n * t);
    },
  },
  unbowed: {
    name: 'Unbowed Wrath', zh: '不屈之怒', kind: 'power', desc: (n) => `Whenever you are struck by an attack, deal ${n} damage (scales) to ALL foes.`,
    onPlayerAttacked(api, s, { dealt, blocked }) { if (s.owner.isPlayer && dealt + blocked > 0 && !api.over()) api.damageAll(s.n); },
  },
  goldenBody: {
    name: 'Nine-Furnace Body', zh: '九炉金身', kind: 'power',
    desc: (n) => `At the start of your turn, after drawing, gain Retort equal to your Tempering (counts up to ${n}).`,
    onAfterDraw(api, s) {
      if (!s.owner.isPlayer) return;
      const t = Math.min(s.n, api.st(s.owner, 'tempering'));
      if (t > 0) api.apply(s.owner, 'retort', t);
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

  // --- signature foe mechanics, Realms 4–9 (hooks act only when a foe owns the status) ---
  backdraft: {
    name: 'Backdraft', zh: '回焰', kind: 'buff',
    desc: (n) => `Whenever you play your 4th or later card in a turn, it breathes fire at you for ${n} (grows with its realm).`,
    onCardPlayed(api, s) {
      if (s.owner.isPlayer || !s.owner.alive || api.c.turnPlays.length < 4) return;
      api.damage(api.p, s.n, { src: s.owner });
    },
  },
  annealing: {
    name: 'Annealing', zh: '淬', kind: 'buff',
    desc: (n) => `At the start of its turn, gains ${n} Guard (grows with its realm), then Annealing rises by 2 (up to 12).`,
    onOwnerTurnStart(api, s) { if (s.owner.isPlayer) return; api.guard(s.n, s.owner); s.owner.st.annealing = Math.max(s.n, Math.min(12, s.n + 2)); },
  },
  tongs: {
    name: 'Iron Tongs', zh: '钳', kind: 'buff',
    desc: (n) => `At the start of your turn, clamps a random technique in your hand: it costs ${n} more while this foe lives.`,
    onAfterDraw(api, s) {
      if (s.owner.isPlayer || !api.c.hand.length) return;
      s.owner.mem.clamp = api.rng.pick(api.c.hand).cuid;
      api.say(`${s.owner.name} clamps one of your techniques.`);
    },
    modCost(api, s, inst, cost) { return !s.owner.isPlayer && s.owner.mem.clamp === inst.cuid ? cost + s.n : cost; },
  },
  shadowing: {
    name: 'Shadow-Self', zh: '随影', kind: 'buff',
    desc: (n) => `It mirrors you. Whenever you play an Attack it gains 1 Might until it next acts; whenever you play a Skill it gains ${n} Guard (grows with its realm).`,
    onCardPlayed(api, s, { def }) {
      const e = s.owner;
      if (e.isPlayer || !e.alive) return;
      if (def.type === 'attack') { e.mem.shadow = (e.mem.shadow || 0) + 1; api.apply(e, 'might', 1, { src: e }); } else if (def.type === 'skill') api.guard(s.n, e);
    },
    onRoundEnd(api, s) { const e = s.owner; if (e.isPlayer || !e.mem.shadow) return; api.apply(e, 'might', -e.mem.shadow, { src: e }); e.mem.shadow = 0; },
  },
  unbodied: {
    name: 'Unbodied', zh: '无身', kind: 'buff',
    desc: (n) => `Your Attacks deal ${n}% less damage to it. Spirits, Bleed and other damage strike it fully.`,
    mulAttack(api, s, { src, tgt }) { return !s.owner.isPlayer && tgt === s.owner && src && src.isPlayer ? Math.max(0, 1 - s.n / 100) : 1; },
  },
  soulbond: {
    name: 'Soul-Binding', zh: '缚魂', kind: 'buff',
    desc: (n) => `Whenever a Bound Soul dies, it gains ${n} Might. When it dies, every Bound Soul is set free.`,
    onEnemyDeath(api, s, { e }) { if (!s.owner.isPlayer && s.owner.alive && e !== s.owner && e.id === 'bound_soul') api.apply(s.owner, 'might', s.n, { src: s.owner }); },
  },
  lampLit: {
    name: 'Ten Thousand Lamps', zh: '万灯', kind: 'buff',
    desc: (n) => `While any Soul Lamp burns, it takes ${n}% less damage.`,
    mulAttack(api, s, { src, tgt }) { return lampShield(api, s, src, tgt); },
    mulDamage(api, s, { src, tgt }) { return lampShield(api, s, src, tgt); },
  },
  comprehension: {
    name: 'Comprehension', zh: '悟', kind: 'buff',
    desc: (n) => `It learns by watching: takes ${n}% less damage from your Attacks for every Attack you already played this turn (at most 60%).`,
    mulAttack(api, s, { src, tgt }) {
      if (s.owner.isPlayer || tgt !== s.owner || !src || !src.isPlayer || api.c.phase !== 'player') return 1;
      const seen = api.c.turnPlays.filter((r) => r.tags.includes('attack')).length;
      return 1 - Math.min(0.6, (s.n / 100) * seen);
    },
  },
  flourish: {
    name: 'Flourishing', zh: '滋长', kind: 'buff',
    desc: (n) => `At the start of its turn, gains ${n} Might. Kill it young.`,
    onOwnerTurnStart(api, s) { if (!s.owner.isPlayer) api.apply(s.owner, 'might', s.n, { src: s.owner }); },
  },
  plagiarize: {
    name: 'Plagiarism', zh: '剽窃', kind: 'buff',
    desc: (n) => `Whenever you play an Attack, it copies the form: +${n} Might (at most 8). Whenever you play a Skill, it forgets one: −1 Might.`,
    onCardPlayed(api, s, { def }) {
      const e = s.owner;
      if (e.isPlayer || !e.alive) return;
      const m = e.st.might || 0;
      if (def.type === 'attack' && m < 8) api.apply(e, 'might', Math.min(s.n, 8 - m), { src: e });
      else if (def.type === 'skill' && m > 0) api.apply(e, 'might', -1, { src: e });
    },
  },
  examForce: {
    name: 'Question of Force', zh: '问力', kind: 'buff',
    desc: (n) => `Examination: play at least ${n} Attacks this turn. Pass and it is Exposed through your next turn; fail and it gains 3 Might. Then it asks of Form.`,
    onTurnEnd(api, s) { examine(api, s, 'attack', 'examForm'); },
  },
  examForm: {
    name: 'Question of Form', zh: '问形', kind: 'buff',
    desc: (n) => `Examination: play at least ${n} Skills this turn. Pass and it is Exposed through your next turn; fail and it gains 3 Might. Then it asks of Force.`,
    onTurnEnd(api, s) { examine(api, s, 'skill', 'examForce'); },
  },
  lawMeasure: {
    name: 'Law of Measure', zh: '量律', kind: 'buff',
    desc: (n) => `While it lives, once you have played 3 cards in a turn, your techniques cost ${n} more.`,
    modCost(api, s, inst, cost) { return !s.owner.isPlayer && api.c.phase === 'player' && api.c.turnPlays.length >= 3 ? cost + s.n : cost; },
  },
  dueProcess: {
    name: 'Due Process', zh: '循律', kind: 'buff',
    desc: (n) => `Whenever you apply a debuff to it, it gains ${n} Guard (grows with its realm).`,
    onStatusApplied(api, s, { e, key, n, src }) {
      if (s.owner.isPlayer || e !== s.owner || !e.alive || !(n > 0) || !src || !src.isPlayer) return;
      if (STATUSES[key] && STATUSES[key].kind === 'debuff') api.guard(s.n, e);
    },
  },
  precedent: {
    name: 'Precedent', zh: '判例', kind: 'buff',
    desc: (n) => `While it lives, the first card you play each turn sets precedent: cards of any other type cost ${n} more that turn.`,
    modCost(api, s, inst, cost) {
      const first = api.c.turnPlays[0];
      if (s.owner.isPlayer || api.c.phase !== 'player' || !first) return cost;
      const t = CARD_TYPES[inst.id];
      return t && t !== 'curse' && t !== first.tags[0] ? cost + s.n : cost;
    },
  },
  lawIron: {
    name: 'Law of Brittle Iron', zh: '脆铁律', kind: 'buff',
    desc: (n) => `While in force, you gain ${n}% less Guard. At the end of the round the law inverts into Dull Blades.`,
    modGuard(api, s, g) { return s.owner.isPlayer ? g : g * (1 - s.n / 100); },
    onRoundEnd(api, s) { invertLaw(s, 'lawBlade'); },
  },
  lawBlade: {
    name: 'Law of Dull Blades', zh: '钝刃律', kind: 'buff',
    desc: (n) => `While in force, your Attacks deal ${n}% less damage. At the end of the round the law inverts into Brittle Iron.`,
    mulAttack(api, s, { src }) { return !s.owner.isPlayer && src && src.isPlayer ? 1 - s.n / 100 : 1; },
    onRoundEnd(api, s) { invertLaw(s, 'lawIron'); },
  },
  domainMire: {
    name: 'Domain of Mire', zh: '泥沼域', kind: 'buff',
    desc: (n) => `While it lives, you draw ${n} fewer card(s) each turn.`,
    onTurnStart(api, s) { if (!s.owner.isPlayer) api.c.nextDraw -= s.n; },
  },
  domainStill: {
    name: 'Domain of Stillness', zh: '止水域', kind: 'buff',
    desc: (n) => `While it lives, every OTHER foe takes ${n}% less damage from you.`,
    mulAttack(api, s, { src, tgt }) { return stillShield(s, src, tgt); },
    mulDamage(api, s, { src, tgt }) { return stillShield(s, src, tgt); },
  },
  boundary: {
    name: 'Boundary Line', zh: '界线', kind: 'buff',
    desc: () => 'Until you have played an Attack this turn, your Attack techniques deal it no damage: the first one only crosses the line.',
    mulAttack(api, s, { src, tgt }) {
      if (s.owner.isPlayer || tgt !== s.owner || !src || !src.isPlayer || api.c.phase !== 'player') return 1;
      return api.c.turnPlays.some((r) => r.tags.includes('attack')) ? 1 : 0;
    },
  },
  claimed: {
    name: 'Claimed Land', zh: '圈地', kind: 'buff',
    desc: (n) => `Its attacks deal +${n} damage per hit (grows with its realm) for each Boundary Stone standing.`,
    addAttack(api, s, { src }) {
      if (s.owner.isPlayer || src !== s.owner) return 0;
      return api.enemies().filter((x) => x.id === 'boundary_stone').length * s.n * s.owner.dmgMul;
    },
  },
  karmaReflect: {
    name: 'Retribution', zh: '报应', kind: 'buff',
    desc: (n) => `Karma is proportional: whenever your Attacks wound it, you suffer the same share of YOUR Max HP, times ${n}%. Killing it by Attacks alone costs up to ${n}% of your Max HP (Guard absorbs it).`,
    onEnemyHpLost(api, s, { e, n, src, attack }) {
      if (s.owner.isPlayer || e !== s.owner || !attack || !src || !src.isPlayer) return;
      const share = Math.max(0, n + Math.min(0, e.hp)) / e.maxHp; // overkill does not count
      const back = Math.ceil(share * api.p.maxHp * (s.n / 100));
      if (back > 0) api.damage(api.p, back, { raw: true, src: s.owner });
    },
  },
  causeBound: {
    name: 'Cause and Effect', zh: '因果', kind: 'buff',
    desc: (n) => `Every Attack technique you aim at it is written down as an Effect. At the start of its turn it repays each Effect as ${n} damage (grows with its realm).`,
    onCardPlayed(api, s, { def, target }) {
      if (s.owner.isPlayer || !s.owner.alive || def.type !== 'attack' || target !== s.owner) return;
      s.owner.st.effectDue = (s.owner.st.effectDue || 0) + 1;
      api.log({ k: 'status', to: s.owner.uid, key: 'effectDue', n: s.owner.st.effectDue, d: 1 });
    },
  },
  effectDue: {
    name: 'Effect', zh: '果', kind: 'buff',
    desc: (n) => `${n} Effect(s) owed, repaid as damage to you at the start of its turn.`,
    onOwnerTurnStart(api, s) {
      const e = s.owner;
      if (e.isPlayer) return;
      delete e.st.effectDue;
      api.say(`${e.name} repays cause with effect.`);
      api.damage(api.p, (e.st.causeBound || 3) * s.n, { src: e });
    },
  },
  doomclock: {
    name: 'Appointed Hour', zh: '定时', kind: 'buff',
    desc: (n) => `${n} more toll(s), then the Appointed Hour falls on you.`,
  },
  threadbound: {
    name: 'Fate Threads', zh: '命缕', kind: 'buff',
    desc: (n) => `Whenever one of its Fate Threads is cut, it loses ${n}% of its max HP.`,
    onEnemyDeath(api, s, { e }) {
      const o = s.owner;
      if (o.isPlayer || !o.alive || e.id !== 'fate_thread') return;
      api.say('A thread is cut. The loom shudders.');
      api.damage(o, Math.ceil((o.maxHp * s.n) / 100), { raw: true, pierce: true });
    },
  },

  // --- the second tribulation of each realm (one is chosen per life; see REALMS[].tribulations) ---
  smother: {
    name: 'Smothering Dark', zh: '掩火', kind: 'buff',
    desc: (n) => `While it shows Smother, burn bright: wound it for ${n}% of its Max HP in a single turn and the smothering breaks — it is Dazed and loses that action.`,
    onTurnStart(api, s) { if (!s.owner.isPlayer) s.owner.mem.burnt = 0; },
    onEnemyHpLost(api, s, { e, n }) {
      const o = s.owner;
      if (o.isPlayer || e !== o || !o.alive) return;
      o.mem.burnt = (o.mem.burnt || 0) + n;
      if (o.move === 'smother' && !o.st.stunned && api.c.phase === 'player' && o.mem.burnt >= (o.maxHp * s.n) / 100) {
        api.say('Your spark flares. The smothering dark recoils.');
        api.stun(o, 1);
      }
    },
  },
  floodTide: {
    name: 'Flood Tide', zh: '涨潮', kind: 'buff',
    desc: (n) => `High water: your Attacks deal it ${n}% less damage. At the end of the round the tide turns to Ebb. (Bank Qi now; spend it at the ebb.)`,
    mulAttack(api, s, { src, tgt }) { return !s.owner.isPlayer && tgt === s.owner && src && src.isPlayer ? 1 - s.n / 100 : 1; },
    onRoundEnd(api, s) { invertLaw(s, 'ebbTide'); },
  },
  ebbTide: {
    name: 'Ebb Tide', zh: '退潮', kind: 'buff',
    desc: (n) => `Low water, its body bared: your Attacks deal it ${n}% more damage. At the end of the round the tide turns to Flood.`,
    mulAttack(api, s, { src, tgt }) { return !s.owner.isPlayer && tgt === s.owner && src && src.isPlayer ? 1 + s.n / 100 : 1; },
    onRoundEnd(api, s) { invertLaw(s, 'floodTide'); },
  },
  jadeLayers: {
    name: 'Layers of Jade', zh: '玉层', kind: 'buff',
    desc: (n) => `${n} layer(s) of flawless jade. Each turn it can lose at most one layer (a quarter of its Max HP); damage past the seam is wasted. Each broken layer changes its stance.`,
    onTurnStart(api, s) {
      const e = s.owner;
      if (e.isPlayer) return;
      const q = e.maxHp / 4;
      const k = Math.max(0, Math.ceil(e.hp / q) - 1);
      e.mem.seam = Math.floor(k * q); // strictly below its HP, so every turn can crack something
      e.st.jadeLayers = k + 1;
    },
    capHpLoss(api, s, { tgt, loss }) {
      const e = s.owner;
      if (e.isPlayer || tgt !== e) return loss;
      const room = Math.max(0, e.hp - (e.mem.seam || 0));
      if (loss >= room && room > 0) api.say('A layer of jade cracks away. The seam beneath holds for now.');
      return Math.min(loss, room);
    },
  },
  pillHeat: {
    name: 'Pill-Fire', zh: '丹火', kind: 'buff',
    desc: (n) => `Its attacks deal +${n} damage per hit (grows with its realm). Pill-Fire rises by 1 at the end of each round (up to 6). Whenever you Smelt or Consume a card, the fire is starved: −3 (never below 1).`,
    addAttack(api, s, { src }) { return !s.owner.isPlayer && src === s.owner ? s.n * s.owner.dmgMul : 0; },
    // rises after it has acted, so the intent you see always carries the heat it will strike with
    onRoundEnd(api, s) { if (!s.owner.isPlayer && s.owner.alive) s.owner.st.pillHeat = Math.min(6, s.n + 1); },
    onConsume(api, s) {
      const e = s.owner;
      if (e.isPlayer || !e.alive || api.c.phase !== 'player') return;
      e.st.pillHeat = Math.max(1, s.n - 3);
      api.say('You feed the furnace your own technique. The elixir\'s fire gutters.');
    },
  },
  ferryToll: {
    name: 'Ferry Toll', zh: '渡资', kind: 'buff',
    desc: (n) => `At the end of your turn, it collects ${n} damage (grows with its realm) for every card still in your hand. Travel light.`,
    onTurnEnd(api, s) {
      const e = s.owner;
      if (e.isPlayer || !e.alive) return;
      const k = api.c.hand.length;
      if (!k) return;
      api.say(`The Ferryman counts ${k} coin(s) in your hand.`);
      api.damage(api.p, s.n * k, { src: e });
    },
  },
  lateFrost: {
    name: 'Late Frost', zh: '倒春寒', kind: 'buff',
    desc: (n) => `Until your Dao Blossoms in this battle, it takes ${n}% less damage from you. When you Blossom, the frost breaks: it loses this and is Exposed for 2 turns.`,
    mulAttack(api, s, { src, tgt }) { return frostShield(api, s, src, tgt); },
    mulDamage(api, s, { src, tgt }) { return frostShield(api, s, src, tgt); },
    onCardPlayed(api, s) {
      const e = s.owner;
      if (e.isPlayer || !e.alive || !api.c.blossomed) return;
      delete e.st.lateFrost;
      api.say('Your Dao blossoms. The late frost cracks and falls away.');
      api.apply(e, 'exposed', 2, { src: api.p });
    },
  },
  lawOfChange: {
    name: 'Law of Change', zh: '易律', kind: 'buff',
    desc: (n) => `Heaven's law is change. Whenever you play a card of the same type as the card you played just before it, it gains ${n} Might until the round ends (at most 5).`,
    onCardPlayed(api, s, { def }) {
      const e = s.owner;
      if (e.isPlayer || !e.alive || def.type === 'curse') return;
      const tp = api.c.turnPlays;
      const prev = tp[tp.length - 2];
      if (!prev || prev.tags[0] !== def.type || (e.mem.change || 0) >= 5) return;
      const add = Math.min(s.n, 5 - (e.mem.change || 0));
      e.mem.change = (e.mem.change || 0) + add;
      api.apply(e, 'might', add, { src: e });
    },
    onRoundEnd(api, s) { const e = s.owner; if (e.isPlayer || !e.mem.change) return; api.apply(e, 'might', -e.mem.change, { src: e }); e.mem.change = 0; },
  },
  swallowedDomain: {
    name: 'Swallowed World', zh: '吞界', kind: 'buff',
    desc: (n) => `Your Domain is in its belly and does nothing. While it holds it, it digests: +2 Might at the end of each round. Wound it for ${n}% of its Max HP to cut your Domain free.`,
    onRoundEnd(api, s) { if (!s.owner.isPlayer && s.owner.alive) api.apply(s.owner, 'might', 2, { src: s.owner }); },
    onEnemyHpLost(api, s, { e, n }) {
      const o = s.owner;
      if (o.isPlayer || e !== o || !o.alive) return;
      o.mem.cut = (o.mem.cut || 0) + n;
      if (o.mem.cut >= (o.maxHp * s.n) / 100) disgorge(api, o);
    },
  },
  severMark: {
    name: 'Shears of Heaven', zh: '天剪', kind: 'buff',
    desc: (n) => `At the start of your turn she marks a technique in your hand: it costs 1 less. Play it and you cut her own thread — she loses ${n}% of her Max HP. Leave it in hand and she severs it from you for the rest of the battle.`,
    onAfterDraw(api, s) {
      const e = s.owner;
      if (e.isPlayer || !e.alive) return;
      const pool = api.c.hand.filter((x) => !instFlag(x, 'unplayable') && CARD_TYPES[x.id] !== 'curse' && instCost(x) - 1 <= api.p.qi);
      e.mem.mark = pool.length ? api.rng.pick(pool).cuid : null;
      if (e.mem.mark) api.say('The Shears mark one of your techniques.');
    },
    modCost(api, s, inst, cost) { return !s.owner.isPlayer && s.owner.mem.mark === inst.cuid ? Math.max(0, cost - 1) : cost; },
    onCardPlayed(api, s, { inst }) {
      const e = s.owner;
      if (e.isPlayer || !e.alive || !inst || e.mem.mark !== inst.cuid) return;
      e.mem.mark = null;
      api.say('You play the marked technique and cut her thread instead.');
      api.damage(e, Math.ceil((e.maxHp * s.n) / 100), { raw: true, pierce: true });
    },
    onTurnEnd(api, s) {
      const e = s.owner;
      if (e.isPlayer || !e.alive || !e.mem.mark) return;
      const inst = api.c.hand.find((x) => x.cuid === e.mem.mark);
      e.mem.mark = null;
      if (inst) { api.exhaustCard(inst); api.say('The Shears close. A technique is severed from you for this battle.'); }
    },
  },
};

function frostShield(api, s, src, tgt) {
  if (s.owner.isPlayer || tgt !== s.owner || !src || !src.isPlayer || api.c.blossomed) return 1;
  return 1 - s.n / 100;
}
/** the World-Swallowing Maw gives back the Domain it swallowed (cut free, or on its death) */
export function disgorge(api, o) {
  if (!o.st.swallowedDomain && !o.mem.domain) return;
  delete o.st.swallowedDomain;
  if (o.mem.domain) { api.c.domain = o.mem.domain; api.say('Your Domain is cut free and unfurls again.'); }
  o.mem.domain = null;
  o.mem.cut = 0;
}
