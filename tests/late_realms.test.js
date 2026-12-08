// Realm 4–9 second-wave foes, their signature statuses, and the late-realm treasures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playCard, endTurn, cardCost, intentOf, useAbility, resolveChoice, makeApi } from '../src/core/combat.js';
import * as R from '../src/core/run.js';
import { RELICS } from '../src/data/index.js';
import { mkCombat, setHand, handIndex, fullMeta } from './helpers.js';

const foe = (c, id) => c.enemies.find((e) => e.id === id && e.alive);
function play(c, id, tgt) {
  const i = handIndex(c, id);
  assert.ok(i >= 0, `${id} not in hand`);
  const r = playCard(c, i, (tgt || c.enemies.find((e) => e.alive)).uid);
  assert.ok(r.ok, `play ${id}: ${r.why}`);
}
const rich = (c) => { c.player.qi = 30; return c; };

test('Backdraft: the 4th and later cards each turn burn you', () => {
  const c = rich(mkCombat({ enemies: ['bellows_imp'], hpMul: 20 }));
  setHand(c, ['surge', 'surge', 'surge', 'surge', 'surge']);
  const hp0 = c.player.hp;
  for (let k = 0; k < 3; k++) play(c, 'surge');
  assert.equal(c.player.hp, hp0);
  play(c, 'surge'); play(c, 'surge');
  assert.equal(hp0 - c.player.hp, 4); // 2 + 2 at realm 1
});

test('Annealing: guard each enemy turn grows, capped', () => {
  const c = mkCombat({ enemies: ['anneal_golem'], hpMul: 50 });
  const e = c.enemies[0];
  const seen = [];
  for (let k = 0; k < 8; k++) { setHand(c, []); endTurn(c); seen.push(e.st.annealing); }
  assert.deepEqual(seen.slice(0, 3), [5, 7, 9]);
  assert.equal(seen[seen.length - 1], 12);
});

test('Iron Tongs: one card in hand is clamped and costs 2 more', () => {
  const c = mkCombat({ enemies: ['tong_apprentice'], hpMul: 20 });
  const e = c.enemies[0];
  const clamped = c.hand.find((x) => x.cuid === e.mem.clamp);
  assert.ok(clamped);
  assert.equal(cardCost(c, clamped), 1 + 2);
  e.hp = 0; e.alive = false;
  assert.equal(cardCost(c, clamped), 1);
});

test('Shadow-Self gains Might per Attack until it acts; Guard per Skill', () => {
  const c = rich(mkCombat({ enemies: ['lantern_shade'], hpMul: 50 }));
  const e = c.enemies[0];
  setHand(c, ['palm', 'palm', 'breath']);
  play(c, 'palm'); play(c, 'palm');
  assert.equal(e.st.might, 2);
  assert.equal(intentOf(c, e).dmg, 6 + 2); // honest intent: mimic 6 + 2 Might
  play(c, 'breath');
  assert.ok(e.guard >= 3);
  setHand(c, []);
  endTurn(c);
  assert.ok(!e.st.might);
});

test('Unbodied halves Attacks but not other damage', () => {
  const c = mkCombat({ enemies: ['unbodied_ghost'], hpMul: 50 });
  const e = c.enemies[0];
  const a = makeApi(c);
  const h0 = e.hp;
  a.attack(e, 10);
  assert.equal(h0 - e.hp, 5);
  a.damage(e, 10);
  assert.equal(h0 - e.hp, 15);
});

test('Soul-Binding: souls feed the hermit; killing him frees them', () => {
  const c = mkCombat({ enemies: ['soul_binder'], hpMul: 20 });
  const a = makeApi(c);
  const b = c.enemies[0];
  const s1 = a.addEnemy('bound_soul'); const s2 = a.addEnemy('bound_soul');
  a.damage(s1, 999, { raw: true });
  assert.equal(b.st.might, 2);
  a.damage(b, 99999, { raw: true });
  assert.equal(s2.alive, false);
  assert.equal(c.phase, 'won');
});

test('Ten Thousand Lamps: the warden is shielded while a lamp burns', () => {
  const c = mkCombat({ enemies: ['lamp_warden'], hpMul: 20 });
  const a = makeApi(c);
  const w = c.enemies[0];
  a.addEnemy('soul_lamp');
  let h = w.hp; a.attack(w, 10); assert.equal(h - w.hp, 5);
  for (const l of c.enemies.filter((x) => x.id === 'soul_lamp')) a.damage(l, 999, { raw: true });
  h = w.hp; a.attack(w, 10); assert.equal(h - w.hp, 10);
});

test('Comprehension: each earlier Attack this turn blunts the next', () => {
  const c = rich(mkCombat({ enemies: ['sutra_ape'], hpMul: 50 }));
  const e = c.enemies[0];
  setHand(c, ['palm', 'palm', 'palm']);
  const losses = [];
  for (let k = 0; k < 3; k++) { const h = e.hp; play(c, 'palm'); losses.push(h - e.hp); }
  assert.deepEqual(losses, [6, 4, 3]); // floor(6*.8), floor(6*.6)
});

test('Plagiarism: Attacks teach it Might, Skills make it forget', () => {
  const c = rich(mkCombat({ enemies: ['plagiarist'], hpMul: 50 }));
  const e = c.enemies[0];
  setHand(c, ['palm', 'palm', 'breath']);
  play(c, 'palm'); play(c, 'palm');
  assert.equal(e.st.might, 2);
  play(c, 'breath');
  assert.equal(e.st.might, 1);
});

test('Examination: pass exposes it, fail empowers it, and the question alternates', () => {
  const c = rich(mkCombat({ enemies: ['dao_examiner'], hpMul: 50 }));
  const e = c.enemies[0];
  setHand(c, ['palm', 'palm']);
  play(c, 'palm'); play(c, 'palm');
  endTurn(c);
  assert.ok(e.st.examForm && !e.st.examForce);
  assert.ok(e.st.exposed >= 1, 'exposed through the next player turn');
  const m0 = e.st.might || 0;
  setHand(c, []);
  endTurn(c); // played no Skills
  assert.ok(e.st.examForce);
  assert.ok((e.st.might || 0) >= m0 + 3);
});

test('Law of Measure taxes the 4th card; Precedent taxes switching type', () => {
  const c = rich(mkCombat({ enemies: ['measure_clerk'], hpMul: 50 }));
  setHand(c, ['surge', 'surge', 'surge', 'palm']);
  assert.equal(cardCost(c, c.hand[3]), 1);
  play(c, 'surge'); play(c, 'surge'); play(c, 'surge');
  assert.equal(cardCost(c, c.hand[0]), 2);

  const d = rich(mkCombat({ enemies: ['precedent_judge'], hpMul: 50 }));
  setHand(d, ['palm', 'palm', 'breath']);
  play(d, 'palm');
  assert.equal(cardCost(d, d.hand[handIndex(d, 'palm')]), 1);
  assert.equal(cardCost(d, d.hand[handIndex(d, 'breath')]), 2);
});

test('Due Process: debuffing it raises its Guard', () => {
  const c = mkCombat({ enemies: ['due_bailiff'], hpMul: 50 });
  const e = c.enemies[0];
  makeApi(c).apply(e, 'exposed', 1);
  assert.equal(e.guard, 4);
  makeApi(c).apply(e, 'might', 1);
  assert.equal(e.guard, 4);
});

test('Inverted Law alternates Brittle Iron and Dull Blades each round', () => {
  const c = mkCombat({ enemies: ['inverted_magistrate'], hpMul: 50 });
  const e = c.enemies[0];
  const a = makeApi(c);
  assert.equal(a.guard(10), 6); // 40% less guard
  setHand(c, []); endTurn(c);
  assert.ok(e.st.lawBlade && !e.st.lawIron);
  e.guard = 0;
  const h = e.hp; a.attack(e, 10); assert.equal(h - e.hp, 6);
  assert.equal(enemyIntentKind(c, e), 'attack');
});
function enemyIntentKind(c, e) { return intentOf(c, e).kind; }

test('Domains: Mire draws fewer, Stillness shields allies but not itself', () => {
  const c = mkCombat({ enemies: ['mire_banner'], hpMul: 50, deck: Array(20).fill('palm') });
  assert.equal(c.hand.length, 4);
  const d = mkCombat({ enemies: ['still_pagoda', 'bandit'], hpMul: 50 });
  const a = makeApi(d);
  const [p, b] = d.enemies;
  let h = b.hp; a.attack(b, 10); assert.equal(h - b.hp, 6);
  h = p.hp; a.attack(p, 10); assert.equal(h - p.hp, 10);
});

test('Boundary Line: the first Attack each turn deals it nothing', () => {
  const c = rich(mkCombat({ enemies: ['boundary_warden'], hpMul: 50 }));
  const e = c.enemies[0];
  setHand(c, ['palm', 'palm']);
  let h = e.hp; play(c, 'palm'); assert.equal(h - e.hp, 0);
  h = e.hp; play(c, 'palm'); assert.equal(h - e.hp, 6);
});

test('Claimed Land: each Boundary Stone adds to its intent', () => {
  const c = mkCombat({ enemies: ['cartographer'], hpMul: 20 });
  const e = c.enemies[0];
  e.move = 'annex';
  const base = intentOf(c, e).dmg;
  makeApi(c).addEnemy('boundary_stone');
  assert.equal(intentOf(c, e).dmg, base + 6);
});

test('Retribution is proportional to the share of its life you take', () => {
  const c = mkCombat({ enemies: ['karma_mirror'], hpMul: 10, hp: 100 });
  const e = c.enemies[0];
  const a = makeApi(c);
  e.hp = e.maxHp; // full
  a.attack(e, Math.round(e.maxHp / 2), { raw: true });
  assert.equal(100 - c.player.hp, 15); // half its life * 30% of 100
  a.damage(e, 10); // non-attack damage is clean
  assert.equal(100 - c.player.hp, 15);
});

test('Cause and Effect: aimed Attacks are repaid at its turn start', () => {
  const c = rich(mkCombat({ enemies: ['causality_weaver'], hpMul: 50 }));
  const e = c.enemies[0];
  setHand(c, ['palm', 'palm']);
  play(c, 'palm'); play(c, 'palm');
  assert.equal(e.st.effectDue, 2);
  const from = c.log.length;
  setHand(c, []); endTurn(c);
  assert.ok(!e.st.effectDue);
  assert.ok(c.log.slice(from).some((x) => x.k === 'dmg' && x.to === 'p' && x.n + x.blocked === 6));
});

test('Herald: three tolls, then the Appointed Hour', () => {
  const c = mkCombat({ enemies: ['doom_herald'], hpMul: 50 });
  const e = c.enemies[0];
  const clocks = [];
  for (let k = 0; k < 4; k++) { clocks.push(e.st.doomclock || 0); assert.equal(e.move, k < 3 ? 'toll' : 'hour'); setHand(c, []); endTurn(c); }
  assert.deepEqual(clocks, [3, 2, 1, 0]);
});

test('Fate Threads: cutting a thread tears the loom', () => {
  const c = mkCombat({ enemies: ['fate_loom'], hpMul: 5 });
  const a = makeApi(c);
  const l = c.enemies[0];
  const t = a.addEnemy('fate_thread');
  const h = l.hp;
  a.damage(t, 9999, { raw: true });
  assert.equal(h - l.hp, Math.ceil(l.maxHp * 0.1));
});

// ------------------------------------------------------------ treasures
test('Twice-Forged Ingot: smelting forges a free fleeting copy', () => {
  const c = mkCombat({ realm: 4, enemies: ['bandit'], hpMul: 20, relics: ['twice_forged_ingot'] });
  setHand(c, ['palm']);
  assert.ok(useAbility(c, 'smelt').ok);
  resolveChoice(c, [0]);
  const copy = c.hand.find((x) => x.id === 'palm');
  assert.ok(copy && copy.free && copy.fleeting);
});

test('Leaf of the Rebirth Tree lets the Dao blossom repeatedly', () => {
  const c = rich(mkCombat({ realm: 6, enemies: ['bandit'], hpMul: 50, daoSeed: 'neutral', relics: ['bodhi_leaf'], flags: { insightNeeded: 2 } }));
  const q0 = c.player.qiMax;
  setHand(c, ['surge', 'surge', 'surge', 'surge']);
  for (let k = 0; k < 4; k++) play(c, 'surge');
  assert.equal(c.player.qiMax, q0 + 2);
  assert.equal(c.flags.reblooms, 2);
});

test('Map of Conquered Lands cascades on a death', () => {
  const c = mkCombat({ enemies: ['bandit', 'mud_wolf'], hpMul: 3, relics: ['conquest_map'] });
  const [b, w] = c.enemies;
  const h = w.hp;
  makeApi(c).damage(b, 9999, { raw: true });
  assert.equal(h - w.hp, Math.ceil(w.maxHp * 0.1));
});

test('Scissors: two Severs, and a severed foe under 25% is cut away', () => {
  const c = mkCombat({ realm: 9, enemies: ['bandit'], hpMul: 0.5, relics: ['severing_scissors'] });
  assert.equal(c.abilities.sever, 2);
  const e = c.enemies[0];
  e.hp = Math.ceil(e.maxHp * 0.3);
  useAbility(c, 'sever', e.uid);
  assert.equal(e.alive, false);
});

test('Mirror of Equal Law returns a foe\'s debuff to it', () => {
  const c = mkCombat({ enemies: ['outer_disciple'], hpMul: 20, relics: ['equal_law_mirror'] });
  const e = c.enemies[0];
  makeApi(c).apply(c.player, 'sapped', 2, { src: e });
  assert.equal(e.st.sapped, 2);
});

test('realm-gated treasures never roll before their realm', () => {
  const run = R.newRun(fullMeta(), { seed: 'GATE' });
  run.realm = 1;
  for (let k = 0; k < 200; k++) { const id = R.rollRelic(run, null); if (id) assert.ok(!(RELICS[id].minRealm > 1), `${id} rolled at realm 1`); }
  run.realm = 9;
  const seen = new Set();
  for (let k = 0; k < 400; k++) seen.add(R.rollRelic(run, 'rare'));
  assert.ok(seen.has('severing_scissors'));
});
