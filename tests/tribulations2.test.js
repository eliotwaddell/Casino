// The second Tribulation of every realm: one of two is drawn per life from the run seed. Covers the draw,
// each new boss's signature mechanic, honest intents, and that both endings still follow the alternate finale.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playCard, endTurn, cardCost, intentOf, makeApi, useAbility, resolveChoice } from '../src/core/combat.js';
import * as R from '../src/core/run.js';
import { ENEMIES, REALMS, STATUSES } from '../src/data/index.js';
import { ENEMY_ART } from '../src/ui/art-map.js';
import { ICONS } from '../src/ui/icons.js';
import { CONTENT_ZH as Z } from '../src/locales/content.zh.js';
import { mkCombat, setHand, handIndex, fullMeta } from './helpers.js';

const ALT = {
  1: 'trib_night', 2: 'trib_tide', 3: 'trib_effigy', 4: 'trib_elixir', 5: 'trib_ferryman',
  6: 'trib_frost', 7: 'trib_statute', 8: 'trib_maw', 9: 'trib_shears',
};
const SIGNATURE = {
  trib_night: 'smother', trib_tide: 'floodTide', trib_effigy: 'jadeLayers', trib_elixir: 'pillHeat', trib_ferryman: 'ferryToll',
  trib_frost: 'lateFrost', trib_statute: 'lawOfChange', trib_maw: 'swallowedDomain', trib_shears: 'severMark',
};

function play(c, id, tgt) {
  const i = handIndex(c, id);
  assert.ok(i >= 0, `${id} not in hand`);
  const r = playCard(c, i, (tgt || c.enemies.find((e) => e.alive)).uid);
  assert.ok(r.ok, `play ${id}: ${r.why}`);
}
const rich = (c) => { c.player.qi = 40; return c; };
const boss = (c) => c.enemies[0];
function fresh(seed) {
  const run = R.newRun(fullMeta(), { seed });
  run.unlockedPaths = ['sword', 'blood', 'time', 'soul', 'fortune'];
  return run;
}

// ------------------------------------------------------------ data
for (const [n, id] of Object.entries(ALT)) {
  test(`realm ${n}: ${id} is a second, distinct Tribulation with title, lore, art and Chinese`, () => {
    const Rm = REALMS[n - 1];
    assert.deepEqual(Rm.tribulations, [Rm.tribulation, id]);
    const d = ENEMIES[id];
    assert.ok(d.boss && d.title && d.lore && d.zh);
    assert.equal(d.title, ENEMIES[Rm.tribulation].title, 'same Tribulation number as its sibling');
    assert.notEqual(d.name, ENEMIES[Rm.tribulation].name);
    assert.ok(Object.keys(d.moves).length >= 3, 'a rotation of at least three moves');
    const sig = SIGNATURE[id];
    assert.ok(STATUSES[sig] && typeof STATUSES[sig].desc(3) === 'string', 'signature status with a tooltip');
    assert.ok(!Object.keys(ENEMIES[Rm.tribulation].st || {}).includes(sig), 'its mechanic differs from its sibling');
    assert.ok(ENEMY_ART[id] && ICONS[ENEMY_ART[id]], 'art vendored');
    const z = Z.enemies[id];
    assert.ok(z && z.title && z.lore);
    for (const k of Object.keys(d.moves)) assert.ok(z.moves[k], `zh move ${k}`);
    assert.ok(Z.statuses[sig] && Z.statuses[sig].name);
  });
}

// ------------------------------------------------------------ selection
test('each life draws one Tribulation per realm from its seed: deterministic, and both can come up', () => {
  for (const Rm of REALMS) {
    const seen = new Set();
    for (let i = 0; i < 40; i++) {
      const run = fresh('TRIB' + i);
      const a = R.pickTribulation(run, Rm.n);
      assert.equal(R.pickTribulation(fresh('TRIB' + i), Rm.n), a, 'same seed, same Tribulation');
      assert.ok(Rm.tribulations.includes(a));
      seen.add(a);
    }
    assert.deepEqual([...seen].sort(), Rm.tribulations.slice().sort(), `realm ${Rm.n} offers both`);
  }
});

test('the map remembers its Tribulation and the fight at the top of the map is that one', () => {
  let alt = 0;
  for (let i = 0; i < 12; i++) {
    const run = fresh('MAPT' + i);
    const id = run.map.trib.id;
    assert.equal(id, R.pickTribulation(run, 1));
    assert.equal(R.tribulationOf(run), id);
    run.map.pos = { li: run.map.layers.length - 1, i: 0 };
    assert.ok(R.chooseNode(run, 'trib', 0));
    assert.equal(run.combatMeta.kind, 'boss');
    assert.deepEqual(run.combatMeta.enemies, [id]);
    assert.equal(run.combat.enemies[0].id, id);
    if (id === 'trib_night') alt++;
  }
  assert.ok(alt > 0 && alt < 12, 'both bosses appear across lives');
});

test('a breakthrough draws the next realm\'s Tribulation; old saves without one fall back to the same draw', () => {
  const run = fresh('BRK');
  R.beginBreakthrough(run);
  assert.ok(R.completeBreakthrough(run));
  assert.equal(run.realm, 2);
  assert.equal(run.map.trib.id, R.pickTribulation(run, 2));
  const old = JSON.parse(JSON.stringify(run));
  delete old.map.trib.id;
  assert.equal(R.tribulationOf(old), run.map.trib.id);
  old.map.trib.id = 'trib_fever'; // not of this realm
  assert.equal(R.tribulationOf(old), run.map.trib.id);
});

// ------------------------------------------------------------ honest intents
for (const [n, id] of Object.entries(ALT)) {
  test(`${id}: every shown attack lands for exactly the shown damage`, () => {
    const c = mkCombat({ realm: Number(n), enemies: [id], hp: 1e7, maxHp: 1e7, hpMul: 50, domain: 'dom_swords', seed: 'honest-' + id });
    const e = boss(c);
    let attacks = 0;
    for (let k = 0; k < 10 && c.phase === 'player'; k++) {
      setHand(c, []);
      c.player.guard = 0;
      c.player.spirits = [];
      const it = intentOf(c, e);
      const hp0 = c.player.hp;
      endTurn(c);
      if (it.dmg) { attacks++; assert.equal(hp0 - c.player.hp, it.dmg * it.hits, `turn ${k} ${e.hist[e.hist.length - 1]}`); }
    }
    assert.ok(attacks >= 3);
  });
}

// ------------------------------------------------------------ mechanics
test('Night: bursting it while it shows Smother breaks the move (Dazed); a weak turn does not', () => {
  const c = mkCombat({ enemies: ['trib_night'], hp: 9999 });
  const e = boss(c);
  const a = makeApi(c);
  for (let k = 0; k < 2; k++) { setHand(c, []); endTurn(c); }
  assert.equal(e.move, 'smother');
  assert.equal(intentOf(c, e).dmg, 17 + 1); // Gather the Night gave it 1 Might
  e.guard = 0; // only wounds count: Gather the Night's Guard soaks a burst
  a.attack(e, Math.floor(e.maxHp * 0.15) - 2);
  assert.ok(!e.st.stunned, 'not yet');
  a.attack(e, 3);
  assert.ok(e.st.stunned);
  assert.equal(intentOf(c, e).kind, 'stunned');
  const hp0 = c.player.hp;
  setHand(c, []); endTurn(c);
  assert.equal(c.player.hp, hp0, 'the smother never lands');
  // the burst only counts during the Smother turn
  const c2 = mkCombat({ enemies: ['trib_night'], hp: 9999 });
  makeApi(c2).attack(boss(c2), 50);
  assert.ok(!boss(c2).st.stunned);
});

test('Tide: Flood halves your Attacks, then the tide turns to Ebb (+50%) and back', () => {
  const c = mkCombat({ enemies: ['trib_tide'], hpMul: 50, hp: 9999 });
  const e = boss(c);
  const a = makeApi(c);
  let h = e.hp; a.attack(e, 20); assert.equal(h - e.hp, 10);
  assert.ok(e.st.floodTide);
  setHand(c, []); endTurn(c);
  assert.ok(e.st.ebbTide && !e.st.floodTide);
  e.guard = 0; h = e.hp; a.attack(e, 20); assert.equal(h - e.hp, 30);
  setHand(c, []); endTurn(c);
  assert.ok(e.st.floodTide && !e.st.ebbTide);
});

test('Jade Effigy: loses at most one layer (a quarter) per turn, and each layer changes its stance', () => {
  const c = mkCombat({ enemies: ['trib_effigy'], hp: 99999 });
  const e = boss(c);
  const a = makeApi(c);
  const q = e.maxHp / 4;
  assert.equal(e.st.jadeLayers, 4);
  a.damage(e, 99999, { raw: true, pierce: true });
  assert.ok(e.alive);
  assert.equal(e.hp, Math.floor(3 * q));
  const stances = new Set();
  for (let k = 0; k < 4 && e.alive; k++) {
    stances.add(e.move);
    setHand(c, []); endTurn(c);
    if (k < 3) assert.equal(e.st.jadeLayers, 3 - k);
    a.damage(e, 99999, { raw: true, pierce: true });
  }
  assert.equal(e.alive, false, 'four turns of overwhelming damage break all four layers');
  assert.ok(stances.size >= 3, `stances ${[...stances]}`);
});

test('Golden Elixir: Pill-Fire adds to each hit, climbs each round to 6, and Smelt/Consume starve it', () => {
  const c = rich(mkCombat({ realm: 4, enemies: ['trib_elixir'], hpMul: 20, hp: 99999 }));
  const e = boss(c);
  const base = (m) => (ENEMIES.trib_elixir.moves[m].dmg + (e.st.might || 0) + e.st.pillHeat) * e.dmgMul;
  for (let k = 0; k < 7; k++) { setHand(c, []); endTurn(c); }
  assert.equal(e.st.pillHeat, 6);
  if (intentOf(c, e).dmg) assert.equal(intentOf(c, e).dmg, Math.floor(base(e.move)));
  setHand(c, ['curse_demon']);
  play(c, 'curse_demon');
  assert.equal(e.st.pillHeat, 3);
  // the realm's Smelt counts too
  setHand(c, ['palm', 'palm']);
  assert.ok(useAbility(c, 'smelt').ok);
  resolveChoice(c, [0]);
  assert.equal(e.st.pillHeat, 1, 'never below 1');
});

test('Ferryman: every card left in hand at end of turn costs its toll; his coin is one more burden', () => {
  const c = mkCombat({ realm: 5, enemies: ['trib_ferryman'], hpMul: 20, hp: 99999 });
  const e = boss(c);
  c.player.spirits = [];
  setHand(c, ['palm', 'palm', 'breath']);
  c.player.guard = 0;
  const it = intentOf(c, e);
  const hp0 = c.player.hp;
  endTurn(c);
  assert.equal(hp0 - c.player.hp, Math.floor(3 * 1 * e.dmgMul) + it.dmg * it.hits);
  for (let k = 0; k < 4 && e.move !== 'coin'; k++) { setHand(c, []); endTurn(c); }
  assert.equal(e.move, 'coin');
  setHand(c, []); endTurn(c);
  assert.ok(c.hand.some((x) => x.id === 'curse_doubt'));
});

test('Late Frost: 40% less damage until your Dao Blossoms; the blossom breaks it and Exposes it', () => {
  const c = rich(mkCombat({ realm: 6, enemies: ['trib_frost'], hpMul: 20, hp: 99999, daoSeed: 'sword' }));
  const e = boss(c);
  const a = makeApi(c);
  let h = e.hp; a.attack(e, 10, { raw: true }); assert.equal(h - e.hp, 6);
  h = e.hp; a.damage(e, 10, { raw: true }); assert.equal(h - e.hp, 6);
  c.flags.insightNeeded = 1;
  setHand(c, ['sw_swallow']);
  play(c, 'sw_swallow');
  assert.ok(c.blossomed);
  assert.ok(!e.st.lateFrost && e.st.exposed === 2);
  e.guard = 0; h = e.hp; a.attack(e, 10, { raw: true }); assert.equal(h - e.hp, 15);
});

test('Ever-Turning Statute: repeating a card type feeds it Might for the round (max 5); alternating does not', () => {
  const c = rich(mkCombat({ realm: 7, enemies: ['trib_statute'], hpMul: 50, hp: 1e6 }));
  const e = boss(c);
  setHand(c, ['palm', 'breath', 'palm', 'breath']);
  for (const id of ['palm', 'breath', 'palm', 'breath']) play(c, id);
  assert.ok(!e.st.might, 'alternating is lawful');
  setHand(c, ['palm', 'palm', 'palm']);
  play(c, 'palm'); play(c, 'palm');
  assert.equal(e.st.might, 1);
  setHand(c, ['palm', 'palm', 'palm', 'palm', 'palm', 'palm', 'palm']);
  for (let k = 0; k < 7; k++) play(c, 'palm');
  assert.equal(e.st.might, 5, 'capped');
  setHand(c, []);
  endTurn(c);
  assert.ok(!e.st.might || e.st.might === 1, 'the borrowed Might is gone after the round (Spring Renews may add 1)');
});

test('World-Swallowing Maw: swallows your Domain, digests it for Might, and gives it back when cut open', () => {
  const c = mkCombat({ realm: 8, enemies: ['trib_maw'], hpMul: 3, hp: 1e7, domain: 'dom_swords' });
  const e = boss(c);
  assert.equal(e.move, 'inhale');
  setHand(c, []); endTurn(c);
  assert.equal(c.domain, null);
  assert.ok(e.st.swallowedDomain);
  assert.equal(e.st.might, 2, 'digests at the end of the round');
  for (let k = 0; k < 3; k++) { setHand(c, []); endTurn(c); }
  assert.equal(e.move, 'gnash', 'never swallows twice');
  makeApi(c).damage(e, Math.ceil(e.maxHp * 0.2), { raw: true, pierce: true });
  assert.equal(c.domain, 'dom_swords');
  assert.ok(!e.st.swallowedDomain);
  // killing it also gives the Domain back
  const c2 = mkCombat({ realm: 8, enemies: ['trib_maw'], hpMul: 3, hp: 1e7, domain: 'dom_crimson' });
  setHand(c2, []); endTurn(c2);
  assert.equal(c2.domain, null);
  makeApi(c2).damage(boss(c2), 1e9, { raw: true, pierce: true });
  assert.equal(c2.domain, 'dom_crimson');
});

test('Shears of Heaven: the marked technique costs 1 less; play it and she bleeds, leave it and it is severed', () => {
  const c = mkCombat({ realm: 9, enemies: ['trib_shears'], hp: 1e7, seed: 'shears' });
  const e = boss(c);
  const marked = () => c.hand.find((x) => x.cuid === e.mem.mark);
  assert.ok(marked());
  assert.equal(cardCost(c, marked()), Math.max(0, 1 - 1));
  const h = e.hp;
  assert.ok(playCard(c, c.hand.indexOf(marked()), e.uid).ok);
  assert.ok(h - e.hp >= Math.ceil(e.maxHp * 0.03), 'cutting her own thread costs her 3% of her Max HP');
  assert.equal(e.mem.mark, null);
  setHand(c, []); endTurn(c);
  const inst = marked();
  assert.ok(inst);
  const ex0 = c.exhaust.length;
  endTurn(c);
  assert.equal(c.exhaust.length, ex0 + 1);
  assert.ok(c.exhaust.includes(inst), 'the unplayed marked technique is severed for the battle');
});

test('Shears of Heaven: four phases as her thread runs out', () => {
  const c = mkCombat({ realm: 9, enemies: ['trib_shears'], hp: 1e9, maxHp: 1e9 });
  const e = boss(c);
  const seen = [];
  for (const f of [0.9, 0.6, 0.4, 0.1]) {
    e.hp = Math.floor(e.maxHp * f);
    const moves = new Set();
    for (let k = 0; k < 3; k++) { setHand(c, []); endTurn(c); moves.add(e.move); }
    seen.push([...moves].sort().join('+'));
  }
  assert.deepEqual(seen, ['measure+snip', 'snip+unravel', 'cut+open', 'cut+snip']);
});

// ------------------------------------------------------------ the finale
function winFinal(seed) {
  const run = fresh(seed);
  run.realm = 9;
  R.genMap(run);
  run.map.trib.id = 'trib_shears';
  run.map.pos = { li: run.map.layers.length - 1, i: 0 };
  assert.ok(R.chooseNode(run, 'trib', 0));
  assert.equal(run.combat.enemies[0].id, 'trib_shears');
  for (const e of run.combat.enemies) { e.hp = 0; e.alive = false; }
  run.combat.phase = 'won';
  R.finishCombat(run);
  return run;
}

test('the alternate finale leads to the summit; ascending ends the life as Sovereign', () => {
  const run = winFinal('FIN-A');
  assert.equal(run.screen, 'summit');
  assert.equal(R.summitChoice(run, 'tear'), false, 'true ending not ready');
  assert.ok(R.summitChoice(run, 'ascend'));
  assert.equal(run.end.outcome, 'sovereign');
});

test('the alternate finale still opens the true ending: tear the Ledger and transcend', () => {
  const r2 = winFinal('FIN-B');
  r2.relics.push('ledger_corner');
  r2.gaze = 95;
  assert.ok(R.trueEndingReady(r2));
  assert.ok(R.summitChoice(r2, 'tear'));
  assert.equal(r2.combat.enemies[0].id, 'the_ledger');
  for (const e of r2.combat.enemies) { e.hp = 0; e.alive = false; }
  r2.combat.phase = 'won';
  R.finishCombat(r2);
  assert.equal(r2.end.outcome, 'transcend');
});
