// Non-combat run screens.
import { h } from '../dom.js';
import { App, registerScreen, render, save, setRun, showDeck, modal, closeModal, onKey, showChronicle } from '../app.js';
import { CARDS, RELICS, REALMS, PATHS, LAWS, DOMAINS, EVENTS, ENEMIES, PILLS } from '../../data/index.js';
import * as R from '../../core/run.js';
import { renderCard } from '../cardview.js';
import { breakthroughFX, banner, toast } from '../fx.js';
import { sfx, setMood, setRealm } from '../audio.js';
import { concludeLife } from '../../core/meta.js';
import { clearRun } from '../../core/save.js';
import { t, tn, tz, ct, cto, tx, isZh } from '../../i18n.js';
import { icon, realmArt, endArt, nodeArt, relicArt, pillArt, eventArt } from '../art.js';

const act = (fn) => (...a) => { const r = fn(...a); save(); render(); return r; };

const NODE = {
  battle: ['斗', 'Battle', 'Foes of this realm.'],
  elite: ['煞', 'Elite', 'A dangerous foe. Defeat it for a treasure.'],
  event: ['缘', 'Encounter', 'Fate — fortune or calamity.'],
  market: ['市', 'Market', 'Buy techniques and treasures; pay to forget a technique.'],
  rest: ['关', 'Seclusion', 'Recuperate, refine a technique, or contemplate your Dao.'],
  secret: ['秘', 'Secret Realm', 'A hidden place of great reward and great risk.'],
  enforcer: ['罚', 'Heaven\'s Enforcer', 'Heaven\'s Gaze has fallen here. An Enforcer of the Ordinance waits.'],
  ambush: ['伏', 'Ambush', 'Someone has been hunting you.'],
};

// ------------------------------------------------------------ remember (start-of-life technique)
registerScreen('remember', (root) => {
  const run = App.run;
  const opts = run.rememberOptions || [];
  root.appendChild(h('div.panel.center', null,
    h('h2', null, t('A technique surfaces from a former life')),
    h('p.dim', null, t('The Page lets one memory through. Choose it, or let it sink.')),
    h('div.card-row', null, opts.map((id) => renderCard({ id }, { run, onClick: act(() => R.rememberTechnique(run, id)) }))),
    h('button.btn.ghost', { onclick: act(() => R.rememberTechnique(run, null)) }, t('Let it sink'))));
});

// ------------------------------------------------------------ map
registerScreen('map', (root) => {
  const run = App.run;
  setMood('calm');
  setRealm(run.realm);
  const Rm = REALMS[run.realm - 1];
  const m = run.map;
  const avail = R.availableNodes(run);
  const isAvail = (li, i) => avail.some((a) => a.li === li && a.i === i);
  const head = h('div.map-head', null,
    h('div.realm-title', null, h('span.big-glyph.zh-seal', null, Rm.glyph), icon(realmArt(Rm.id), 'big-emblem num-seal'), h('div', null, h('h2', null, `${tn(Rm)} `, h('span.zh', null, tz(Rm))), h('p.lore', null, ct('realms', Rm.id, 'lore', Rm.lore)))),
    h('div.realm-info', null,
      h('p', null, h('b', null, t('Realm power: ')), ct('realms', Rm.id, 'power', Rm.power)),
      Rm.perfect ? h('p', { class: Rm.perfect.check(run) ? 'ok' : 'dim' }, h('b', null, t('Perfect Breakthrough: ')), ct('realms', Rm.id, 'perfect', Rm.perfect.text), Rm.perfect.check(run) ? ' ✓' : '') : null,
      h('p.dim.small', null, t('Cultivation ×{p} · {q} Qi · Foes ×{h} HP', { p: Rm.potency, q: Rm.qi, h: Rm.hpMul }))));
  const layers = m.layers.slice();
  const mapEl = h('div.map');
  // tribulation at the top
  const tribAvail = avail.some((a) => a.li === 'trib');
  const T = ENEMIES[Rm.tribulation];
  mapEl.appendChild(h('div.map-layer.trib', null, h('button', {
    class: 'node trib' + (tribAvail ? ' avail' : ''), disabled: !tribAvail,
    'data-tip': 'txt:' + encodeURIComponent(`<b>${ct('enemies', Rm.tribulation, 'title', T.title) || t('Tribulation')}${t(': ')}${tn(T)}</b><br>${ct('enemies', Rm.tribulation, 'lore', T.lore || '')}<br><i>${t('Survive it to break through to {to}.', { to: run.realm < 9 ? tn(REALMS[run.realm]) : t('the summit') })}</i>`),
    onclick: act(() => R.chooseNode(run, 'trib', 0)),
  }, icon(nodeArt('trib'), 'ng'), h('span.nl', null, t('Tribulation')))));
  for (let li = layers.length - 1; li >= 0; li--) {
    const row = h('div.map-layer', { 'data-li': li }, layers[li].map((node) => {
      const [g, label, desc] = NODE[node.type] || ['?', node.type, ''];
      const here = m.pos && m.pos.li === li && m.pos.i === node.i;
      const av = isAvail(li, node.i);
      return h('button', {
        class: `node n-${node.type}` + (av ? ' avail' : '') + (node.done ? ' done' : '') + (here ? ' here' : ''),
        disabled: !av, 'data-li': li, 'data-i': node.i,
        'data-tip': 'txt:' + encodeURIComponent(`<b>${t(label)}</b><br>${t(desc)}`),
        onclick: () => { act(() => R.chooseNode(run, li, node.i))(); },
      }, icon(nodeArt(node.type), 'ng'), h('span.nl', null, t(label)));
    }));
    mapEl.appendChild(row);
  }
  const wrap = h('div.map-wrap', null, h('svg.map-lines', { xmlns: 'http://www.w3.org/2000/svg' }), mapEl);
  root.appendChild(head);
  root.appendChild(wrap);
  const future = run.future.filter((f) => !f.done);
  root.appendChild(h('div.map-foot', null,
    h('button.btn.ghost', { onclick: () => showChronicle(run) }, t('Chronicle')),
    future.length ? h('span.dim.small', null, t(future.length > 1 ? 'Fate is gathering: {n} consequences await you.' : 'Fate is gathering: {n} consequence await you.', { n: future.length })) : null,
    run.gaze >= 30 ? h('span.warn.small', null, t('Heaven\'s Gaze rests on you: Enforcers roam, tribulations grow harsher.')) : null));
  requestAnimationFrame(() => drawLines(wrap, run));
  onKey((e) => {
    const n = Number(e.key);
    if (n >= 1 && n <= avail.length) { const a = avail[n - 1]; act(() => R.chooseNode(run, a.li, a.i))(); }
  });
});

function drawLines(wrap, run) {
  const svg = wrap.querySelector('svg');
  if (!svg) return;
  const wr = wrap.getBoundingClientRect();
  svg.setAttribute('width', wr.width); svg.setAttribute('height', wr.height);
  const m = run.map;
  const center = (el) => { const r = el.getBoundingClientRect(); return [r.left - wr.left + r.width / 2, r.top - wr.top + r.height / 2]; };
  let paths = '';
  for (let li = 0; li < m.layers.length; li++) {
    for (const node of m.layers[li]) {
      const a = wrap.querySelector(`.node[data-li="${li}"][data-i="${node.i}"]`);
      if (!a) continue;
      const targets = li === m.layers.length - 1 ? [wrap.querySelector('.node.trib')] : node.links.map((i) => wrap.querySelector(`.node[data-li="${li + 1}"][data-i="${i}"]`));
      for (const b of targets) {
        if (!b) continue;
        const [x1, y1] = center(a), [x2, y2] = center(b);
        const mx = (x1 + x2) / 2 + (Math.sin(x1 + y2) * 14);
        const walked = node.done && (b.classList.contains('done') || b.classList.contains('here'));
        paths += `<path d="M${x1},${y1} Q${mx},${(y1 + y2) / 2} ${x2},${y2}" class="${walked ? 'walked' : ''}"/>`;
      }
    }
  }
  svg.innerHTML = paths;
}

// ------------------------------------------------------------ reward
registerScreen('reward', (root) => {
  const run = App.run;
  const rw = run.reward;
  const title = t({ boss: 'The Tribulation Passes', elite: 'Spoils of Battle', battle: 'Spoils of Battle', contemplate: 'Contemplation', event: 'A Gift of Fate' }[rw.kind] || 'Spoils');
  const newConfs = (run.newConfs || []);
  run.newConfs = [];
  root.appendChild(h('div.panel.center.reward', null,
    h('h2', null, title),
    rw.stones ? h('p.gain', null, h('i', null, '◈'), t(' +{n} spirit stones', { n: rw.stones })) : null,
    rw.purged ? h('p.gain', null, t('Your Afflictions are purged.')) : null,
    rw.relic ? h('div.relic-offer', { class: rw.relicTaken ? 'taken' : '' },
      h('span.relic-big', null, icon(relicArt(rw.relic, RELICS[rw.relic]))),
      h('div', null, h('b', null, tn(RELICS[rw.relic])), ' ', h('span.zh', null, tz(RELICS[rw.relic])), h('p', null, ct('relics', rw.relic, 'text', RELICS[rw.relic].text))),
      rw.relicTaken ? h('span.dim', null, t('Taken')) : h('button.btn', { onclick: act(() => { R.takeRewardRelic(run); sfx('relic'); }) }, t('Take'))) : null,
    rw.bossRelics ? h('div.boss-offer', null,
      h('h3', null, t(rw.bossTaken ? 'A boss treasure claimed' : 'The Tribulation leaves treasures behind — take one')),
      rw.bossRelics.map((id) => h('div.relic-offer', { class: rw.bossTaken ? (rw.bossTaken === id ? 'taken chosen' : 'taken') : '' },
        h('span.relic-big', null, icon(relicArt(id, RELICS[id]))),
        h('div', null, h('b', null, tn(RELICS[id])), ' ', h('span.zh', null, tz(RELICS[id])), h('p', null, ct('relics', id, 'text', RELICS[id].text))),
        rw.bossTaken ? (rw.bossTaken === id ? h('span.dim', null, t('Taken')) : null) : h('button.btn', { onclick: act(() => { R.takeBossRelic(run, id); sfx('relic'); }) }, t('Take'))))) : null,
    rw.pill ? h('div.relic-offer', { class: rw.pillTaken ? 'taken' : '' },
      h('span', { class: `pill big tier-${PILLS[rw.pill].tier}` }, icon(pillArt(rw.pill))),
      h('div', null, h('b', null, tn(PILLS[rw.pill])), ' ', h('span.zh', null, tz(PILLS[rw.pill])), h('p', null, ct('pills', rw.pill, 'text', PILLS[rw.pill].text))),
      rw.pillTaken ? h('span.dim', null, t('Taken')) : R.pillRoom(run) ? h('button.btn', { onclick: act(() => { R.takeRewardPill(run); sfx('pill'); }) }, t('Take')) : h('span.dim.small', null, t('Pill slots full'))) : null,
    rw.cards.length ? h('h3', null, rw.cardTaken ? t('Technique learned') : t('Choose a technique')) : null,
    rw.cards.length && !rw.cardTaken ? h('div.card-row', null, rw.cards.map((id) => renderCard({ id }, { run, discovered: App.meta.codex.confs, onClick: act(() => { R.takeRewardCard(run, id); sfx('card', 3); }) }))) : null,
    h('div.row', null,
      !rw.cardTaken && run.rerolls > 0 && rw.cards.length ? h('button.btn.ghost', { onclick: act(() => R.rerollReward(run)) }, t('Reroll ({n})', { n: run.rerolls })) : null,
      h('button.btn', { onclick: act(() => R.leaveReward(run)) }, t(rw.cardTaken || !rw.cards.length ? 'Continue' : 'Skip'))),
  ));
  for (const id of newConfs) void id;
  onKey((e) => { if (e.key === 'Enter') act(() => R.leaveReward(run))(); const n = Number(e.key); if (!rw.cardTaken && n >= 1 && n <= rw.cards.length) act(() => R.takeRewardCard(run, rw.cards[n - 1]))(); });
});

// ------------------------------------------------------------ event
registerScreen('event', (root) => {
  const run = App.run;
  const ev = EVENTS.find((e) => e.id === run.event.id);
  const done = run.event.done;
  // Chinese overlay: page text / choices may be strings or functions of the event api, like the English ones
  const zev = cto('events', ev.id);
  const zpg = zev && zev.pages && zev.pages[run.event.page];
  const zv = (v, en) => (v == null || v === '' ? tx(en) : typeof v === 'function' ? v(R.eventApi(run)) : v);
  const text = zv(zpg && zpg.text, R.eventText(run));
  const chz = (ch, k) => zv(zpg && zpg.choices && zpg.choices[ch.i] && zpg.choices[ch.i][k], k ? ch.hint : ch.text);
  root.appendChild(h('div.panel.event', null,
    h('div.event-art', null, icon(eventArt(ev.id, ev), 'event-pic'), h('span.event-glyph.zh', null, ev.glyph || '缘')),
    h('div.event-body', null,
      h('h2', null, zev ? zev.title || ev.zh : ev.title, ' ', h('span.zh', null, zev ? '' : ev.zh || '')),
      ev.secret ? h('p.tag', null, t('Secret Realm')) : null,
      h('p.event-text', null, text),
      run.event.result ? h('p.event-result', null, tx(run.event.result)) : null,
      done
        ? h('button.btn', { onclick: act(() => R.leaveEvent(run)) }, t('Continue'))
        : h('div.choices', null, R.eventChoices(run).map((ch) => h('button', { class: 'choice' + (ch.ok ? '' : ' locked'), disabled: !ch.ok, onclick: act(() => { R.chooseEvent(run, ch.i); }) },
          h('span.ct', null, chz(ch, 0)), ch.hint ? h('span.ch', null, chz(ch, 1)) : null))))));
  onKey((e) => {
    if (done && e.key === 'Enter') return act(() => R.leaveEvent(run))();
    const n = Number(e.key);
    const chs = R.eventChoices(run);
    if (!done && n >= 1 && n <= chs.length && chs[n - 1].ok) act(() => R.chooseEvent(run, chs[n - 1].i))();
  });
});

// ------------------------------------------------------------ market
registerScreen('market', (root) => {
  const run = App.run;
  const m = run.market;
  const price = (p) => h('span', { class: 'price' + (run.stones >= p ? '' : ' poor') }, `◈ ${p}`);
  root.appendChild(h('div.panel.market', null,
    h('h2', null, t('Tide Market Caravan '), h('span.zh', null, isZh() ? '' : '潮市')),
    h('p.dim', null, t(m.black ? 'A merchant recognizes your infamy and opens a hidden drawer.' : 'Silk awnings, haggling voices, and the smell of pill smoke.')),
    h('div.shop-cards', null, m.cards.map((it, i) => h('div', { class: 'shop-item' + (it.sold ? ' sold' : '') },
      renderCard({ id: it.id }, { run, discovered: App.meta.codex.confs, onClick: it.sold ? null : act(() => { if (R.buy(run, 'card', i)) sfx('coin', 40); else toast(t('Not enough spirit stones.')); }) }),
      it.sold ? h('span.dim', null, t('Sold')) : price(it.price)))),
    h('div.shop-row', null,
      m.relics.map((it, i) => h('button', { class: 'shop-relic' + (it.sold ? ' sold' : ''), disabled: it.sold, 'data-tip': 'relic:' + it.id, onclick: act(() => { if (!R.buy(run, 'relic', i)) toast(t('Not enough spirit stones.')); else { sfx('coin', 40); sfx('relic'); } }) },
        h('span.relic-big', null, icon(relicArt(it.id, RELICS[it.id]))), h('span', null, tn(RELICS[it.id])), it.sold ? h('span.dim', null, t('Sold')) : price(it.price))),
      h('button', { class: 'shop-relic service' + (m.removed ? ' sold' : ''), disabled: m.removed, onclick: act(() => { if (!R.buy(run, 'remove')) toast(t('Not enough spirit stones.')); }) },
        h('span.relic-big', null, icon('burning-book')), h('span', null, t('Forget a technique')), m.removed ? h('span.dim', null, t('Done')) : price(m.removePrice)),
      (m.pills || []).map((it, i) => h('button', { class: 'shop-relic shop-pill' + (it.sold ? ' sold' : ''), disabled: it.sold, 'data-tip': 'pill:' + it.id, onclick: act(() => { if (!R.pillRoom(run)) toast(t('Your pill slots are full.')); else if (!R.buy(run, 'pill', i)) toast(t('Not enough spirit stones.')); else sfx('coin', 40); }) },
        h('span', { class: `pill big tier-${PILLS[it.id].tier}` }, icon(pillArt(it.id))), h('span', null, tn(PILLS[it.id])), it.sold ? h('span.dim', null, t('Sold')) : price(it.price))),
      m.forbidden ? h('div', { class: 'shop-item forbidden' + (m.forbidden.sold ? ' sold' : '') },
        renderCard({ id: m.forbidden.id }, { run, onClick: m.forbidden.sold ? null : act(() => { if (!R.buy(run, 'forbidden')) toast(t('Not enough spirit stones.')); }) }),
        h('span.warn.small', null, t('Forbidden: +4 Gaze, +1 Infamy')), m.forbidden.sold ? h('span.dim', null, t('Sold')) : price(m.forbidden.price)) : null),
    h('button.btn', { onclick: act(() => R.leaveMarket(run)) }, t('Leave'))));
});

// ------------------------------------------------------------ rest
registerScreen('rest', (root) => {
  const run = App.run;
  const rs = run.rest;
  const used = rs.used || [];
  const heal = Math.round(run.maxHp * 0.3);
  root.appendChild(h('div.panel.center.rest', null,
    h('div.rest-art', null, icon('meditation')),
    h('h2', null, t('Closed-Door Seclusion '), h('span.zh', null, isZh() ? '' : '闭关')),
    rs.lines && rs.lines.length ? h('p.event-result', null, rs.lines.map(tx).join(' ')) : rs.done ? h('p.event-result', null, tx(rs.result || 'You emerge.')) : null,
    !rs.done && R.restActions(run) > 1 ? h('p.small.dim', null, t('Actions left here: {n}', { n: R.restActions(run) - (rs.used || []).length })) : null,
    rs.done ? null : h('div.choices.wide', null,
      h('button.choice', { disabled: !R.canRecuperate(run) || used.includes('heal'), onclick: act(() => R.restAction(run, 'heal')) }, h('span.ct', null, t('Recuperate '), h('span.zh', null, isZh() ? '' : '调息')), h('span.ch', null, R.canRecuperate(run) ? t('Heal {n} HP', { n: heal }) : t('Sealed by the Shackle of the Ordinance'))),
      h('button.choice', { disabled: !R.promptCandidates(run, 'refine').length || used.includes('refine'), onclick: act(() => R.restAction(run, 'refine')) }, h('span.ct', null, t('Refine '), h('span.zh', null, isZh() ? '' : '精炼')), h('span.ch', null, t(run.realm >= 3 ? 'Refine a technique (some may branch two ways)' : 'Refine a technique'))),
      h('button.choice', { onclick: act(() => R.restAction(run, 'contemplate')) }, h('span.ct', null, t('Contemplate '), h('span.zh', null, isZh() ? '' : '参悟')), h('span.ch', null, t('Choose a technique of your {p} path', { p: tn(PATHS[R.mainPath(run) || 'neutral']) })))),
    rs.done ? h('button.btn', { onclick: act(() => R.leaveRest(run)) }, t('Emerge')) : null));
});

// ------------------------------------------------------------ prompt (deck selection)
registerScreen('prompt', (root) => {
  const run = App.run;
  const pr = run.prompt;
  const titles = { remove: 'Forget a technique', refine: 'Refine a technique', transform: 'Transform a technique', duplicate: 'Duplicate a technique' };
  const cands = R.promptCandidates(run, pr.kind);
  const grid = h('div.card-grid');
  for (const inst of cands) {
    const d = CARDS[inst.id];
    if (pr.kind === 'refine' && d.upgrades) {
      const branches = Object.keys(d.upgrades).filter((k) => k === 'a' || run.realm >= 3);
      grid.appendChild(renderCard(inst, { run, onClick: () => previewRefine(inst, branches) }));
    } else grid.appendChild(renderCard(inst, { run, onClick: act(() => R.resolvePrompt(run, inst.uid)) }));
  }
  root.appendChild(h('div.panel', null,
    h('h2', null, t(titles[pr.kind]) + (pr.count > 1 ? t(' ({n} remaining)', { n: pr.count }) : '')),
    cands.length ? grid : h('p.dim', null, t('Nothing qualifies.')),
    h('button.btn.ghost', { onclick: act(() => R.resolvePrompt(run, null)) }, t('Skip'))));

  function previewRefine(inst, branches) {
    const body = h('div.refine-preview', null,
      h('div.col', null, h('p.dim', null, t('Now')), renderCard(inst, { run })),
      h('div.arrow', null, '→'),
      branches.map((b) => h('div.col', null, h('p.dim', null, branches.length > 1 ? t('Path {b}', { b: b.toUpperCase() }) : t('Refined')),
        renderCard({ ...inst, up: b }, { run, onClick: () => { closeModal(); R.resolvePrompt(run, inst.uid, b); sfx('heal'); save(); render(); } }))));
    modal(body, { title: t('Choose the refinement'), cls: 'wide' });
  }
});

// ------------------------------------------------------------ breakthrough
registerScreen('breakthrough', (root) => {
  const run = App.run;
  const bt = run.breakthrough;
  const T = REALMS[bt.to - 1];
  if (!bt.shown) {
    bt.shown = true; save();
    sfx('breakthrough');
    setRealm(T.n);
    breakthroughFX(T, bt.perfect).then(() => render());
    root.appendChild(h('div.bt-hold'));
    return;
  }
  const choice = bt.choice;
  let choiceEl = null;
  if (choice) {
    const opts = choice.options.map((id) => {
      let name, zh, text;
      if (choice.kind === 'seed') { name = `Seed of ${PATHS[id].name}`; zh = PATHS[id].zh + '种'; text = ct('paths', id, 'desc', PATHS[id].desc); }
      if (choice.kind === 'law') { ({ name, zh } = LAWS[id]); text = ct('laws', id, 'text', LAWS[id].text); }
      if (choice.kind === 'domain') { ({ name, zh } = DOMAINS[id]); text = ct('domains', id, 'text', DOMAINS[id].text); }
      return h('button.choice.big', { onclick: act(() => R.completeBreakthrough(run, id)) }, h('span.ct', null, tn({ name, zh }), ' ', h('span.zh', null, tz({ zh }))), h('span.ch', null, text));
    });
    choiceEl = h('div', null, h('h3', null, t({ seed: 'Plant your Dao Seed', law: 'Choose the Law you will bear', domain: 'Unfurl your Domain' }[choice.kind])), h('div.choices', null, opts));
  }
  root.appendChild(h('div.panel.center.breakthrough', null,
    h('div.bt-static-glyph.zh-seal', null, T.glyph), icon(realmArt(T.id), 'bt-emblem num-seal'),
    h('h1', null, tn(T), ' ', h('span.zh', null, tz(T))),
    bt.perfect ? h('p.perfect', null, t('Perfect Breakthrough — Heaven grants you a treasure.')) : null,
    h('p.lore', null, ct('realms', T.id, 'lore', T.lore)),
    h('div.bt-gains', null,
      h('p', null, h('b', null, t('Realm power: ')), ct('realms', T.id, 'power', T.power)),
      h('p', null, t('Cultivation ×{a} → ×{b}. Max HP +{hp}. Your body is restored.', { a: REALMS[bt.from - 1].potency, b: T.potency, hp: T.maxHpGain })),
      h('p.warn', null, t('Heaven\'s Gaze rises.'))),
    choiceEl || h('button.btn.big', { onclick: act(() => R.completeBreakthrough(run)) }, t('Step into the new realm'))));
});

// ------------------------------------------------------------ summit
registerScreen('summit', (root) => {
  const run = App.run;
  const ready = R.trueEndingReady(run);
  root.appendChild(h('div.panel.center.summit', null,
    h('div.bt-static-glyph', null, '尊'),
    h('h1', null, t('The Summit of the Nine Realms')),
    h('p.lore', null, t('The Heavenly Scribe lies broken. Above you there is only the Ledger itself, open, waiting. A seat has been prepared for you — carved, you notice, long before you were born.')),
    h('div.choices', null,
      h('button.choice.big', { onclick: act(() => R.summitChoice(run, 'ascend')) }, h('span.ct', null, t('Take the Sovereign\'s seat')), h('span.ch', null, t('End this life in triumph. Your name will be written as Sovereign — written, all the same.'))),
      h('button', { class: 'choice big' + (ready ? '' : ' locked'), disabled: !ready, onclick: act(() => R.summitChoice(run, 'tear')) },
        h('span.ct', null, t('Tear the Ledger')),
        h('span.ch', null, t(ready ? 'Heaven\'s full Gaze is upon you, and you hold a piece of its book. Tear the rest.' : 'The Page is silent. Something is missing — a piece of Heaven\'s own book, and Heaven\'s undivided attention.')))),
  ));
});

// ------------------------------------------------------------ end of a life
registerScreen('end', (root) => {
  const run = App.run;
  if (!run.endSummary) {
    run.endSummary = concludeLife(App.meta, run);
    clearRun();
    save();
  }
  const s = run.endSummary;
  const out = run.end.outcome;
  const Rm = REALMS[run.realm - 1];
  const head = out === 'death'
    ? [h('h1.death', null, t('The Page Remembers')), h('p.lore', null, t('Life {n} ended in the {realm} realm, slain by {by}. Time folds. The dawn of your Awakening returns — but the Page has one more line on it.', { n: run.lifeNo, realm: tn(Rm), by: tx(run.deathBy) }))]
    : out === 'transcend'
      ? [h('h1.gold', null, t('Unwritten')), h('p.lore', null, t('The Ledger tears like old silk. For the first time since the world began, a being exists whose fate no one wrote. On the Unwritten Page, in your own hand, there is finally a name.'))]
      : [h('h1.gold', null, t('Sovereign')), h('p.lore', null, t('You sit upon the summit of the Nine Realms. The world bows. Somewhere, a brush writes your title into the Ledger, as it was always going to.'))];
  root.appendChild(h('div.panel.center.end', null,
    h('div.bt-static-glyph.zh-seal', { class: out === 'death' ? 'death' : 'gold' }, out === 'death' ? '死' : out === 'transcend' ? '无' : '尊'), icon(endArt(out), 'bt-emblem num-seal' + (out === 'death' ? ' death' : '')),
    ...head,
    s.title ? h('div.title-card', null, h('div.tz', null, s.title.zh), h('div.te', null, isZh() ? '' : s.title.name), h('p', null, tx(s.title.epitaph))) : null,
    h('div.ink-tally', null, h('h3', null, t('Ink written onto the Page')), s.lines.map(([l, n]) => h('div.tally-line', null, h('span', null, tx(l)), h('b', null, `+${n}`))), h('div.tally-line.total', null, h('span', null, t('Total')), h('b', null, `+${s.ink} ${t('Ink')}`))),
    s.unlocked.length ? h('div.unlocks', null, s.unlocked.map((u) => h('p.unlock', null, '✦ ', tx(u)))) : null,
    h('div.stats-row', null,
      stat('Foes slain', run.stats.kills), stat('Greatest blow', run.stats.maxHit), stat('Confluences', run.confFound.length), stat('Heaven\'s Gaze', run.gaze), stat('Techniques', run.deck.length)),
    h('div.row', null,
      h('button.btn.big', { onclick: () => { setRun(null); App.view = 'page'; render(); } }, t('To the Unwritten Page')),
      h('button.btn', { onclick: () => { setRun(null); App.view = 'newlife'; render(); } }, t('Begin anew')))));
  function stat(l, v) { return h('div.stat', null, h('b', null, String(v)), h('span', null, t(l))); }
});

void banner; void showDeck;
