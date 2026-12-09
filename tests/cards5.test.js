// Phase 5 cards: archetype mechanics (Honed, waiting cards, path powers) and the new Confluences.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD_LIST, CARDS, CONFLUENCES } from '../src/data/index.js';
import { playCard, endTurn, cardCost, makeApi, resolveChoice } from '../src/core/combat.js';
import { omen } from '../src/data/cards/fortune.js';
import { botPlayCombat } from '../tools/bot.js';
import { mkCombat, setHand, handIndex, dmgSince } from './helpers.js';

const foe = (c) => c.enemies[0];
const total = (entries) => entries.reduce((t, e) => t + e.n + e.blocked, 0);
function play(c, id, tgt) {
  const i = handIndex(c, id);
  assert.ok(i >= 0, `${id} not in hand`);
  const from = c.log.length;
  const r = playCard(c, i, tgt || (c.enemies.find((e) => e.alive) || {}).uid);
  assert.ok(r.ok, `play ${id} failed: ${r.why}`);
  return dmgSince(c, from, foe(c).uid);
}
const found = (c, id) => c.confFound.includes(id);

// ------------------------------------------------------------ shape of the card pool
test('each path has about thirty cards with a healthy rarity spread', () => {
  for (const path of ['sword', 'blood', 'time', 'soul', 'fortune']) {
    const cards = CARD_LIST.filter((c) => c.path === path);
    assert.ok(cards.length >= 29 && cards.length <= 32, `${path} has ${cards.length} cards`);
    for (const r of ['common', 'uncommon', 'rare']) assert.ok(cards.filter((c) => c.rarity === r).length >= 5, `${path} ${r}`);
  }
  assert.ok(CARD_LIST.filter((c) => c.path === 'neutral' && c.type !== 'curse').length >= 26);
});

test('every new Confluence card reference resolves and each pattern can be met by some card', () => {
  for (const id of ['cf_held_breath', 'cf_ripe_hour', 'cf_blood_clock', 'cf_fox_fire', 'cf_fortune_turns']) {
    const cf = CONFLUENCES.find((x) => x.id === id);
    assert.ok(cf, id);
    for (const pat of cf.seq || []) {
      const ok = CARD_LIST.some((d) => pat.split('+').every((t) => (t.startsWith('!') ? !(d.tags || []).includes(t.slice(1)) : [d.type, d.path, ...(d.tags || [])].includes(t))));
      assert.ok(ok, `${id}: nothing matches ${pat}`);
    }
  }
});

// ------------------------------------------------------------ Sword
test('Honed adds to the first Attack hit only, then is spent', () => {
  const c = mkCombat({ hpMul: 20 });
  c.player.st.honed = 5;
  setHand(c, ['sw_flicker', 'palm']);
  const hits = play(c, 'sw_flicker');
  assert.deepEqual(hits.map((h) => h.n + h.blocked), [9, 4]);
  assert.equal(c.player.st.honed, undefined);
  assert.equal(total(play(c, 'palm')), 6);
});

test('Whetstone Breath hones; One Cut doubles (branch b triples) the Honed before striking', () => {
  for (const [up, mult] of [[null, 2], ['b', 3]]) {
    const c = mkCombat({ realm: 3, hpMul: 40 });
    c.player.qi = 10;
    setHand(c, ['sw_whetstone', { id: 'sw_one_cut', up }]);
    play(c, 'sw_whetstone');
    assert.equal(c.player.st.honed, 5);
    const d = total(play(c, 'sw_one_cut'));
    assert.equal(d, Math.floor(12 * c.potency + 5 * mult * c.potency));
    assert.equal(c.player.st.honed, undefined);
  }
});

test('Ten Years Whetting grows for each turn it waits in hand and resets when played', () => {
  const c = mkCombat({ hpMul: 40 });
  setHand(c, ['sw_ten_year']);
  endTurn(c);
  endTurn(c);
  const inst = c.hand.find((x) => x.id === 'sw_ten_year');
  assert.ok(inst, 'retained');
  assert.equal(inst.waited, 2);
  assert.equal(total(play(c, 'sw_ten_year')), 10 + 5 * 2);
  assert.equal(inst.waited, 0);
});

test('Lone Peak Stance empowers only the first Attack of the turn', () => {
  const c = mkCombat({ hpMul: 20 });
  c.player.st.lonePeak = 50;
  setHand(c, ['breath', 'palm', 'palm']);
  play(c, 'breath');
  assert.equal(total(play(c, 'palm')), 9);
  assert.equal(total(play(c, 'palm')), 6);
});

test('Silk-Thread Sword Net strikes all foes on every third Attack', () => {
  const c = mkCombat({ hpMul: 20, enemies: ['bandit', 'bandit'] });
  c.player.qi = 10;
  c.player.st.swordNet = 5;
  setHand(c, ['palm', 'palm', 'palm']);
  const from = c.log.length;
  for (let i = 0; i < 3; i++) play(c, 'palm');
  const net = c.log.slice(from).filter((e) => e.k === 'dmg' && !e.attack);
  assert.equal(net.length, 2);
  for (const e of net) assert.equal(e.n + e.blocked, 5);
});

test('Orbiting Flying Swords deal half your Sword Intent at end of turn, keeping the Intent', () => {
  const c = mkCombat({ hpMul: 40 });
  c.player.st.orbitSwords = 1;
  c.player.st.intent = 9;
  const hp = foe(c).hp;
  endTurn(c);
  assert.equal(hp - foe(c).hp, 4);
  assert.equal(c.player.st.intent, 9);
});

// ------------------------------------------------------------ Blood
test('Wounds That Never Close adds Bleed to foes only', () => {
  const c = mkCombat({ hpMul: 20 });
  c.player.st.openWounds = 1;
  setHand(c, ['bl_veins']);
  play(c, 'bl_veins');
  assert.equal(foe(c).st.bleed, 5);
  makeApi(c).apply(c.player, 'bleed', 2, { src: foe(c) });
  assert.equal(c.player.st.bleed, 2);
});

test('Red Rain Returns turns each Offering into Bleed on a foe', () => {
  const c = mkCombat({ realm: 5, hpMul: 20 });
  c.player.st.redRain = 1;
  setHand(c, ['bl_palm']);
  play(c, 'bl_palm');
  assert.equal(foe(c).st.bleed, 2); // raw: the HP paid, not scaled by cultivation
});

test('Blood Lotus Blooms: every foe loses 2x its Bleed through Guard, then Bleed halves', () => {
  const c = mkCombat({ realm: 4, hpMul: 20, enemies: ['bandit', 'bandit'] });
  const [a, b] = c.enemies;
  a.st.bleed = 6; b.st.bleed = 3; a.guard = 50;
  const ha = a.hp; const hb = b.hp;
  setHand(c, ['bl_lotus_bloom']);
  play(c, 'bl_lotus_bloom');
  assert.equal(ha - a.hp, 12);
  assert.equal(hb - b.hp, 6);
  assert.equal(a.st.bleed, 3);
  assert.equal(b.st.bleed, 1);
});

test('Last Ember and Cornered Wolf Fang awaken at Crimson', () => {
  const c = mkCombat({ hp: 100, maxHp: 100, hpMul: 40 });
  c.player.st.lastEmber = 40;
  setHand(c, ['bl_fang', 'bl_fang']);
  assert.deepEqual(play(c, 'bl_fang').map((h) => h.n + h.blocked), [7]);
  c.player.hp = 40;
  const hits = play(c, 'bl_fang');
  assert.deepEqual(hits.map((h) => h.n + h.blocked), [9, 9]); // floor(7 * 1.4), twice
  assert.ok(c.player.hp > 40, 'drained');
});

// ------------------------------------------------------------ Time
test('Ripened Moment costs 1 less for each turn it waits, then resets', () => {
  const c = mkCombat({ hpMul: 40 });
  setHand(c, ['ti_ripened']);
  const inst = c.hand[0];
  assert.equal(cardCost(c, inst), 3);
  endTurn(c);
  assert.equal(cardCost(c, inst), 2);
  endTurn(c);
  assert.equal(cardCost(c, inst), 1);
  const qi = c.player.qi;
  play(c, 'ti_ripened');
  assert.equal(c.player.qi, qi - 1);
  assert.equal(cardCost(c, inst), 3);
});

test('Unhurried Heart retains the costliest card in hand', () => {
  const c = mkCombat({ hpMul: 40 });
  c.player.st.unhurried = 1;
  setHand(c, ['palm', 'mountain_palm', 'breath']);
  endTurn(c);
  assert.equal(c.hand.filter((x) => x.id === 'mountain_palm').length, 1);
});

test('Echoing Hall strengthens Echo copies and guards when one is played', () => {
  const c = mkCombat({ hpMul: 20 });
  c.player.st.echoHall = 1;
  setHand(c, [{ id: 'ti_moment', up: null, echoCopy: true, free: true, temp: true, fleeting: true }, 'palm']);
  assert.equal(total(play(c, 'ti_moment')), 9);
  assert.equal(c.player.guard, 3);
  assert.equal(total(play(c, 'palm')), 6);
});

test('Calendar fires when an effect is scheduled; Waiting Moon when it resolves', () => {
  const c = mkCombat({ hpMul: 40 });
  c.player.st.calendar = 4;
  c.player.st.waitingMoon = 1;
  setHand(c, ['ti_delayed']);
  const hp0 = foe(c).hp;
  play(c, 'ti_delayed');
  assert.equal(hp0 - foe(c).hp, 4);
  endTurn(c);
  const from = c.log.length;
  endTurn(c);
  const after = c.log.slice(from);
  const at = after.findIndex((e) => e.k === 'delayed');
  assert.ok(at >= 0, 'delay resolved');
  assert.ok(after.slice(at).some((e) => e.k === 'guard' && e.to === 'p' && e.n === 3), 'Waiting Moon guard');
});

test('Spirit of Tomorrow summons a Former Self a turn later', () => {
  const c = mkCombat({ hpMul: 40 });
  setHand(c, ['ti_tomorrow_spirit']);
  play(c, 'ti_tomorrow_spirit');
  assert.equal(c.player.spirits.length, 0);
  endTurn(c);
  assert.ok(c.player.spirits.some((s) => s.id === 'former'));
});

// ------------------------------------------------------------ Soul
test('the Bone Serpent grows each time it acts, at most four times', () => {
  const c = mkCombat({ hpMul: 200 });
  const api = makeApi(c);
  api.summon('serpent', 1);
  api.actSpirits(1);
  assert.equal(c.player.spirits[0].power, 2);
  api.actSpirits(6);
  assert.equal(c.player.spirits[0].power, 5);
});

test('Chorus of Wisps strikes on Summon; Ashes Remember on Sacrifice (via Rekindle)', () => {
  const c = mkCombat({ hpMul: 40 });
  const api = makeApi(c);
  c.player.st.chorus = 3;
  let hp = foe(c).hp;
  api.summon('wisp', 2);
  assert.equal(hp - foe(c).hp, 3);
  delete c.player.st.chorus;
  c.player.st.ashes = 1;
  hp = foe(c).hp;
  setHand(c, ['so_rekindle']);
  play(c, 'so_rekindle');
  assert.equal(hp - foe(c).hp, 6); // 3 per power of the power-2 wisp
  assert.equal(c.player.guard, 4);
  assert.deepEqual(c.player.spirits.map((s) => [s.id, s.power]), [['wisp', 1], ['wisp', 1]]);
});

test('One With the Shade makes the strongest spirit act an extra time', () => {
  const c = mkCombat({ hpMul: 200 });
  const api = makeApi(c);
  api.summon('wisp', 1);
  api.summon('ancestor', 3);
  c.player.st.oneWithShade = 1;
  const from = c.log.length;
  endTurn(c);
  const anc = c.player.spirits.find((s) => s.id === 'ancestor').uid;
  assert.equal(c.log.slice(from).filter((e) => e.k === 'spiritact' && e.uid === anc).length, 2);
});

test('Ancestor\'s Murmur wakes only the weakest spirits; Nurture empowers only the strongest', () => {
  const c = mkCombat({ hpMul: 200 });
  const api = makeApi(c);
  api.summon('wisp', 1); api.summon('sentinel', 3); api.summon('ghost', 2);
  setHand(c, ['so_ancestor_echo', 'so_nurture']);
  const from = c.log.length;
  play(c, 'so_ancestor_echo');
  assert.deepEqual(c.log.slice(from).filter((e) => e.k === 'spiritact').map((e) => e.id).sort(), ['ghost', 'wisp']);
  play(c, 'so_nurture');
  assert.deepEqual(c.player.spirits.map((s) => s.power), [1, 5, 2]);
});

// ------------------------------------------------------------ Fortune
test('Calamity Star pays out on failed Omens; Auspicious Clouds on successes', () => {
  const c = mkCombat({ hpMul: 40, enemies: ['bandit', 'bandit'] });
  const api = makeApi(c);
  c.player.st.calamityStar = 5;
  c.player.st.auspicious = 4;
  const hp = () => c.enemies.map((e) => e.hp);
  let h0 = hp();
  assert.equal(omen(api, 0), false);
  let lost = h0.map((x, i) => x - hp()[i]);
  assert.equal(lost[0] + lost[1], 5);
  c.player.st.rigged = 1;
  h0 = hp();
  assert.equal(omen(api, 0), true);
  lost = h0.map((x, i) => x - hp()[i]);
  assert.deepEqual(lost, [4, 4]);
});

test('Sure Thing strikes twice only when the last Omen succeeded', () => {
  const c = mkCombat({ hpMul: 40 });
  const api = makeApi(c);
  setHand(c, ['fo_sure_thing', 'fo_sure_thing']);
  omen(api, 0);
  assert.equal(play(c, 'fo_sure_thing').length, 1);
  c.player.st.rigged = 1;
  omen(api, 0);
  assert.equal(play(c, 'fo_sure_thing').length, 2);
});

test('the Golden Toad grants Luck each turn; Turn Heaven and Earth keeps it', () => {
  const c = mkCombat({ realm: 3, hpMul: 40 });
  c.player.st.goldenToad = 2;
  endTurn(c);
  assert.equal(c.player.st.luck, 2);
  setHand(c, ['fo_reversal']);
  assert.equal(total(play(c, 'fo_reversal')), Math.floor((8 + 2 * 2) * c.potency));
  assert.equal(c.player.st.luck, 2);
});

// ------------------------------------------------------------ Confluences
test('Two Breaths Held: two sword skills then a plain sword Attack hones the next blow', () => {
  const c = mkCombat({ hpMul: 40 });
  setHand(c, ['sw_whetstone', 'sw_drawn', 'sw_flicker']);
  play(c, 'sw_whetstone');
  play(c, 'sw_drawn');
  play(c, 'sw_flicker'); // spends the Whetstone's 5 Honed on its first hit
  assert.ok(found(c, 'cf_held_breath'));
  assert.equal(c.player.st.honed, 8);
  assert.equal(c.player.st.intent, 2 + 2);
});

test('Two Breaths Held does not fire on a Release (that is Gathered Storm)', () => {
  const c = mkCombat({ hpMul: 40 });
  c.player.qi = 10;
  setHand(c, ['sw_gather', 'sw_drawn', 'sw_release']);
  play(c, 'sw_gather'); play(c, 'sw_drawn'); play(c, 'sw_release');
  assert.ok(found(c, 'cf_gathered_storm'));
  assert.ok(!found(c, 'cf_held_breath'));
});

test('The Hour Is Ripe: Ten Years Whetting then Ripened Moment', () => {
  const c = mkCombat({ hpMul: 40, enemies: ['bandit', 'bandit'] });
  c.player.qi = 10;
  setHand(c, ['sw_ten_year', 'ti_ripened']);
  play(c, 'sw_ten_year');
  play(c, 'ti_ripened');
  assert.ok(found(c, 'cf_ripe_hour'));
  assert.equal(c.player.st.honed, 6);
});

test('Blood Water-Clock: an Offering then a Delay heals the blood back next turn', () => {
  const c = mkCombat({ hp: 100, maxHp: 200, hpMul: 40 });
  setHand(c, ['bl_palm', 'ti_delayed']);
  play(c, 'bl_palm');
  play(c, 'ti_delayed');
  assert.ok(found(c, 'cf_blood_clock'));
  const item = c.timeline.find((x) => x.src.type === 'conf' && x.src.id === 'cf_blood_clock');
  assert.ok(item);
  assert.equal(item.data.h, 2);
  const from = c.log.length;
  endTurn(c);
  assert.ok(c.log.slice(from).some((e) => e.k === 'heal' && e.to === 'p' && e.n === 2));
});

test('Fox-Fire Divination: an Omen then a Summon empowers every spirit', () => {
  const c = mkCombat({ hpMul: 40 });
  setHand(c, ['fo_coin', 'so_wisp']);
  c.player.st.luck = 5;
  play(c, 'fo_coin');
  play(c, 'so_wisp');
  assert.ok(found(c, 'cf_fox_fire'));
  assert.deepEqual(c.player.spirits.map((s) => s.power), [3]);
});

test('Misfortune Runs Its Course: three failed Omens in a turn rig the next two', () => {
  const c = mkCombat({ hpMul: 40 });
  const api = makeApi(c);
  setHand(c, ['palm']);
  for (let i = 0; i < 3; i++) omen(api, -1); // a negative base stays at 0% however much Luck the failures grant
  const qi = c.player.qi;
  play(c, 'palm');
  assert.ok(found(c, 'cf_fortune_turns'));
  assert.equal(c.player.st.rigged, 2);
  assert.equal(c.player.qi, qi - 1 + 1);
});

// ------------------------------------------------------------ the bot copes with every new card
test('the bot plays decks built from the new cards to the end without errors', () => {
  const groups = {
    sword: ['sw_sparrow', 'sw_blade_screen', 'sw_silk_net', 'sw_whetstone', 'sw_ten_year', 'sw_lone_peak', 'sw_one_cut', 'sw_orbit', 'sw_red_tassel', 'sw_afterimage'],
    blood: ['bl_needle', 'bl_open_wounds', 'bl_fang', 'bl_last_ember', 'bl_red_rain', 'bl_whip', 'bl_blood_armor', 'bl_lotus_bloom', 'bl_blood_lantern', 'bl_blood_dice'],
    time: ['ti_thunder_seed', 'ti_yesterday_ward', 'ti_waiting_moon', 'ti_ripened', 'ti_unhurried', 'ti_echo_hall', 'ti_breath', 'ti_tomorrow_spirit', 'ti_foreseen', 'ti_calendar'],
    soul: ['so_bone_serpent', 'so_nurture', 'so_chorus', 'so_ashes', 'so_rekindle', 'so_spirit_lash', 'so_one_with', 'so_shades_drink', 'so_ancestor_echo', 'so_hall'],
    fortune: ['fo_yarrow', 'fo_calamity', 'fo_broken_mirror', 'fo_toad', 'fo_reversal', 'fo_deferred', 'fo_bone_dice', 'fo_fox', 'fo_auspicious', 'fo_sure_thing'],
    neutral: ['two_rivers', 'iron_bell', 'returning_breath', 'spit_sky', 'jade_palm', 'hundred_rivers'],
  };
  for (const [g, ids] of Object.entries(groups)) {
    for (const id of ids) assert.ok(CARDS[id], `${g}: unknown card ${id}`);
    for (const up of [null, 'a']) {
      const c = mkCombat({ realm: 6, hp: 400, maxHp: 400, enemies: ['bandit', 'mud_wolf'], hpMul: 12, seed: `bot5-${g}-${up}`, deck: ids.map((id) => ({ id, up })).concat(['palm', 'breath']) });
      botPlayCombat(c);
      assert.ok(['won', 'lost'].includes(c.phase), `${g} combat ended`);
      JSON.stringify(c);
    }
  }
  void resolveChoice;
});
