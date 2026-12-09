// Heuristic autoplayer used by the balance simulator and tests. Deterministic given the run seed.
import { CARDS, ENEMIES, PILLS } from '../src/data/index.js';
import {
  playCard, endTurn, canPlay, cardCost, intentOf, resolveChoice, useAbility, cardVals, previewAttack, usePill,
} from '../src/core/combat.js';
import * as R from '../src/core/run.js';

function incoming(c) {
  let t = 0;
  for (const e of c.enemies) if (e.alive) { const it = intentOf(c, e); if (it.dmg) t += it.dmg * (it.hits || 1); }
  return t;
}

function scoreCard(c, inst) {
  const d = CARDS[inst.id];
  const v = cardVals(inst);
  const inc = incoming(c);
  const needGuard = inc > c.player.guard;
  let s = 1;
  if (d.type === 'power') s += 6;
  if (d.type === 'attack') s += 3 + (v.dmg || 0) / 4;
  if ((d.tags || []).includes('guard')) s += needGuard ? 5 + (v.blk || 0) / 3 : -1;
  if (d.type === 'skill' && !(d.tags || []).includes('guard')) s += 2.5;
  if ((d.tags || []).includes('offering') && c.player.hp < c.player.maxHp * 0.35) s -= 6;
  if (d.id === 'sw_release' || d.id === 'bl_hemorrhage' || d.id === 'fo_spend') s += (c.player.st.intent || 0) / 2 - 1;
  if (d.path === 'body') s += bodyScore(c, d, v, inc);
  const cost = cardCost(c, inst);
  if (typeof cost === 'number') s += (2 - cost) * 0.3;
  return s;
}

// Body path: brace before blows land, cash Guard into Bulwark strikes, spend Tempering once it has piled up.
function bodyScore(c, d, v, inc) {
  const p = c.player;
  const tags = d.tags || [];
  const temper = p.st.tempering || 0;
  let s = 0;
  if (tags.includes('counter') && d.type !== 'power') s += inc > 0 ? 2 : -1.5;
  if (tags.includes('bulwark')) {
    const fromGuard = (p.guard * (v.pct || 0)) / 100 / c.potency;
    s += fromGuard / 4 - (d.id === 'bo_mountain_falls' && inc > p.guard / 2 ? 3 : 0);
    if (!v.dmg && fromGuard < 6) s -= 4; // nothing to hit with yet: guard first
  }
  if (d.id === 'bo_furnace_gate') s += (temper * v.per) / 4 - 4;
  if (d.id === 'bo_ten_thousand') s += Math.min(v.cap, temper) * v.dmg / 4 - 3;
  if (d.id === 'bo_shed_skin') s += temper >= 6 ? temper / 3 : -4;
  if (d.id === 'bo_anvil_strike' || d.id === 'bo_stone_fist') s += Math.min(v.cap, temper) * v.per / 4;
  if (d.id === 'bo_unmoving' && p.guard < 8 * c.potency) s -= 2;
  return s;
}

export function botCombatStep(c) {
  if (c.pending) { resolveChoice(c, c.pending.options.length ? [0] : []); return true; }
  if (c.phase !== 'player') return false;
  // abilities
  if (c.abilities.sever && c.turn >= 2) {
    const tgt = c.enemies.filter((e) => e.alive).sort((a, b) => b.maxHp - a.maxHp)[0];
    if (tgt) { useAbility(c, 'sever', tgt.uid); return true; }
  }
  // pills: heal when low; open hard fights with an offensive pill
  for (let i = 0; i < c.pills.length; i++) {
    const P = PILLS[c.pills[i]];
    if (!P || P.passive || P.mapOnly) continue;
    const low = c.player.hp < c.player.maxHp * 0.35;
    const heals = c.pills[i] === 'blood_knit';
    if ((heals && low) || (!heals && c.turn === 1 && c.kind !== 'battle' && c.pills[i] !== 'veil')) {
      const tgt = c.enemies.filter((e) => e.alive).sort((a, b) => b.hp - a.hp)[0];
      if (usePill(c, i, tgt && tgt.uid).ok) return true;
    }
  }
  const playable = c.hand.map((inst, i) => ({ inst, i })).filter(({ inst }) => canPlay(c, inst).ok);
  if (!playable.length) {
    if (c.abilities.smelt && c.hand.length && c.player.qi === 0) {
      useAbility(c, 'smelt');
      if (c.pending) { resolveChoice(c, [0]); return true; }
    }
    endTurn(c);
    return true;
  }
  playable.sort((a, b) => scoreCard(c, b.inst) - scoreCard(c, a.inst));
  const pick = playable[0];
  // target: lowest hp alive
  const tgt = c.enemies.filter((e) => e.alive).sort((a, b) => a.hp - b.hp)[0];
  const r = playCard(c, pick.i, tgt && tgt.uid);
  if (!r.ok) endTurn(c);
  return true;
}

export function botPlayCombat(c, maxSteps = 4000) {
  let n = 0;
  while (c.phase !== 'won' && c.phase !== 'lost' && n++ < maxSteps) botCombatStep(c);
  c.log = [];
  if (n >= maxSteps) throw new Error('combat did not terminate');
}

function cardValue(run, id) {
  const d = CARDS[id];
  let v = { common: 1, uncommon: 2, rare: 3.2 }[d.rarity] || 1;
  const mp = R.mainPath(run);
  if (d.path === mp) v += 1.5;
  if (d.type === 'power') v += 0.5;
  if ((d.realm || 1) > run.realm) v -= 5;
  return v;
}

/** advance a run by one decision. returns false when the life has ended */
export function botRunStep(run, meta) {
  switch (run.screen) {
    case 'remember': R.rememberTechnique(run, run.rememberOptions && run.rememberOptions[0]); return true;
    case 'map': {
      const av = R.availableNodes(run);
      const r = R.rng(run, 'misc');
      const trib = av.find((a) => a.li === 'trib');
      const opps = av.filter((a) => a.li !== 'trib').map((a) => ({ a, n: run.map.opps.find((o) => o.i === a.i) }));
      const ready = R.tribReadiness(run);
      const hpPct = run.hp / run.maxHp;
      let pick = null;
      if (trib && (!opps.length || ready === 'steady' || (ready === 'ready' && (hpPct > 0.7 || R.seasonsLeft(run) <= 1)))) pick = trib;
      else if (opps.length) {
        const hurt = hpPct < 0.5;
        const pref = opps.find((x) => (hurt ? x.n.type === 'rest' : x.n.type === 'elite' && hpPct > 0.75));
        const nonMarket = opps.filter((x) => x.n.type !== 'market' || run.stones >= 120);
        pick = pref ? pref.a : r.pick(nonMarket.length ? nonMarket : opps).a;
      } else pick = trib;
      R.chooseNode(run, pick.li, pick.i);
      return true;
    }
    case 'combat': botPlayCombat(run.combat); R.finishCombat(run); return true;
    case 'reward': {
      const rw = run.reward;
      if (rw.relic && !rw.relicTaken) R.takeRewardRelic(run);
      if (rw.bossRelics && !rw.bossTaken) R.takeBossRelic(run, rw.bossRelics[0]);
      if (rw.pill && !rw.pillTaken) R.takeRewardPill(run);
      if (!rw.cardTaken && rw.cards.length) {
        const best = rw.cards.slice().sort((a, b) => cardValue(run, b) - cardValue(run, a))[0];
        if (cardValue(run, best) >= 2 || run.deck.length < 18) R.takeRewardCard(run, best);
      }
      R.leaveReward(run);
      return true;
    }
    case 'event': {
      if (run.event.done) { R.leaveEvent(run); return true; }
      const ch = R.eventChoices(run).filter((x) => x.ok);
      R.chooseEvent(run, R.rng(run, 'misc').pick(ch).i);
      return true;
    }
    case 'prompt': {
      const pr = run.prompt;
      const cands = R.promptCandidates(run, pr.kind);
      let pick = cands[0];
      if (pr.kind === 'remove' || pr.kind === 'transform') pick = cands.find((c) => CARDS[c.id].path === 'curse') || cands.find((c) => c.id === 'palm' || c.id === 'breath') || cands[0];
      if (pr.kind === 'refine') pick = cands.sort((a, b) => (CARDS[b.id].rarity === 'rare') - (CARDS[a.id].rarity === 'rare'))[0];
      R.resolvePrompt(run, pick ? pick.uid : null, 'b');
      return true;
    }
    case 'market': {
      const m = run.market;
      if (!m.removed && run.stones >= m.removePrice) { R.buy(run, 'remove'); return true; }
      for (let i = 0; i < m.relics.length; i++) if (!m.relics[i].sold && run.stones >= m.relics[i].price) { R.buy(run, 'relic', i); return true; }
      for (let i = 0; i < m.cards.length; i++) if (!m.cards[i].sold && run.stones >= m.cards[i].price && cardValue(run, m.cards[i].id) >= 3) { R.buy(run, 'card', i); return true; }
      for (let i = 0; i < (m.pills || []).length; i++) if (!m.pills[i].sold && R.pillRoom(run) && run.stones >= m.pills[i].price + 60) { R.buy(run, 'pill', i); return true; }
      R.leaveMarket(run);
      return true;
    }
    case 'rest': {
      if (run.rest.done) { R.leaveRest(run); return true; }
      // each action may be refused (already taken at this site, or Recuperate sealed by a treasure); fall through
      if (run.hp < run.maxHp * 0.6 && R.restAction(run, 'heal')) return true;
      if (R.promptCandidates(run, 'refine').length && R.restAction(run, 'refine')) return true;
      if (R.restAction(run, 'contemplate')) return true;
      R.leaveRest(run);
      return true;
    }
    case 'breakthrough': {
      const bt = run.breakthrough;
      R.completeBreakthrough(run, bt.choice ? bt.choice.options[0] : null);
      return true;
    }
    case 'summit': R.summitChoice(run, R.trueEndingReady(run) ? 'tear' : 'ascend'); return true;
    case 'end': return false;
    default: throw new Error('bot: unknown screen ' + run.screen);
  }
}

export function botPlayRun(run, meta, maxSteps = 5000) {
  let n = 0;
  while (botRunStep(run, meta)) { if (++n > maxSteps) throw new Error('run did not terminate'); JSON.parse(JSON.stringify(run)); }
  return run;
}
void ENEMIES; void previewAttack;
