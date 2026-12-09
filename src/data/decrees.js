// Heavenly Decrees 天命诏: optional run modifiers accepted before a life begins (up to DECREE_MAX).
// Each bends a rule of the world and pays bonus Ink (`ink`, a percentage of the life's Ink) at its end.
// Combat hooks work exactly like relic hooks (a decree is a hook source in combat.js). Run-level rules live in `run`
// and are read through runMods()/runFlag() in core/run.js. `short` is the compact English label of the setup screen.
export const DECREE_MAX = 3;
/** Lives a player must have lived before the Ordinance offers terms. */
export const DECREE_UNLOCK_LIVES = 3;

export const DECREES = {
  fat_purses: {
    name: 'Decree of Fat Purses', short: 'Fat Purses', zh: '肥囊诏', ink: 10,
    text: 'Foes have 10% more HP, but battles yield twice the spirit stones.',
    run: { foeHpMul: 1.1, stoneMul: 2 },
  },
  narrow_hand: {
    name: 'Decree of the Narrow Hand', short: 'Narrow Hand', zh: '窄手诏', ink: 20,
    text: 'You draw 1 fewer card each turn, but techniques cost 1 less on turn 1.',
    onCombatStart(api) { api.p.drawN = Math.max(1, api.p.drawN - 1); },
    modCost(api, s, inst, cost) { return api.turn === 1 ? cost - 1 : cost; },
  },
  strife: {
    name: 'Decree of Strife', short: 'Strife', zh: '争斗诏', ink: 10,
    text: 'Every encounter also offers a fight: an elite-strength battle with elite spoils.',
    run: { eventFight: true },
  },
  ceaseless_road: {
    name: 'Decree of the Ceaseless Road', short: 'Ceaseless Road', zh: '不息诏', ink: 10,
    text: 'There are no rest sites. Every battle you win heals 6 HP (scales).',
    run: { noRest: true, afterCombatHeal: 6 },
  },
  watching_sky: {
    name: 'Decree of the Watching Sky', short: 'Watching Sky', zh: '天视诏', ink: 15,
    text: 'Begin with 25 Heaven\'s Gaze. Nothing can lower your Gaze.',
    run: { startGaze: 25, gazeLocked: true },
    modGaze(api, s, g) { return g < 0 ? 0 : g; },
  },
  glass_bones: {
    name: 'Decree of Glass Bones', short: 'Glass Bones', zh: '琉璃诏', ink: 20,
    text: 'Your max HP is 30% lower. Every breakthrough heals you fully.',
    run: { maxHpMul: 0.7, fullBreakHeal: true },
  },
  empty_bowl: {
    name: 'Decree of the Empty Bowl', short: 'Empty Bowl', zh: '空钵诏', ink: 10,
    text: 'Begin penniless; markets charge 25% more. Forgetting a technique at a market is free.',
    run: { noStartStones: true, priceMul: 1.25, freeRemoval: true },
  },
  hasty_foe: {
    name: 'Decree of the Hasty Foe', short: 'Hasty Foe', zh: '急敌诏', ink: 25,
    text: 'Foes begin every battle with 1 Might (2 from Realm 4, 3 from Realm 7).',
    onCombatStart(api) { const n = 1 + Math.floor((api.c.realm - 1) / 3); for (const e of api.enemies()) api.apply(e, 'might', n, { src: e, raw: true }); },
  },
  one_road: {
    name: 'Decree of One Road', short: 'One Road', zh: '一道诏', ink: 15,
    text: 'Technique rewards offer only your main path (and neutral techniques), but one more of them.',
    run: { onePath: true, rewardChoices: 1 },
  },
  burning_incense: {
    name: 'Decree of the Burning Incense', short: 'Burning Incense', zh: '燃香诏', ink: 15,
    text: 'Each battle is timed by a stick of incense: from turn 9 on, lose 3 HP at the start of every turn (scales).',
    onTurnStart(api) { if (api.turn >= 9) { api.say('The incense has burned down.'); api.loseHp(api.p, api.scale(3)); } },
  },
};

for (const [id, d] of Object.entries(DECREES)) d.id = id;
export const DECREE_LIST = Object.values(DECREES);

/** Bonus Ink a Decree adds to a life worth `base` Ink (at least 1). */
export function decreeInk(id, base) { const d = DECREES[id]; return d ? Math.max(1, Math.round(base * d.ink / 100)) : 0; }
