// Out-of-run screens: title, new life, the Unwritten Page, Codex, Chronicle of lives, settings.
import { icon, INTRO_ART, endArt, pathArt, relicArt, enemyArt, decreeArt } from '../art.js';
import { h } from '../dom.js';
import { App, registerScreen, render, save, setRun, applySettings, modal, closeModal, confirmDialog } from '../app.js';
import { CARDS, CARD_LIST, RELICS, ORIGINS, CONSTITUTIONS, CONFLUENCES, ENEMIES, PATHS, REALMS, DECREES, DECREE_LIST, DECREE_MAX, DECREE_UNLOCK_LIVES } from '../../data/index.js';
import { RECOLLECTIONS, ACHIEVEMENTS } from '../../data/recollections.js';
import { newRun } from '../../core/run.js';
import { availableOrigins, availableConsts, buyRecollection, canBuyRecollection, rememberedPool, codexCounts, SCRUTINY_TEXT, decreesUnlocked, dailyDecrees } from '../../core/meta.js';
import { Rng, makeRngState, newSeed } from '../../core/rng.js';
import { renderCard } from '../cardview.js';
import { resetAll, exportSave, importSave } from '../../core/save.js';
import { sfx, setMood } from '../audio.js';
import { t, tn, tz, ct, tx, isZh } from '../../i18n.js';

// ------------------------------------------------------------ title
registerScreen('title', (root) => {
  setMood('calm');
  const m = App.meta;
  const hasRun = App.run && App.run.screen !== 'end';
  const today = new Date().toISOString().slice(0, 10);
  root.appendChild(h('div.title-screen', null,
    h('div.mountains'),
    h('div.title-block', null,
      h('h1.game-title', null, h('span.zh', null, '无命录'), h('span.en', null, 'UNWRITTEN')),
      h('p.tagline', null, t('Heaven may ordain your destiny. It shall not dictate your conclusion.')),
      h('div.title-menu', null,
        hasRun ? h('button.btn.big', { onclick: () => { App.view = 'run'; render(); } }, t('Continue'), h('small', null, t(' · {realm}, life {n}', { realm: tn(REALMS[App.run.realm - 1]), n: App.run.lifeNo }))) : null,
        h('button.btn.big', { onclick: () => startNewLifeFlow() }, t('New Life')),
        h('button.btn', { onclick: () => startDaily() }, t('Daily Trial'), m.daily[today] ? h('small', null, t(' · best: realm {n}', { n: m.daily[today].realm })) : null),
        h('div.row', null,
          h('button.btn.ghost', { onclick: () => { App.view = 'page'; render(); } }, t('The Unwritten Page'), m.ink ? h('small', null, t(' · {n} Ink', { n: m.ink })) : null),
          h('button.btn.ghost', { onclick: () => { App.view = 'codex'; render(); } }, t('Codex')),
          h('button.btn.ghost', { onclick: () => { App.view = 'history'; render(); } }, t('Chronicle')),
          h('button.btn.ghost', { onclick: () => { App.returnTo = 'title'; App.view = 'settings'; render(); } }, t('Settings')))),
      m.lives ? h('p.dim.small', null, `${t(m.lives === 1 ? '{n} life lived' : '{n} lives lived', { n: m.lives })} · ${t('deepest realm: {r}', { r: m.best.realm ? tn(REALMS[m.best.realm - 1]) : '—' })}${m.titles.length ? ' · ' + (isZh() ? m.titles[0].zh : m.titles[0].name) : ''}`) : null)));

  function startNewLifeFlow(force) {
    if (hasRun && !force) { confirmDialog(t('A life is already in progress. Abandon it and begin a new one? (It will not be recorded.)'), t('Begin anew'), () => startNewLifeFlow(true)); return; }
    if (!m.seen.intro) { App.view = 'intro'; render(); return; }
    if (m.lives === 0) { beginLife({ origin: 'orphan' }); return; }
    App.view = 'newlife'; render();
  }
  function startDaily(force) {
    if (hasRun && !force) { confirmDialog(t('Abandon your current life for the Daily Trial?'), t('Begin the trial'), () => startDaily(true)); return; }
    const r = new Rng(makeRngState('daily:' + today));
    const origins = Object.keys(ORIGINS).filter((o) => !ORIGINS[o].path || ['sword', 'blood', 'time', 'soul', 'fortune', 'body'].includes(ORIGINS[o].path));
    const consts = Object.keys(CONSTITUTIONS);
    beginLife({ seed: 'DAILY-' + today, daily: today, origin: r.pick(origins), constitution: r.pick(consts), scrutiny: 2, allPaths: true, decrees: dailyDecrees(today) });
  }
});

export function beginLife(o) {
  const meta = App.meta;
  let remembered = null;
  if (meta.unlocked.recollections.remembered_technique) {
    const pool = rememberedPool(meta);
    if (pool.length) { const r = new Rng(makeRngState((o.seed || newSeed()) + ':remember')); remembered = r.sample(pool, 3); }
  }
  const run = newRun(meta, { ...o, remembered });
  if (o.allPaths) run.unlockedPaths = ['sword', 'blood', 'time', 'soul', 'fortune', 'body'];
  setRun(run);
  sfx('gong');
  App.view = 'run';
  render();
}

// ------------------------------------------------------------ intro (first time only, short)
registerScreen('intro', (root) => {
  const lines = [
    'Every life is written in the Ledger of Heaven before it begins.',
    'Yours says you drown in the river at sixteen, nameless, and are forgotten.',
    'But in your dying hand is a page torn from that book — a page with nothing written on it.',
    'Heaven cannot record a death it never wrote. So it begins again.',
  ].map((l) => t(l));
  let i = 0;
  const p = h('p.intro-line');
  const box = h('div.intro', null, h('div.intro-glyph.zh-seal', null, '页'), icon(INTRO_ART, 'intro-emblem num-seal'), p, h('button.btn.ghost', { onclick: next }, t('Continue')), h('button.btn.link', { onclick: done }, t('Skip')));
  root.appendChild(box);
  function show() { p.textContent = lines[i]; p.classList.remove('fade'); void p.offsetWidth; p.classList.add('fade'); }
  function next() { i++; if (i >= lines.length) done(); else show(); }
  function done() { App.meta.seen.intro = true; save(); beginLife({ origin: 'orphan' }); }
  show();
  root.addEventListener('click', (e) => { if (e.target.tagName !== 'BUTTON') next(); });
});

// ------------------------------------------------------------ new life
registerScreen('newlife', (root) => {
  const m = App.meta;
  const st = App.newLife || (App.newLife = { origin: 'orphan', constitution: 'common_root', scrutiny: 0, seed: '', decrees: [] });
  if (!st.decrees) st.decrees = [];
  if (!decreesUnlocked(m)) st.decrees = [];
  const origins = availableOrigins(m);
  if (!origins.includes(st.origin)) st.origin = origins[0];
  const consts = availableConsts(m);
  const lockedOrigins = Object.keys(ORIGINS).filter((o) => !origins.includes(o));
  root.appendChild(h('div.panel.newlife', null,
    h('h2', null, t('Life {n}', { n: m.lives + 1 }), h('span.dim', null, t(' — choose the circumstances of your birth'))),
    h('h3', null, t('Origin')),
    h('div.origin-grid', null, Object.keys(ORIGINS).map((id) => {
      const O = ORIGINS[id];
      const locked = !origins.includes(id);
      return h('button', { class: 'origin' + (st.origin === id ? ' sel' : '') + (locked ? ' locked' : ''), disabled: locked, onclick: () => { st.origin = id; render(); } },
        h('span.og', null, icon(O.path ? pathArt(O.path) : 'wax-seal')),
        h('b', null, locked ? '???' : tn(O)), h('span.zh', null, locked ? '' : tz(O)),
        h('p', null, locked ? t('Not yet remembered.') : ct('origins', id, 'text', O.text)),
        locked ? null : h('p.small.dim', null, `${O.hp} ${t('HP')} · ${O.stones}◈ · ${tn(RELICS[O.relic])}`));
    })),
    lockedOrigins.length ? null : null,
    h('h3', null, t('Constitution')),
    h('div.const-row', null, consts.map((id) => h('button', { class: 'chip' + (st.constitution === id ? ' sel' : ''), 'data-tip': 'const:' + id, onclick: () => { st.constitution = id; render(); } }, tn(CONSTITUTIONS[id]), ' ', h('span.zh', null, tz(CONSTITUTIONS[id]))))),
    h('p.small.dim', null, ct('constitutions', st.constitution, 'text', CONSTITUTIONS[st.constitution].text)),
    m.scrutinyMax > 0 ? h('div', null, h('h3', null, t('Heaven\'s Scrutiny')),
      h('div.const-row', null, Array.from({ length: m.scrutinyMax + 1 }, (_, i) => h('button', { class: 'chip' + (st.scrutiny === i ? ' sel' : ''), onclick: () => { st.scrutiny = i; render(); } }, String(i)))),
      h('p.small.dim', null, SCRUTINY_TEXT.slice(1, st.scrutiny + 1).map(tx).join(' ') || tx(SCRUTINY_TEXT[0]))) : null,
    decreeSection(m, st),
    h('details', null, h('summary', null, t('Seed')), h('input', { type: 'text', placeholder: t('random'), value: st.seed, oninput: (e) => { st.seed = e.target.value.trim().toUpperCase(); } })),
    h('div.row', null,
      h('button.btn.ghost', { onclick: () => { App.view = 'title'; render(); } }, t('Back')),
      h('button.btn.big', { onclick: () => beginLife({ origin: st.origin, constitution: st.constitution, scrutiny: st.scrutiny, seed: st.seed || undefined, decrees: st.decrees.slice() }) }, t('Begin')))));
});

/** Heavenly Decrees: optional rule-bending terms for the coming life (up to DECREE_MAX), each paying bonus Ink. */
function decreeSection(m, st) {
  if (!decreesUnlocked(m)) {
    return h('p.small.dim.decree-locked', null, icon('contract', 'decree-lock-ic'), ' ', t('Heavenly Decrees are offered once you have lived {n} lives.', { n: DECREE_UNLOCK_LIVES }));
  }
  const full = st.decrees.length >= DECREE_MAX;
  const pct = st.decrees.reduce((a, id) => a + (DECREES[id] ? DECREES[id].ink : 0), 0);
  const toggle = (id) => { const i = st.decrees.indexOf(id); if (i >= 0) st.decrees.splice(i, 1); else if (!full) st.decrees.push(id); render(); };
  const label = (d) => (isZh() ? tn(d) : d.short || d.name);
  return h('section.decrees', null,
    h('h3', null, t('Heavenly Decrees'), ' ', h('span.zh', null, isZh() ? '' : '天命诏'),
      h('small.decree-sum', null, ` ${st.decrees.length}/${DECREE_MAX}` + (pct ? ` · +${pct}% ${t('Ink')}` : ''))),
    h('div.decree-grid', null, DECREE_LIST.map((d) => {
      const sel = st.decrees.includes(d.id);
      return h('button', { class: 'decree' + (sel ? ' sel' : ''), 'aria-pressed': sel ? 'true' : 'false', disabled: !sel && full, 'data-tip': 'decree:' + d.id, onclick: () => toggle(d.id) },
        icon(decreeArt(d.id), 'decree-ic'), h('span.decree-name', null, label(d)), h('small.decree-ink', null, `+${d.ink}%`));
    })),
    st.decrees.length
      ? h('ul.decree-text', null, st.decrees.map((id) => h('li', null, h('b', null, label(DECREES[id])), ' — ', ct('decrees', id, 'text', DECREES[id].text))))
      : h('p.small.dim', null, t('Optional. Accept up to {n} of Heaven\'s terms: each bends a rule of the coming life and writes bonus Ink onto the Page.', { n: DECREE_MAX })));
}

// ------------------------------------------------------------ the Unwritten Page (meta progression)
registerScreen('page', (root) => {
  const m = App.meta;
  const list = Object.entries(RECOLLECTIONS);
  root.appendChild(h('div.panel.page', null,
    h('div.page-head', null,
      h('div.page-glyph.zh-seal', null, '页'), icon(INTRO_ART, 'page-emblem num-seal'),
      h('div', null, h('h2', null, t('The Unwritten Page'), ' ', h('span.zh', null, isZh() ? '' : '无字页')),
        h('p.lore', null, m.lives ? t(m.lives > 1 ? '{n} lines of ink cover the page — each one a life that truly happened. The ink can be spent: memories bleed from it into your next life.' : '{n} line of ink cover the page — each one a life that truly happened. The ink can be spent: memories bleed from it into your next life.', { n: m.lives }) : t('A blank leaf torn from the Ledger of Heaven. Every life you lose will be written here.')),
        h('p.ink-count', null, h('b', null, `${m.ink}`), ' ' + t('Ink')))),
    h('h3', null, t('Recollections')),
    h('div.recall-grid', null, list.map(([id, r]) => {
      const owned = !!m.unlocked.recollections[id];
      const reqOk = !r.req || r.req(m);
      if (r.free && !owned) return h('div.recall.locked', null, h('b', null, '???'), h('p', null, t('This memory will surface on its own.')));
      return h('div', { class: 'recall' + (owned ? ' owned' : '') + (!reqOk ? ' locked' : '') },
        h('b', null, reqOk || owned ? tn(r) : '???'), ' ', h('span.zh', null, reqOk || owned ? tz(r) : ''),
        h('p', null, reqOk || owned ? ct('recollections', id, 'text', r.text) : t('Not yet within reach.')),
        owned ? h('span.dim', null, t('Remembered')) : h('button.btn.sm', { disabled: !canBuyRecollection(m, id), onclick: () => { if (buyRecollection(m, id)) { sfx('heal'); save(); render(); } } }, t('{n} Ink', { n: r.cost })));
    })),
    m.titles.length ? h('div', null, h('h3', null, t('Sovereign titles earned')), m.titles.map((ti) => h('div.title-card.small', null, h('span.tz', null, ti.zh), ' ', h('b', null, isZh() ? '' : ti.name), h('p.dim', null, tx(ti.epitaph))))) : null,
    h('h3', null, t('Achievements')),
    h('div.ach-grid', null, ACHIEVEMENTS.map((a) => h('div', { class: 'ach' + (m.achievements[a.id] ? ' got' : '') }, h('b', null, ct('achievements', a.id, 'name', a.name)), h('p', null, ct('achievements', a.id, 'text', a.text))))),
    h('div.row', null, h('button.btn.ghost', { onclick: () => { App.view = 'title'; render(); } }, t('Back')), h('button.btn', { onclick: () => { App.view = m.lives ? 'newlife' : 'title'; render(); } }, t('New Life')))));
});

// ------------------------------------------------------------ codex
registerScreen('codex', (root) => {
  const m = App.meta;
  const tab = App.codexTab || 'cards';
  const counts = codexCounts(m);
  const tabs = h('div.tabs', null, [['cards', 'Techniques'], ['confs', 'Confluences'], ['relics', 'Treasures'], ['enemies', 'Foes']].map(([k, l]) =>
    h('button', { class: 'tab' + (tab === k ? ' sel' : ''), onclick: () => { App.codexTab = k; render(); } }, `${t(l)} ${counts[k][0]}/${counts[k][1]}`)));
  let body;
  if (tab === 'cards') {
    const byPath = {};
    for (const c of CARD_LIST) if (c.rarity !== 'special') (byPath[c.path] = byPath[c.path] || []).push(c);
    body = h('div', null, Object.entries(byPath).map(([p, cs]) => h('div', null, h('h3', null, tn(PATHS[p]), ' ', h('span.zh', null, tz(PATHS[p]))), h('p.dim.small', null, ct('paths', p, 'desc', PATHS[p].desc)),
      h('div.card-grid', null, cs.map((c) => (m.codex.cards[c.id] ? renderCard({ id: c.id }, { discovered: m.codex.confs }) : h('div.card.unknown', { class: 'path-' + c.path }, h('div.card-name', null, '???'), icon(pathArt(c.path), 'unk-art'))))))));
  } else if (tab === 'confs') {
    body = h('div.conf-list', null, CONFLUENCES.map((cf) => {
      const found = !!m.codex.confs[cf.id];
      return h('div', { class: 'conf-entry' + (found ? ' found' : '') }, h('span.conf-zh', null, found ? cf.zh : '？'),
        h('div', null, h('b', null, found ? tn(cf) : t('Undiscovered Confluence')), h('p', null, h('i', null, ct('confluences', cf.id, 'hint', cf.hint))), found ? h('p', null, ct('confluences', cf.id, 'text', cf.text)) : null,
          h('p.small.dim', null, (cf.paths || []).map((p) => PATHS[p] ? tn(PATHS[p]) : p).join(' + '))));
    }));
  } else if (tab === 'relics') {
    body = h('div.relic-list', null, Object.entries(RELICS).map(([id, r]) => (m.codex.relics[id]
      ? h('div.relic-entry', null, h('span.relic-big', null, icon(relicArt(id, r))), h('div', null, h('b', null, tn(r)), ' ', h('span.zh', null, tz(r)), h('p', null, ct('relics', id, 'text', r.text))))
      : h('div.relic-entry.unknown', null, h('span.relic-big', null, '?'), h('div', null, h('b', null, '???'))))));
  } else {
    body = h('div.relic-list', null, Object.entries(ENEMIES).map(([id, e]) => (m.codex.enemies[id]
      ? h('div.relic-entry', null, h('span.relic-big', null, icon(enemyArt(id, e))), h('div', null, h('b', null, tn(e)), ' ', h('span.zh', null, tz(e)), e.lore ? h('p', null, ct('enemies', id, 'lore', e.lore)) : null))
      : h('div.relic-entry.unknown', null, h('span.relic-big', null, '?'), h('div', null, h('b', null, '???'))))));
  }
  root.appendChild(h('div.panel.codex', null, h('div.codex-head', null, h('h2', null, t('Codex'), ' ', h('span.zh', null, isZh() ? '' : '典籍')), h('button.btn.ghost.sm', { onclick: () => { App.view = 'title'; render(); } }, t('Back'))), tabs, body, h('button.btn.ghost', { onclick: () => { App.view = 'title'; render(); } }, t('Back'))));
});

// ------------------------------------------------------------ history
registerScreen('history', (root) => {
  const m = App.meta;
  root.appendChild(h('div.panel.history', null,
    h('h2', null, t('Chronicle of Former Lives'), ' ', h('span.zh', null, isZh() ? '' : '往世录')),
    m.history.length ? m.history.map((e) => h('details.life', null,
      h('summary', null, h('span.seal.sm', { class: e.outcome === 'death' ? '' : 'gold' }, h('span.zh-seal', null, e.outcome === 'death' ? '死' : '尊'), icon(endArt(e.outcome === 'death' ? 'death' : 'sovereign'), 'num-seal')),
        h('b', null, ' ' + t('Life {n}', { n: e.life })), ` — ${ORIGINS[e.origin] ? tn(ORIGINS[e.origin]) : e.origin}, ${tn(REALMS[e.realm - 1])}`,
        e.title ? h('span.gold', null, ` · ${e.title}`) : e.deathBy ? h('span.dim', null, ' · ' + t('slain by {by}', { by: tx(e.deathBy) })) : null),
      h('p.small', null, t('Path: {p} · Gaze {g} · {k} foes · greatest blow {m} · +{i} ink · seed {s}', { p: PATHS[e.path] ? tn(PATHS[e.path]) : e.path, g: e.gaze, k: e.stats.kills, m: e.stats.maxHit, i: e.ink, s: e.seed }) + (e.daily ? t(' (daily)') : '')),
      h('div.chronicle', null, (e.chronicle || []).map((c) => h('p.small', null, tx(c.text)))),
      h('button.btn.sm', { onclick: () => beginLife({ seed: e.seed, origin: e.origin, constitution: e.constitution, scrutiny: e.scrutiny, decrees: e.decrees || [] }) }, t('Relive this seed')))) : h('p.dim', null, t('No lives have ended yet.')),
    h('button.btn.ghost', { onclick: () => { App.view = 'title'; render(); } }, t('Back'))));
});

// ------------------------------------------------------------ settings
registerScreen('settings', (root) => {
  const s = App.meta.settings;
  const toggle = (key, label) => h('label.toggle', null, h('input', { type: 'checkbox', checked: !!s[key], onchange: (e) => { s[key] = e.target.checked; applySettings(); save(); render(); } }), h('span', null, t(label)));
  const slider = (key, label, def, gate) => h('label.toggle.slider', { class: s[gate] ? '' : 'off' },
    h('span', null, t(label)),
    h('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round((s[key] ?? def) * 100), 'aria-label': t(label),
      oninput: (e) => { s[key] = Number(e.target.value) / 100; applySettings(); },
      onchange: () => { save(); if (gate === 'sound') sfx('coin'); } }));
  root.appendChild(h('div.panel.settings', null,
    h('h2', null, t('Settings')),
    toggle('sound', 'Sound'), slider('sfxVol', 'Sound volume', 0.8, 'sound'),
    toggle('music', 'Music'), slider('musicVol', 'Music volume', 0.6, 'music'),
    toggle('fast', 'Fast animations'), toggle('reduceMotion', 'Reduce motion'), toggle('quickCast', 'Quick cast (one tap plays)'),
    s.lang === 'zh' ? null : toggle('hanzi', 'Show Chinese names and calligraphy on cards and labels'),
    h('label.toggle', null, h('span', null, t('Language') + ' '), h('select', { onchange: (e) => { s.lang = e.target.value; applySettings(); save(); render(); } },
      h('option', { value: 'en', selected: s.lang === 'en' }, 'English'), h('option', { value: 'zh', selected: s.lang === 'zh' }, '简体中文'))),
    h('h3', null, t('Save data')),
    h('div.row', null,
      h('button.btn.sm', { onclick: () => modal(h('textarea.export', { readonly: true }, exportSave(App.meta)), { title: t('Copy this to back up your Page') }) }, t('Export')),
      h('button.btn.sm', { onclick: () => importDialog() }, t('Import')),
      h('button.btn.sm.danger', { onclick: () => resetDialog() }, t('Reset all progress'))),
    h('p.small.dim', null, t('Illustrations from game-icons.net by Lorc, Delapouite and contributors, licensed CC BY 3.0.')),
    h('p.small.dim', null, t('Keys: 1–9 select techniques · Tab cycles targets · Enter confirms · E ends turn · D shows deck · Esc closes.')),
    h('button.btn', { onclick: () => { App.view = App.returnTo === 'run' && App.run ? 'run' : 'title'; render(); } }, t('Back'))));
});

function importDialog() {
  const ta = h('textarea.export', { placeholder: t('Paste an exported save here') });
  const msg = h('p.small.warn');
  modal(h('div', null, ta, msg, h('div.row', null, h('button.btn', { onclick: () => {
    try { App.meta = importSave(ta.value.trim()); save(); closeModal(); render(); } catch { msg.textContent = t('That save could not be read.'); }
  } }, t('Import')))), { title: t('Import a saved Page') });
}

function resetDialog() {
  modal(h('div', null, h('p', null, t('Erase ALL progress, every life and every unlock? This cannot be undone.')),
    h('div.row', null, h('button.btn.ghost', { onclick: () => closeModal() }, t('Back')),
      h('button.btn.danger', { onclick: () => { resetAll(); location.reload(); } }, t('Reset all progress')))), { title: t('Reset everything') });
}

void CARDS;
