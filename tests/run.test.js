import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/core/run.js';
import { EVENTS, CARDS, ORIGINS, REALMS, LAWS, DOMAINS, RELICS } from '../src/data/index.js';
import { botPlayRun, botPlayCombat, botRunStep } from '../tools/bot.js';
import { fullMeta, clone } from './helpers.js';

const fresh = (seed = 'RUN1', o = {}) => {
  const run = R.newRun(fullMeta(), { seed, ...o });
  run.unlockedPaths = ['sword', 'blood', 'time', 'soul', 'fortune'];
  return run;
};

// ------------------------------------------------------------ creation
test('newRun creates a valid starting state for every origin', () => {
  for (const origin of Object.keys(ORIGINS)) {
    const run = fresh('ORIG-' + origin, { origin });
    const O = ORIGINS[origin];
    assert.equal(run.realm, 1);
    assert.equal(run.screen, 'map');
    assert.equal(run.hp, run.maxHp);
    assert.equal(run.maxHp, O.hp);
    assert.equal(run.stones, O.stones);
    assert.deepEqual(run.deck.map((c) => c.id), O.deck);
    assert.equal(new Set(run.deck.map((c) => c.uid)).size, run.deck.length);
    if (O.relic) assert.deepEqual(run.relics, [O.relic]);
    for (const s of ['map', 'combat', 'loot', 'event', 'misc']) assert.equal(run.rng[s].length, 4);
    assert.ok(run.map && run.map.need === REALMS[0].layers && run.map.season === 0 && run.map.opps.length >= 2);
    assert.doesNotThrow(() => JSON.stringify(run));
  }
});

test('scrutiny 3 adds a Heart Demon; scrutiny 7 starts with Gaze', () => {
  assert.ok(fresh('S3', { scrutiny: 3 }).deck.some((c) => c.id === 'curse_demon'));
  assert.equal(fresh('S7', { scrutiny: 7 }).gaze, 15);
});

// ------------------------------------------------------------ determinism
test('same seed => identical map', () => {
  const a = fresh('SAME');
  const b = fresh('SAME');
  assert.deepEqual(a.map, b.map);
  assert.deepEqual(a.rng, b.rng);
  const at3 = (seed) => { const r = fresh(seed); r.realm = 3; R.genMap(r); return r.map; };
  assert.deepEqual(at3('SAME'), at3('SAME'));
  assert.notDeepEqual(at3('SAME'), at3('OTHER'));
});

test('same seed => identical full bot run', () => {
  for (const [seed, origin] of [['DET1', 'orphan'], ['DET2', 'cultist'], ['DET3', 'hourglass'], ['DET4', 'lantern']]) {
    const a = botPlayRun(fresh(seed, { origin }));
    const b = botPlayRun(fresh(seed, { origin }));
    assert.equal(a.screen, 'end');
    assert.equal(a.realm, b.realm);
    assert.deepEqual(a.end.outcome, b.end.outcome);
    assert.equal(a.deathBy, b.deathBy);
    assert.deepEqual(a.deck, b.deck);
    assert.deepEqual(a.relics, b.relics);
    assert.deepEqual(a.stats, b.stats);
    assert.deepEqual(a.confFound, b.confFound);
    assert.equal(a.gaze, b.gaze);
    assert.equal(a.stones, b.stones);
  }
});

test('a run saved and reloaded mid-life plays out identically', () => {
  for (const k of [3, 25, 60]) {
    const a = fresh('SAVE' + k);
    for (let i = 0; i < k && botRunStep(a); i++);
    const b = clone(a);
    botPlayRun(a);
    botPlayRun(b);
    assert.equal(a.realm, b.realm);
    assert.equal(a.end.outcome, b.end.outcome);
    assert.deepEqual(a.deck, b.deck);
    assert.deepEqual(a.stats, b.stats);
  }
});

// ------------------------------------------------------------ journey (lifespan & opportunities)
const OPP_TYPES = ['battle', 'event', 'elite', 'market', 'rest', 'secret', 'enforcer', 'ambush'];
function winCombat(run) {
  botPlayCombat(run.combat);
  run.combat.player.hp = Math.max(1, run.combat.player.hp);
  run.combat.phase = 'won';
  R.finishCombat(run);
}

test('every realm draws valid opportunities and a sane lifespan', () => {
  for (let s = 0; s < 15; s++) {
    const run = fresh('MAP' + s);
    for (let realm = 1; realm <= 9; realm++) {
      run.realm = realm;
      run.gaze = realm * 10;
      run.infamy = s % 4;
      run.renown = (s + 1) % 4;
      R.genMap(run);
      const m = run.map;
      assert.equal(m.need, REALMS[realm - 1].layers);
      assert.ok(m.seasons > m.need, 'lifespan allows more than the minimum');
      if (realm === 1) assert.ok(m.opps.every((n) => n.type === 'battle'));
      for (const o of m.opps) assert.ok(OPP_TYPES.includes(o.type), o.type);
      assert.ok(m.opps.length >= 1);
      assert.equal(new Set(m.opps.map((o) => o.i)).size, m.opps.length);
      if (realm >= 3 && run.infamy >= 3) assert.ok(Object.values(m.forced).some((f) => f.type === 'ambush'));
      if (run.gaze >= 30) assert.ok(Object.values(m.forced).some((f) => f.type === 'enforcer'));
      for (const k of Object.keys(m.forced)) assert.ok(+k >= 1 && +k < m.need);
    }
  }
});

test('journey: opportunities cost seasons and give insight; the tribulation opens when ready', () => {
  const run = fresh('NAV');
  const m = run.map;
  const first = R.availableNodes(run);
  assert.ok(first.every((a) => a.li === 'opp'), 'no tribulation at the start');
  assert.equal(R.chooseNode(run, 'trib', 0), false);
  assert.equal(R.chooseNode(run, 'opp', 99), false);
  const age0 = run.age;
  assert.ok(R.chooseNode(run, 'opp', first[0].i));
  assert.equal(run.screen, 'combat');
  assert.equal(m.season, 1);
  assert.equal(m.insight, 1);
  assert.ok(run.age > age0);
  winCombat(run);
  R.leaveReward(run);
  assert.equal(run.screen, 'map');
  assert.ok(m.opps.length >= 3);
  // rushed at need-1, ready at need, steady at need+2
  m.insight = m.need - 1; assert.equal(R.tribReadiness(run), 'rushed');
  m.insight = m.need; assert.equal(R.tribReadiness(run), 'ready');
  m.insight = m.need + 2; assert.equal(R.tribReadiness(run), 'steady');
  m.insight = m.need;
  assert.ok(R.availableNodes(run).some((a) => a.li === 'trib'));
  // lifespan spent: only the tribulation remains
  m.season = m.seasons; m.insight = 0;
  assert.equal(R.tribReadiness(run), 'withered');
  assert.deepEqual(R.availableNodes(run), [{ li: 'trib', i: 0 }]);
  assert.ok(R.chooseNode(run, 'trib', 0));
  assert.equal(run.combatMeta.kind, 'boss');
  assert.equal(run.combatMeta.prep, 'withered');
  assert.equal(run.combat.enemies[0].id, R.tribulationOf(run));
  assert.ok(REALMS[0].tribulations.includes(run.combat.enemies[0].id));
});

test('rushed tribulations are tougher; steady ones heal you first', () => {
  const hpOf = (prep) => {
    const run = fresh('PREP');
    const m = run.map;
    m.insight = prep === 'rushed' ? m.need - 1 : prep === 'ready' ? m.need : m.need + 2;
    run.hp = 20;
    R.chooseNode(run, 'trib', 0);
    return [run.combat.enemies[0].maxHp, run.hp];
  };
  const [rushed] = hpOf('rushed'), [ready, hpReady] = hpOf('ready'), [steady, hpSteady] = hpOf('steady');
  assert.ok(rushed > ready);
  assert.equal(steady, ready);
  assert.ok(hpSteady > hpReady);
});

test('the market costs no time and can be visited once per season', () => {
  const run = fresh('MKT');
  const m = run.map;
  m.opps = [{ type: 'market', i: 0 }, { type: 'battle', i: 1 }, { type: 'event', i: 2 }];
  assert.ok(R.chooseNode(run, 'opp', 0));
  assert.equal(run.screen, 'market');
  assert.equal(m.season, 0);
  R.leaveMarket(run);
  assert.ok(!R.availableNodes(run).some((a) => a.li === 'opp' && a.i === 0));
  assert.ok(R.availableNodes(run).some((a) => a.i === 1));
});

test('forced confrontations (Heaven\'s enforcers) block the season until faced', () => {
  const run = fresh('ENF');
  run.gaze = 40; R.genMap(run);
  const m = run.map;
  const s = +Object.keys(m.forced)[0];
  m.season = s; m.insight = m.need; m.opps = []; 
  // re-draw as if arriving at that season

  m.season = s - 1;
  m.opps = [{ type: 'battle', i: 0 }];
  R.chooseNode(run, 'opp', 0);
  assert.equal(m.opps.length, 1);
  assert.equal(m.opps[0].type, 'enforcer');
  winCombat(run); R.leaveReward(run);
  assert.ok(!R.availableNodes(run).some((a) => a.li === 'trib'), 'cannot dodge the enforcer by breaking through');
  R.chooseNode(run, 'opp', 0);
  assert.equal(run.combatMeta.enforcer, true);
  assert.ok(m.forced[s].done);
});

test('breakthrough raises realm, max HP, gaze; builds the next map', () => {
  const run = fresh('BT');
  run.deck[0].up = 'a'; // perfect for realm 1
  const maxHp0 = run.maxHp;
  R.beginBreakthrough(run);
  assert.equal(run.screen, 'breakthrough');
  assert.equal(run.breakthrough.perfect, true);
  assert.ok(R.completeBreakthrough(run, null));
  assert.equal(run.realm, 2);
  assert.equal(run.maxHp, maxHp0 + REALMS[1].maxHpGain);
  assert.equal(run.gaze, 8);
  assert.equal(run.stats.tribs, 1);
  assert.equal(run.stats.perfect, 1);
  assert.equal(run.map.need, REALMS[1].layers);
  assert.equal(run.screen, 'reward');
  R.leaveReward(run);
  assert.equal(run.screen, 'map');
  assert.equal(run.map.season, 0);
});

test('breakthrough realm choices: Dao Seed, Law, Domain', () => {
  const run = fresh('BTC');
  R.addCardToDeck(run, 'bl_palm');
  run.realm = 5;
  R.beginBreakthrough(run);
  const seed = run.breakthrough.choice;
  assert.equal(seed.kind, 'seed');
  assert.ok(seed.options.length > 0);
  assert.equal(R.completeBreakthrough(run, null), false, 'choice required');
  assert.equal(R.completeBreakthrough(run, 'nonsense'), false);
  assert.ok(R.completeBreakthrough(run, seed.options[0]));
  assert.equal(run.daoSeed, seed.options[0]);
  assert.equal(run.realm, 6);

  R.beginBreakthrough(run);
  const law = run.breakthrough.choice;
  assert.equal(law.kind, 'law');
  assert.equal(law.options.length, 3);
  for (const id of law.options) assert.ok(LAWS[id]);
  R.completeBreakthrough(run, law.options[1]);
  assert.equal(run.law, law.options[1]);
  assert.equal(run.realm, 7);

  R.beginBreakthrough(run);
  const dom = run.breakthrough.choice;
  assert.equal(dom.kind, 'domain');
  for (const id of dom.options) assert.ok(DOMAINS[id]);
  R.completeBreakthrough(run, dom.options[2]);
  assert.equal(run.domain, dom.options[2]);
  assert.equal(run.realm, 8);

  R.beginBreakthrough(run);
  R.completeBreakthrough(run, null);
  assert.equal(run.realm, 9);

  // the next combat carries them
  R.startCombat(run, ['bandit'], 'battle');
  assert.equal(run.combat.law, run.law);
  assert.equal(run.combat.domain, run.domain);
  assert.equal(run.combat.daoSeed, run.daoSeed);
  assert.ok(run.combat.abilities.sever);
});

test('realm 9 tribulation leads to the summit; ascending ends the life as Sovereign', () => {
  const run = fresh('SUM');
  run.realm = 9;
  R.beginBreakthrough(run);
  assert.equal(run.screen, 'summit');
  assert.equal(R.summitChoice(run, 'tear'), false, 'true ending not ready');
  assert.ok(R.summitChoice(run, 'ascend'));
  assert.equal(run.screen, 'end');
  assert.equal(run.end.outcome, 'sovereign');
});

// ------------------------------------------------------------ events
function prepRun(seed, ev, realm) {
  const run = fresh(seed);
  run.realm = realm;
  run.stones = 5000;
  run.renown = 4; run.infamy = 4; run.gaze = 50;
  run.livesBefore = 3;
  run.pastLife = { life: 3, realm: 4, origin: 'orphan', deck: [{ id: 'sw_swallow', up: null }, { id: 'palm', up: null }, { id: 'bl_drink', up: 'a' }], path: 'sword', deathBy: 'Ridge Bandit', outcome: 'death' };
  if (ev.requires) run.recall[ev.requires] = true;
  for (const id of ['sw_swallow', 'bl_drink', 'ti_glimpse', 'so_wisp', 'curse_doubt']) R.addCardToDeck(run, id);
  return run;
}

/** after a choice: settle any follow-up screen (prompt, fight, reward) so the flow is exercised end-to-end */
function settle(run) {
  for (let i = 0; i < 20; i++) {
    if (run.screen === 'prompt') {
      const c = R.promptCandidates(run, run.prompt.kind)[0];
      R.resolvePrompt(run, c ? c.uid : null, 'a');
    } else if (run.screen === 'combat') {
      run.combat.player.hp = 99999; run.combat.player.maxHp = 99999;
      botPlayCombat(run.combat);
      R.finishCombat(run);
    } else if (run.screen === 'reward') {
      const rw = run.reward;
      if (rw.cards.length) R.takeRewardCard(run, rw.cards[0]);
      if (rw.relic) R.takeRewardRelic(run);
      R.leaveReward(run);
    } else if (run.screen === 'event' && run.event && run.event.done) R.leaveEvent(run);
    else return;
  }
}

function explore(ev, path, depth, realm) {
  const run = prepRun(`EV-${ev.id}-${realm}-${path.join('.')}`, ev, realm);
  R.startEvent(run, ev.id);
  for (const i of path) {
    assert.ok(R.chooseEvent(run, i), `${ev.id} choice ${path} rejected`);
  }
  if (run.screen !== 'event' || !run.event || run.event.done) { settle(run); JSON.stringify(run); return 1; }
  assert.equal(typeof R.eventText(run), 'string');
  const choices = R.eventChoices(run);
  assert.ok(choices.length > 0);
  let n = 0;
  for (const ch of choices) {
    assert.equal(typeof ch.text, 'string', `${ev.id} choice text`);
    if (!ch.ok || depth > 6) continue;
    n += explore(ev, [...path, ch.i], depth + 1, realm);
  }
  return n;
}

for (const ev of EVENTS) {
  test(`event ${ev.id}: every available choice resolves`, () => {
    const [lo, hi] = ev.realms || [1, 9];
    for (const realm of [...new Set([Math.max(1, lo), Math.min(9, hi)])]) {
      if (ev.cond && !ev.cond(prepRun('COND', ev, realm))) continue;
      const n = explore(ev, [], 0, realm);
      assert.ok(n > 0, `${ev.id} had no available choice at realm ${realm}`);
    }
  });
}

test('events: pickEvent never offers forced events and respects realm bounds', () => {
  for (let realm = 1; realm <= 9; realm++) {
    const run = fresh('PICK' + realm);
    run.realm = realm;
    for (let k = 0; k < 30; k++) {
      const id = R.pickEvent(run, k % 5 === 0);
      const ev = EVENTS.find((e) => e.id === id);
      assert.ok(ev);
      assert.ok(!ev.forced);
      if (id !== 'ev_quiet_road') {
        const [a, b] = ev.realms || [1, 9];
        assert.ok(realm >= a && realm <= b, `${id} out of realm ${realm}`);
      }
    }
  }
});

test('scheduled (forced) future events fire before the next node', () => {
  const run = fresh('FUT');
  const forcedEv = EVENTS.find((e) => e.forced);
  assert.ok(forcedEv);
  run.future.push({ realm: 1, event: forcedEv.id, done: false });
  const av = R.availableNodes(run)[0];
  R.chooseNode(run, av.li, av.i);
  assert.equal(run.screen, 'event');
  assert.equal(run.event.id, forcedEv.id);
  // after the event, the chosen node is entered
  const ch = R.eventChoices(run).find((x) => x.ok);
  R.chooseEvent(run, ch.i);
  settle(run);
  assert.ok(['combat', 'map', 'reward', 'end'].includes(run.screen) || run.future[0].thenDone);
});

test('card instances in a deck all reference real cards after a long bot run', () => {
  const run = botPlayRun(fresh('LONG', { origin: 'gambler' }));
  for (const c of run.deck) assert.ok(CARDS[c.id], c.id);
});

test('save/load (JSON round-trip) before every decision does not change a bot life', () => {
  const strip = (r) => { const x = clone(r); delete x.created; if (x.end) delete x.end.at; return x; };
  for (const [seed, origin] of [['RT1', 'orphan'], ['RT2', 'cultist'], ['RT3', 'hourglass'], ['RT4', 'lantern'], ['RT5', 'gambler'], ['RT6', 'heir']]) {
    const a = fresh(seed, { origin });
    let b = clone(a);
    for (let n = 0; n < 5000; n++) {
      const ca = botRunStep(a);
      b = clone(b);
      const cb = botRunStep(b);
      assert.equal(ca, cb);
      assert.deepEqual(strip(b), strip(a), `${seed} diverged at decision ${n}`);
      if (!ca) break;
    }
    assert.equal(a.screen, 'end');
  }
});
