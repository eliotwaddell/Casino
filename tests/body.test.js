// Body path 体: Tempering, Struck, Retort/Bristle, Iron Bones, Bulwark attacks, its origin, unlock and Confluences.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD_LIST, CARDS, CONFLUENCES, PATHS, ORIGINS, RELICS, validateContent } from '../src/data/index.js';
import { RECOLLECTIONS } from '../src/data/recollections.js';
import { playCard, endTurn, makeApi } from '../src/core/combat.js';
import { newMeta, concludeLife, canBuyRecollection, buyRecollection, availableOrigins } from '../src/core/meta.js';
import * as R from '../src/core/run.js';
import { botPlayCombat } from '../tools/bot.js';
import { GLOSSARY } from '../src/ui/glossary.js';
import { PATH_ART, RELIC_ART } from '../src/ui/art-map.js';
import { ICONS } from '../src/ui/icons.js';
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
/** a combat against one Ridge Bandit (opens with an 8-damage Machete) that cannot die by accident */
const bandit = (o = {}) => mkCombat({ hpMul: 30, enemies: ['bandit'], ...o });
const found = (c, id) => c.confFound.includes(id);

// ------------------------------------------------------------ shape and wiring
test('the Body path has about thirty cards with a healthy rarity spread and valid content', () => {
  const cards = CARD_LIST.filter((c) => c.path === 'body');
  assert.ok(cards.length >= 29 && cards.length <= 32, `body has ${cards.length} cards`);
  const n = (r) => cards.filter((c) => c.rarity === r).length;
  assert.equal(n('starter'), 2);
  assert.ok(n('common') >= 11 && n('uncommon') >= 10 && n('rare') >= 5, `${n('common')}/${n('uncommon')}/${n('rare')}`);
  assert.ok(cards.some((c) => c.upgrades && c.upgrades.b), 'some card has a branching upgrade');
  for (const c of cards) assert.ok(c.upgrades && c.upgrades.a, `${c.id} has an upgrade`);
  assert.deepEqual(validateContent(), []);
  assert.ok(PATHS.body && PATHS.body.zh === '体' && PATHS.body.color && typeof PATHS.body.blossom === 'function');
  for (const k of ['Tempering', 'Struck', 'Retort', 'Bristle', 'Iron Bones']) assert.ok(GLOSSARY[k], k);
  assert.ok(ICONS[PATH_ART.body], 'path art is vendored');
  assert.ok(ICONS[RELIC_ART.quarry_scar], 'relic art is vendored');
});

test('Body Dao Seed blossoms into Tempering, Iron Bones, Retort and Guard', () => {
  const c = mkCombat({ realm: 6, daoSeed: 'body' });
  makeApi(c).blossom();
  assert.ok(c.player.st.tempering >= 6 && c.player.st.ironBones > 0 && c.player.st.retort > 0 && c.player.guard > 0);
});

// ------------------------------------------------------------ Struck, Tempering, Retort
test('being Struck is counted whether the hit is blocked or not, and read the next turn', () => {
  const c = bandit();
  c.player.guard = 100; // the Machete is fully blocked
  endTurn(c);
  assert.equal(c.counters.struck, 1);
  assert.equal(c.counters.struckLast, 1);
  setHand(c, ['bo_marrow_breath']);
  play(c, 'bo_marrow_breath');
  assert.equal(c.player.st.tempering, 2); // 1 + 1 per Struck
});

test('Hammer the Flesh and the Quarry-Scarred Hide turn hits into Tempering', () => {
  const c = bandit({ relics: ['quarry_scar'] });
  setHand(c, ['bo_hammer_flesh']);
  play(c, 'bo_hammer_flesh');
  endTurn(c);
  assert.equal(c.player.st.tempering, 2); // 1 from the power, 1 from the relic
});

test('Retort answers each attack that lands, then fades at the start of your turn', () => {
  const c = bandit();
  setHand(c, ['bo_brace']);
  play(c, 'bo_brace');
  assert.equal(c.player.st.retort, 3);
  const hp = foe(c).hp;
  endTurn(c);
  assert.equal(hp - foe(c).hp, 3);
  assert.ok(!c.player.st.retort, 'Retort is gone on your next turn');
});

test('Thorned Hide grants permanent Bristle scaled by cultivation', () => {
  const c = bandit({ realm: 3 });
  setHand(c, ['bo_thorn_hide']);
  play(c, 'bo_thorn_hide');
  assert.equal(c.player.st.bristle, Math.round(3 * c.potency));
  const hp = foe(c).hp;
  endTurn(c);
  assert.equal(hp - foe(c).hp, c.player.st.bristle);
  assert.ok(c.player.st.bristle > 0, 'Bristle lasts');
});

test('Open the Furnace Gate spends all Tempering; Anvil Strike counts it and keeps it', () => {
  const c = bandit();
  c.player.st.tempering = 5;
  setHand(c, ['bo_anvil_strike', 'bo_furnace_gate']);
  assert.equal(total(play(c, 'bo_anvil_strike')), 6 + 2 * 5);
  assert.equal(c.player.st.tempering, 5);
  assert.equal(total(play(c, 'bo_furnace_gate')), 4 * 5);
  assert.ok(!c.player.st.tempering);
});

test('Ten Thousand Hammers strikes once per Tempering (capped) and halves it', () => {
  const c = bandit({ realm: 3 });
  c.player.st.tempering = 9;
  setHand(c, ['bo_ten_thousand']);
  const hits = play(c, 'bo_ten_thousand');
  assert.equal(hits.length, 9);
  assert.equal(c.player.st.tempering, 5);
});

// ------------------------------------------------------------ Iron Bones and Bulwark
test('Iron Bones keeps part of the Guard that would fade', () => {
  const c = mkCombat({ hpMul: 30, enemies: ['mud_wolf'] });
  foe(c).move = 'howl'; // no attack this round
  setHand(c, ['bo_iron_mountain', 'bo_iron_shirt']);
  play(c, 'bo_iron_mountain');
  play(c, 'bo_iron_shirt');
  assert.equal(c.player.guard, 14);
  endTurn(c);
  assert.equal(c.player.guard, 7, 'Realm 1 Guard would fade to 0; Iron Bones keeps 7');
});

test('Bulwark Slam hits for your Guard; The Mountain Topples spends it', () => {
  const c = bandit();
  c.player.guard = 20;
  setHand(c, ['bo_bulwark_slam', { id: 'bo_shoulder', up: 'b' }]);
  assert.equal(total(play(c, 'bo_bulwark_slam')), 20);
  assert.equal(total(play(c, 'bo_shoulder')), 4 + 24);
  assert.equal(c.player.guard, 0);
});

test('Unmoving Mountain doubles Guard up to its cap', () => {
  const c = bandit();
  c.player.guard = 50;
  setHand(c, ['bo_unmoving']);
  play(c, 'bo_unmoving');
  assert.equal(c.player.guard, 50 + 8 + 30);
});

test('Wrath of the Unbowed strikes every foe whenever you are Struck', () => {
  const c = mkCombat({ realm: 3, hpMul: 30, enemies: ['bandit', 'bandit'] });
  setHand(c, ['bo_unbowed']);
  play(c, 'bo_unbowed');
  const hp = c.enemies.map((e) => e.hp);
  endTurn(c);
  const per = Math.floor(3 * c.potency);
  // two bandits, each lands one hit: each foe takes the blast twice
  assert.deepEqual(c.enemies.map((e, i) => hp[i] - e.hp), [2 * per, 2 * per]);
});

// ------------------------------------------------------------ Confluences
test('Hammer Meets Anvil: two Body guards then a Body attack', () => {
  const c = bandit();
  c.player.qi = 10;
  setHand(c, ['bo_copper_skin', 'bo_copper_skin', 'bo_return_palm']);
  play(c, 'bo_copper_skin'); play(c, 'bo_copper_skin'); play(c, 'bo_return_palm');
  assert.ok(found(c, 'cf_hammer_anvil'));
  assert.equal(c.player.st.tempering, 2 + 3);
});

test('Body hybrids: Bell Beneath the Blade, Quenched in Blood, Mountain Gate', () => {
  let c = bandit();
  c.player.qi = 10;
  setHand(c, ['sw_flicker', 'bo_copper_skin', 'sw_flicker']);
  play(c, 'sw_flicker'); play(c, 'bo_copper_skin'); play(c, 'sw_flicker');
  assert.ok(found(c, 'cf_bell_blade'));
  assert.equal(c.player.st.retort, 3 * 2);

  c = bandit();
  c.player.qi = 10;
  setHand(c, ['bo_grinding_rite', 'bo_stone_fist']);
  play(c, 'bo_grinding_rite'); play(c, 'bo_stone_fist');
  assert.ok(found(c, 'cf_blood_temper'));
  assert.equal(c.player.st.tempering, 3 + 3);

  c = bandit();
  c.player.qi = 10;
  setHand(c, ['bo_guardian_pact', 'bo_guardian_pact']);
  play(c, 'bo_guardian_pact'); play(c, 'bo_guardian_pact');
  assert.ok(found(c, 'cf_mountain_gate'));
  assert.equal(c.player.st.ironBones, 4);
  const hybrids = CONFLUENCES.filter((cf) => cf.paths.includes('body') && cf.paths.length > 1);
  assert.ok(hybrids.length >= 2);
});

// ------------------------------------------------------------ origin, unlock and rewards
test('the Quarry Slave is locked on the first life and bought with Ink as a Recollection', () => {
  const meta = newMeta();
  assert.ok(!availableOrigins(meta).includes('quarry'));
  assert.ok(!meta.unlocked.paths.includes('body'));
  meta.ink = 999;
  assert.ok(!canBuyRecollection(meta, 'path_body'), 'not before the first death');
  const run = R.newRun(meta, { seed: 'BODY-META' });
  run.realm = 3; run.deathBy = 'Ridge Bandit';
  R.endLife(run, 'death');
  concludeLife(meta, run);
  assert.ok(canBuyRecollection(meta, 'path_body'));
  const ink = meta.ink;
  assert.ok(buyRecollection(meta, 'path_body'));
  assert.equal(meta.ink, ink - RECOLLECTIONS.path_body.cost);
  assert.ok(meta.unlocked.paths.includes('body'));
  assert.ok(availableOrigins(meta).includes('quarry'));
});

test('the Quarry Slave starts on the Body path with its own relic', () => {
  const O = ORIGINS.quarry;
  assert.equal(O.path, 'body');
  assert.ok(RELICS[O.relic] && RELICS[O.relic].rarity === 'starter' && RELICS[O.relic].path === 'body');
  const meta = newMeta();
  const run = R.newRun(meta, { seed: 'QUARRY', origin: 'quarry' });
  assert.ok(run.relics.includes('quarry_scar'));
  assert.ok(run.deck.some((c) => c.id === 'bo_stone_fist') && run.deck.some((c) => c.id === 'bo_brace'));
  assert.equal(R.mainPath(run), 'body');
});

test('card rewards draw Body techniques once the path is unlocked, and never before', () => {
  const meta = newMeta();
  const locked = R.newRun(meta, { seed: 'BR0', origin: 'quarry' });
  for (let i = 0; i < 30; i++) for (const id of R.rollCardChoices(locked)) assert.notEqual(CARDS[id].path, 'body');
  meta.unlocked.paths.push('body');
  const run = R.newRun(meta, { seed: 'BR1', origin: 'quarry' });
  let seen = 0;
  for (let i = 0; i < 30; i++) seen += R.rollCardChoices(run).filter((id) => CARDS[id].path === 'body').length;
  assert.ok(seen > 10, `saw ${seen} Body rewards`);
});

// ------------------------------------------------------------ the bot copes with every Body card
test('the bot plays Body decks to the end without errors', () => {
  const ids = CARD_LIST.filter((c) => c.path === 'body').map((c) => c.id);
  for (const up of [null, 'a', 'b']) {
    for (let k = 0; k < ids.length; k += 10) {
      const deck = ids.slice(k, k + 10).map((id) => ({ id, up: up && CARDS[id].upgrades && CARDS[id].upgrades[up] ? up : null })).concat(['palm', 'breath']);
      const c = mkCombat({ realm: 6, hp: 400, maxHp: 400, enemies: ['bandit', 'moths'], hpMul: 12, seed: `bot-body-${k}-${up}`, relics: ['quarry_scar'], deck });
      botPlayCombat(c);
      assert.ok(['won', 'lost'].includes(c.phase));
      JSON.stringify(c);
    }
  }
});
