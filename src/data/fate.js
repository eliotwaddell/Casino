// Laws (Realm 7), Domains (Realm 8), Constitutions (meta-unlocked physiques), Origins (starting lives).

export const LAWS = {
  law_echoes: {
    name: 'Law of Echoes', zh: '回响律', text: 'The first card you play each turn is played twice.',
    extraPlays(api, s, { def }) { return api.c.turnPlays.length === 0 && def.type !== 'power' ? 1 : 0; },
  },
  law_blood: {
    name: 'Law of Blood Sovereignty', zh: '血主律', path: 'blood', hpPerQi: 3,
    text: 'When you lack Qi, you may pay 3 HP per missing Qi. Offerings grant 1 Might.',
    onOffering(api) { api.apply(api.p, 'might', 1); },
  },
  law_accumulation: {
    name: 'Law of Accumulation', zh: '积律', text: 'At end of turn, each unspent Qi becomes 5 Guard (scales).',
    onTurnEnd(api) { if (api.p.qi > 0) api.guard(5 * api.p.qi); },
  },
  law_inevitability: {
    name: 'Law of Inevitability', zh: '必然律', path: 'time', text: 'Delayed effects resolve 1 turn sooner and their damage is doubled.',
    modDelay(api, s, t) { return Math.max(1, t - 1); },
    onSchedule(api, s, { item }) { if (item.data && item.data.dmg && !item.data.inev) { item.data.dmg *= 2; item.data.inev = true; } },
  },
  law_multitude: {
    name: 'Law of the Multitude', zh: '众律', path: 'soul', text: 'Your spirits act twice. Summoning draws a card.',
    onCombatStart(api) { api.c.flags.spiritExtra = (api.c.flags.spiritExtra || 0) + 1; },
    onSummon(api) { api.draw(1); },
  },
  law_iron: {
    name: 'Law of Iron', zh: '铁律', text: 'Guard never fades. You gain 10% less Guard.',
    onCombatStart(api) { api.apply(api.p, 'ironskin', 1); },
    modGuard(api, s, g) { return g * 0.9; },
  },
  law_momentum: {
    name: 'Law of Momentum', zh: '势律', path: 'sword', text: 'Every card adds Edge. Attacks deal +2 per Edge (scales).',
    onCombatStart(api) { api.apply(api.p, 'flowing', 1); },
    addAttack(api, s, { src }) { return src && src.isPlayer && api.c.phase === 'player' ? 2 * api.c.edge * api.potency : 0; },
  },
  law_hunger: {
    name: 'Law of Hunger', zh: '饥律', text: 'Whenever a foe dies, gain 2 Qi, draw 2, and heal 5% of your Max HP.',
    onEnemyDeath(api) { api.qi(2); api.draw(2); api.heal(Math.ceil(api.p.maxHp * 0.05), api.p, { raw: true }); },
  },
  law_defiance: {
    name: 'Law of Defiance', zh: '逆律', text: 'Gain Might equal to Heaven\'s Gaze ÷ 15 at the start of each battle.',
    onCombatStart(api) { api.apply(api.p, 'might', Math.floor(api.gazeNow() / 15)); },
  },
};

export const DOMAINS = {
  dom_swords: {
    name: 'Domain of Ten Thousand Blades', zh: '万剑域', path: 'sword',
    text: 'Every 3rd card you play each turn sends 6 damage (scales) into ALL foes.',
    onCardPlayed(api) { if (api.c.turnPlays.length % 3 === 2) api.damageAll(6); },
  },
  dom_crimson: {
    name: 'Crimson Sea Domain', zh: '血海域', path: 'blood',
    text: 'At the start of your turn, apply 3 Bleed (scales) to ALL foes. Bleed ticks heal you for half.',
    onTurnStart(api) { api.applyAll('bleed', 3); },
    onCombatStart(api) { api.apply(api.p, 'hemophage', 2); },
  },
  dom_still_hours: {
    name: 'Domain of Still Hours', zh: '静时域', path: 'time',
    text: 'Foes are Dazed on the first turn. Each turn, a Delayed Blade (8) is set on your timeline.',
    onCombatStart(api) { for (const e of api.enemies()) api.stun(e, 1); },
    onTurnStart(api) { api.schedule(1, 'Still Hour (8)', { type: 'card', id: 'ti_delayed' }, { dmg: 8 }); },
  },
  dom_lantern: {
    name: 'Lantern Realm', zh: '灯域', path: 'soul',
    text: 'At the start of your turn, summon an Ember Wisp and empower all spirits by 1 every 3 turns.',
    onTurnStart(api) { api.summon('wisp', 1); if (api.turn % 3 === 0) api.empower(1); },
  },
  dom_mountain: {
    name: 'Immovable Mountain Domain', zh: '不动山域',
    text: 'At the start of your turn, gain 8 Guard (scales). Foes are Sapped while your Guard exceeds 30.',
    onTurnStart(api) { api.guard(8); if (api.p.guard > 30 * api.potency / 2) for (const e of api.enemies()) e.st.sapped = Math.max(e.st.sapped || 0, 1); },
  },
  dom_wheel: {
    name: 'Domain of the Turning Wheel', zh: '轮回域', path: 'fortune',
    text: 'At the start of your turn, gain 1 Luck and a random card from your discard pile returns to hand.',
    onTurnStart(api) { api.apply(api.p, 'luck', 1); const c = api.c; if (c.discard.length) { const i = api.rng.int(c.discard.length); c.hand.push(c.discard.splice(i, 1)[0]); } },
  },
};

export const CONSTITUTIONS = {
  common_root: { name: 'Common Root', zh: '凡根', text: 'An ordinary body. Nothing is promised to it — so nothing is taken.', unlock: null },
  scarlet_marrow: {
    name: 'Scarlet Marrow Body', zh: '赤髓体', text: 'Offerings cost half (rounded down). Max HP −5.', unlock: 'const_scarlet',
    modOffering(api, s, n) { return Math.floor(n / 2); }, run: { maxHp: -5 },
  },
  hundred_edge: {
    name: 'Hundred-Edged Meridians', zh: '百锋脉', text: 'Each turn begins with 1 Edge.', unlock: 'const_edge',
    onTurnStart(api) { api.c.edge += 1; },
  },
  hourglass_pulse: {
    name: 'Hourglass Pulse', zh: '沙漏脉', text: 'Echo copies deal 30% more damage.', unlock: 'const_hourglass',
    mulAttack(api, s, { src }) {
      if (!src || !src.isPlayer || api.c.phase !== 'player') return 1;
      return api.c.flags.playingEcho ? 1.3 : 1;
    },
  },
  lantern_heart: {
    name: 'Lantern Heart', zh: '灯心', text: 'Begin each battle with a Jade Sentinel.', unlock: 'const_lantern',
    onCombatStart(api) { api.summon('sentinel', 1); },
  },
  spurned: {
    name: 'Heaven-Spurned Physique', zh: '天弃体', text: '+1 Qi every turn. All Gaze gains are doubled. Heaven hates you.', unlock: 'const_spurned',
    onTurnStart(api) { api.qi(1); }, modGaze(api, s, g) { return g > 0 ? g * 2 : g; }, run: { gazeMul: 2 },
  },
  thousand_life: {
    name: 'Thousand-Life Vessel', zh: '千生器', text: '+2 Max HP per life you have lived (max +40).', unlock: 'const_thousand',
    run: { maxHpPerLife: 2 },
  },
  starborn: {
    name: 'Starborn Luck', zh: '星命', text: 'Begin each battle with 2 Luck. Card rewards offer 4 choices.', unlock: 'const_star',
    onCombatStart(api) { api.apply(api.p, 'luck', 2); }, run: { rewardChoices: 4 },
  },
};

// Origins: the circumstances of each life. deck: card ids. path: leaning (rewards weighting).
export const ORIGINS = {
  orphan: {
    name: 'Orphan of Willow Ford', zh: '柳渡孤儿', path: 'sword', unlock: null,
    text: 'You were written to drown at sixteen. You learned to hold a stick like a sword instead.',
    deck: ['palm', 'palm', 'palm', 'palm', 'breath', 'breath', 'breath', 'breath', 'sw_flicker', 'sw_drawn'],
    relic: 'willow_pendant', hp: 68, stones: 40,
  },
  cultist: {
    name: 'Survivor of the Red Altar', zh: '血坛遗子', path: 'blood', unlock: null,
    text: 'The demonic sect bled you for a ritual that should have killed you. It didn\'t.',
    deck: ['palm', 'palm', 'palm', 'palm', 'breath', 'breath', 'breath', 'breath', 'bl_palm', 'bl_veins'],
    relic: 'bloodstone', hp: 76, stones: 30,
  },
  hourglass: {
    name: 'Bellringer of the Hourglass Temple', zh: '漏刻寺钟童', path: 'time', unlock: 'origin_hourglass',
    text: 'You rang the hours for monks who claimed time was a river. You suspect it is a wheel.',
    deck: ['palm', 'palm', 'palm', 'palm', 'breath', 'breath', 'breath', 'ti_hourglass', 'ti_moment', 'ti_delayed'],
    relic: 'cracked_hourglass', hp: 48, stones: 40,
  },
  lantern: {
    name: 'Lantern-Keeper\'s Child', zh: '守灯人之子', path: 'soul', unlock: 'origin_lantern',
    text: 'Your mother tended the lamps that guide the dead. Some of them never left you.',
    deck: ['palm', 'palm', 'palm', 'palm', 'breath', 'breath', 'breath', 'breath', 'so_wisp', 'so_rend'],
    relic: 'bone_lantern', hp: 56, stones: 40,
  },
  heir: {
    name: 'Heir of a Fallen Clan', zh: '没落世家子', path: null, unlock: 'origin_heir',
    text: 'Your family was erased from the Ledger in a single line. You still have their seal, their debts, and their enemies.',
    deck: ['palm', 'palm', 'palm', 'palm', 'breath', 'breath', 'breath', 'breath', 'meridian_burst', 'curse_debt'],
    relic: 'clan_seal', hp: 92, stones: 200,
  },
  gambler: {
    name: 'Dice-Hall Foundling', zh: '赌坊弃婴', path: 'fortune', unlock: 'origin_gambler',
    text: 'Left on a gambling table as a stake nobody claimed. You have been winning ever since — mostly.',
    deck: ['palm', 'palm', 'palm', 'palm', 'breath', 'breath', 'breath', 'breath', 'fo_coin', 'fo_dice'],
    relic: 'seven_star', hp: 60, stones: 40,
  },
  quarry: {
    name: 'Quarry Slave of Iron Hill', zh: '铁丘石奴', path: 'body', unlock: 'origin_quarry',
    text: 'You were written to be crushed beneath a falling stone at fourteen. You caught it, and the overseers never let you forget.',
    deck: ['palm', 'palm', 'palm', 'palm', 'breath', 'breath', 'breath', 'breath', 'bo_stone_fist', 'bo_brace'],
    relic: 'quarry_scar', hp: 56, stones: 35,
  },
};
