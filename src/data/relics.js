// Treasures 法宝. Hooks receive (api, s, payload). Run-level effects use `run` fields (see run.js: relicRun hooks).
// rarity: starter | common | uncommon | rare | boss | special. path: optional affinity for reward weighting.

import { STATUSES } from './statuses.js';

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
  // ---- late-realm build-arounds (minRealm: never rolled before that realm) ----
  ember_bellows: {
    name: 'Ember Bellows', zh: '余烬风箱', rarity: 'uncommon', glyph: '箱', minRealm: 4,
    text: 'Whenever your draw pile is reshuffled, Smelt recharges.',
    onReshuffle(api) { const a = api.c.abilities; if (a.smelt !== undefined && a.smelt < 1) { a.smelt = 1; api.say('The bellows breathe: your furnace can Smelt again.'); } },
  },
  twice_forged_ingot: {
    name: 'Twice-Forged Ingot', zh: '再锻锭', rarity: 'rare', glyph: '锭', minRealm: 4,
    text: 'Whenever you Smelt a technique, a free [Fleeting] copy of it is forged into your hand.',
    onSmelt(api, s, { inst }) { if (!inst.id.startsWith('curse_')) api.addCard(inst.id, 'hand', { up: inst.up, extra: { free: true, fleeting: true } }); },
  },
  heavy_cauldron_lid: {
    name: 'Heavy Cauldron Lid', zh: '重鼎盖', rarity: 'uncommon', glyph: '盖', minRealm: 4,
    text: 'Techniques that would cost 3 or more Qi cost 1 less.',
    modCost(api, s, inst, cost) { return cost >= 3 ? cost - 1 : cost; },
  },
  paper_effigy: {
    name: 'Paper Effigy of the Ancestors', zh: '纸扎祖像', rarity: 'uncommon', glyph: '扎', minRealm: 5, path: 'soul',
    text: 'Whenever one of your spirits is sacrificed or snuffed out, summon 2 Ember Wisps.',
    onSacrifice(api) { if (!api.over()) { api.summon('wisp', 1); api.summon('wisp', 1); } },
  },
  vigil_lantern: {
    name: 'Lantern of the Long Vigil', zh: '长夜灯', rarity: 'rare', glyph: '夜', minRealm: 5,
    text: 'At the end of your turn, if you have 4 or more spirits, gain Guard equal to their total power (scales).',
    onTurnEnd(api) { if (api.spiritCount() >= 4) api.guard(api.spiritPower()); },
  },
  bodhi_leaf: {
    name: 'Leaf of the Rebirth Tree', zh: '再生菩提叶', rarity: 'rare', glyph: '叶', minRealm: 6,
    text: 'When your Dao Blossoms, it falls back into a seed: Insight empties and it may Blossom again, and again.',
    onCardPlayed(api) { const c = api.c; if (c.daoSeed && c.blossomed) { c.blossomed = false; c.insight = 0; c.flags.reblooms = (c.flags.reblooms || 0) + 1; api.say('The leaf falls. The seed is a seed again.'); } },
  },
  wild_seed: {
    name: 'Seed Blown From Another Garden', zh: '他园野种', rarity: 'uncommon', glyph: '种', minRealm: 6,
    text: 'Techniques of any other path also grant Insight to your Dao Seed.',
    onCardPlayed(api, s, { def }) {
      const c = api.c;
      if (!c.daoSeed || c.blossomed || def.path === c.daoSeed || def.path === 'curse') return;
      c.insight++;
      if (c.insight >= (c.flags.insightNeeded || 7)) api.blossom();
    },
  },
  equal_law_mirror: {
    name: 'Mirror of Equal Law', zh: '等律镜', rarity: 'uncommon', glyph: '等', minRealm: 7,
    text: 'Whenever a foe lays a debuff on you, the same debuff is laid on it.',
    onStatusApplied(api, s, { e, key, n, src }) {
      if (!e.isPlayer || !src || src.isPlayer || !src.alive || !(n > 0) || !STATUSES[key] || STATUSES[key].kind !== 'debuff') return;
      api.apply(src, key, n, { src: api.p, raw: true });
    },
  },
  consequence_knot: {
    name: 'Knot of Consequence', zh: '因果结', rarity: 'rare', glyph: '结', minRealm: 7,
    text: 'Whenever a foe dies, your next card is played twice.',
    onEnemyDeath(api) { api.apply(api.p, 'doubleNext', 1); },
  },
  teacup_world: {
    name: 'World in a Teacup', zh: '杯中界', rarity: 'uncommon', glyph: '杯', minRealm: 8,
    text: 'Your own small territory: at the end of your turn, Retain the 2 leftmost cards in your hand.',
    onTurnEnd(api) { let k = 0; for (const inst of api.c.hand) { if (k >= 2) break; if (!inst.id.startsWith('curse_')) { inst.retainOnce = true; k++; } } },
  },
  conquest_map: {
    name: 'Map of Conquered Lands', zh: '征图', rarity: 'rare', glyph: '征', minRealm: 8,
    text: 'Whenever a foe dies, every other foe loses 10% of its max HP (4% for Tribulations). Deaths can cascade.',
    onEnemyDeath(api, s, { e }) {
      for (const o of api.enemies()) if (o !== e) api.damage(o, Math.ceil(o.maxHp * (o.boss ? 0.04 : 0.1)), { raw: true, pierce: true });
    },
  },
  severing_scissors: {
    name: 'Scissors of the Last Seamstress', zh: '断缘剪', rarity: 'rare', glyph: '剪', minRealm: 9,
    text: 'Sever Fate may be used twice per battle. A severed foe (not a Tribulation) left at 25% HP or less is cut away entirely.',
    onCombatStart(api) { if (api.c.abilities.sever !== undefined) api.c.abilities.sever = 2; },
    onEnemyHpLost(api, s, { e }) { if (e.mem.severed && !e.boss && e.hp > 0 && e.hp <= e.maxHp * 0.25) { api.say('The scissors close.'); api.damage(e, e.hp, { raw: true, pierce: true }); } },
  },
};

// ---- Body path: starting relic of the Quarry Slave origin (added by the Body path; kept at the end of the file)
RELICS.quarry_scar = {
  name: 'Quarry-Scarred Hide', zh: '石疤皮', rarity: 'starter', glyph: '疤', path: 'body',
  text: 'Whenever you are struck by an attack, gain 1 Tempering.',
  onPlayerAttacked(api, s, { dealt, blocked }) { if (dealt + blocked > 0) api.apply(api.p, 'tempering', 1); },
};
// ---- phase 6: hybrids, map/market/rest treasures, counters, boss treasures ----
// Run-level hooks live under `run` (called by core/run.js: onNode, onLeaveMarket, onRecuperate, afterCombat, onGain,
// plus flags such as secrets/restActions/noRecuperate/refineGains/forkCard). `badge(run, c)` returns a small number the
// top bar shows on the treasure's chip (a counter worth watching). Boss treasures (rarity 'boss') are only offered as a
// pick-one-of-three after certain Tribulations (see BOSS_RELIC_REALMS in run.js): strong, with a price.
const pathTag = (rec) => rec && rec.tags[1];
const realPath = (p) => p && p !== 'neutral' && p !== 'curse';
Object.assign(RELICS, {
  // ---------- common ----------
  twin_brush: {
    name: 'Two-Coloured Brush', zh: '双色笔', rarity: 'common', glyph: '笔',
    text: 'Whenever you play a technique of a different path from the technique before it this turn, gain 3 Guard (scales).',
    onCardPlayed(api, s, { def }) {
      const tp = api.c.turnPlays;
      const prev = pathTag(tp[tp.length - 2]);
      if (realPath(prev) && realPath(def.path) && prev !== def.path) api.guard(3);
    },
  },
  straw_sandals: {
    name: 'Straw Sandals of the Long Road', zh: '远道草鞋', rarity: 'common', glyph: '鞋',
    text: 'Every 3rd place you set foot on the map, heal 5 HP (scales). The chip counts the steps left.',
    badge(run) { return 3 - ((run.relicMem && run.relicMem.straw_sandals) || 0) % 3; },
    run: {
      onNode(run, R) {
        if (R.memAdd(run, 'straw_sandals', 1) % 3 === 0) {
          const h = Math.round(5 * R.realmDef(run).potency);
          run.hp = Math.min(run.maxHp, run.hp + h);
          R.chronicle(run, `The long road mends you: +${h} HP.`);
        }
      },
    },
  },
  pawn_ticket: {
    name: 'Unredeemed Pawn Ticket', zh: '当票', rarity: 'common', glyph: '当',
    text: 'Whenever you leave a market without buying anything, the pawnbroker pays you 25 spirit stones (scales).',
    run: {
      onLeaveMarket(run, R, bought) {
        if (bought) return;
        const n = Math.round(25 * R.stoneFactor(run));
        run.stones += n;
        R.chronicle(run, `Redeemed an old pawn ticket for ${n} spirit stones.`);
      },
    },
  },
  soot_kettle: {
    name: 'Soot-Black Kettle', zh: '黑壶', rarity: 'common', glyph: '壶',
    text: 'Whenever you Recuperate at a rest site, the tea also washes a random Affliction out of your deck.',
    run: {
      onRecuperate(run, R) {
        const curse = run.deck.find((c) => R.CARDS[c.id].path === 'curse');
        if (!curse) return '';
        R.removeCardFromDeck(run, curse.uid);
        return `The kettle's tea washes away ${R.CARDS[curse.id].name}.`;
      },
    },
  },
  paper_charm: {
    name: 'Talisman of Small Luck', zh: '小吉符', rarity: 'common', glyph: '符',
    text: 'Every 4th Attack you play in a battle deals double damage. The chip counts down.',
    badge(run, c) { return c ? 4 - (c.counters.paper_charm || 0) % 4 : null; },
    onBeforePlay(api, s, { def }) { if (def.type === 'attack') api.c.flags.charmHot = api.counter('paper_charm', 1) % 4 === 0; },
    mulAttack(api, s, { src }) { return src && src.isPlayer && api.c.flags.charmHot ? 2 : 1; },
    onCardPlayed(api) { api.c.flags.charmHot = false; },
  },
  fork_signpost: {
    name: 'Signpost at the Fork', zh: '岔路碑', rarity: 'common', glyph: '岔',
    text: 'Technique rewards after battles add one more choice: a technique of a path you have not yet walked.',
    run: { forkCard: true },
  },
  tea_bowl: {
    name: 'Chipped Tea Bowl', zh: '缺口茶碗', rarity: 'common', glyph: '碗',
    text: 'Whenever you swallow a pill in battle, draw 2 cards.',
    onPillUsed(api) { api.draw(2); },
  },
  // ---------- uncommon ----------
  yin_yang_pendant: {
    name: 'Pendant of Two Currents', zh: '阴阳佩', rarity: 'uncommon', glyph: '佩',
    text: 'Once you have played techniques of 2 or more paths this turn (not Neutral), your attacks deal +3 damage (scales).',
    addAttack(api, s, { src }) {
      if (!src || !src.isPlayer || api.c.phase !== 'player') return 0;
      const ps = new Set(api.c.turnPlays.map(pathTag).filter(realPath));
      return ps.size >= 2 ? 3 * api.potency : 0;
    },
  },
  wanderer_map: {
    name: 'Wanderer\'s Map', zh: '游方图', rarity: 'uncommon', glyph: '图',
    text: 'Every realm\'s map shows 2 more Secret Realms (Encounters become them), starting with the map you are on.',
    run: { secrets: 2, onGain(run, R) { R.addSecrets(run, 2); } },
  },
  blood_abacus: {
    name: 'Blood Abacus', zh: '血算盘', rarity: 'uncommon', glyph: '盘', path: 'blood',
    text: 'For every 10 HP you lose in a battle, gain 1 Qi and 1 Might (up to 5 times per battle). The chip counts the HP still owed.',
    badge(run, c) { return c && (c.counters.abacus_n || 0) < 5 ? 10 - (c.counters.abacus_hp || 0) : null; },
    onPlayerHpLost(api, s, { n }) {
      api.counter('abacus_hp', n);
      while (api.counter('abacus_hp') >= 10 && api.counter('abacus_n') < 5) {
        api.counter('abacus_hp', -10); api.counter('abacus_n', 1);
        if (api.c.phase === 'player') api.qi(1); else api.nextTurnQi(1);
        api.apply(api.p, 'might', 1);
      }
    },
  },
  hungry_gourd: {
    name: 'Gourd of the Hungry Ghost', zh: '饿鬼葫', rarity: 'uncommon', glyph: '饿',
    text: 'It feeds on the fallen. Every 5 foes you slay, it brews a random pill (when you have a free slot). The chip counts its meal.',
    badge(run) { return (run.relicMem && run.relicMem.hungry_gourd) || 0; },
    run: {
      afterCombat(run, R, { killed }) {
        R.memAdd(run, 'hungry_gourd', killed);
        while (run.relicMem.hungry_gourd >= 5 && R.pillRoom(run)) {
          run.relicMem.hungry_gourd -= 5;
          const id = R.rollPill(run);
          R.gainPill(run, id);
          R.chronicle(run, `The hungry gourd brews a ${R.PILLS[id].name}.`);
        }
      },
    },
  },
  meditation_mat: {
    name: 'Threadbare Meditation Mat', zh: '旧蒲团', rarity: 'uncommon', glyph: '团',
    text: 'At rest sites you may take two different actions instead of one.',
    run: { restActions: 2 },
  },
  ghost_sheath: {
    name: 'Ghost-Haunted Scabbard', zh: '鬼鞘', rarity: 'uncommon', glyph: '鞘',
    text: 'Whenever you play an Attack, your weakest spirit gains 1 power. Whenever you summon, gain 1 Sword Intent.',
    onCardPlayed(api, s, { def }) {
      if (def.type !== 'attack') return;
      const sp = api.p.spirits.slice().sort((a, b) => a.power - b.power)[0];
      if (sp) sp.power += 1;
    },
    onSummon(api) { api.apply(api.p, 'intent', 1); },
  },
  blood_hourglass: {
    name: 'Hourglass Filled With Blood', zh: '血沙漏', rarity: 'uncommon', glyph: '血',
    text: 'Whenever you make an Offering, half the HP you offered flows back 2 turns later.',
    onOffering(api, s, { n }) { if (n > 0) api.schedule(2, 'Blood returns', { type: 'relic', id: 'blood_hourglass' }, { n: Math.ceil(n / 2) }); },
    onDelay(api, data) { api.heal(data.n, api.p, { raw: true }); },
  },
  // ---------- rare ----------
  thousand_cuts: {
    name: 'Scroll of a Thousand Cuts', zh: '千刃卷', rarity: 'rare', glyph: '刃',
    text: 'Count the Attacks you play each battle. On the 12th, the scroll unrolls: 12 cuts of 3 damage at random foes (scales).',
    badge(run, c) { const n = c ? c.counters.cuts || 0 : 0; return c && n < 12 ? 12 - n : null; },
    onCardPlayed(api, s, { def }) {
      if (def.type !== 'attack' || api.counter('cuts', 1) !== 12) return;
      api.say('A thousand cuts unroll from the scroll.');
      for (let i = 0; i < 12 && !api.over(); i++) api.damage(null, 3);
    },
  },
  karmic_scales: {
    name: 'Scales of Karmic Balance', zh: '因果秤', rarity: 'rare', glyph: '秤',
    text: 'At the end of your turn, if you played exactly as many Attacks as Skills (at least 2 each), next turn gain 1 Qi and draw 2.',
    onTurnEnd(api) {
      let atk = 0, sk = 0;
      for (const r of api.c.turnPlays) { if (r.tags[0] === 'attack') atk++; else if (r.tags[0] === 'skill') sk++; }
      if (atk >= 2 && atk === sk) { api.nextTurnQi(1); api.nextTurnDraw(2); api.say('The scales balance.'); }
    },
  },
  jade_slip_library: {
    name: 'Library of Borrowed Jade Slips', zh: '借简阁', rarity: 'rare', glyph: '简', minRealm: 4,
    text: 'The first technique each turn from a path other than your main path is played twice.',
    extraPlays(api, s, { def }) {
      const c = api.c;
      if (def.type === 'power' || !realPath(def.path) || def.path === c.flags.mainPath || c.flags.slipTurn === c.turn) return 0;
      c.flags.slipTurn = c.turn;
      return 1;
    },
  },
  stolen_brush: {
    name: 'Brush Stolen From the Ledger', zh: '窃天笔', rarity: 'rare', glyph: '窃', minRealm: 6,
    text: 'The first Confluence you trigger each battle triggers twice.',
    onConfluence(api, s, { cf }) {
      if (api.c.flags.brushUsed || api.over()) return;
      api.c.flags.brushUsed = true;
      api.say('The stolen brush writes it again.');
      cf.effect(api, { target: api.randomEnemy() });
    },
  },
  sky_gourd: {
    name: 'Gourd That Swallowed the Sky', zh: '吞天葫', rarity: 'rare', glyph: '吞', minRealm: 7,
    text: 'You may carry 2 more pills. Whenever you swallow a pill in battle, gain 1 Qi.',
    run: { onGain(run) { run.pillSlots = (run.pillSlots || 3) + 2; } },
    onPillUsed(api) { api.qi(1); },
  },
  // ---------- boss (pick one of three after a Tribulation) ----------
  heaven_shackle: {
    name: 'Shackle of the Ordinance', zh: '天锁', rarity: 'boss', glyph: '锁',
    text: 'Gain 1 more Qi every turn. You can no longer Recuperate at rest sites.',
    onCombatStart(api) { api.p.qiMax += 1; },
    run: { noRecuperate: true },
  },
  crown_red_rivers: {
    name: 'Crown of Red Rivers', zh: '赤河冠', rarity: 'boss', glyph: '冠',
    text: 'Draw 2 more cards every turn. At the start of each turn, lose 3% of your max HP.',
    onCombatStart(api) { api.p.drawN += 2; },
    onTurnStart(api) { api.loseHp(api.p, Math.max(1, Math.ceil(api.p.maxHp * 0.03))); },
  },
  ledger_inkwell: {
    name: 'Inkwell of the Ledger', zh: '天册墨池', rarity: 'boss', glyph: '池',
    text: 'Every technique you gain from now on arrives already refined. You gain 50% more Heaven\'s Gaze.',
    run: { refineGains: true, gazeMul: 1.5 },
    modGaze(api, s, g) { return g > 0 ? g * 1.5 : g; },
  },
  defiant_heart: {
    name: 'Heart That Refuses', zh: '逆心', rarity: 'boss', glyph: '逆',
    text: 'Gain 1 more Qi every turn. Whenever a foe\'s attack wounds you, Heaven\'s Gaze +1 (up to 3 per battle).',
    onCombatStart(api) { api.p.qiMax += 1; },
    onPlayerAttacked(api, s, { dealt }) { if (dealt > 0 && api.counter('defiant', 0) < 3) { api.counter('defiant', 1); api.gaze(1); } },
  },
});
