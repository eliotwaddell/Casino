import test from 'node:test';
import assert from 'node:assert/strict';
import {
  playCard, endTurn, canPlay, cardCost, calcAttack, combatResult, resolveChoice, makeApi,
} from '../src/core/combat.js';
import { botCombatStep } from '../tools/bot.js';
import { mkCombat, setHand, handIndex, dmgSince, clone } from './helpers.js';

const enemyOf = (c) => c.enemies[0];

function play(c, id, tgt) {
  const i = handIndex(c, id);
  assert.ok(i >= 0, `${id} not in hand`);
  const from = c.log.length;
  const r = playCard(c, i, tgt || (c.enemies.find((e) => e.alive) || {}).uid);
  assert.ok(r.ok, `play ${id} failed: ${r.why}`);
  return dmgSince(c, from, enemyOf(c).uid);
}
const total = (entries) => entries.reduce((t, e) => t + e.n + e.blocked, 0);

// ------------------------------------------------------------ damage / guard pipeline
test('attack damage scales with realm potency', () => {
  const c1 = mkCombat({ realm: 1, hpMul: 20 });
  setHand(c1, ['palm']);
  assert.equal(total(play(c1, 'palm')), 6);
  const c2 = mkCombat({ realm: 2, hpMul: 20 });
  setHand(c2, ['palm']);
  assert.equal(total(play(c2, 'palm')), 7); // floor(6 * 1.25)
  const c9 = mkCombat({ realm: 9, hpMul: 20 });
  setHand(c9, ['palm']);
  assert.equal(total(play(c9, 'palm')), 27); // 6 * 4.5
});

test('Might adds per hit before potency', () => {
  const c = mkCombat({ realm: 2, hpMul: 20 });
  c.player.st.might = 2;
  setHand(c, ['palm', 'sw_flicker']);
  assert.equal(total(play(c, 'palm')), 10); // (6+2)*1.25
  const hits = play(c, 'sw_flicker');
  assert.equal(hits.length, 2);
  for (const h of hits) assert.equal(h.n + h.blocked, 7); // floor((4+2)*1.25)
});

test('Sapped attacker deals 0.75x and Exposed target takes 1.5x', () => {
  const c = mkCombat({ hpMul: 20 });
  const e = enemyOf(c);
  c.player.st.sapped = 1;
  assert.equal(calcAttack(c, c.player, e, 6), 4);
  delete c.player.st.sapped;
  e.st.exposed = 1;
  assert.equal(calcAttack(c, c.player, e, 6), 9);
  c.player.st.sapped = 1;
  assert.equal(calcAttack(c, c.player, e, 6), 6); // floor(6 * .75 * 1.5)
  // enemy attacking an exposed player
  delete c.player.st.sapped;
  c.player.st.exposed = 2;
  assert.equal(calcAttack(c, e, c.player, 8), 12);
});

test('guard absorbs damage before HP, for enemies and the player', () => {
  const c = mkCombat({ hpMul: 20, enemies: ['bandit'] });
  const e = enemyOf(c);
  e.guard = 4;
  const hp0 = e.hp;
  setHand(c, ['palm', 'breath']);
  const [hit] = play(c, 'palm');
  assert.equal(hit.blocked, 4);
  assert.equal(hit.n, 2);
  assert.equal(e.hp, hp0 - 2);
  assert.equal(e.guard, 0);
  play(c, 'breath');
  assert.equal(c.player.guard, 5);
  const php = c.player.hp;
  endTurn(c); // bandit opens with an 8 damage slash
  assert.equal(c.player.hp, php - 3);
});

test('guard gain scales with potency; Frail reduces it', () => {
  const c = mkCombat({ realm: 2 });
  setHand(c, ['breath', 'breath']);
  play(c, 'breath');
  assert.equal(c.player.guard, 6); // floor(5 * 1.25)
  c.player.st.frail = 1;
  play(c, 'breath');
  assert.equal(c.player.guard, 6 + 4); // floor(6.25 * .75)
});

// ------------------------------------------------------------ bleed
test('bleed ticks at the enemy turn start and decrements', () => {
  const c = mkCombat({ hpMul: 20 });
  const e = enemyOf(c);
  makeApi(c).apply(e, 'bleed', 5);
  assert.equal(e.st.bleed, 5);
  setHand(c, []);
  const hp0 = e.hp;
  endTurn(c);
  assert.equal(e.hp, hp0 - 5);
  assert.equal(e.st.bleed, 4);
  setHand(c, []);
  endTurn(c);
  assert.equal(e.hp, hp0 - 9);
  assert.equal(e.st.bleed, 3);
});

test('bleed applied by the player scales with potency', () => {
  const c = mkCombat({ realm: 3, hpMul: 20 });
  makeApi(c).apply(enemyOf(c), 'bleed', 4);
  assert.equal(enemyOf(c).st.bleed, Math.round(4 * 1.55));
});

test('player bleed ticks at the start of the player turn', () => {
  const c = mkCombat({ hpMul: 20 });
  enemyOf(c).st.stunned = 1;
  c.player.st.bleed = 3;
  const hp0 = c.player.hp;
  setHand(c, []);
  endTurn(c);
  assert.equal(c.player.hp, hp0 - 3);
  assert.equal(c.player.st.bleed, 2);
});

// ------------------------------------------------------------ sword
test('Edge counts attacks played this turn and resets next turn', () => {
  const c = mkCombat({ hpMul: 30 });
  c.player.qi = 10;
  setHand(c, ['palm', 'breath', 'palm', 'sw_swallow']);
  assert.equal(c.edge, 0);
  play(c, 'palm');
  assert.equal(c.edge, 1);
  play(c, 'breath');
  assert.equal(c.edge, 1, 'skills do not add Edge');
  play(c, 'palm');
  assert.equal(c.edge, 2);
  assert.equal(total(play(c, 'sw_swallow')), 6 + 3 * 2);
  assert.equal(c.edge, 3);
  endTurn(c);
  assert.equal(c.edge, 0);
});

test('Sword Intent is consumed by Release', () => {
  const c = mkCombat({ hpMul: 30 });
  c.player.qi = 10;
  setHand(c, ['sw_gather', 'sw_release']);
  play(c, 'sw_gather');
  assert.equal(c.player.st.intent, 4);
  assert.equal(total(play(c, 'sw_release')), 8 + 3 * 4);
  assert.equal(c.player.st.intent, undefined);
  assert.equal(c.counters.lastRelease, 4);
});

test('Sheathed Release (b) keeps half the Intent', () => {
  const c = mkCombat({ hpMul: 30 });
  c.player.st.intent = 7;
  c.hand = [{ id: 'sw_release', up: 'b', cuid: c.uidc++ }];
  play(c, 'sw_release');
  assert.equal(c.player.st.intent, 3);
});

// ------------------------------------------------------------ blood
test('Offering pays HP (not guard) and is tracked as HP lost this turn', () => {
  const c = mkCombat({ hp: 50, maxHp: 50 });
  c.player.guard = 20;
  const qi0 = c.player.qi;
  setHand(c, ['bl_price']);
  play(c, 'bl_price');
  assert.equal(c.player.hp, 47);
  assert.equal(c.player.guard, 20);
  assert.equal(c.player.qi, qi0 + 2);
  assert.equal(c.hpLostTurn, 3);
  assert.ok(c.log.some((e) => e.k === 'offer' && e.n === 3));
});

test('Scarlet Marrow halves offerings', () => {
  const c = mkCombat({ hp: 50, maxHp: 50, constitution: 'scarlet_marrow' });
  setHand(c, ['bl_price']);
  play(c, 'bl_price');
  assert.equal(c.player.hp, 49); // floor(3/2)
});

test('Drain heals for half of HP damage dealt', () => {
  const c = mkCombat({ hp: 30, maxHp: 50, hpMul: 20 });
  setHand(c, ['bl_drink']);
  play(c, 'bl_drink');
  assert.equal(c.player.hp, 33); // 7 dealt -> heal 3
});

// ------------------------------------------------------------ time
test('Echo returns a free, fleeting copy next turn that does not echo again', () => {
  const c = mkCombat({ hpMul: 30 });
  setHand(c, ['ti_moment']);
  play(c, 'ti_moment');
  assert.equal(c.echoNext.length, 1);
  enemyOf(c).st.stunned = 1;
  endTurn(c);
  const copies = c.hand.filter((x) => x.echoCopy);
  assert.equal(copies.length, 1);
  const copy = copies[0];
  assert.equal(copy.id, 'ti_moment');
  assert.equal(cardCost(c, copy), 0);
  assert.ok(copy.fleeting);
  const qi0 = c.player.qi;
  assert.equal(total(play(c, 'ti_moment')), 6);
  assert.equal(c.player.qi, qi0);
  assert.equal(c.echoNext.length, 0, 'echo copies do not echo again');
  assert.ok(!c.discard.includes(copy) && !c.exhaust.includes(copy), 'echo copy vanishes');
});

test('an unplayed echo copy fades at end of turn', () => {
  const c = mkCombat({ hpMul: 30 });
  setHand(c, ['ti_moment']);
  play(c, 'ti_moment');
  endTurn(c);
  const copy = c.hand.find((x) => x.echoCopy);
  assert.ok(copy);
  endTurn(c);
  for (const z of [c.hand, c.draw, c.discard, c.exhaust]) assert.ok(!z.some((x) => x.echoCopy), 'copy should be gone');
});

test('Delay resolves after N turns at the start of the player turn', () => {
  const c = mkCombat({ hpMul: 30 });
  setHand(c, ['ti_delayed']);
  play(c, 'ti_delayed');
  assert.equal(c.timeline.length, 1);
  assert.equal(c.timeline[0].in, 2);
  setHand(c, []);
  endTurn(c);
  assert.equal(c.turn, 2);
  assert.equal(c.timeline.length, 1);
  assert.equal(c.timeline[0].in, 1);
  setHand(c, []);
  const from = c.log.length;
  endTurn(c);
  assert.equal(c.turn, 3);
  assert.equal(c.timeline.length, 0);
  const idx = c.log.findIndex((e, i) => i >= from && e.k === 'delayed');
  assert.ok(idx >= 0);
  const hits = dmgSince(c, idx, enemyOf(c).uid);
  assert.equal(hits[0].n + hits[0].blocked, 16);
});

test('Law of Inevitability shortens delays and doubles their damage', () => {
  const c = mkCombat({ realm: 7, hpMul: 1, law: 'law_inevitability', enemies: ['bandit'] });
  enemyOf(c).hp = enemyOf(c).maxHp = 100000;
  setHand(c, ['ti_delayed']);
  play(c, 'ti_delayed');
  assert.equal(c.timeline[0].in, 1);
  assert.equal(c.timeline[0].data.dmg, 32);
});

// ------------------------------------------------------------ soul
test('spirits act at the end of the player turn, before foes', () => {
  const c = mkCombat({ hpMul: 30 });
  setHand(c, ['so_wisp']);
  play(c, 'so_wisp');
  assert.equal(c.player.spirits.length, 1);
  const hp0 = enemyOf(c).hp;
  const from = c.log.length;
  endTurn(c);
  const actAt = c.log.findIndex((e, i) => i >= from && e.k === 'spiritact');
  const enemyAt = c.log.findIndex((e, i) => i >= from && e.k === 'eact');
  assert.ok(actAt >= 0 && actAt < enemyAt);
  assert.equal(enemyOf(c).hp, hp0 - 3);
});

test('realm 5+ begins combat with a Lantern Wisp', () => {
  assert.equal(mkCombat({ realm: 4 }).player.spirits.length, 0);
  const c = mkCombat({ realm: 5 });
  assert.deepEqual(c.player.spirits.map((s) => s.id), ['lantern']);
});

// ------------------------------------------------------------ realm powers
test('Reservoir carries unspent qi at realm 2+, not at realm 1', () => {
  const c1 = mkCombat({ realm: 1 });
  assert.equal(c1.player.qi, 3);
  setHand(c1, []);
  endTurn(c1);
  assert.equal(c1.player.qi, 3);

  const c2 = mkCombat({ realm: 2 });
  assert.equal(c2.player.qi, 3);
  setHand(c2, []);
  endTurn(c2);
  assert.equal(c2.player.qi, 5); // 3 + min(3, reservoir 2)
  setHand(c2, ['palm', 'palm', 'palm', 'palm']);
  play(c2, 'palm'); play(c2, 'palm'); play(c2, 'palm'); play(c2, 'palm');
  assert.equal(c2.player.qi, 1);
  endTurn(c2);
  assert.equal(c2.player.qi, 4);
});

test('Jade Bone keeps half guard at realm 3+', () => {
  for (const [realm, expect] of [[1, 0], [2, 0], [3, 10], [4, 10]]) {
    const c = mkCombat({ realm });
    enemyOf(c).st.stunned = 1;
    c.player.guard = 20;
    setHand(c, []);
    endTurn(c);
    assert.equal(c.player.guard, expect, `realm ${realm}`);
  }
});

test('Iron Skin keeps all guard', () => {
  const c = mkCombat({ realm: 1 });
  enemyOf(c).st.stunned = 1;
  c.player.st.ironskin = 1;
  c.player.guard = 20;
  setHand(c, []);
  endTurn(c);
  assert.equal(c.player.guard, 20);
});

test('Smelt (realm 4) and Sever (realm 9) abilities are granted', () => {
  assert.ok(!mkCombat({ realm: 3 }).abilities.smelt);
  assert.ok(mkCombat({ realm: 4 }).abilities.smelt);
  assert.ok(!mkCombat({ realm: 8 }).abilities.sever);
  assert.ok(mkCombat({ realm: 9 }).abilities.sever);
});

// ------------------------------------------------------------ confluences
test('three sword attacks trigger Three Breaths, One Blade and record it', () => {
  const c = mkCombat({ hpMul: 40, enemies: ['bandit', 'mud_wolf'] });
  c.player.qi = 10;
  setHand(c, ['sw_flicker', 'sw_flicker', 'sw_swallow', 'sw_swallow']);
  play(c, 'sw_flicker');
  play(c, 'sw_flicker');
  assert.deepEqual(c.confFound, []);
  const from = c.log.length;
  play(c, 'sw_swallow');
  assert.deepEqual(c.confFound, ['cf_three_breaths']);
  assert.ok(c.log.slice(from).some((e) => e.k === 'conf' && e.id === 'cf_three_breaths'));
  assert.equal(c.player.st.intent, 3);
  assert.equal(c.stats.confs, 1);
  assert.equal(c.gazeGain, 1);
  // not again in the same turn
  play(c, 'sw_swallow');
  assert.equal(c.stats.confs, 1);
  assert.deepEqual(combatResult(c).confFound, ['cf_three_breaths']);
});

test('confluence order matters: a non-sword play breaks the chain', () => {
  const c = mkCombat({ hpMul: 40 });
  c.player.qi = 10;
  setHand(c, ['sw_flicker', 'palm', 'sw_flicker', 'sw_swallow']);
  play(c, 'sw_flicker'); play(c, 'palm'); play(c, 'sw_flicker');
  assert.ok(!c.confFound.includes('cf_three_breaths'));
  play(c, 'sw_swallow');
  assert.ok(!c.confFound.includes('cf_three_breaths'));
});

test('Blood + Sword hybrid confluence triggers on offering then sword attack', () => {
  const c = mkCombat({ hpMul: 40 });
  c.player.qi = 10;
  setHand(c, ['bl_price', 'sw_flicker']);
  play(c, 'bl_price'); play(c, 'sw_flicker');
  assert.equal(c.confFound.length, 1);
});

// ------------------------------------------------------------ win / lose
test('killing every foe wins the combat', () => {
  const c = mkCombat({ enemies: ['bandit'] });
  enemyOf(c).hp = 1;
  setHand(c, ['palm', 'palm']);
  play(c, 'palm');
  assert.equal(c.phase, 'won');
  assert.equal(enemyOf(c).alive, false);
  assert.equal(canPlay(c, c.hand[0]).ok, false);
  assert.equal(endTurn(c).ok, false);
  assert.equal(combatResult(c).won, true);
});

test('dropping to 0 HP loses the combat', () => {
  const c = mkCombat({ hp: 1, maxHp: 50, enemies: ['bandit'] });
  setHand(c, []);
  endTurn(c);
  assert.equal(c.phase, 'lost');
  assert.equal(c.player.hp, 0);
  assert.equal(combatResult(c).won, false);
});

test('Undying Blood prevents one death', () => {
  const c = mkCombat({ hp: 1, maxHp: 50, enemies: ['bandit'] });
  c.player.st.undying = 1;
  setHand(c, []);
  endTurn(c);
  assert.equal(c.phase, 'player');
  assert.equal(c.player.hp, 20);
  assert.equal(c.player.st.undying, undefined);
});

// ------------------------------------------------------------ serialization / determinism
const DET_DECKS = [
  { realm: 1, enemies: ['bandit', 'mud_wolf'], deck: ['palm', 'palm', 'breath', 'breath', 'sw_flicker', 'sw_drawn', 'sw_swallow', 'sw_release', 'ti_glimpse', 'ti_moment'] },
  { realm: 4, enemies: ['pill_golem', 'furnace_imp'], deck: ['palm', 'breath', 'bl_palm', 'bl_veins', 'bl_drink', 'ti_delayed', 'ti_glimpse', 'ti_moment', 'so_wisp', 'so_command'] },
  { realm: 9, enemies: ['fate_spider', 'scribe_hand'], deck: ['palm', 'breath', 'ti_prescience', 'ti_rewind', 'so_wisp', 'so_shatter', 'sw_gather', 'sw_release', 'bl_price', 'surge'], relics: ['gourd', 'whetstone'] },
];

function playOut(c, maxSteps = 3000) {
  let n = 0;
  while (c.phase !== 'won' && c.phase !== 'lost' && n++ < maxSteps) botCombatStep(c);
  return c;
}

test('same seed => identical combat; JSON round-trip at every step changes nothing', () => {
  for (const [k, d] of DET_DECKS.entries()) {
    const a = mkCombat({ ...d, seed: `det-${k}`, hp: 300, maxHp: 300 });
    let b = clone(a);
    let n = 0;
    while (a.phase !== 'won' && a.phase !== 'lost' && n++ < 3000) {
      botCombatStep(a);
      b = clone(b); // simulate save/load before every action
      botCombatStep(b);
      assert.deepEqual(clone(b), clone(a), `diverged at step ${n} (deck ${k})`);
    }
    assert.ok(a.phase === 'won' || a.phase === 'lost');
  }
});

test('a combat saved while a choice is pending resumes identically', () => {
  const a = mkCombat({ hpMul: 30, seed: 'pending' });
  setHand(a, ['ti_glimpse', 'palm']);
  play(a, 'ti_glimpse');
  assert.ok(a.pending);
  const b = clone(a);
  resolveChoice(a, [0]);
  resolveChoice(b, [0]);
  assert.equal(a.hand.length, 2);
  assert.deepEqual(clone(b), clone(a));
  assert.deepEqual(clone(playOut(b)), clone(playOut(a)));
});

test('a cloned mid-combat state continues identically to the original', () => {
  const a = mkCombat({ ...DET_DECKS[1], seed: 'mid', hp: 300, maxHp: 300 });
  for (let i = 0; i < 12; i++) botCombatStep(a);
  const b = clone(a);
  playOut(a); playOut(b);
  assert.deepEqual(clone(b), clone(a));
});

test('different seeds produce different shuffles', () => {
  const deck = ['palm', 'breath', 'sw_flicker', 'sw_drawn', 'bl_palm', 'bl_veins', 'ti_moment', 'ti_delayed', 'so_wisp', 'so_rend'];
  const a = mkCombat({ deck, seed: 'x1' });
  const b = mkCombat({ deck, seed: 'x2' });
  const c = mkCombat({ deck, seed: 'x1' });
  assert.deepEqual(a.hand.map((x) => x.id), c.hand.map((x) => x.id));
  assert.notDeepEqual([...a.hand, ...a.draw].map((x) => x.id), [...b.hand, ...b.draw].map((x) => x.id));
});

test('fuzz: random decks/relics/laws survive a JSON round-trip at every step', async () => {
  const { CARD_LIST, ENCOUNTERS, RELICS, LAWS, DOMAINS, CONSTITUTIONS } = await import('../src/data/index.js');
  const { Rng, makeRngState } = await import('../src/core/rng.js');
  const ids = CARD_LIST.filter((d) => d.type !== 'curse').map((d) => d.id);
  for (let i = 0; i < 60; i++) {
    const r = new Rng(makeRngState('FZ' + i));
    const realm = 1 + r.int(9);
    const deck = [];
    for (let k = 0; k < 14; k++) {
      const id = r.pick(ids);
      const ups = Object.keys(CARD_LIST.find((d) => d.id === id).upgrades || {});
      deck.push({ id, up: r.chance(0.4) && ups.length ? r.pick(ups) : null });
    }
    const enc = ENCOUNTERS[realm - 1];
    const a = mkCombat({
      deck, realm, hp: 80 * realm, enemies: r.pick(enc.battle.concat(enc.elite)), seed: 'FZC' + i, gaze: r.int(100),
      relics: r.sample(Object.keys(RELICS), 3), law: realm >= 7 ? r.pick(Object.keys(LAWS)) : null,
      domain: realm >= 8 ? r.pick(Object.keys(DOMAINS)) : null, constitution: r.pick(Object.keys(CONSTITUTIONS)),
      daoSeed: realm >= 6 ? r.pick(['sword', 'blood', 'time', 'soul', 'fortune']) : null, flags: { stones: 100 },
    });
    let b = clone(a);
    // bounded: some decks contain player-driven infinite loops the bot does not stop
    for (let n = 0; n < 400 && a.phase !== 'won' && a.phase !== 'lost'; n++) {
      botCombatStep(a);
      b = clone(b);
      botCombatStep(b);
      assert.deepEqual(clone(b), clone(a), `fuzz ${i} diverged at step ${n}`);
    }
  }
});

test('the Ordinance caps techniques per turn, so zero-cost loops end', async () => {
  const { TURN_PLAY_CAP } = await import('../src/core/combat.js');
  const c = mkCombat({ deck: ['ti_glimpse', 'ti_accelerate'] });
  for (let i = 0; i < TURN_PLAY_CAP; i++) c.turnPlays.push({ id: 'palm' });
  setHand(c, ['ti_accelerate']);
  assert.deepEqual(canPlay(c, c.hand[0]), { ok: false, why: 'limit' });
  endTurn(c);
  if (c.phase === 'player') assert.equal(c.turnPlays.length, 0);
});
