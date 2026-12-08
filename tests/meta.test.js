import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newMeta, migrateMeta, concludeLife, buyRecollection, canBuyRecollection, scrutinyMods, availableOrigins, rememberedPool,
} from '../src/core/meta.js';
import { RECOLLECTIONS } from '../src/data/recollections.js';
import * as R from '../src/core/run.js';
import { botPlayRun } from '../tools/bot.js';

function deadRun(meta, o = {}) {
  const run = R.newRun(meta, { seed: o.seed || 'META', origin: o.origin || 'orphan', scrutiny: o.scrutiny || 0 });
  run.realm = o.realm || 1;
  Object.assign(run.stats, o.stats || {});
  if (o.confFound) run.confFound = o.confFound;
  run.deathBy = 'Ridge Bandit';
  R.endLife(run, o.outcome || 'death');
  return run;
}

test('newMeta has sane defaults and migrateMeta fills missing keys', () => {
  const m = newMeta();
  assert.equal(m.lives, 0);
  assert.equal(m.ink, 0);
  assert.deepEqual(m.unlocked.paths, ['sword', 'blood']);
  const mig = migrateMeta({ lives: 4, ink: 12, unlocked: { paths: ['sword'] } });
  assert.equal(mig.lives, 4);
  assert.equal(mig.ink, 12);
  assert.deepEqual(mig.unlocked.paths, ['sword']);
  assert.ok(mig.unlocked.origins.length > 0);
  assert.ok(mig.codex.cards);
  assert.equal(migrateMeta(null).lives, 0);
});

test('concludeLife awards ink, records history and codex', () => {
  const meta = newMeta();
  const run = deadRun(meta, { realm: 3, stats: { elites: 2, tribs: 2 }, confFound: ['cf_three_breaths'] });
  const res = concludeLife(meta, run);
  // realm (3-1)*7=14, elites 2*2=4, tribs 2*3=6, new confluence 5
  assert.equal(res.ink, 14 + 4 + 6 + 5);
  assert.equal(meta.ink, res.ink);
  assert.equal(meta.inkTotal, res.ink);
  assert.equal(meta.lives, 1);
  assert.equal(meta.history.length, 1);
  assert.equal(meta.history[0].realm, 3);
  assert.equal(meta.history[0].outcome, 'death');
  assert.equal(meta.history[0].deathBy, 'Ridge Bandit');
  assert.equal(meta.pastLives.length, 1);
  assert.equal(meta.best.realm, 3);
  assert.ok(meta.codex.confs.cf_three_breaths);
  assert.ok(meta.codex.cards.palm);
  // the same confluence is not "new" a second time
  const res2 = concludeLife(meta, deadRun(meta, { realm: 1, confFound: ['cf_three_breaths'] }));
  assert.equal(res2.ink, 3, 'minimum ink for a brief life');
  assert.equal(meta.lives, 2);
  assert.equal(meta.history.length, 2);
  assert.equal(meta.history[0].life, 2);
});

test('a brief life still yields 3 ink', () => {
  const meta = newMeta();
  assert.equal(concludeLife(meta, deadRun(meta)).ink, 3);
});

test('first death unlocks the Time path; realm 3 unlocks Soul; realm 5 unlocks Fortune', () => {
  const meta = newMeta();
  assert.ok(!meta.unlocked.paths.includes('time'));
  const res = concludeLife(meta, deadRun(meta, { realm: 1 }));
  assert.ok(meta.unlocked.paths.includes('time'));
  assert.ok(meta.unlocked.origins.includes('hourglass'));
  assert.ok(res.unlocked.some((t) => /Time/.test(t)));
  assert.ok(!meta.unlocked.paths.includes('soul'));
  assert.ok(availableOrigins(meta).includes('hourglass'));
  concludeLife(meta, deadRun(meta, { realm: 3 }));
  assert.ok(meta.unlocked.paths.includes('soul'));
  assert.ok(!meta.unlocked.paths.includes('fortune'));
  concludeLife(meta, deadRun(meta, { realm: 5 }));
  assert.ok(meta.unlocked.paths.includes('fortune'));
  // not unlocked twice
  const before = meta.unlocked.paths.length;
  const res4 = concludeLife(meta, deadRun(meta, { realm: 5 }));
  assert.equal(meta.unlocked.paths.length, before);
  assert.ok(!res4.unlocked.some((t) => /path is open/.test(t)));
});

test('the next life inherits unlocked paths and the past life', () => {
  const meta = newMeta();
  concludeLife(meta, deadRun(meta, { realm: 2 }));
  const run = R.newRun(meta, { seed: 'NEXT' });
  assert.ok(run.unlockedPaths.includes('time'));
  assert.equal(run.lifeNo, 2);
  assert.equal(run.pastLife.realm, 2);
});

test('Sovereign ending awards a title and raises max Scrutiny', () => {
  const meta = newMeta();
  const res = concludeLife(meta, deadRun(meta, { realm: 9, outcome: 'sovereign' }));
  assert.ok(res.title && res.title.name);
  assert.equal(meta.titles.length, 1);
  assert.equal(meta.endings.sovereign, 1);
  assert.equal(meta.scrutinyMax, 1);
  assert.ok(meta.achievements.sovereign);
});

test('scrutiny adds bonus ink', () => {
  const m0 = newMeta();
  const m2 = newMeta();
  const a = concludeLife(m0, deadRun(m0, { realm: 4 })).ink;
  const b = concludeLife(m2, deadRun(m2, { realm: 4, scrutiny: 2 })).ink;
  assert.equal(b, a + Math.round(a * 0.2));
});

test('buyRecollection deducts ink and unlocks; cannot buy twice or without ink', () => {
  const meta = newMeta();
  meta.ink = 30;
  assert.equal(canBuyRecollection(meta, 'market_memory'), true);
  assert.ok(buyRecollection(meta, 'market_memory'));
  assert.equal(meta.ink, 30 - RECOLLECTIONS.market_memory.cost);
  assert.ok(meta.unlocked.recollections.market_memory);
  assert.equal(buyRecollection(meta, 'market_memory'), false);
  assert.equal(meta.ink, 5);
  assert.equal(buyRecollection(meta, 'rerolls'), false, 'not enough ink');
  assert.equal(meta.ink, 5);
  assert.equal(buyRecollection(meta, 'no_such_thing'), false);
  // effect on the next life
  const run = R.newRun(meta, { seed: 'MM', origin: 'orphan' });
  assert.equal(run.stones, 40 + 40);
});

test('recollections with requirements are gated', () => {
  const meta = newMeta();
  meta.ink = 1000;
  assert.equal(canBuyRecollection(meta, 'deeper_insight'), false);
  meta.best.realm = 6;
  assert.equal(canBuyRecollection(meta, 'deeper_insight'), true);
  assert.ok(buyRecollection(meta, 'const_edge'));
  assert.ok(meta.unlocked.consts.includes('hundred_edge'));
  assert.ok(buyRecollection(meta, 'origin_heir'));
  assert.ok(meta.unlocked.origins.includes('heir'));
});

test('scrutinyMods are monotonic in difficulty', () => {
  let prev = scrutinyMods(0);
  assert.deepEqual(prev, { hpMul: 1, dmgMul: 1, eliteMul: 1, bossMul: 1, startCurse: false, healMul: 1, startGaze: 0, stoneMul: 1, breakHeal: 1 });
  for (let L = 1; L <= 10; L++) {
    const m = scrutinyMods(L);
    for (const k of ['hpMul', 'dmgMul', 'eliteMul', 'bossMul', 'startGaze']) assert.ok(m[k] >= prev[k], `${k} at ${L}`);
    for (const k of ['healMul', 'stoneMul', 'breakHeal']) assert.ok(m[k] <= prev[k], `${k} at ${L}`);
    if (prev.startCurse) assert.ok(m.startCurse);
    prev = m;
  }
});

test('a full bot life concludes cleanly into meta', () => {
  const meta = newMeta();
  const run = botPlayRun(R.newRun(meta, { seed: 'BOTMETA' }));
  const res = concludeLife(meta, run);
  assert.ok(res.ink >= 3);
  assert.equal(meta.lives, 1);
  assert.ok(rememberedPool(meta).length >= 0);
  JSON.parse(JSON.stringify(meta));
});
