import test from 'node:test';
import assert from 'node:assert/strict';
import { usePill, endTurn, combatResult } from '../src/core/combat.js';
import { PILLS, PILL_LIST } from '../src/data/index.js';
import * as R from '../src/core/run.js';
import { newMeta } from '../src/core/meta.js';
import { mkCombat } from './helpers.js';

test('every pill is well-formed', () => {
  for (const p of PILL_LIST) {
    assert.ok(p.name && p.zh && p.glyph && p.text, p.id);
    assert.ok([1, 2, 3].includes(p.tier), p.id);
    assert.ok(p.passive || p.use || p.mapUse, p.id + ' does nothing');
    if (p.mapOnly) assert.ok(p.mapUse, p.id);
  }
});

test('every usable pill can be swallowed in combat without error', () => {
  for (const p of PILL_LIST) {
    if (p.passive || p.mapOnly) continue;
    const c = mkCombat({ pills: [p.id], realm: 5, enemies: ['bandit', 'bandit'] });
    const r = usePill(c, 0, c.enemies[0].uid);
    assert.ok(r.ok, p.id);
    assert.equal(c.pills.length, 0);
    assert.deepEqual(c.pillsUsed, [p.id]);
  }
});

test('pills cost no Qi and Thunderfire hits all foes', () => {
  const c = mkCombat({ pills: ['thunder_fire'], enemies: ['bandit', 'bandit'] });
  const qi = c.player.qi;
  const hp = c.enemies.map((e) => e.hp);
  usePill(c, 0);
  assert.equal(c.player.qi, qi);
  c.enemies.forEach((e, i) => assert.ok(e.hp < hp[i] || !e.alive));
});

test('targeted pills need a living target', () => {
  const c = mkCombat({ pills: ['flaw_powder'] });
  assert.equal(usePill(c, 0, 'nobody').ok, false);
  assert.equal(c.pills.length, 1);
  assert.ok(usePill(c, 0, c.enemies[0].uid).ok);
  assert.equal(c.enemies[0].st.exposed, 3);
});

test('passive and map-only pills cannot be used in combat', () => {
  const c = mkCombat({ pills: ['nirvana', 'enlightenment'] });
  assert.equal(usePill(c, 0).ok, false);
  assert.equal(usePill(c, 1).ok, false);
});

test('Nirvana Pill revives once', () => {
  const c = mkCombat({ pills: ['nirvana'], hp: 5, maxHp: 100, enemies: ['bandit'] });
  c.enemies[0].st.might = 200;
  endTurn(c);
  assert.notEqual(c.phase, 'lost');
  assert.equal(c.pills.length, 0);
  assert.ok(c.player.hp > 0);
  assert.deepEqual(combatResult(c).pills, []);
});

test('run: pills flow from rewards, markets and back out of combat', () => {
  const meta = newMeta();
  const run = R.newRun(meta, { seed: 'PILLS-1' });
  assert.deepEqual(run.pills, []);
  for (let i = 0; i < 3; i++) assert.ok(R.gainPill(run, 'gather_qi'));
  assert.equal(R.gainPill(run, 'gather_qi'), false, 'slots are limited');
  R.discardPill(run, 0);
  run.realm = 7;
  assert.equal(R.maxPillTier(run), 3);
  for (let i = 0; i < 20; i++) assert.ok(PILLS[R.rollPill(run)].tier <= 3);
  run.realm = 1;
  for (let i = 0; i < 20; i++) assert.equal(PILLS[R.rollPill(run)].tier, 1);
  // combat carries pills and returns what is left
  R.startCombat(run, ['bandit'], 'battle');
  assert.deepEqual(run.combat.pills, ['gather_qi', 'gather_qi']);
  usePill(run.combat, 0);
  for (const e of run.combat.enemies) { e.hp = 0; e.alive = false; }
  run.combat.phase = 'won';
  R.finishCombat(run);
  assert.deepEqual(run.pills, ['gather_qi']);
  // map use
  run.pills = ['blood_knit']; run.hp = 10;
  assert.ok(R.usePillOnMap(run, 0));
  assert.ok(run.hp > 10);
  assert.equal(R.usePillOnMap(run, 0), false);
  // market
  run.stones = 9999;
  R.openMarket(run);
  assert.ok(run.market.pills.length >= 1);
  assert.ok(R.buy(run, 'pill', 0));
  assert.equal(run.pills.length, 1);
});

test('old saves without pills still load into combat', () => {
  const run = R.newRun(newMeta(), { seed: 'PILLS-OLD' });
  delete run.pills; delete run.pillSlots;
  R.startCombat(run, ['bandit'], 'battle');
  assert.deepEqual(run.combat.pills, []);
});
