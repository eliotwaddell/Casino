// Combat engine. All state is plain JSON (serializable). Content interacts through `api`.
import {
  CARDS, STATUSES, RELICS, ENEMIES, CONFLUENCES, LAWS, DOMAINS, SPIRITS, CONSTITUTIONS, REALMS, PATHS, DECREES,
} from '../data/index.js';
import { Rng } from './rng.js';
import { PILLS } from '../data/pills.js';

export const HAND_MAX = 10;
export const SPIRIT_MAX = 5;
/** The Ordinance permits no more than this many techniques in one turn (stops infinite loops). */
export const TURN_PLAY_CAP = 50;

// ---------- card helpers ----------
export function cardDef(inst) { return CARDS[inst.id]; }
export function cardVals(inst) {
  const d = CARDS[inst.id];
  const u = inst.up && d.upgrades ? d.upgrades[inst.up] : null;
  return { ...(d.vals || {}), ...(u && u.vals ? u.vals : {}) };
}
export function cardFlag(inst, key) {
  const d = CARDS[inst.id];
  const u = inst.up && d.upgrades ? d.upgrades[inst.up] : null;
  if (u && key in u) return u[key];
  return d[key];
}
export function cardBaseCost(inst) {
  const c = cardFlag(inst, 'cost');
  return c === undefined ? 1 : c;
}
export function cardName(inst) {
  const d = CARDS[inst.id];
  const u = inst.up && d.upgrades ? d.upgrades[inst.up] : null;
  if (u && u.name) return u.name;
  return d.name + (inst.up ? '+' : '');
}
export function cardTags(inst) {
  const d = CARDS[inst.id];
  const tags = [d.type, d.path || 'neutral', ...(d.tags || [])];
  if (cardFlag(inst, 'echo')) tags.push('echo');
  if (inst.echoCopy) tags.push('echocopy');
  return tags;
}

export function cardCost(c, inst) {
  if (inst.free) return 0;
  let cost = cardBaseCost(inst);
  if (cost === 'x' || cost < 0) return cost;
  cost += inst.costMod || 0;
  if (c) {
    for (const s of hookSources(c)) {
      const f = s.def.modCost;
      if (f) cost = f(makeApi(c), s, inst, cost);
    }
  }
  return Math.max(0, cost);
}

export function realmOf(c) { return REALMS[c.realm - 1]; }

// ---------- creation ----------
/**
 * @param {object} o { deck, hp, maxHp, realm, relics, law, domain, constitution, daoSeed, gaze, lives,
 *  scrutiny, enemies:[ids], kind, encId, rng(state array), hpMul, dmgMul, flags }
 */
export function createCombat(o) {
  const R = REALMS[o.realm - 1];
  const c = {
    v: 1,
    kind: o.kind || 'battle',
    encId: o.encId || null,
    turn: 0,
    phase: 'player',
    realm: o.realm,
    potency: R.potency,
    player: {
      isPlayer: true, uid: 'p', name: 'You',
      hp: o.hp, maxHp: o.maxHp, guard: 0, qi: 0, qiMax: R.qi + (o.qiBonus || 0),
      st: {}, spirits: [], drawN: R.draw + (o.drawBonus || 0),
    },
    enemies: [],
    draw: [], hand: [], discard: [], exhaust: [],
    turnPlays: [], edge: 0, carry: 0, nextQi: 0, nextDraw: 0,
    hpLostTurn: 0, hpLostCombat: 0,
    timeline: [], echoNext: [],
    relics: (o.relics || []).slice(),
    decrees: (o.decrees || []).slice(),
    relicMem: { ...(o.relicMem || {}) }, // per-life relic memory (counters that outlive one battle), copied back by the run
    law: o.law || null, domain: o.domain || null,
    constitution: o.constitution || null, daoSeed: o.daoSeed || null,
    insight: 0, blossomed: false,
    abilities: {},
    pills: (o.pills || []).slice(), pillsUsed: [],
    gaze: o.gaze || 0, gazeGain: 0, stonesGain: 0, lives: o.lives || 0, scrutiny: o.scrutiny || 0,
    confFound: [], confTurn: {}, confCombat: {},
    counters: {},
    pending: null,
    log: [],
    rng: o.rng,
    uidc: 1,
    stats: { dmg: 0, maxHit: 0, plays: 0, attacks: 0, turns: 0, confs: 0 },
    flags: { ...(o.flags || {}) },
    hpMul: o.hpMul || 1, dmgMul: o.dmgMul || 1,
  };
  if (c.realm >= 4) c.abilities.smelt = 1;
  if (c.realm >= 9) c.abilities.sever = 1;
  // deck
  for (const inst of o.deck) c.draw.push({ ...inst, cuid: c.uidc++ });
  const rng = new Rng(c.rng);
  rng.shuffle(c.draw);
  // innate to top (end of array = top)
  const innate = c.draw.filter((x) => cardFlag(x, 'innate'));
  c.draw = c.draw.filter((x) => !cardFlag(x, 'innate')).concat(innate);
  for (const id of o.enemies) addEnemy(c, id);
  const api = makeApi(c);
  if (c.realm >= 5) api.summon('lantern', 1, { silent: true });
  emit(c, 'onCombatStart');
  for (const e of c.enemies) {
    const d = ENEMIES[e.id];
    if (d.start) d.start(api, e);
  }
  for (const e of c.enemies) chooseMove(c, e);
  startPlayerTurn(c);
  return c;
}

export function addEnemy(c, id, opts = {}) {
  const d = ENEMIES[id];
  if (!d) throw new Error('Unknown enemy ' + id);
  const R = REALMS[c.realm - 1];
  const rng = new Rng(c.rng);
  const base = Array.isArray(d.hp) ? rng.range(d.hp[0], d.hp[1]) : d.hp;
  const hp = Math.max(1, Math.round(base * R.hpMul * c.hpMul * (opts.hpScale || 1)));
  const e = {
    uid: 'e' + c.uidc++, id, name: d.name, hp, maxHp: hp, guard: 0, st: {}, move: null, hist: [],
    dmgMul: R.dmgMul * c.dmgMul, alive: true, mem: {}, boss: !!d.boss,
  };
  for (const [k, n] of Object.entries(d.st || {})) {
    e.st[k] = STATUSES[k] && STATUSES[k].scales ? Math.round(n * e.dmgMul) : n;
  }
  if (c.enemies.filter((x) => x.alive).length >= 5) return null;
  c.enemies.push(e);
  return e;
}

// ---------- hooks ----------
export function hookSources(c) {
  const out = [];
  for (const id of c.relics) if (RELICS[id]) out.push({ def: RELICS[id], kind: 'relic', id, owner: c.player, n: 1 });
  for (const id of c.decrees || []) if (DECREES[id]) out.push({ def: DECREES[id], kind: 'decree', id, owner: c.player, n: 1 });
  if (c.constitution && CONSTITUTIONS[c.constitution]) out.push({ def: CONSTITUTIONS[c.constitution], kind: 'const', id: c.constitution, owner: c.player, n: 1 });
  if (c.law && LAWS[c.law]) out.push({ def: LAWS[c.law], kind: 'law', id: c.law, owner: c.player, n: 1 });
  if (c.domain && DOMAINS[c.domain]) out.push({ def: DOMAINS[c.domain], kind: 'domain', id: c.domain, owner: c.player, n: 1 });
  for (const [k, n] of Object.entries(c.player.st)) {
    if (n && STATUSES[k]) out.push({ def: STATUSES[k], kind: 'status', id: k, owner: c.player, n });
  }
  for (const e of c.enemies) {
    if (!e.alive) continue;
    for (const [k, n] of Object.entries(e.st)) {
      if (n && STATUSES[k]) out.push({ def: STATUSES[k], kind: 'status', id: k, owner: e, n });
    }
  }
  return out;
}

function emit(c, hook, payload) {
  const api = makeApi(c);
  for (const s of hookSources(c)) {
    const f = s.def[hook];
    if (f) f(api, s, payload);
    if (c.phase === 'lost') return;
  }
}

function counter(c, key, delta = 0) {
  c.counters[key] = (c.counters[key] || 0) + delta;
  return c.counters[key];
}

function log(c, entry) { c.log.push(entry); }

// ---------- damage ----------
export function calcAttack(c, src, tgt, base, opts = {}) {
  let d = base;
  if (src && src.isPlayer) {
    d = (base + (src.st.might || 0)) * (opts.raw ? 1 : c.potency);
  } else if (src) {
    d = (base + (src.st.might || 0)) * src.dmgMul;
  }
  for (const s of hookSources(c)) {
    if (s.def.addAttack) d += s.def.addAttack(makeApi(c), s, { src, tgt, base, opts }) || 0;
  }
  let mul = 1;
  for (const s of hookSources(c)) {
    if (s.def.mulAttack) mul *= s.def.mulAttack(makeApi(c), s, { src, tgt, base, opts }) ?? 1;
  }
  if (src && src.st.sapped) mul *= 0.75;
  if (tgt && tgt.st.exposed) mul *= tgt.isPlayer ? 1.5 : 1.5;
  d = Math.floor(d * mul);
  return Math.max(0, d);
}

function entityKey(e) { return e.isPlayer ? 'p' : e.uid; }

function applyDamage(c, tgt, amount, opts = {}) {
  if (!tgt || (!tgt.isPlayer && !tgt.alive) || amount <= 0) {
    return { dealt: 0, blocked: 0 };
  }
  let blocked = 0;
  if (!opts.pierce) {
    blocked = Math.min(tgt.guard, amount);
    tgt.guard -= blocked;
  }
  let loss = amount - blocked;
  if (tgt.isPlayer && loss > 0 && tgt.st.intangible) loss = Math.min(loss, 1);
  if (!tgt.isPlayer && tgt.st.ordained && loss > tgt.st.ordained) loss = tgt.st.ordained;
  if (!tgt.isPlayer && loss > 0) for (const s of hookSources(c)) if (s.def.capHpLoss) loss = s.def.capHpLoss(makeApi(c), s, { tgt, loss, src: opts.src });
  tgt.hp -= loss;
  log(c, { k: 'dmg', to: entityKey(tgt), n: loss, blocked, hp: tgt.hp, guard: tgt.guard, attack: !!opts.attack });
  if (opts.src && opts.src.isPlayer) {
    c.stats.dmg += loss;
    if (loss > c.stats.maxHit) c.stats.maxHit = loss;
  }
  if (loss > 0) {
    if (tgt.isPlayer) {
      c.hpLostTurn += loss;
      c.hpLostCombat += loss;
      emit(c, 'onPlayerHpLost', { n: loss, src: opts.src, attack: !!opts.attack });
    } else {
      emit(c, 'onEnemyHpLost', { e: tgt, n: loss, src: opts.src, attack: !!opts.attack });
    }
  }
  checkDeath(c, tgt);
  return { dealt: loss, blocked };
}

function checkDeath(c, e) {
  if (e.isPlayer) {
    if (e.hp <= 0 && c.phase !== 'lost') {
      emit(c, 'onPlayerDying', {});
      const np = e.hp <= 0 ? c.pills.indexOf('nirvana') : -1;
      if (np >= 0) {
        c.pills.splice(np, 1); c.pillsUsed.push('nirvana');
        e.hp = Math.ceil(e.maxHp * 0.4);
        log(c, { k: 'pill', id: 'nirvana', revive: true });
        log(c, { k: 'heal', to: 'p', n: e.hp, hp: e.hp });
      }
      if (e.hp <= 0) { e.hp = 0; c.phase = 'lost'; log(c, { k: 'lost' }); }
    }
    return;
  }
  if (e.alive && e.hp <= 0) {
    e.hp = 0; e.alive = false; e.guard = 0;
    log(c, { k: 'death', uid: e.uid });
    const d = ENEMIES[e.id];
    if (d.onDeath) d.onDeath(makeApi(c), e);
    emit(c, 'onEnemyDeath', { e });
    // when a boss dies, its minions flee
    if (e.boss) for (const o of c.enemies) if (o.alive && ENEMIES[o.id].minion) { o.alive = false; o.hp = 0; log(c, { k: 'death', uid: o.uid }); }
    if (c.enemies.every((x) => !x.alive)) win(c);
  }
}

function win(c) {
  if (c.phase === 'won' || c.phase === 'lost') return;
  c.phase = 'won';
  c.pending = null;
  emit(c, 'onCombatWin', {});
  log(c, { k: 'won' });
}

// ---------- api ----------
const apiCache = new WeakMap();
export function makeApi(c) {
  let a = apiCache.get(c);
  if (a) return a;
  const rng = new Rng(c.rng);
  a = {
    c, rng,
    get p() { return c.player; },
    get potency() { return c.potency; },
    get turn() { return c.turn; },
    enemies: () => c.enemies.filter((e) => e.alive),
    randomEnemy: () => rng.pick(c.enemies.filter((e) => e.alive)),
    over: () => c.phase === 'won' || c.phase === 'lost',
    log: (entry) => log(c, entry),
    say: (msg) => log(c, { k: 'text', msg }),
    counter: (key, d = 0) => counter(c, key, d),
    /** per-life relic memory: survives the battle (run.relicMem) */
    mem: (key, d = 0) => { const m = c.relicMem || (c.relicMem = {}); m[key] = (m[key] || 0) + d; return m[key]; },
    edge: () => c.edge,
    crimson: () => c.player.hp <= c.player.maxHp / 2,
    hpLostTurn: () => c.hpLostTurn,
    scale: (n) => Math.round(n * c.potency),
    st: (e, k) => (e.st[k] || 0),
    gaze: (n) => {
      let g = n;
      for (const s of hookSources(c)) if (s.def.modGaze) g = s.def.modGaze(a, s, g);
      c.gazeGain += g;
      if (g) log(c, { k: 'gaze', n: g });
    },
    gazeNow: () => c.gaze + c.gazeGain,
    stones: (n) => { c.stonesGain += n; log(c, { k: 'stones', n }); },

    /** Player attack. tgt may be null (random). returns total hp damage */
    attack(tgt, base, opts = {}) {
      const hits = opts.hits || 1;
      let total = 0;
      for (let i = 0; i < hits; i++) {
        if (a.over()) break;
        let t = tgt && tgt.alive ? tgt : null;
        if (!t) t = opts.randomEach || !tgt ? a.randomEnemy() : a.randomEnemy();
        if (!t) break;
        const dmg = calcAttack(c, c.player, t, base, opts);
        const r = applyDamage(c, t, dmg, { src: c.player, attack: true, pierce: opts.pierce });
        total += r.dealt;
        if (opts.drain && r.dealt > 0) a.heal(Math.floor(r.dealt * opts.drain), c.player, { raw: true });
        emit(c, 'onAttackHit', { src: c.player, tgt: t, dealt: r.dealt, blocked: r.blocked, opts });
        if (t.st.bristle && t.alive !== false) a.damage(c.player, t.st.bristle, { raw: true, src: t });
      }
      return total;
    },
    attackAll(base, opts = {}) {
      let total = 0;
      for (const e of a.enemies()) total += a.attack(e, base, opts);
      return total;
    },
    /** non-attack damage. scaled by potency for player-sourced unless raw */
    damage(tgt, n, opts = {}) {
      if (!tgt) tgt = a.randomEnemy();
      if (!tgt) return 0;
      const src = opts.src === undefined ? c.player : opts.src;
      let amt = n;
      if (!opts.raw && src && src.isPlayer) amt = n * c.potency;
      if (!opts.raw && src && !src.isPlayer && src.dmgMul) amt = n * src.dmgMul;
      for (const s of hookSources(c)) if (s.def.mulDamage) amt *= s.def.mulDamage(a, s, { src, tgt, opts }) ?? 1;
      return applyDamage(c, tgt, Math.floor(amt), { src, pierce: opts.pierce }).dealt;
    },
    damageAll(n, opts = {}) {
      let t = 0;
      for (const e of a.enemies()) t += a.damage(e, n, opts);
      return t;
    },
    /** lose HP directly (ignores guard) */
    loseHp(e, n) {
      if (n <= 0) return 0;
      return applyDamage(c, e, Math.floor(n), { pierce: true, src: null }).dealt;
    },
    /** Offering: player pays HP (unscaled). */
    offer(n) {
      let cost = n;
      for (const s of hookSources(c)) if (s.def.modOffering) cost = s.def.modOffering(a, s, cost);
      cost = Math.max(0, Math.round(cost));
      log(c, { k: 'offer', n: cost });
      const r = a.loseHp(c.player, cost);
      emit(c, 'onOffering', { n: cost });
      return r;
    },
    guard(n, e = c.player, opts = {}) {
      let g = n;
      if (e.isPlayer && !opts.raw) g = n * c.potency;
      if (!e.isPlayer && !opts.raw) g = n * e.dmgMul;
      // Anti-stall: past turn 20 a foe's Guard gains fade away (gone by turn 30), so no fight can last forever.
      if (!e.isPlayer && c.turn > 20) g *= Math.max(0, 1 - (c.turn - 20) / 10);
      for (const s of hookSources(c)) if (s.def.modGuard && e.isPlayer) g = s.def.modGuard(a, s, g);
      if (e.st.frail) g *= 0.75;
      g = Math.floor(g);
      if (g <= 0) return 0;
      e.guard += g;
      log(c, { k: 'guard', to: entityKey(e), n: g, guard: e.guard });
      if (e.isPlayer) emit(c, 'onGuardGain', { n: g });
      return g;
    },
    heal(n, e = c.player, opts = {}) {
      let h = opts.raw ? n : n * c.potency;
      h = Math.floor(h);
      const before = e.hp;
      e.hp = Math.min(e.maxHp, e.hp + h);
      if (e.hp > before) log(c, { k: 'heal', to: entityKey(e), n: e.hp - before, hp: e.hp });
      return e.hp - before;
    },
    apply(e, key, n, opts = {}) {
      if (!e || (!e.isPlayer && !e.alive) || !n) return 0;
      const def = STATUSES[key];
      if (!def) throw new Error('Unknown status ' + key);
      let amt = n;
      const src = opts.src === undefined ? (e.isPlayer && def.kind === 'debuff' ? null : c.player) : opts.src;
      if (def.scales && !opts.raw) {
        if (src && src.isPlayer) amt = Math.round(n * c.potency);
        else if (src && src.dmgMul) amt = Math.round(n * src.dmgMul);
      }
      for (const s of hookSources(c)) if (s.def.modApply) amt = s.def.modApply(a, s, { e, key, n: amt, src });
      if (def.kind === 'debuff' && e.st.ward && amt > 0) {
        e.st.ward--; log(c, { k: 'status', to: entityKey(e), key: 'ward', n: e.st.ward });
        return 0;
      }
      e.st[key] = (e.st[key] || 0) + amt;
      if (e.st[key] <= 0 && !def.allowNegative) delete e.st[key];
      log(c, { k: 'status', to: entityKey(e), key, n: e.st[key] || 0, d: amt });
      emit(c, 'onStatusApplied', { e, key, n: amt, src });
      return amt;
    },
    applyAll(key, n, opts) { for (const e of a.enemies()) a.apply(e, key, n, opts); },
    statusKind: (key) => (STATUSES[key] ? STATUSES[key].kind : null),
    setSt(e, key, n) { if (n) e.st[key] = n; else delete e.st[key]; },
    qi(n) { c.player.qi = Math.max(0, c.player.qi + n); log(c, { k: 'qi', n, qi: c.player.qi }); },
    draw(n) { return drawCards(c, n); },
    /** add a card instance to a zone */
    addCard(id, where = 'hand', opts = {}) {
      if (!CARDS[id]) throw new Error('Unknown card ' + id);
      const inst = { id, up: opts.up || null, cuid: c.uidc++, temp: opts.temp !== false, ...(opts.extra || {}) };
      if (where === 'hand') {
        if (c.hand.length >= HAND_MAX) c.discard.push(inst);
        else c.hand.push(inst);
      } else if (where === 'draw') {
        c.draw.splice(rng.int(c.draw.length + 1), 0, inst);
      } else if (where === 'top') c.draw.push(inst);
      else c.discard.push(inst);
      log(c, { k: 'addcard', id, where });
      return inst;
    },
    discardHandCard(inst) {
      const i = c.hand.indexOf(inst);
      if (i >= 0) { c.hand.splice(i, 1); c.discard.push(inst); emit(c, 'onDiscard', { inst }); }
    },
    exhaustCard(inst) {
      for (const zone of [c.hand, c.draw, c.discard]) {
        const i = zone.indexOf(inst);
        if (i >= 0) { zone.splice(i, 1); if (!inst.temp) c.exhaust.push(inst); log(c, { k: 'consume', id: inst.id }); emit(c, 'onConsume', { inst }); return true; }
      }
      return false;
    },
    /** schedule a delayed effect resolved at start of player turn in N turns */
    schedule(turns, label, src, data = {}) {
      let t = turns;
      for (const s of hookSources(c)) if (s.def.modDelay) t = s.def.modDelay(a, s, t);
      t = Math.max(0, t);
      const item = { in: t, label, src, data, id: c.uidc++ };
      if (t === 0) { resolveDelayed(c, item); return item; }
      c.timeline.push(item);
      log(c, { k: 'schedule', label, in: t });
      emit(c, 'onSchedule', { item });
      return item;
    },
    summon(id, power = 1, opts = {}) {
      const def = SPIRITS[id];
      if (!def) throw new Error('Unknown spirit ' + id);
      let pw = power;
      for (const s of hookSources(c)) if (s.def.modSummon) pw = s.def.modSummon(a, s, pw, id);
      const max = SPIRIT_MAX + (c.flags.spiritMaxBonus || 0) + (c.player.st.legion || 0);
      if (c.player.spirits.length >= max) {
        const same = c.player.spirits.find((x) => x.id === id) || c.player.spirits[0];
        same.power += pw;
        log(c, { k: 'spirit', id: same.id, power: same.power });
      } else {
        c.player.spirits.push({ uid: 's' + c.uidc++, id, power: pw });
        if (!opts.silent) log(c, { k: 'summon', id, power: pw });
      }
      emit(c, 'onSummon', { id, power: pw });
    },
    empower(n, filter) {
      for (const sp of c.player.spirits) if (!filter || filter(sp)) sp.power += n;
      log(c, { k: 'empower', n });
    },
    spiritCount: () => c.player.spirits.length,
    spiritPower: () => c.player.spirits.reduce((t, s) => t + s.power, 0),
    actSpirits(times = 1) { for (let i = 0; i < times; i++) spiritsAct(c); },
    sacrifice(sp) {
      const i = c.player.spirits.indexOf(sp);
      if (i < 0) return 0;
      c.player.spirits.splice(i, 1);
      log(c, { k: 'sacrifice', id: sp.id });
      emit(c, 'onSacrifice', { sp });
      return sp.power;
    },
    echo(inst) {
      c.echoNext.push({ id: inst.id, up: inst.up, temp: true, free: true, fleeting: true, echoCopy: true });
    },
    /** ask the player to choose. src: {type:'card'|'relic'|'ability', id}, key passed to onChoose */
    choose(title, options, src, key, data = {}, opts = {}) {
      if (!options.length) return false;
      c.pending = { title, options, src, key, data, min: opts.min ?? 1, max: opts.max ?? 1, skippable: !!opts.skippable };
      return true;
    },
    /** play a card's effect again without paying (copy) */
    replay(inst, tgt) {
      const def = CARDS[inst.id];
      if (!def || !def.play) return;
      let t = tgt;
      if (def.target === 'enemy' && (!t || !t.alive)) t = a.randomEnemy();
      if (!t && def.target === 'enemy') return;
      def.play(a, { v: cardVals(inst), inst, def, target: t, copy: true });
      if (c.enemies.every((x) => !x.alive)) win(c);
    },
    lastPlay: () => c.turnPlays[c.turnPlays.length - 1],
    turnPlays: () => c.turnPlays,
    nextTurnQi(n) { c.nextQi += n; },
    nextTurnDraw(n) { c.nextDraw += n; },
    addEnemy(id, opts) { const e = addEnemy(c, id, opts); if (e) { chooseMove(c, e); log(c, { k: 'enemyjoin', uid: e.uid }); } return e; },
    stun(e, n = 1) { if (e && e.alive) { e.st.stunned = (e.st.stunned || 0) + n; log(c, { k: 'status', to: e.uid, key: 'stunned', n: e.st.stunned }); } },
    blossom() { blossom(c); },
  };
  apiCache.set(c, a);
  return a;
}

// ---------- draw ----------
function drawCards(c, n) {
  const drawn = [];
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= HAND_MAX) break;
    if (!c.draw.length) {
      if (!c.discard.length) break;
      c.draw = c.discard.splice(0);
      new Rng(c.rng).shuffle(c.draw);
      log(c, { k: 'reshuffle' });
      emit(c, 'onReshuffle', {});
    }
    const inst = c.draw.pop();
    c.hand.push(inst);
    drawn.push(inst);
    const def = CARDS[inst.id];
    if (def.onDraw) def.onDraw(makeApi(c), { inst, v: cardVals(inst), def });
    emit(c, 'onCardDrawn', { inst });
  }
  if (drawn.length) log(c, { k: 'draw', n: drawn.length });
  return drawn;
}

// ---------- turn flow ----------
function startPlayerTurn(c) {
  if (c.phase === 'won' || c.phase === 'lost') return;
  c.turn++;
  c.stats.turns = c.turn;
  c.phase = 'player';
  c.turnPlays = [];
  c.confTurn = {};
  c.hpLostTurn = 0;
  c.edge = (c.player.st.unbroken || 0) * 2;
  const p = c.player;
  // guard
  if (p.st.ironskin) { /* keep all guard */ } else if (c.realm >= 3) p.guard = Math.floor(p.guard / 2);
  else p.guard = 0;
  // qi
  p.qi = p.qiMax + (c.realm >= 2 ? c.carry : 0) + c.nextQi;
  c.carry = 0; c.nextQi = 0;
  if (p.qi < 0) p.qi = 0;
  log(c, { k: 'turn', turn: c.turn });
  // Body path: how many times you were Struck during the round that just ended
  c.counters.struckLast = c.counters.struckRound || 0;
  c.counters.struckRound = 0;
  // timeline
  const due = [];
  for (const item of c.timeline) { item.in--; if (item.in <= 0) due.push(item); }
  c.timeline = c.timeline.filter((x) => x.in > 0);
  for (const item of due) { resolveDelayed(c, item); if (c.phase !== 'player') return; }
  // echoes
  for (const e of c.echoNext) {
    if (c.hand.length < HAND_MAX) c.hand.push({ ...e, cuid: c.uidc++ });
  }
  c.echoNext = [];
  emit(c, 'onTurnStart', {});
  if (c.phase !== 'player') return;
  const n = p.drawN + c.nextDraw + (p.st.meditation || 0);
  c.nextDraw = 0;
  drawCards(c, Math.max(0, n));
  emit(c, 'onAfterDraw', {});
}

function resolveDelayed(c, item) {
  const api = makeApi(c);
  log(c, { k: 'delayed', label: item.label });
  const s = item.src || {};
  let fn = null;
  if (s.type === 'card') fn = CARDS[s.id] && CARDS[s.id].onDelay;
  else if (s.type === 'relic') fn = RELICS[s.id] && RELICS[s.id].onDelay;
  else if (s.type === 'status') fn = STATUSES[s.id] && STATUSES[s.id].onDelay;
  else if (s.type === 'conf') fn = CONFLUENCES.find((x) => x.id === s.id)?.onDelay;
  else if (s.type === 'law') fn = LAWS[s.id] && LAWS[s.id].onDelay;
  let data = item.data;
  emit(c, 'onDelayedResolve', { item });
  if (fn) fn(api, data, item);
}

export function canPlay(c, inst) {
  if (c.phase !== 'player' || c.pending) return { ok: false, why: 'busy' };
  const def = CARDS[inst.id];
  if (!def) return { ok: false, why: 'unknown' };
  if (cardFlag(inst, 'unplayable')) return { ok: false, why: 'unplayable' };
  if ((def.realm || 1) > c.realm) return { ok: false, why: 'sealed' };
  if (c.turnPlays.length >= TURN_PLAY_CAP) return { ok: false, why: 'limit' };
  const cost = cardCost(c, inst);
  if (cost === 'x') return { ok: true };
  if (cost > c.player.qi) {
    // law of blood sovereignty etc may allow paying HP
    const hpPay = c.law && LAWS[c.law] && LAWS[c.law].hpPerQi;
    if (hpPay && c.player.hp > (cost - c.player.qi) * hpPay) return { ok: true, hpPay: (cost - c.player.qi) * hpPay };
    return { ok: false, why: 'qi' };
  }
  if (def.canPlay && !def.canPlay(makeApi(c), { inst, v: cardVals(inst), def })) return { ok: false, why: 'condition' };
  return { ok: true };
}

export function needsTarget(inst) { const t = CARDS[inst.id].target; return t === 'enemy'; }

/** Play a card from hand by hand index. targetUid optional. */
export function playCard(c, handIndex, targetUid) {
  const inst = c.hand[handIndex];
  if (!inst) return { ok: false, why: 'nocard' };
  const chk = canPlay(c, inst);
  if (!chk.ok) return chk;
  const def = CARDS[inst.id];
  const api = makeApi(c);
  let target = null;
  if (def.target === 'enemy') {
    target = c.enemies.find((e) => e.uid === targetUid && e.alive) || c.enemies.find((e) => e.alive);
    if (!target) return { ok: false, why: 'notarget' };
  }
  // pay
  let cost = cardCost(c, inst);
  let x = 0;
  if (cost === 'x') { x = c.player.qi; c.player.qi = 0; } else {
    if (chk.hpPay) { api.offer(chk.hpPay); c.player.qi = 0; } else c.player.qi -= cost;
  }
  c.hand.splice(handIndex, 1);
  const tags = cardTags(inst);
  if (cost === 0 || cost === 'x' && x === 0) tags.push('free');
  const rec = { id: inst.id, tags, cost: cost === 'x' ? x : cost };
  log(c, { k: 'play', id: inst.id, up: inst.up, cuid: inst.cuid, target: target ? target.uid : null });
  emit(c, 'onBeforePlay', { inst, def, rec, target });
  let times = 1 + (c.player.st.doubleNext && def.type !== 'power' ? 1 : 0);
  if (times > 1) api.apply(c.player, 'doubleNext', -1);
  if (def.type === 'attack' && c.player.st.echoBlade) { times++; api.apply(c.player, 'echoBlade', -1); }
  for (const s of hookSources(c)) if (s.def.extraPlays) times += s.def.extraPlays(api, s, { inst, def, rec }) || 0;
  const v = cardVals(inst);
  c.flags.playingEcho = !!inst.echoCopy;
  for (let i = 0; i < times; i++) {
    if (c.phase !== 'player') break;
    let t = target;
    if (t && !t.alive) t = api.randomEnemy();
    if (def.target === 'enemy' && !t) break;
    if (def.play) def.play(api, { v, inst, def, target: t, x, copy: i > 0, cost });
  }
  c.flags.playingEcho = false;
  delete inst.retainedFlag;
  if (def.type === 'attack') { c.edge++; c.stats.attacks++; }
  else if (c.player.st.flowing) c.edge++;
  c.turnPlays.push(rec);
  c.stats.plays++;
  // destination
  if (def.type === 'power') { /* gone */ }
  else if (inst.temp && (inst.echoCopy || cardFlag(inst, 'consume'))) { /* vanish */ }
  else if (cardFlag(inst, 'consume') || inst.consumeOnce) { c.exhaust.push(inst); emit(c, 'onConsume', { inst }); }
  else if (inst.returnToHand) { delete inst.returnToHand; c.hand.push(inst); }
  else c.discard.push(inst);
  if (inst.free && !inst.echoCopy) delete inst.free;
  if (cardFlag(inst, 'echo') && !inst.echoCopy) api.echo(inst);
  // dao seed insight
  if (c.daoSeed && (def.path || 'neutral') === c.daoSeed && !c.blossomed) {
    c.insight++;
    if (c.insight >= insightNeeded(c)) blossom(c);
  }
  emit(c, 'onCardPlayed', { inst, def, rec, target, x });
  if (c.phase === 'player') checkConfluences(c, target);
  if (c.enemies.every((e) => !e.alive)) win(c);
  return { ok: true };
}

export function insightNeeded(c) { return c.flags.insightNeeded || 7; }

function blossom(c) {
  if (c.blossomed) return;
  c.blossomed = true;
  const api = makeApi(c);
  c.player.qiMax += 1;
  api.qi(1);
  log(c, { k: 'blossom', path: c.daoSeed });
  const P = PATHS[c.daoSeed];
  if (P && P.blossom) P.blossom(api);
  api.draw(2);
}

export function matchPattern(pat, rec) {
  if (pat === '*') return true;
  if (pat.startsWith('#')) return rec.id === pat.slice(1);
  return pat.split('+').every((t) => (t.startsWith('!') ? !rec.tags.includes(t.slice(1)) : rec.tags.includes(t)));
}

function checkConfluences(c, target) {
  const plays = c.turnPlays;
  for (const cf of CONFLUENCES) {
    if (c.confTurn[cf.id]) continue;
    const seq = cf.seq;
    if (seq && plays.length >= seq.length) {
      let ok = true;
      for (let i = 0; i < seq.length; i++) {
        if (!matchPattern(seq[i], plays[plays.length - seq.length + i])) { ok = false; break; }
      }
      if (!ok) continue;
    } else if (cf.test) {
      if (!cf.test(plays, c)) continue;
    } else continue;
    triggerConfluence(c, cf, target);
    if (c.phase !== 'player') return;
  }
}

function triggerConfluence(c, cf, target) {
  const api = makeApi(c);
  c.confTurn[cf.id] = true;
  const first = !c.confCombat[cf.id];
  c.confCombat[cf.id] = (c.confCombat[cf.id] || 0) + 1;
  if (!c.confFound.includes(cf.id)) c.confFound.push(cf.id);
  c.stats.confs++;
  log(c, { k: 'conf', id: cf.id, name: cf.name, zh: cf.zh });
  if (first) api.gaze(1);
  cf.effect(api, { target: target && target.alive ? target : api.randomEnemy() });
  emit(c, 'onConfluence', { cf });
}

/** resolve a pending choice. picks: array of option indices */
export function resolveChoice(c, picks) {
  const pd = c.pending;
  if (!pd) return { ok: false };
  if (!Array.isArray(picks)) picks = [picks];
  if (picks.length < pd.min && !(pd.skippable && picks.length === 0)) return { ok: false, why: 'min' };
  c.pending = null;
  const api = makeApi(c);
  // options may hold card instances ({inst}); after a save/load (JSON round-trip) those are copies, so re-bind by cuid
  const zones = [c.hand, c.draw, c.discard, c.exhaust];
  const rebind = (o) => {
    if (!o || !o.inst || o.inst.cuid == null) return o;
    for (const z of zones) { const live = z.find((x) => x.cuid === o.inst.cuid); if (live) return live === o.inst ? o : { ...o, inst: live }; }
    return o;
  };
  const chosen = picks.map((i) => rebind(pd.options[i])).filter(Boolean);
  const s = pd.src || {};
  let fn = null;
  if (s.type === 'card') fn = CARDS[s.id]?.onChoose;
  else if (s.type === 'relic') fn = RELICS[s.id]?.onChoose;
  else if (s.type === 'ability') fn = ABILITIES[s.id]?.onChoose;
  else if (s.type === 'conf') fn = CONFLUENCES.find((x) => x.id === s.id)?.onChoose;
  if (fn) fn(api, chosen, pd.key, pd.data);
  if (c.enemies.every((e) => !e.alive)) win(c);
  return { ok: true };
}

// ---------- abilities granted by realms ----------
export const ABILITIES = {
  smelt: {
    name: 'Smelt', zh: '熔炼', realm: 4,
    desc: 'Once per combat: consume a card in hand. Gain Qi equal to its cost + 1 and draw 1.',
    use(api) {
      const c = api.c;
      const opts = c.hand.map((inst) => ({ inst }));
      if (!opts.length) return false;
      return api.choose('Smelt which technique?', opts, { type: 'ability', id: 'smelt' }, 'smelt', {}, { skippable: true });
    },
    onChoose(api, chosen) {
      const c = api.c;
      if (!chosen.length) { c.abilities.smelt = (c.abilities.smelt || 0) + 1; return; }
      const inst = chosen[0].inst;
      const cost = cardCost(c, inst);
      api.exhaustCard(inst);
      api.qi((typeof cost === 'number' ? cost : 0) + 1 + (c.flags.smeltBonus || 0));
      api.draw(1);
      for (const s of hookSources(c)) if (s.def.onSmelt) s.def.onSmelt(api, s, { inst });
    },
  },
  sever: {
    name: 'Sever Fate', zh: '断命', realm: 9, target: true,
    desc: 'Once per combat: cancel a foe\'s intent and cut 12% of its max HP.',
    use(api, target) {
      if (!target || !target.alive) return false;
      target.mem.severed = true;
      api.log({ k: 'sever', uid: target.uid });
      api.damage(target, Math.ceil(target.maxHp * 0.12), { raw: true, pierce: true });
      return true;
    },
  },
};

export function useAbility(c, id, targetUid) {
  if (c.phase !== 'player' || c.pending) return { ok: false };
  if (!c.abilities[id]) return { ok: false, why: 'spent' };
  const ab = ABILITIES[id];
  const api = makeApi(c);
  const target = targetUid ? c.enemies.find((e) => e.uid === targetUid && e.alive) : null;
  c.abilities[id]--;
  const ok = ab.use(api, target);
  if (ok === false) { c.abilities[id]++; return { ok: false }; }
  if (c.enemies.every((e) => !e.alive)) win(c);
  return { ok: true };
}

/** Swallow a pill from the combat's pill slots. Free: costs no Qi. */
export function usePill(c, idx, targetUid) {
  if (c.phase !== 'player' || c.pending) return { ok: false };
  const id = c.pills[idx];
  const P = id && PILLS[id];
  if (!P || P.passive || P.mapOnly || !P.use) return { ok: false, why: 'unusable' };
  const target = P.target ? c.enemies.find((e) => e.uid === targetUid && e.alive) : null;
  if (P.target && !target) return { ok: false, why: 'target' };
  c.pills.splice(idx, 1);
  c.pillsUsed.push(id);
  log(c, { k: 'pill', id });
  const api = makeApi(c);
  P.use(api, target);
  emit(c, 'onPillUsed', { id });
  if (c.enemies.every((e) => !e.alive)) win(c);
  return { ok: true };
}

// ---------- end turn & enemies ----------
export function endTurn(c) {
  if (c.phase !== 'player' || c.pending) return { ok: false };
  const api = makeApi(c);
  const p = c.player;
  emit(c, 'onTurnEnd', {});
  if (c.phase !== 'player') return { ok: true };
  // hand
  const keep = [];
  for (const inst of c.hand) {
    const def = CARDS[inst.id];
    if (def.onTurnEndInHand) def.onTurnEndInHand(api, { inst, v: cardVals(inst), def });
    if (inst.fleeting || cardFlag(inst, 'fleeting')) {
      if (!inst.temp) c.exhaust.push(inst);
      continue;
    }
    if (cardFlag(inst, 'retain') || inst.retainOnce) { delete inst.retainOnce; inst.retainedFlag = true; keep.push(inst); continue; }
    c.discard.push(inst);
  }
  c.hand = keep;
  if (c.phase !== 'player') return { ok: true };
  // reservoir
  const cap = c.realm >= 2 ? (realmOf(c).reservoir || 0) + (c.flags.reservoirBonus || 0) : 0;
  c.carry = Math.min(p.qi, cap);
  // spirits
  spiritsAct(c);
  if (c.phase !== 'player') return { ok: true };
  decay(c, p);
  // enemies
  c.phase = 'enemy';
  for (const e of c.enemies.slice()) {
    if (!e.alive) continue;
    if (!e.st.fortify) e.guard = 0;
    enemyTurnStart(c, e);
    if (c.phase === 'won' || c.phase === 'lost') return { ok: true };
    if (!e.alive) continue;
    enemyAct(c, e);
    if (c.phase === 'won' || c.phase === 'lost') return { ok: true };
    decay(c, e);
  }
  emit(c, 'onRoundEnd', {});
  if (c.phase === 'won' || c.phase === 'lost') return { ok: true };
  for (const e of c.enemies) if (e.alive) chooseMove(c, e);
  c.phase = 'player';
  startPlayerTurn(c);
  return { ok: true };
}

function spiritsAct(c) {
  const api = makeApi(c);
  const times = 1 + (c.flags.spiritExtra || 0) + (c.player.st.multitude ? 1 : 0);
  for (let t = 0; t < times; t++) {
    for (const sp of c.player.spirits.slice()) {
      if (c.phase === 'won' || c.phase === 'lost') return;
      const def = SPIRITS[sp.id];
      if (def && def.act) { log(c, { k: 'spiritact', uid: sp.uid, id: sp.id }); def.act(api, sp); }
    }
  }
}

function decay(c, e) {
  for (const [k, n] of Object.entries(e.st)) {
    const def = STATUSES[k];
    if (def && def.decay && n > 0) {
      e.st[k] = n - 1;
      if (e.st[k] <= 0) delete e.st[k];
    }
  }
}

function enemyTurnStart(c, e) {
  const api = makeApi(c);
  if (e.st.bleed) {
    const n = e.st.bleed;
    log(c, { k: 'bleedtick', to: e.uid, n });
    api.loseHp(e, n);
    if (c.player.st.hemophage) api.heal(c.player.st.hemophage, c.player, { raw: true });
    if (e.alive) { e.st.bleed = Math.max(0, n - 1); if (!e.st.bleed) delete e.st.bleed; }
  }
  if (!e.alive) return;
  for (const [k, n] of Object.entries(e.st)) {
    const def = STATUSES[k];
    if (def && def.onOwnerTurnStart) def.onOwnerTurnStart(api, { owner: e, n, id: k });
  }
}

export function chooseMove(c, e) {
  const d = ENEMIES[e.id];
  const rng = new Rng(c.rng);
  let key;
  if (d.ai) key = d.ai(makeApi(c), e, rng);
  else if (d.pattern) {
    const n = e.hist.length;
    const pre = d.opening || [];
    if (n < pre.length) key = pre[n];
    else key = d.pattern[(n - pre.length) % d.pattern.length];
  } else {
    const keys = Object.keys(d.moves);
    key = rng.weighted(keys, (k) => {
      const m = d.moves[k];
      const w = m.w ?? 1;
      const last2 = e.hist.slice(-2);
      if (last2.length === 2 && last2[0] === k && last2[1] === k) return 0;
      if (m.once && e.hist.includes(k)) return 0;
      return w;
    });
  }
  e.move = key;
  e.mem.severed = false;
}

export function enemyMove(e) { return ENEMIES[e.id].moves[e.move]; }

function enemyAct(c, e) {
  const api = makeApi(c);
  const d = ENEMIES[e.id];
  const m = d.moves[e.move];
  e.hist.push(e.move);
  if (e.st.stunned) {
    e.st.stunned--; if (!e.st.stunned) delete e.st.stunned;
    log(c, { k: 'stunned', uid: e.uid });
    return;
  }
  if (e.mem.severed) { log(c, { k: 'text', msg: `${e.name}'s fate is severed.` }); return; }
  if (!m) return;
  log(c, { k: 'eact', uid: e.uid, move: e.move, name: m.name || '' });
  if (m.dmg) {
    const hits = m.hits || 1;
    for (let i = 0; i < hits; i++) {
      if (c.phase === 'lost') return;
      const dmg = calcAttack(c, e, c.player, m.dmg);
      const r = applyDamage(c, c.player, dmg, { src: e, attack: true });
      // Body path: count hits that landed on you, blocked or not ("Struck")
      if (r.dealt + r.blocked > 0) { counter(c, 'struck', 1); counter(c, 'struckRound', 1); }
      emit(c, 'onPlayerAttacked', { src: e, dealt: r.dealt, blocked: r.blocked });
      if (c.player.st.bristle && e.alive) api.damage(e, c.player.st.bristle, { raw: true });
      if (!e.alive) return;
    }
  }
  if (m.guard) api.guard(m.guard, e);
  if (m.st) for (const [k, n] of Object.entries(m.st)) api.apply(e, k, n, { src: e });
  if (m.stAll) for (const o of c.enemies) if (o.alive) for (const [k, n] of Object.entries(m.stAll)) api.apply(o, k, n, { src: e });
  if (m.debuff) for (const [k, n] of Object.entries(m.debuff)) api.apply(c.player, k, n, { src: e });
  if (m.heal) { const h = Math.round(m.heal * e.dmgMul); e.hp = Math.min(e.maxHp, e.hp + h); log(c, { k: 'heal', to: e.uid, n: h, hp: e.hp }); }
  if (m.add) {
    const adds = Array.isArray(m.add) ? m.add : [m.add];
    for (const ad of adds) for (let i = 0; i < (ad.n || 1); i++) api.addCard(ad.id, ad.to || 'discard', { temp: true });
  }
  if (m.summon) for (const id of [].concat(m.summon)) api.addEnemy(id);
  if (m.fn) m.fn(api, e);
}

/** For UI: describe enemy intent */
export function intentOf(c, e) {
  const m = enemyMove(e);
  if (!m) return { kind: 'unknown' };
  if (e.mem.severed) return { kind: 'severed' };
  if (e.st.stunned) return { kind: 'stunned' };
  const out = { kind: m.intent || (m.dmg ? 'attack' : 'unknown'), name: m.name || '' };
  if (m.dmg) { out.dmg = calcAttack(c, e, c.player, m.dmg); out.hits = m.hits || 1; }
  if (m.guard) out.guard = true;
  if (m.debuff) out.debuff = true;
  if (m.st) out.buff = true;
  return out;
}

/** UI preview of a card attack value against a target */
export function previewAttack(c, base, target, opts) { return calcAttack(c, c.player, target, base, opts); }
export function previewGuard(c, n) {
  let g = n * c.potency;
  const api = makeApi(c);
  for (const s of hookSources(c)) if (s.def.modGuard) g = s.def.modGuard(api, s, g);
  if (c.player.st.frail) g *= 0.75;
  return Math.floor(g);
}

export function drainLog(c) { const l = c.log; c.log = []; return l; }

/** summary after combat for the run */
export function combatResult(c) {
  return {
    won: c.phase === 'won',
    hp: Math.max(0, c.player.hp),
    maxHp: c.player.maxHp,
    gazeGain: c.gazeGain,
    stonesGain: c.stonesGain,
    confFound: c.confFound.slice(),
    pills: c.pills.slice(),
    relicMem: { ...(c.relicMem || {}) },
    stats: { ...c.stats },
    flags: c.flags,
  };
}
