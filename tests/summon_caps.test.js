// Summoners keep a bounded court: a cap on minions standing at once, and on minions raised per battle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { endTurn, intentOf, makeApi } from '../src/core/combat.js';
import { ENEMIES, SUMMON_CAPS } from '../src/data/enemies.js';
import { mkCombat, setHand } from './helpers.js';

const minions = (c, id) => c.enemies.filter((x) => x.id === id);
const perCast = (id, cap) => [].concat(ENEMIES[id].moves[cap.move].summon).length;

for (const [id, cap] of Object.entries(SUMMON_CAPS)) {
  test(`${id}: summon move and fallback exist`, () => {
    const d = ENEMIES[id];
    assert.ok(d.moves[cap.move] && d.moves[cap.move].summon, 'summon move');
    assert.ok(d.moves[cap.instead] && !d.moves[cap.instead].summon, 'fallback is not a summon');
    assert.ok(ENEMIES[cap.minion], 'minion exists');
  });

  test(`${id}: never more than the alive cap standing when nobody kills minions`, () => {
    const c = mkCombat({ enemies: [id], hpMul: 200, hp: 99999 });
    const boss = c.enemies[0];
    let peak = 0;
    for (let k = 0; k < 24 && c.phase === 'player'; k++) {
      setHand(c, []);
      endTurn(c);
      peak = Math.max(peak, minions(c, cap.minion).filter((x) => x.alive).length);
    }
    assert.ok(boss.alive);
    assert.ok(peak >= 1, 'it summons at all');
    assert.ok(peak <= cap.alive - 1 + perCast(id, cap), `peak ${peak}`);
  });

  test(`${id}: stops at the per-battle total even when every minion is cut down; intents stay honest`, () => {
    const c = mkCombat({ enemies: [id], hpMul: 200, hp: 99999 });
    const a = makeApi(c);
    const boss = c.enemies[0];
    for (let k = 0; k < 40 && c.phase === 'player'; k++) {
      for (const m of minions(c, cap.minion)) if (m.alive) a.damage(m, 99999, { raw: true, pierce: true });
      const shown = intentOf(c, boss);
      const willSummon = boss.move === cap.move;
      assert.equal(shown.kind === 'summon', willSummon, `turn ${k}: intent ${shown.kind} vs move ${boss.move}`);
      const before = minions(c, cap.minion).length;
      setHand(c, []);
      endTurn(c);
      const raised = minions(c, cap.minion).length - before;
      assert.equal(raised > 0, willSummon, `turn ${k}: summoned ${raised} after showing ${boss.move}`);
    }
    assert.ok(boss.alive);
    assert.ok(minions(c, cap.minion).length <= cap.total, `raised ${minions(c, cap.minion).length}`);
    assert.ok(minions(c, cap.minion).length >= cap.total - perCast(id, cap) + 1, 'reaches its cap');
  });
}

test('anti-stall: foe Guard gains fade after turn 20 and vanish by turn 30', () => {
  const c = mkCombat({ enemies: ['bandit'] });
  const api = makeApi(c); const e = c.enemies[0];
  c.turn = 25; assert.equal(api.guard(10, e, { raw: true }), 5);
  c.turn = 30; assert.equal(api.guard(10, e, { raw: true }), 0);
  c.turn = 3; assert.equal(api.guard(10, e, { raw: true }), 10);
});
