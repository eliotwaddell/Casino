import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateContent, CARD_LIST, ENEMIES, RELICS, LAWS, DOMAINS, CONSTITUTIONS, PATHS, SPIRITS, STATUSES, ENCOUNTERS, REALMS,
} from '../src/data/index.js';
import { canPlay, playCard, endTurn, resolveChoice, makeApi } from '../src/core/combat.js';
import { botCombatStep } from '../tools/bot.js';
import { mkCombat, setHand } from './helpers.js';

const FILLER = ['palm', 'palm', 'breath', 'breath', 'sw_flicker', 'bl_palm', 'ti_moment', 'so_wisp', 'palm', 'breath'];

function resolveAll(c) {
  for (let i = 0; i < 10 && c.pending; i++) resolveChoice(c, c.pending.options.length ? [0] : []);
  assert.equal(c.pending, null, 'pending choice could not be resolved');
}

test('validateContent() reports no problems', () => {
  assert.deepEqual(validateContent(), []);
});

test('every card id is unique and every card has a known path', () => {
  const ids = CARD_LIST.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of CARD_LIST) assert.ok(PATHS[c.path], `card ${c.id} path ${c.path}`);
});

for (const def of CARD_LIST) {
  if (def.type === 'curse' || def.unplayable) continue;
  test(`card ${def.id} plays in a fresh combat (all upgrades)`, () => {
    const variants = [null, ...Object.keys(def.upgrades || {})];
    for (const up of variants) {
      const c = mkCombat({
        realm: 9, hp: 300, maxHp: 600, enemies: ['bandit', 'mud_wolf'], hpMul: 40, seed: `card-${def.id}-${up}`,
        deck: [{ id: def.id, up }, ...FILLER], flags: { stones: 200 },
      });
      c.player.qi = 30;
      setHand(c, ['palm', { id: def.id, up }, 'breath']);
      let idx = c.hand.findIndex((x) => x.id === def.id);
      let chk = canPlay(c, c.hand[idx]);
      if (!chk.ok && chk.why === 'condition') {
        // satisfy simple preconditions: a prior play this turn, spirits present
        assert.ok(playCard(c, 0, c.enemies[0].uid).ok);
        makeApi(c).summon('wisp', 1);
        idx = c.hand.findIndex((x) => x.id === def.id);
        chk = canPlay(c, c.hand[idx]);
      }
      assert.ok(chk.ok, `${def.id}${up ? '+' + up : ''} not playable: ${chk.why}`);
      const r = playCard(c, idx, c.enemies.find((e) => e.alive).uid);
      assert.ok(r.ok, `${def.id} play failed: ${r.why}`);
      resolveAll(c);
      // follow through two more rounds so Delays / Echoes / powers resolve
      for (let t = 0; t < 2 && c.phase === 'player'; t++) {
        endTurn(c);
        resolveAll(c);
      }
      assert.ok(['player', 'won', 'lost'].includes(c.phase));
      JSON.stringify(c);
    }
  });
}

function enemyRealm(id) {
  for (const [i, enc] of ENCOUNTERS.entries()) {
    for (const kind of ['battle', 'elite', 'hard']) for (const grp of enc[kind] || []) if (grp.includes(id)) return i + 1;
  }
  const R = REALMS.find((r) => r.tribulation === id || (r.tribulations || []).includes(id));
  return R ? R.n : 1;
}

for (const id of Object.keys(ENEMIES)) {
  test(`enemy ${id} acts for several rounds without throwing`, () => {
    for (const realm of [enemyRealm(id), 5, 9]) {
      const c = mkCombat({ realm, hp: 1e6, maxHp: 1e6, enemies: [id], seed: `enemy-${id}-${realm}`, deck: FILLER });
      for (let i = 0; i < 8 && c.phase === 'player'; i++) {
        resolveAll(c);
        const r = endTurn(c);
        assert.ok(r.ok);
      }
      assert.ok(['player', 'won', 'lost'].includes(c.phase));
      for (const e of c.enemies) assert.ok(Number.isFinite(e.hp), `${e.id} hp not finite`);
      assert.ok(Number.isFinite(c.player.hp));
    }
  });
}

const DECKS = {
  sword: ['sw_flicker', 'sw_drawn', 'sw_swallow', 'sw_wind', 'sw_release', 'sw_gather', 'palm', 'breath', 'palm', 'breath'],
  blood: ['bl_palm', 'bl_veins', 'bl_drink', 'bl_price', 'bl_shield', 'bl_hemorrhage', 'palm', 'breath', 'palm', 'breath'],
  time: ['ti_moment', 'ti_delayed', 'ti_hourglass', 'ti_glimpse', 'ti_rewind', 'ti_second', 'palm', 'breath', 'palm', 'breath'],
  soul: ['so_wisp', 'so_sentinel', 'so_rend', 'so_command', 'so_shatter', 'so_moth', 'palm', 'breath', 'palm', 'breath'],
};

function runHooked(label, o) {
  for (const [path, deck] of Object.entries(DECKS)) {
    for (const realm of [1, 9]) {
      const c = mkCombat({
        realm, hp: 400, maxHp: 400, enemies: ['bandit', 'mud_wolf'], hpMul: realm === 9 ? 1 : 6, seed: `${label}-${path}-${realm}`,
        deck, flags: { stones: 100 }, gaze: 50, ...o,
      });
      let steps = 0;
      while (c.phase !== 'won' && c.phase !== 'lost' && c.turn <= 5 && steps++ < 500) botCombatStep(c);
      assert.ok(steps < 500, `${label} combat stuck`);
      assert.ok(Number.isFinite(c.player.hp));
      JSON.stringify(c);
    }
  }
}

for (const id of Object.keys(RELICS)) test(`relic ${id} hooks run in combat`, () => runHooked(`relic-${id}`, { relics: [id] }));
for (const id of Object.keys(LAWS)) test(`law ${id} hooks run in combat`, () => runHooked(`law-${id}`, { law: id }));
for (const id of Object.keys(DOMAINS)) test(`domain ${id} hooks run in combat`, () => runHooked(`domain-${id}`, { domain: id }));
for (const id of Object.keys(CONSTITUTIONS)) test(`constitution ${id} hooks run in combat`, () => runHooked(`const-${id}`, { constitution: id }));
for (const p of Object.keys(PATHS).filter((p) => PATHS[p].blossom)) {
  test(`dao seed ${p} blossoms without throwing`, () => {
    const c = mkCombat({ realm: 6, enemies: ['bandit'], hpMul: 30, daoSeed: p, flags: { insightNeeded: 1 } });
    makeApi(c).blossom();
    assert.ok(c.blossomed);
    endTurn(c);
  });
}

test('every spirit can act', () => {
  for (const id of Object.keys(SPIRITS)) {
    const c = mkCombat({ enemies: ['bandit'], hpMul: 30 });
    makeApi(c).summon(id, 2);
    makeApi(c).actSpirits(1);
  }
});

test('every status can be applied to player and enemy and survive a round', () => {
  for (const key of Object.keys(STATUSES)) {
    const c = mkCombat({ enemies: ['bandit'], hpMul: 30, seed: `st-${key}` });
    const a = makeApi(c);
    a.apply(c.player, key, 1);
    a.apply(c.enemies[0], key, 1);
    endTurn(c);
    endTurn(c);
  }
});
