// Phase 6: the third wave of treasures (hybrid, map/market/rest, counters, boss), eight new pills and Heavenly Decrees.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playCard, endTurn, usePill, makeApi, hookSources } from '../src/core/combat.js';
import { RELICS, PILLS, DECREES, DECREE_MAX, CARDS, EVENTS, PATHS } from '../src/data/index.js';
import { DECREE_UNLOCK_LIVES, decreeInk } from '../src/data/decrees.js';
import * as R from '../src/core/run.js';
import { newMeta, concludeLife, decreesUnlocked, dailyDecrees } from '../src/core/meta.js';
import { CONTENT_ZH as Z } from '../src/locales/content.zh.js';
import { RELIC_ART, PILL_ART, DECREE_ART } from '../src/ui/art-map.js';
import { ICONS } from '../src/ui/icons.js';
import { botPlayRun } from '../tools/bot.js';
import { mkCombat, setHand, fullMeta } from './helpers.js';

const NEW_RELICS = ['twin_brush', 'straw_sandals', 'pawn_ticket', 'soot_kettle', 'paper_charm', 'fork_signpost', 'tea_bowl',
  'yin_yang_pendant', 'wanderer_map', 'blood_abacus', 'hungry_gourd', 'meditation_mat', 'ghost_sheath', 'blood_hourglass',
  'thousand_cuts', 'karmic_scales', 'jade_slip_library', 'stolen_brush', 'sky_gourd',
  'heaven_shackle', 'crown_red_rivers', 'ledger_inkwell', 'defiant_heart'];
const NEW_PILLS = ['bitter_ash', 'gambler_pill', 'fortune_pill', 'borrowed_time', 'bone_shatter', 'severance_pill', 'nine_turns', 'heaven_defy'];

const fresh = (seed = 'R3', o = {}) => {
  const run = R.newRun(fullMeta(), { seed, origin: 'orphan', ...o });
  run.unlockedPaths = ['sword', 'blood', 'time', 'soul', 'fortune'];
  return run;
};
/** win the current fight at once and settle it */
const winFight = (run) => {
  for (const e of run.combat.enemies) { e.hp = 0; e.alive = false; }
  run.combat.phase = 'won';
  R.finishCombat(run);
};
const bigFoe = (o = {}) => mkCombat({ enemies: ['bandit'], hpMul: 50, ...o });
const playId = (c, id) => playCard(c, c.hand.findIndex((x) => x.id === id), c.enemies[0].uid);

// ------------------------------------------------------------ content
test('new treasures, pills and Decrees are complete: art, zh text, rarities', () => {
  for (const id of NEW_RELICS) {
    const r = RELICS[id];
    assert.ok(r && r.name && r.zh && r.text, id);
    assert.ok(['common', 'uncommon', 'rare', 'boss'].includes(r.rarity), id);
    assert.ok(RELIC_ART[id] && ICONS[RELIC_ART[id]], `art ${id}`);
    assert.ok(Z.relics[id] && Z.relics[id].text, `zh ${id}`);
  }
  assert.equal(NEW_RELICS.filter((id) => RELICS[id].rarity === 'boss').length, 4);
  for (const id of NEW_PILLS) {
    assert.ok(PILLS[id] && PILL_ART[id] && ICONS[PILL_ART[id]], id);
    assert.ok(Z.pills[id] && Z.pills[id].text, id);
  }
  assert.ok(Object.keys(DECREES).length >= 10);
  for (const [id, d] of Object.entries(DECREES)) {
    assert.ok(d.name && d.short && d.zh && d.text && d.ink > 0, id);
    assert.ok(DECREE_ART[id] && ICONS[DECREE_ART[id]], `art ${id}`);
    assert.ok(Z.decrees[id] && Z.decrees[id].text, `zh ${id}`);
  }
});

test('boss treasures never roll as ordinary loot; realm-gated ones respect minRealm', () => {
  const run = fresh('ROLL');
  for (let i = 0; i < 300; i++) {
    const id = R.rollRelic(run, ['common', 'uncommon', 'rare'][i % 3]);
    assert.notEqual(RELICS[id].rarity, 'boss');
    assert.ok((RELICS[id].minRealm || 1) <= run.realm, id);
  }
});

// ------------------------------------------------------------ combat treasures
test('Two-Coloured Brush: switching paths grants Guard, staying does not', () => {
  const c = bigFoe({ relics: ['twin_brush'] });
  c.player.qi = 20;
  setHand(c, ['sw_flicker', 'sw_flicker', 'bl_palm']);
  playId(c, 'sw_flicker');
  playId(c, 'sw_flicker');
  assert.equal(c.player.guard, 0, 'same path: nothing');
  playId(c, 'bl_palm');
  assert.equal(c.player.guard, 3, 'path switch grants guard');
});

test('Talisman of Small Luck: every 4th Attack deals double damage', () => {
  const c = bigFoe({ relics: ['paper_charm'] });
  c.player.qi = 20;
  setHand(c, ['palm', 'palm', 'palm', 'palm']);
  const e = c.enemies[0];
  const dealt = [];
  for (let i = 0; i < 4; i++) { const hp = e.hp; playCard(c, 0, e.uid); dealt.push(hp - e.hp); }
  assert.deepEqual(dealt, [6, 6, 6, 12]);
  assert.equal(RELICS.paper_charm.badge(null, c), 4);
});

test('Blood Abacus: each 10 HP lost pays 1 Qi and 1 Might, at most 5 times', () => {
  const c = bigFoe({ relics: ['blood_abacus'] });
  const api = makeApi(c);
  const qi = c.player.qi;
  api.loseHp(c.player, 25);
  assert.equal(c.player.qi, qi + 2);
  assert.equal(c.player.st.might, 2);
  assert.equal(RELICS.blood_abacus.badge(null, c), 5);
  api.loseHp(c.player, 100);
  assert.equal(c.player.st.might, 5);
  assert.equal(RELICS.blood_abacus.badge(null, c), null);
});

test('Scroll of a Thousand Cuts unrolls on the 12th Attack, once', () => {
  const c = bigFoe({ relics: ['thousand_cuts'] });
  const e = c.enemies[0];
  for (let i = 0; i < 11; i++) { c.player.qi = 5; setHand(c, ['palm']); playCard(c, 0, e.uid); }
  assert.equal(RELICS.thousand_cuts.badge(null, c), 1);
  c.player.qi = 5; setHand(c, ['palm']);
  const hp = e.hp;
  playCard(c, 0, e.uid);
  assert.equal(hp - e.hp, 6 + 36);
  c.player.qi = 5; setHand(c, ['palm']);
  const hp2 = e.hp;
  playCard(c, 0, e.uid);
  assert.equal(hp2 - e.hp, 6);
});

test('Library of Borrowed Jade Slips doubles the first off-path technique each turn', () => {
  const c = bigFoe({ relics: ['jade_slip_library'], flags: { mainPath: 'sword' } });
  c.player.qi = 20;
  setHand(c, ['bl_palm', 'bl_palm', 'sw_flicker']);
  const e = c.enemies[0];
  let hp = e.hp; playId(c, 'sw_flicker'); const sword = hp - e.hp;
  hp = e.hp; playId(c, 'bl_palm'); const first = hp - e.hp;
  hp = e.hp; playId(c, 'bl_palm'); const second = hp - e.hp;
  assert.equal(sword, 8, 'main path: once');
  assert.equal(first, second * 2, 'first off-path: twice');
});

test('Pendant of Two Currents: +3 attack damage once two paths were played this turn', () => {
  const c = bigFoe({ relics: ['yin_yang_pendant'] });
  c.player.qi = 20;
  setHand(c, ['palm', 'sw_flicker', 'bl_palm', 'palm']);
  const e = c.enemies[0];
  let hp = e.hp; playId(c, 'palm'); assert.equal(hp - e.hp, 6);
  playId(c, 'sw_flicker'); playId(c, 'bl_palm');
  hp = e.hp; playId(c, 'palm'); assert.equal(hp - e.hp, 9);
});

test('Scales of Karmic Balance reward an even turn of Attacks and Skills', () => {
  const c = bigFoe({ relics: ['karmic_scales'] });
  c.player.qi = 20;
  setHand(c, ['palm', 'breath', 'palm', 'breath']);
  for (let i = 0; i < 4; i++) playCard(c, 0, c.enemies[0].uid);
  const qiMax = c.player.qiMax;
  endTurn(c);
  assert.equal(c.player.qi, qiMax + 1);
  assert.equal(c.hand.length, c.player.drawN + 2);
});

test('Hourglass Filled With Blood returns half an Offering two turns later', () => {
  const c = bigFoe({ relics: ['blood_hourglass'], hp: 100, maxHp: 200 });
  makeApi(c).offer(10);
  assert.equal(c.player.hp, 90);
  assert.equal(c.timeline.length, 1);
  c.player.guard = 999; endTurn(c);
  assert.equal(c.player.hp, 90);
  c.player.guard = 999; endTurn(c);
  assert.equal(c.player.hp, 95, 'half the offering flowed back');
  assert.equal(c.timeline.length, 0);
});

test('Ghost-Haunted Scabbard: attacks feed the weakest spirit, summons give Sword Intent', () => {
  const c = bigFoe({ relics: ['ghost_sheath'] });
  const api = makeApi(c);
  api.summon('wisp', 1);
  assert.equal(c.player.st.intent, 1);
  c.player.qi = 5; setHand(c, ['palm']); playCard(c, 0, c.enemies[0].uid);
  assert.equal(c.player.spirits[0].power, 2);
});

test('Brush Stolen From the Ledger repeats the first Confluence of a battle only', () => {
  const c = bigFoe({ relics: ['stolen_brush'] });
  let n = 0;
  const cf = { id: 'x', effect: () => { n++; } };
  const s = hookSources(c).find((x) => x.id === 'stolen_brush');
  RELICS.stolen_brush.onConfluence(makeApi(c), s, { cf });
  RELICS.stolen_brush.onConfluence(makeApi(c), s, { cf });
  assert.equal(n, 1);
});

test('Chipped Tea Bowl and Gourd That Swallowed the Sky reward swallowing pills', () => {
  const c = bigFoe({ relics: ['tea_bowl', 'sky_gourd'], pills: ['iron_bone'] });
  const hand = c.hand.length, qi = c.player.qi;
  assert.ok(usePill(c, 0).ok);
  assert.equal(c.hand.length, hand + 2);
  assert.equal(c.player.qi, qi + 1);
  const run = fresh('SKY');
  R.gainRelic(run, 'sky_gourd');
  assert.equal(run.pillSlots, 5);
});

test('boss treasures: Shackle and Heart add Qi; Crown draws more but bleeds; Heart caps its Gaze', () => {
  const base = bigFoe();
  const sh = bigFoe({ relics: ['heaven_shackle'] });
  assert.equal(sh.player.qiMax, base.player.qiMax + 1);
  assert.equal(sh.player.qi, base.player.qi + 1);
  const cr = bigFoe({ relics: ['crown_red_rivers'], hp: 100, maxHp: 100 });
  assert.equal(cr.hand.length, base.hand.length + 2);
  assert.equal(cr.player.hp, 97);
  const dh = mkCombat({ relics: ['defiant_heart'], enemies: ['bandit'], hpMul: 50 });
  for (let i = 0; i < 8; i++) RELICS.defiant_heart.onPlayerAttacked(makeApi(dh), null, { dealt: 5 });
  assert.equal(dh.gazeGain, 3);
});

// ------------------------------------------------------------ run treasures
test('Straw Sandals heal on every 3rd step and count down on the chip', () => {
  const run = fresh('SAND');
  R.gainRelic(run, 'straw_sandals');
  assert.equal(RELICS.straw_sandals.badge(run), 3);
  run.relicMem.straw_sandals = 1;
  assert.equal(RELICS.straw_sandals.badge(run), 2);
  run.hp = 10;
  let av = R.availableNodes(run)[0];
  R.chooseNode(run, av.li, av.i); // step 2: nothing yet
  if (run.combat) winFight(run);
  const hp = run.hp;
  run.screen = 'map'; run.reward = null; run.event = null; run.rest = null; run.market = null; run.prompt = null;
  av = R.availableNodes(run)[0];
  R.chooseNode(run, av.li, av.i); // step 3: the road mends you
  assert.equal(run.relicMem.straw_sandals, 3);
  assert.equal(run.hp, Math.min(run.maxHp, hp + 5));
});

test('Unredeemed Pawn Ticket pays only when you leave a market empty-handed', () => {
  const run = fresh('PAWN');
  R.gainRelic(run, 'pawn_ticket');
  R.openMarket(run);
  const s0 = run.stones;
  R.leaveMarket(run);
  assert.equal(run.stones, s0 + 25);
  R.openMarket(run);
  run.stones = 10000;
  assert.ok(R.buy(run, 'card', 0));
  const s1 = run.stones;
  R.leaveMarket(run);
  assert.equal(run.stones, s1);
});

test('Soot-Black Kettle washes an Affliction out when you Recuperate', () => {
  const run = fresh('KETTLE');
  R.gainRelic(run, 'soot_kettle');
  R.addCardToDeck(run, 'curse_doubt');
  run.rest = { done: false }; run.screen = 'rest';
  assert.ok(R.restAction(run, 'heal'));
  assert.ok(!run.deck.some((c) => c.id === 'curse_doubt'));
  assert.equal(run.rest.lines.length, 2);
});

test('Meditation Mat allows two different rest actions; the Shackle seals Recuperate', () => {
  const run = fresh('MAT');
  R.gainRelic(run, 'meditation_mat');
  run.rest = { done: false }; run.screen = 'rest';
  assert.ok(R.restAction(run, 'heal'));
  assert.equal(run.rest.done, false);
  assert.equal(R.restAction(run, 'heal'), false, 'not the same action twice');
  assert.ok(R.restAction(run, 'refine'));
  R.resolvePrompt(run, R.promptCandidates(run, 'refine')[0].uid, 'a');
  assert.equal(run.rest.done, true);
  const run2 = fresh('SHACKLE');
  R.gainRelic(run2, 'heaven_shackle');
  run2.rest = { done: false }; run2.screen = 'rest';
  assert.equal(R.canRecuperate(run2), false);
  assert.equal(R.restAction(run2, 'heal'), false);
});

test('Signpost at the Fork adds a technique of an unwalked path to battle rewards', () => {
  const run = fresh('FORK');
  R.gainRelic(run, 'fork_signpost');
  run.paths = { sword: 5 };
  R.makeReward(run, 'battle');
  const cards = run.reward.cards;
  assert.equal(cards.length, 4);
  assert.ok(['blood', 'time', 'soul', 'fortune'].includes(CARDS[cards[3]].path));
});

test('Gourd of the Hungry Ghost brews a pill for every 5 kills (when there is room)', () => {
  const run = fresh('GOURD');
  R.gainRelic(run, 'hungry_gourd');
  for (let i = 0; i < 3; i++) { R.startCombat(run, ['bandit', 'bandit'], 'battle'); winFight(run); R.leaveReward(run); run.screen = 'map'; }
  assert.equal(run.pills.length >= 1, true);
  assert.equal(run.relicMem.hungry_gourd, 1);
});

test('Wanderer\'s Map promises Hidden Realms in this and every later realm', () => {
  const run = fresh('WMAP');
  const promised = (m) => m.opps.filter((n) => n.type === 'secret').length + (m.secrets || 0);
  const sec0 = promised(run.map);
  R.gainRelic(run, 'wanderer_map');
  assert.equal(promised(run.map) - sec0, 2);
  run.realm = 3; R.genMap(run);
  assert.ok(promised(run.map) >= 2);
  // drawing seasons turns Wander opportunities into Hidden Realms until the promise is spent
  for (let s = 1; s < 6 && run.map.secrets > 0; s++) { run.map.season = s; R.drawOpps(run); }
  assert.ok(run.map.secrets < 2 || run.map.opps.every((o) => o.type !== 'event'));
});

test('Inkwell of the Ledger refines every technique gained afterwards', () => {
  const run = fresh('INK');
  R.gainRelic(run, 'ledger_inkwell');
  const inst = R.addCardToDeck(run, 'palm');
  assert.equal(inst.up, 'a');
  assert.equal(R.addCardToDeck(run, 'curse_doubt').up, null);
});

test('boss treasures are offered as one-of-three after the Realm 3 and 6 Tribulations', () => {
  const run = fresh('BOSS');
  run.realm = 3;
  R.beginBreakthrough(run);
  R.completeBreakthrough(run, run.breakthrough.choice ? run.breakthrough.choice.options[0] : null);
  const rw = run.reward;
  assert.equal(rw.bossRelics.length, 3);
  for (const id of rw.bossRelics) assert.equal(RELICS[id].rarity, 'boss');
  assert.ok(R.takeBossRelic(run, rw.bossRelics[1]));
  assert.equal(R.takeBossRelic(run, rw.bossRelics[0]), false);
  assert.ok(run.relics.includes(rw.bossRelics[1]) && !run.relics.includes(rw.bossRelics[0]));
  const run2 = fresh('NOBOSS');
  run2.realm = 2;
  R.beginBreakthrough(run2);
  R.completeBreakthrough(run2, run2.breakthrough.choice ? run2.breakthrough.choice.options[0] : null);
  assert.equal(run2.reward.bossRelics, undefined);
});

// ------------------------------------------------------------ pills
test('new combat pills do what they say', () => {
  let c = bigFoe({ pills: ['bitter_ash'], hp: 100, maxHp: 100 });
  let hand = c.hand.length, qi = c.player.qi;
  usePill(c, 0);
  assert.deepEqual([c.player.hp, c.hand.length, c.player.qi], [95, hand + 2, qi + 1]);

  c = bigFoe({ pills: ['gambler_pill'], hp: 100, maxHp: 100 });
  qi = c.player.qi;
  usePill(c, 0);
  assert.ok((c.player.qi === qi + 3 && c.player.hp === 100) || (c.player.qi === qi + 1 && c.player.hp === 94));

  c = bigFoe({ pills: ['borrowed_time'] });
  qi = c.player.qi;
  usePill(c, 0);
  assert.equal(c.player.qi, qi + 3);
  const qiMax = c.player.qiMax, draw = c.player.drawN;
  c.player.qi = 0;
  endTurn(c);
  assert.equal(c.player.qi, qiMax - 2);
  assert.equal(c.hand.length, draw - 1);

  c = bigFoe({ pills: ['bone_shatter'] });
  c.enemies[0].guard = 30;
  usePill(c, 0, c.enemies[0].uid);
  assert.equal(c.enemies[0].guard, 0);
  assert.equal(c.enemies[0].st.exposed, 2);

  c = bigFoe({ pills: ['heaven_defy'] });
  usePill(c, 0);
  assert.equal(c.player.st.doubleNext, 3);
  assert.equal(c.gazeGain, 5);

  c = bigFoe({ pills: ['fortune_pill'] });
  usePill(c, 0);
  assert.equal(c.player.st.luck, 3);
});

test('map pills: Passing Fortune pays stones, Nine-Turn refines, Dust-Severing opens a removal on the map only', () => {
  const run = fresh('MAPPILL');
  run.pills = ['fortune_pill', 'nine_turns', 'severance_pill'];
  const s0 = run.stones;
  assert.ok(R.usePillOnMap(run, 0));
  assert.equal(run.stones, s0 + 30);
  const g0 = run.gaze;
  assert.ok(R.usePillOnMap(run, 0));
  assert.equal(run.deck.filter((c) => c.up).length, 3);
  assert.equal(run.gaze, g0 + 6);
  run.screen = 'reward';
  assert.equal(R.canUsePillOnMap(run, 0), false, 'not from the reward screen');
  run.screen = 'map';
  const n = run.deck.length, hp = run.hp;
  assert.ok(R.usePillOnMap(run, 0));
  assert.equal(run.screen, 'prompt');
  assert.ok(run.hp < hp);
  R.resolvePrompt(run, run.deck[0].uid);
  assert.equal(run.deck.length, n - 1);
  assert.equal(run.screen, 'map');
});

// ------------------------------------------------------------ Heavenly Decrees
test('newRun keeps at most 3 distinct, known Decrees and records them', () => {
  const run = fresh('DEC', { decrees: ['strife', 'strife', 'nope', 'one_road', 'hasty_foe', 'fat_purses'] });
  assert.deepEqual(run.decrees, ['strife', 'one_road', 'hasty_foe']);
  assert.equal(DECREE_MAX, 3);
  assert.doesNotThrow(() => JSON.stringify(run));
});

test('Decree of Fat Purses: tougher foes, twice the stones', () => {
  const a = fresh('FAT'), b = fresh('FAT', { decrees: ['fat_purses'] });
  R.startCombat(a, ['bandit'], 'battle'); R.startCombat(b, ['bandit'], 'battle');
  assert.ok(b.combat.enemies[0].maxHp > a.combat.enemies[0].maxHp);
  winFight(a); winFight(b);
  assert.ok(Math.abs(b.reward.stones - 2 * a.reward.stones) <= 1);
});

test('Decree of the Narrow Hand: one card fewer, techniques cheaper on turn 1 only', () => {
  const c = mkCombat({ decrees: ['narrow_hand'] });
  assert.equal(c.hand.length, 4);
  setHand(c, ['palm']);
  assert.equal(c.hand[0] && c.hand.length, 1);
  const qi = c.player.qi;
  playCard(c, 0, c.enemies[0].uid);
  assert.equal(c.player.qi, qi);
});

test('Decree of Strife: every encounter offers an elite-strength fight', () => {
  const run = fresh('STRIFE', { decrees: ['strife'] });
  R.startEvent(run, 'ev_quiet_road');
  const ch = R.eventChoices(run);
  const ev = EVENTS.find((e) => e.id === 'ev_quiet_road');
  assert.equal(ch.length, ev.pages.start.choices.length + 1);
  assert.ok(ch[ch.length - 1].strife);
  R.chooseEvent(run, ch[ch.length - 1].i);
  assert.equal(run.screen, 'combat');
  assert.equal(run.combatMeta.kind, 'elite');
  assert.equal(run.event, null);
  winFight(run);
  assert.ok(run.reward.relic, 'elite spoils');
  const plain = fresh('STRIFE');
  R.startEvent(plain, 'ev_quiet_road');
  assert.equal(R.eventChoices(plain).length, ev.pages.start.choices.length);
});

test('Decree of the Ceaseless Road: no rest sites anywhere, every win heals', () => {
  const run = fresh('ROAD', { decrees: ['ceaseless_road'] });
  for (let realm = 1; realm <= 9; realm++) {
    run.realm = realm; R.genMap(run);
    const m = run.map;
    for (let s = 0; s < m.seasons; s++) {
      m.season = s; m.insight = s; R.drawOpps(run);
      assert.ok(!m.opps.some((n) => n.type === 'rest'), `realm ${realm}`);
      if (m.insight >= m.need - 2 && !m.opps[0].forced) assert.ok(m.opps.some((n) => n.type === 'market'), 'a market near the Tribulation');
    }
  }
  run.realm = 1; R.genMap(run);
  run.relics = [];
  run.hp = 10;
  R.startCombat(run, ['bandit'], 'battle');
  run.combat.player.hp = 10;
  winFight(run);
  assert.equal(run.hp, 16);
});

test('Decree of the Watching Sky: 25 Gaze from birth and it never falls', () => {
  const run = fresh('SKY', { decrees: ['watching_sky'] });
  assert.equal(run.gaze, 25);
  R.eventApi(run).gaze(-10);
  assert.equal(run.gaze, 25);
  const c = mkCombat({ decrees: ['watching_sky'], pills: ['veil'] });
  usePill(c, 0);
  assert.equal(c.gazeGain, 0);
});

test('Decree of Glass Bones: 30% less max HP, full heal on breakthrough', () => {
  const a = fresh('GLASS'), b = fresh('GLASS', { decrees: ['glass_bones'] });
  assert.equal(b.maxHp, Math.round(a.maxHp * 0.7));
  b.hp = 1;
  R.beginBreakthrough(b);
  R.completeBreakthrough(b, null);
  assert.equal(b.hp, b.maxHp);
});

test('Decree of the Empty Bowl: penniless, dearer markets, free forgetting', () => {
  const a = fresh('BOWL'), b = fresh('BOWL', { decrees: ['empty_bowl'] });
  assert.equal(b.stones, 0);
  assert.equal(R.priceOf(b, 'card', 'rare'), Math.round(R.priceOf(a, 'card', 'rare') * 1.25));
  R.openMarket(b);
  assert.equal(b.market.removePrice, 0);
  assert.ok(R.buy(b, 'remove'));
});

test('Decree of the Hasty Foe: foes start with Might that grows with the realm', () => {
  assert.equal(mkCombat({ decrees: ['hasty_foe'] }).enemies[0].st.might, 1);
  assert.equal(mkCombat({ decrees: ['hasty_foe'], realm: 4 }).enemies[0].st.might, 2);
  assert.equal(mkCombat({ decrees: ['hasty_foe'], realm: 9 }).enemies[0].st.might, 3);
});

test('Decree of One Road: rewards hold only your main path and neutral, one more of them', () => {
  const run = fresh('ONE', { decrees: ['one_road'] });
  run.paths = { blood: 6, sword: 1 };
  for (let i = 0; i < 10; i++) {
    const ids = R.rollCardChoices(run, 'battle');
    assert.equal(ids.length, 4);
    for (const id of ids) assert.ok(['blood', 'neutral'].includes(CARDS[id].path), id);
  }
});

test('Decree of the Burning Incense: from turn 9, every turn costs HP', () => {
  const c = mkCombat({ decrees: ['burning_incense'], enemies: ['bandit'], hpMul: 50, hp: 500 });
  while (c.turn < 8) { c.player.guard = 999; endTurn(c); }
  c.player.guard = 999;
  const hp = c.player.hp;
  endTurn(c);
  assert.equal(c.turn, 9);
  assert.equal(c.player.hp, hp - 3);
});

test('Decrees pay bonus Ink, listed line by line in the tally', () => {
  const run = fresh('INKD', { decrees: ['hasty_foe', 'glass_bones'] });
  run.realm = 5;
  R.endLife(run, 'death');
  const plain = fresh('INKD');
  plain.realm = 5;
  R.endLife(plain, 'death');
  const a = concludeLife(newMeta(), plain), b = concludeLife(newMeta(), run);
  const lines = b.lines.filter(([l]) => l.startsWith('Heavenly Decree: '));
  assert.equal(lines.length, 2);
  assert.equal(b.ink, a.ink + decreeInk('hasty_foe', a.ink) + decreeInk('glass_bones', a.ink));
  assert.deepEqual(b.entry.decrees, ['hasty_foe', 'glass_bones']);
});

test('Decrees unlock after the third life; the Daily Trial rolls 1–2 by date', () => {
  const m = newMeta();
  assert.equal(decreesUnlocked(m), false);
  let msg = [];
  for (let i = 0; i < DECREE_UNLOCK_LIVES; i++) {
    const run = R.newRun(m, { seed: 'U' + i });
    R.endLife(run, 'death');
    msg = concludeLife(m, run).unlocked;
  }
  assert.equal(decreesUnlocked(m), true);
  assert.ok(msg.some((x) => x.includes('Heavenly Decrees')));
  for (const d of ['2026-12-09', '2026-12-10', '2027-01-01']) {
    const a = dailyDecrees(d);
    assert.deepEqual(a, dailyDecrees(d));
    assert.ok(a.length >= 1 && a.length <= 2 && a.every((id) => DECREES[id]));
  }
});

test('every Decree survives a full bot life (and three together do too)', () => {
  const sets = Object.keys(DECREES).map((id) => [id]).concat([['strife', 'ceaseless_road', 'empty_bowl'], ['narrow_hand', 'one_road', 'burning_incense']]);
  sets.forEach((ds, i) => {
    const run = fresh('BOTD' + i, { decrees: ds, origin: ['orphan', 'cultist', 'heir'][i % 3] });
    botPlayRun(run, fullMeta());
    assert.equal(run.screen, 'end');
  });
});

test('the bot survives lives carrying every new treasure', () => {
  for (let i = 0; i < 4; i++) {
    const run = fresh('BOTR' + i);
    for (const id of NEW_RELICS.slice(i * 6, i * 6 + 6)) R.gainRelic(run, id);
    run.pills = ['gambler_pill', 'bone_shatter'];
    botPlayRun(run, fullMeta());
    assert.equal(run.screen, 'end');
  }
});

void PATHS;
