// Treasures 法宝. Hooks receive (api, s, payload). Run-level effects use `run` fields (see run.js: relicRun hooks).
// rarity: starter | common | uncommon | rare | boss | special. path: optional affinity for reward weighting.

export const RELICS = {
  // ---- starters ----
  willow_pendant: {
    name: 'Willow-Leaf Pendant', zh: '柳叶坠', rarity: 'starter', glyph: '柳',
    text: 'After each battle, heal 6 HP (scales with cultivation).',
    run: { afterCombatHeal: 6 },
  },
  clan_seal: {
    name: 'Cracked Clan Seal', zh: '残族印', rarity: 'starter', glyph: '印',
    text: 'Markets offer you 20% discounts. Your fallen clan still has debts... and debtors.',
    run: { discount: 0.2 },
  },
  bloodstone: {
    name: 'Bloodstone Ring', zh: '血石戒', rarity: 'starter', glyph: '血', path: 'blood',
    text: 'Whenever you lose HP during your turn, gain 2 Guard.',
    onPlayerHpLost(api) { if (api.c.phase === 'player') api.guard(2); },
  },
  cracked_hourglass: {
    name: 'Cracked Hourglass', zh: '裂沙漏', rarity: 'starter', glyph: '漏', path: 'time',
    text: 'At the start of turn 3, gain 2 Qi and draw 2.',
    onTurnStart(api) { if (api.turn === 3) { api.qi(2); api.draw(2); } },
  },
  bone_lantern: {
    name: 'Bone Lantern', zh: '骨灯', rarity: 'starter', glyph: '灯', path: 'soul',
    text: 'Begin each battle with an Ember Wisp.',
    onCombatStart(api) { api.summon('wisp', 1); },
  },
  // ---- common ----
  gourd: {
    name: 'Cracked Wine Gourd', zh: '破酒葫', rarity: 'common', glyph: '葫',
    text: 'Gain 1 extra Qi on your first turn of each battle.',
    onTurnStart(api) { if (api.turn === 1) api.qi(1); },
  },
  whetstone: {
    name: 'Whetstone of Ages', zh: '古砺石', rarity: 'common', glyph: '砺', path: 'sword',
    text: 'Your first Attack each turn deals +4 damage (scales).',
    addAttack(api, s, { src }) { return src && src.isPlayer && api.c.edge === 0 && api.c.phase === 'player' ? 4 * api.potency : 0; },
  },
  tassel: {
    name: 'Old Sword Tassel', zh: '旧剑穗', rarity: 'common', glyph: '穗', path: 'sword',
    text: 'Begin each battle with 4 Sword Intent.',
    onCombatStart(api) { api.apply(api.p, 'intent', 4); },
  },
  iron_lotus: {
    name: 'Iron Lotus', zh: '铁莲', rarity: 'common', glyph: '莲',
    text: 'Begin each battle with 10 Guard (scales).',
    onCombatStart(api) { api.guard(10); },
  },
  twin_fish: {
    name: 'Twin Fish Jade', zh: '双鱼玉', rarity: 'common', glyph: '鱼',
    text: 'Draw 2 extra cards on your first turn.',
    onAfterDraw(api) { if (api.turn === 1) api.draw(2); },
  },
  plum_branch: {
    name: 'Withered Plum Branch', zh: '枯梅枝', rarity: 'common', glyph: '梅',
    text: 'Whenever a foe dies, heal 4 (scales).',
    onEnemyDeath(api) { api.heal(4); },
  },
  leech_jar: {
    name: 'Leech Jar', zh: '蛭罐', rarity: 'common', glyph: '蛭', path: 'blood',
    text: 'Whenever you apply Bleed, apply 1 more.',
    modApply(api, s, { e, key, n, src }) { return key === 'bleed' && src && src.isPlayer && !e.isPlayer ? n + 1 : n; },
  },
  sand_pouch: {
    name: 'Pouch of Grave Sand', zh: '冢沙袋', rarity: 'common', glyph: '沙', path: 'time',
    text: 'Whenever a delayed effect resolves, gain 3 Guard.',
    onDelayedResolve(api) { api.guard(3); },
  },
  incense: {
    name: 'Ancestor Incense', zh: '祖香', rarity: 'common', glyph: '香', path: 'soul',
    text: 'Whenever you summon, gain 2 Guard.',
    onSummon(api) { api.guard(2); },
  },
  stone_purse: {
    name: 'Bottomless Purse', zh: '无底囊', rarity: 'common', glyph: '囊',
    text: 'Battles yield 30% more spirit stones.', run: { stoneMul: 1.3 },
  },
  // ---- uncommon ----
  ninefold_bell: {
    name: 'Ninefold Bell', zh: '九重钟', rarity: 'uncommon', glyph: '钟',
    text: 'Every 9th card you play in a battle grants 2 Qi and draws 2.',
    onCardPlayed(api) { if (api.counter('bell', 1) % 9 === 0) { api.qi(2); api.draw(2); } },
  },
  spear_tip: {
    name: 'Sky-Piercing Spear Tip', zh: '穿天枪头', rarity: 'uncommon', glyph: '枪', path: 'sword',
    text: 'Attacks deal +1 damage per Edge (scales).',
    addAttack(api, s, { src }) { return src && src.isPlayer && api.c.phase === 'player' ? api.c.edge * api.potency : 0; },
  },
  crimson_seal: {
    name: 'Seal of the Crimson Emperor', zh: '赤帝玺', rarity: 'uncommon', glyph: '玺', path: 'blood',
    text: 'Offerings cost 1 less HP. At Crimson, your attacks deal 20% more.',
    modOffering(api, s, n) { return n - 1; },
    mulAttack(api, s, { src }) { return src && src.isPlayer && api.crimson() ? 1.2 : 1; },
  },
  water_clock: {
    name: 'Bronze Water Clock', zh: '铜漏壶', rarity: 'uncommon', glyph: '壶', path: 'time',
    text: 'Delayed effects resolve 1 turn sooner (minimum 1).',
    modDelay(api, s, t) { return t > 1 ? t - 1 : t; },
  },
  bone_flute: {
    name: 'Hollow Bone Flute', zh: '空骨笛', rarity: 'uncommon', glyph: '笛', path: 'soul',
    text: 'Spirits are summoned with +1 power.',
    modSummon(api, s, p) { return p + 1; },
  },
  abacus: {
    name: 'Abacus of Ten Thousand Calculations', zh: '万算盘', rarity: 'uncommon', glyph: '算',
    text: 'Whenever a Confluence triggers, gain 1 Qi and draw 1.',
    onConfluence(api) { api.qi(1); api.draw(1); },
  },
  tortoise: {
    name: 'Black Tortoise Shell', zh: '玄龟甲', rarity: 'uncommon', glyph: '龟',
    text: 'Gain 25% more Guard.',
    modGuard(api, s, g) { return g * 1.25; },
  },
  furnace_core: {
    name: 'Bronze Furnace Core', zh: '铜炉心', rarity: 'uncommon', glyph: '炉',
    text: 'Smelting grants 1 more Qi and may be used twice per battle.',
    onCombatStart(api) { if (api.c.abilities.smelt !== undefined) api.c.abilities.smelt = 2; api.c.flags.smeltBonus = 1; },
  },
  umbrella: {
    name: 'Heaven-Shading Umbrella', zh: '遮天伞', rarity: 'uncommon', glyph: '伞',
    text: 'You gain half as much Heaven\'s Gaze.', run: { gazeMul: 0.5 },
    modGaze(api, s, g) { return g > 0 ? g / 2 : g; },
  },
  // ---- rare ----
  mirror_lives: {
    name: 'Mirror of Former Lives', zh: '前世镜', rarity: 'rare', glyph: '镜',
    text: 'The first card you play each battle is played twice.',
    extraPlays(api, s, { def }) { return api.c.stats.plays === 0 && def.type !== 'power' ? 1 : 0; },
  },
  fate_nail: {
    name: 'Fate-Breaking Nail', zh: '破命钉', rarity: 'rare', glyph: '钉',
    text: 'Your attacks deal +1% damage per point of Heaven\'s Gaze.',
    mulAttack(api, s, { src }) { return src && src.isPlayer ? 1 + api.gazeNow() / 100 : 1; },
  },
  phoenix: {
    name: 'Phoenix Tail Feather', zh: '凤尾羽', rarity: 'rare', glyph: '凤',
    text: 'Once: when you would die, rise again at 50% HP. The feather burns away.',
    onPlayerDying(api) {
      if (api.c.flags.phoenixUsed) return;
      api.c.flags.phoenixUsed = true;
      api.p.hp = Math.ceil(api.p.maxHp / 2);
      api.say('The phoenix feather burns. You rise.');
    },
  },
  ink_deaths: {
    name: 'Ink of a Thousand Deaths', zh: '千死墨', rarity: 'special', glyph: '墨',
    text: 'Written in your own deaths. Attacks deal +2% damage per life you have lived (max +60%).',
    mulAttack(api, s, { src }) { return src && src.isPlayer ? 1 + Math.min(0.6, 0.02 * api.c.lives) : 1; },
  },
  ledger_corner: {
    name: 'Torn Corner of the Ledger', zh: '天命册残角', rarity: 'special', glyph: '册',
    text: 'A scrap of Heaven\'s own book. You gain 50% more Gaze. Something waits at the summit.',
    modGaze(api, s, g) { return g > 0 ? g * 1.5 : g; }, run: { gazeMul: 1.5 },
  },
  seven_star: {
    name: 'Seven-Star Abacus Bead', zh: '七星珠', rarity: 'rare', glyph: '星', path: 'fortune',
    text: 'Begin each battle with 3 Luck.',
    onCombatStart(api) { api.apply(api.p, 'luck', 3); },
  },
  dragon_bone: {
    name: 'Dragon Spine Fragment', zh: '龙脊', rarity: 'rare', glyph: '龙',
    text: 'At the start of each turn, gain 1 Might for this battle.',
    onTurnStart(api) { api.apply(api.p, 'might', 1); },
  },
  heart_lamp: {
    name: 'Heart-Lamp of the Vigil', zh: '守夜心灯', rarity: 'rare', glyph: '心',
    text: 'Retained cards cost 1 less.',
    modCost(api, s, inst, cost) { return inst.retainedFlag ? cost - 1 : cost; },
  },
  sundial: {
    name: 'Shattered Sundial', zh: '碎日晷', rarity: 'rare', glyph: '晷', path: 'time',
    text: 'Echo copies are played twice.',
    extraPlays(api, s, { inst }) { return inst.echoCopy ? 1 : 0; },
  },
  red_thread: {
    name: 'Red Thread of Karma', zh: '红线', rarity: 'rare', glyph: '线',
    text: 'Whenever you take attack damage, the attacker takes the same amount.',
    onPlayerAttacked(api, s, { src, dealt }) { if (src && src.alive && dealt > 0) api.damage(src, dealt, { raw: true }); },
  },
  // ---- fortune affinity (omen hooks: modOmen / onOmen, read by omen() in cards/fortune.js) ----
  golden_toad: {
    name: 'Three-Legged Golden Toad', zh: '金蟾', rarity: 'common', glyph: '蟾', path: 'fortune',
    text: 'Whenever an Omen fails, gain 1 extra Luck.',
    onOmen(api, s, { ok }) { if (!ok) api.apply(api.p, 'luck', 1); },
  },
  lopsided_coin: {
    name: 'Lopsided Coin', zh: '偏心钱', rarity: 'common', glyph: '钱', path: 'fortune',
    text: 'The first Omen you roll each battle is certain to succeed.',
    onCombatStart(api) { api.apply(api.p, 'rigged', 1); },
  },
  beckoning_cat: {
    name: 'Beckoning Cat', zh: '招财猫', rarity: 'uncommon', glyph: '猫', path: 'fortune',
    text: 'Whenever an Omen succeeds, gain 3 Guard (scales).',
    onOmen(api, s, { ok }) { if (ok) api.guard(3); },
  },
  stick_tube: {
    name: 'Jade Fortune-Stick Tube', zh: '玉签筒', rarity: 'uncommon', glyph: '签', path: 'fortune',
    text: 'Omens are 10% more likely to succeed.',
    modOmen(api, s, chance) { return chance + 0.1; },
  },
  heaven_dice: {
    name: 'Dice of the Heavenly Court', zh: '天庭骰', rarity: 'rare', glyph: '骰', path: 'fortune',
    text: 'Whenever an Omen succeeds, deal 4 damage to a random foe (scales). With 10+ Luck, 8 instead.',
    onOmen(api, s, { ok }) { if (ok && !api.over()) api.damage(null, api.st(api.p, 'luck') >= 10 ? 8 : 4); },
  },
};
