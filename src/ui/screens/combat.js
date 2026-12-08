// Combat screen: battlefield, hand, targeting, and log-driven animation.
import { h, $, $$ } from '../dom.js';
import { App, registerScreen, render, save, showDeck, onKey, modal, closeModal } from '../app.js';
import { CARDS, ENEMIES, SPIRITS, STATUSES, PATHS, CONFLUENCES, ORIGINS, PILLS } from '../../data/index.js';
import {
  playCard, endTurn, canPlay, needsTarget, intentOf, drainLog, resolveChoice, useAbility, ABILITIES, insightNeeded, enemyMove, usePill,
} from '../../core/combat.js';
import { finishCombat } from '../../core/run.js';
import { renderCard } from '../cardview.js';
import { floatText, shake, pulse, slash, banner, toast, confluenceFX, inkBurst, wait } from '../fx.js';
import { sfx, setMood } from '../audio.js';
import { codexSee } from '../../core/meta.js';
import { t, tn, tz, ct, tx, isZh } from '../../i18n.js';
import { icon, enemyArt, intentArt, spiritArt, uiArt, pillArt, PLAYER_ART } from '../art.js';

const ui = { sel: null, target: null, ability: null, pill: null };

const INTENT_GLYPH = {
  attack: '攻', defend: '守', buff: '强', debuff: '弱', attackDefend: '攻', attackDebuff: '攻', attackBuff: '攻',
  defendBuff: '守', summon: '召', special: '异', unknown: '?', severed: '断', stunned: '眩',
};

registerScreen('combat', (root) => {
  const run = App.run;
  const c = run.combat;
  setMood('battle');
  if (ui.combatRef !== c) { ui.sel = null; ui.target = null; ui.ability = null; ui.pill = null; ui.combatRef = c; }
  const alive = c.enemies.filter((e) => e.alive);
  if (!ui.target || !alive.some((e) => e.uid === ui.target)) ui.target = alive[0] ? alive[0].uid : null;

  const field = h('div.battlefield', null,
    h('div.side.player-side', null,
      entityView(c, c.player, true),
      spiritsView(c),
      timelineView(c),
    ),
    h('div.side.enemy-side', null, c.enemies.filter((e) => e.alive || e.justDied).map((e) => entityView(c, e, false))),
  );
  root.appendChild(field);
  root.appendChild(hudView(c));
  if (c.pending) root.appendChild(pendingView(c));
  if (!App.meta.seen.tutorial.combat && run.realm === 1 && c.turn === 1) root.appendChild(tutorialHint());

  onKey((e) => {
    if (App.busy || c.phase !== 'player' || c.pending) return;
    if (e.key === 'e' || e.key === 'E') { doEndTurn(); return; }
    if (e.key === 'Tab') {
      e.preventDefault();
      const al = c.enemies.filter((x) => x.alive);
      const i = al.findIndex((x) => x.uid === ui.target);
      ui.target = al[(i + 1) % al.length].uid; render(); return;
    }
    if (e.key === 'Enter' && ui.sel !== null) { tryPlay(ui.sel, ui.target); return; }
    const n = e.key === '0' ? 10 : Number(e.key);
    if (n >= 1 && n <= c.hand.length) { onCardClick(n - 1); }
  });

  if (c.phase === 'won' || c.phase === 'lost') setTimeout(() => concludeCombat(), 50);
});

function tutorialHint() {
  const el = h('div.tutorial', null,
    h('p', null, h('b', null, t('Click a technique')), t(' to use it. Each costs '), h('b.jade', null, t('Qi')), t(' (the jade number on the card). Your Qi refills every turn.')),
    h('p', null, t('Foes show their '), h('b', null, t('intent')), t(' above their heads — a sword means an attack, with its damage. Use '), h('b', null, t('Guard')), t(' to block it, or kill them first.')),
    h('p', null, t('When you are out of Qi, press '), h('b', null, t('End Turn')), t('. Hover anything for details.')),
    h('button.btn.sm', { onclick: () => { App.meta.seen.tutorial.combat = true; save(); el.remove(); } }, t('Understood')));
  return el;
}

// ------------------------------------------------------------ views
function statusChips(e) {
  const chips = [];
  for (const [k, n] of Object.entries(e.st)) {
    const s = STATUSES[k];
    if (!s || !n) continue;
    chips.push(h('span', { class: `st st-${s.kind} st-${k}`, 'data-tip': `status:${k}:${n}` }, h('span.stn', null, stLabel(k)), h('i.zh', null, isZh() ? '' : s.zh), n >= 99 ? '' : h('b', null, String(n))));
  }
  return h('div.statuses', null, chips);
}

/** short status label: English short name, or the Chinese name when the UI is Chinese */
function stLabel(k) { const s = STATUSES[k]; return isZh() ? s.zh : s.short || s.name; }
function moveName(enemyId, key, en) { const z = ct('enemies', enemyId, 'moves', null); return (z && z[key]) || en; }

function entityView(c, e, isPlayer) {
  const pct = Math.max(0, (e.hp / e.maxHp) * 100);
  const d = isPlayer ? null : ENEMIES[e.id];
  const art = isPlayer ? PLAYER_ART : enemyArt(e.id, d);
  const classes = ['entity', isPlayer ? 'player' : 'enemy'];
  if (!isPlayer && !e.alive) classes.push('dead');
  if (!isPlayer && d.boss) classes.push('boss');
  if (!isPlayer && d.elite) classes.push('elite');
  if (!isPlayer && ui.target === e.uid && ui.sel !== null && needsTarget(c.hand[ui.sel] || { id: 'palm' })) classes.push('targeted');
  if (!isPlayer && (ui.sel !== null && c.hand[ui.sel] && needsTarget(c.hand[ui.sel]) || ui.ability === 'sever' || ui.pill !== null)) classes.push('targetable');
  const el = h('div', { class: classes.join(' '), 'data-uid': e.uid },
    !isPlayer && e.alive ? intentView(c, e) : null,
    h('div.medallion', { 'data-tip': isPlayer ? '' : 'txt:' + encodeURIComponent(`<b>${tn(d)}</b> <span class="zh">${tz(d)}</span>${d.lore ? '<br><i>' + ct('enemies', e.id, 'lore', d.lore) + '</i>' : ''}`) },
      icon(art, 'portrait'),
      h('span.glyph-seal.zh', null, isPlayer ? playerGlyph() : d.glyph),
      e.guard > 0 ? h('span.guard-badge', { 'data-tip': 'kw:Guard' }, icon('bordered-shield'), String(e.guard)) : null),
    h('div.ename', null, isPlayer ? t('You') : tn(d)),
    h('div.hpbar', null, h('div.fill', { style: { width: pct + '%' } }), e.guard > 0 ? h('div.gfill', { style: { width: Math.min(100, (e.guard / e.maxHp) * 100) + '%' } }) : null, h('span.hptext', null, `${Math.max(0, e.hp)} / ${e.maxHp}`)),
    statusChips(e),
  );
  if (!isPlayer) {
    el.addEventListener('click', () => onEnemyClick(e.uid));
  }
  return el;
}

function playerGlyph() {
  const run = App.run;
  const o = ORIGINS[run.origin];
  return o && o.path ? PATHS[o.path].zh : '我';
}

function intentView(c, e) {
  const it = intentOf(c, e);
  const m = enemyMove(e);
  let num = '';
  if (it.dmg !== undefined) num = it.hits > 1 ? `${it.dmg}×${it.hits}` : String(it.dmg);
  const parts = [];
  if (m && m.dmg) parts.push(t('Attacks for {n}.', { n: `${it.dmg}${it.hits > 1 ? ' × ' + it.hits : ''}` }));
  if (m && m.guard) parts.push(t('Gains Guard.'));
  if (m && (m.st || m.stAll)) parts.push(t('Strengthens itself.'));
  if (m && m.debuff) parts.push(t('Weakens you: {list}.', { list: Object.keys(m.debuff).map((k) => ct('statuses', k, 'name', STATUSES[k].name)).join(t(', ')) }));
  if (m && m.add) parts.push(t('Adds Afflictions to your deck.'));
  if (m && m.summon) parts.push(t('Calls reinforcements.'));
  if (m && m.heal) parts.push(t('Heals.'));
  if (m && m.fn && !parts.length) parts.push(t('Something unusual.'));
  if (it.kind === 'severed') parts.splice(0, parts.length, t('Its fate is severed: it will do nothing.'));
  if (it.kind === 'stunned') parts.splice(0, parts.length, t('Dazed: it will skip this action.'));
  const sub = it.guard && it.dmg !== undefined ? 'bordered-shield' : it.debuff && it.dmg !== undefined ? 'poison-bottle' : it.kind === 'attackBuff' ? 'upgrade' : null;
  const extra = sub ? icon(sub, 'sub') : null;
  return h('div', { class: 'intent intent-' + it.kind, 'data-tip': 'txt:' + encodeURIComponent(`<b>${(m && moveName(e.id, e.move, m.name)) || t('Intent')}</b><br>${parts.join(' ')}`) },
    icon(intentArt(it.kind)), num ? h('b', null, num) : null, extra);
}

function spiritsView(c) {
  if (!c.player.spirits.length) return h('div.spirits.empty');
  return h('div.spirits', null, c.player.spirits.map((sp) => {
    const s = SPIRITS[sp.id];
    return h('div.spirit', { 'data-uid': sp.uid, 'data-tip': `spirit:${sp.id}:${sp.power}` }, icon(spiritArt(sp.id), 'sg'), h('span.sp', null, String(sp.power)));
  }));
}

function timelineView(c) {
  if (!c.timeline.length) return h('div.timeline.empty');
  const sorted = c.timeline.slice().sort((a, b) => a.in - b.in);
  return h('div.timeline', { 'data-tip': 'kw:Delay' }, h('span.tl-label', null, t('Delayed')), sorted.map((it) => h('div.tl-item', null, h('b', null, String(it.in)), tx(it.label))));
}

function hudView(c) {
  const run = App.run;
  const p = c.player;
  const hand = h('div.hand', { style: { '--n': c.hand.length } }, c.hand.map((inst, i) => {
    const tgt = c.enemies.find((e) => e.uid === ui.target);
    const el = renderCard(inst, { c, target: tgt, selected: ui.sel === i, discovered: App.meta.codex.confs, onClick: () => onCardClick(i) });
    el.style.setProperty('--i', i);
    el.dataset.tip = 'card:' + inst.id + (inst.up ? '+' + inst.up : '');
    el.dataset.key = i < 9 ? String(i + 1) : i === 9 ? '0' : '';
    return el;
  }));
  const abil = Object.entries(c.abilities).filter(([, n]) => n !== undefined).map(([id, n]) => {
    const A = ABILITIES[id];
    return h('button', { class: 'ability' + (n > 0 ? '' : ' spent') + (ui.ability === id ? ' active' : ''), disabled: n <= 0, 'data-tip': 'txt:' + encodeURIComponent(`<b>${tn(A)} ${tz(A)}</b><br>${ct('abilities', id, 'desc', A.desc)}`), onclick: () => onAbility(id) }, icon(uiArt(id) || 'magic-swirl'), h('span.ab-name', null, tn(A)), n > 1 ? h('b.ab-n', null, `×${n}`) : '');
  });
  const showEdge = c.edge > 0 || run.paths.sword;
  return h('div.combat-hud', null,
    h('div.hud-left', null,
      h('div.qi-orb', { 'data-tip': 'kw:Qi' }, h('b', null, String(p.qi)), h('small', null, `/${p.qiMax}`)),
      h('div.piles', null,
        h('button.pile', { onclick: () => showDeck(c.draw, t('Draw pile (random order)'), run), 'data-tip': 'txt:' + encodeURIComponent(t('Draw pile')) }, icon(uiArt('draw')), String(c.draw.length)),
        h('button.pile', { onclick: () => showDeck(c.discard, t('Discard pile'), run), 'data-tip': 'txt:' + encodeURIComponent(t('Discard pile')) }, icon(uiArt('discard')), String(c.discard.length)),
        c.exhaust.length ? h('button.pile', { onclick: () => showDeck(c.exhaust, t('Consumed'), run), 'data-tip': 'kw:Consume' }, icon(uiArt('exhaust')), String(c.exhaust.length)) : null),
      showEdge ? h('div.edge-meter', { 'data-tip': 'kw:Edge' }, t('Edge '), h('b', null, String(c.edge))) : null,
      c.daoSeed ? h('div.insight', { class: c.blossomed ? 'blossomed' : '', 'data-tip': 'txt:' + encodeURIComponent(t('Dao Seed ({p}): play {p} techniques to gain Insight. At {n}, your Dao Blossoms.', { p: tn(PATHS[c.daoSeed]), n: insightNeeded(c) })) }, t('Insight '), h('b', null, c.blossomed ? t('Blossomed') : `${c.insight}/${insightNeeded(c)}`)) : null,
      abil.length ? h('div.abilities', null, abil) : null,
      pillsView(c),
    ),
    hand,
    h('div.hud-right', null,
      h('button.end-turn', { onclick: () => doEndTurn(), disabled: App.busy || c.phase !== 'player' }, h('span.zh', null, '止'), h('span', null, t('End Turn'))),
      h('div.turn-no', null, t('Turn {n}', { n: c.turn })),
    ),
  );
}

function pendingView(c) {
  const pd = c.pending;
  return h('div.pending', null, h('div.pending-box', null,
    h('div.pending-title', null, tx(pd.title)),
    h('div.pending-cards', null, pd.options.map((o, i) => (o.inst ? renderCard(o.inst, { c, onClick: () => pick(i) }) : h('button.btn', { onclick: () => pick(i) }, tx(o.label) || '?')))),
    pd.skippable ? h('button.btn.ghost', { onclick: () => pick(null) }, t('Skip')) : null));
  function pick(i) {
    resolveChoice(c, i === null ? [] : [i]);
    afterAction(c, false);
  }
}

// ------------------------------------------------------------ interaction
function onCardClick(i) {
  const c = App.run.combat;
  if (App.busy || c.phase !== 'player' || c.pending) return;
  const inst = c.hand[i];
  if (!inst) return;
  if (ui.ability === 'smelt') { ui.ability = null; }
  const chk = canPlay(c, inst);
  if (!chk.ok) {
    const why = t({ qi: 'Not enough Qi.', sealed: 'Sealed until a higher realm.', unplayable: 'This cannot be played.', condition: 'Its condition is not met.', limit: 'The Ordinance intervenes: no more techniques this turn.', busy: '' }[chk.why] || '');
    const el = $(`.hand .card[data-cuid="${inst.cuid}"]`);
    shake(el);
    if (why) toast(why, 1200);
    if (chk.why === 'qi') pulse($('.qi-orb'), 'pulse-bad');
    return;
  }
  const quick = App.meta.settings.quickCast;
  const tgtNeeded = needsTarget(inst);
  const aliveN = c.enemies.filter((e) => e.alive).length;
  if (ui.sel === i) { // second click confirms
    if (!tgtNeeded || aliveN === 1) return tryPlay(i, ui.target);
    return; // need enemy click
  }
  if (quick && (!tgtNeeded || aliveN === 1)) return tryPlay(i, ui.target);
  ui.sel = i;
  render();
}

function pillsView(c) {
  const slots = App.run.pillSlots || 3;
  if (!c.pills.length) return null;
  return h('div.pills', null, Array.from({ length: slots }, (_, i) => {
    const id = c.pills[i];
    if (!id) return h('span.pill.empty');
    const P = PILLS[id];
    const usable = !P.passive && !P.mapOnly;
    return h('button', {
      class: `pill tier-${P.tier}` + (ui.pill === i ? ' active' : '') + (usable ? '' : ' passive'),
      'data-tip': 'pill:' + id,
      onclick: () => onPill(i),
    }, icon(pillArt(id)));
  }));
}

function onPill(i) {
  const c = App.run.combat;
  if (App.busy || c.phase !== 'player' || c.pending) return;
  const id = c.pills[i];
  const P = PILLS[id];
  if (!P) return;
  if (P.passive) { toast(P.text, 2000); return; }
  if (P.mapOnly) { toast(t('This pill can only be taken on the map.'), 1600); return; }
  if (P.target && c.enemies.filter((e) => e.alive).length > 1) {
    ui.pill = ui.pill === i ? null : i; ui.sel = null; ui.ability = null; render();
    if (ui.pill !== null) toast(t('Choose a foe.'), 1200);
    return;
  }
  const r = usePill(c, i, ui.target);
  if (r.ok) { sfx('heal'); afterAction(c, false); }
}

function onEnemyClick(uid) {
  const c = App.run.combat;
  if (App.busy || c.phase !== 'player' || c.pending) return;
  if (ui.pill !== null) {
    const i = ui.pill; ui.pill = null;
    const r = usePill(c, i, uid);
    if (r.ok) { sfx('heal'); afterAction(c, false); } else render();
    return;
  }
  if (ui.ability === 'sever') {
    ui.ability = null;
    const r = useAbility(c, 'sever', uid);
    if (r.ok) { sfx('bighit'); afterAction(c, false); }
    return;
  }
  ui.target = uid;
  if (ui.sel !== null) return tryPlay(ui.sel, uid);
  render();
}

function onAbility(id) {
  const c = App.run.combat;
  if (App.busy || c.phase !== 'player' || c.pending) return;
  const A = ABILITIES[id];
  if (A.target) { ui.ability = ui.ability === id ? null : id; ui.sel = null; render(); if (ui.ability) toast(t('Choose a foe to sever.'), 1400); return; }
  const r = useAbility(c, id);
  if (r.ok) { sfx('qi'); afterAction(c, false); }
}

async function tryPlay(i, targetUid) {
  const c = App.run.combat;
  const inst = c.hand[i];
  if (!inst) return;
  const d = CARDS[inst.id];
  ui.sel = null;
  const cardEl = $(`.hand .card[data-cuid="${inst.cuid}"]`);
  if (cardEl) { cardEl.classList.add('casting'); }
  const r = playCard(c, i, targetUid);
  if (!r.ok) { render(); return; }
  sfx(d.type === 'attack' ? 'attack' : 'card');
  await afterAction(c, false);
}

async function doEndTurn() {
  const run = App.run;
  const c = run.combat;
  if (App.busy || c.phase !== 'player' || c.pending) return;
  ui.sel = null; ui.ability = null;
  App.busy = true;
  $$('.hand .card').forEach((el, k) => { el.style.transitionDelay = `${k * 20}ms`; el.classList.add('discarding'); });
  endTurn(c);
  await afterAction(c, true);
}

async function afterAction(c, enemyPhase) {
  App.busy = true;
  const log = drainLog(c);
  try { await animate(log, enemyPhase); } catch (e) { console.warn(e); }
  App.busy = false;
  save();
  if (c.phase === 'won' || c.phase === 'lost') { await concludeCombat(); return; }
  render();
}

let concluding = false;
async function concludeCombat() {
  if (concluding) return;
  const run = App.run;
  const c = run.combat;
  if (!c || (c.phase !== 'won' && c.phase !== 'lost')) return;
  concluding = true;
  App.busy = true;
  try {
    if (c.phase === 'won') { sfx('win'); await banner(t('Victory'), '胜', 'win', 900); }
    else { sfx('lose'); await banner(t('Your life ends here'), '身死道消', 'lose', 1700); }
    finishCombat(run);
    setMood('calm');
    save();
  } finally { App.busy = false; concluding = false; }
  render();
}

// ------------------------------------------------------------ animation
function entEl(key) { return key === 'p' ? $('.entity.player') : $(`.entity[data-uid="${key}"]`); }

function setBar(key, hp, guard) {
  const el = entEl(key);
  if (!el) return;
  const max = key === 'p' ? App.run.combat.player.maxHp : (App.run.combat.enemies.find((e) => e.uid === key) || {}).maxHp || 1;
  const fill = el.querySelector('.hpbar .fill');
  if (fill) fill.style.width = Math.max(0, (hp / max) * 100) + '%';
  const tx = el.querySelector('.hptext');
  if (tx) tx.textContent = `${Math.max(0, hp)} / ${max}`;
  if (guard !== undefined) {
    let gb = el.querySelector('.guard-badge');
    if (guard > 0) {
      if (!gb) { gb = h('span.guard-badge', null, icon('bordered-shield'), ''); el.querySelector('.medallion').appendChild(gb); }
      gb.lastChild.textContent = String(guard);
    } else if (gb) gb.remove();
  }
}

async function animate(log, enemyPhase) {
  const c = App.run.combat;
  let lastEact = null;
  for (const e of log) {
    switch (e.k) {
      case 'dmg': {
        const el = entEl(e.to);
        setBar(e.to, e.hp, e.guard);
        if (e.n > 0) {
          const big = e.n >= (e.to === 'p' ? c.player.maxHp : 50 * c.potency) * 0.2;
          floatText(el, `-${e.n}`, e.to === 'p' ? 'dmg-p' : big ? 'dmg big' : 'dmg');
          shake(el, big);
          if (e.attack && e.to !== 'p') slash(el);
          sfx(e.to === 'p' ? 'hurt' : big ? 'bighit' : 'hit');
        }
        if (e.blocked > 0) floatText(el, `${e.blocked}`, 'blocked');
        await wait(enemyPhase ? 120 : 70);
        break;
      }
      case 'guard': { const el = entEl(e.to); setBar(e.to, e.to === 'p' ? c.player.hp : (c.enemies.find((x) => x.uid === e.to) || {}).hp, e.guard); floatText(el, `+${e.n}`, 'guard'); if (e.to === 'p') sfx('guard'); await wait(40); break; }
      case 'heal': { const el = entEl(e.to); setBar(e.to, e.hp); floatText(el, `+${e.n}`, 'heal'); sfx('heal'); await wait(60); break; }
      case 'status': { if (e.d) { const el = entEl(e.to); const s = STATUSES[e.key]; if (s && el) floatText(el, `${stLabel(e.key)} ${e.d > 0 ? '+' : ''}${e.d}`, 'st ' + s.kind); await wait(30); } break; }
      case 'eact': {
        const el = entEl(e.uid);
        if (lastEact) await wait(260);
        if (el) { el.classList.add('acting'); setTimeout(() => el.classList.remove('acting'), 500); }
        if (e.name) { const en = c.enemies.find((x) => x.uid === e.uid); floatText(el, en ? moveName(en.id, e.move, e.name) : e.name, 'move'); }
        lastEact = e;
        await wait(200);
        break;
      }
      case 'stunned': { floatText(entEl(e.uid), t('Dazed!'), 'move'); await wait(200); break; }
      case 'death': { const el = entEl(e.uid); if (el) { el.classList.add('dying'); inkBurst(el, 'var(--crimson)'); } await wait(160); break; }
      case 'conf': {
        const cf = CONFLUENCES.find((x) => x.id === e.id);
        const first = !App.meta.codex.confs[e.id];
        sfx('conf');
        await confluenceFX(isZh() ? '' : e.name, e.zh);
        if (first) { codexSee(App.meta, 'confs', e.id); toast(t('Inscribed on the Page: {name}', { name: tn(cf) }), 2600); save(); }
        break;
      }
      case 'blossom': { sfx('breakthrough'); await banner(t('The Dao Blossoms'), '道花开', 'blossom', 1200); break; }
      case 'omen': { floatText($('.entity.player'), e.ok ? `${t('Lucky!')} ${e.chance}%` : `${t('Unlucky')} ${e.chance}%`, e.ok ? 'omen-good' : 'omen-bad'); sfx('omen'); await wait(140); break; }
      case 'turn': { if (e.turn > 1) { sfx('turn'); } break; }
      case 'qi': pulse($('.qi-orb')); break;
      case 'gaze': pulse($('.tb-stat.gaze')); break;
      case 'summon': { floatText($('.entity.player'), `+ ${tn(SPIRITS[e.id])}`, 'summon'); await wait(60); break; }
      case 'sacrifice': { floatText($('.entity.player'), `✝ ${tn(SPIRITS[e.id])}`, 'st debuff'); break; }
      case 'delayed': { floatText($('.timeline') || $('.entity.player'), `⧗ ${tx(e.label)}`, 'move'); await wait(160); break; }
      case 'schedule': { floatText($('.entity.player'), `⧗ ${t('in {n}', { n: e.in })}`, 'st buff'); break; }
      case 'offer': { floatText($('.entity.player'), `${t('Offer')} ${e.n}`, 'dmg-p'); break; }
      case 'text': toast(tx(e.msg), 2200); break;
      case 'pill': { const P = PILLS[e.id]; floatText($('.entity.player'), tn(P), e.revive ? 'omen-good' : 'summon'); if (e.revive) { sfx('breakthrough'); await banner(t('Nirvana'), '涅槃', 'blossom', 1100); } await wait(120); break; }
      case 'sever': { const el = entEl(e.uid); if (el) { slash(el); inkBurst(el, 'var(--gold)'); } sfx('bighit'); await wait(250); break; }
      default: break;
    }
  }
  if (enemyPhase) await wait(150);
}
