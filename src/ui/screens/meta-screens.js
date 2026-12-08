// Out-of-run screens: title, new life, the Unwritten Page, Codex, Chronicle of lives, settings.
import { icon, pathArt, relicArt, enemyArt } from '../art.js';
import { h } from '../dom.js';
import { App, registerScreen, render, save, setRun, applySettings, modal, closeModal, confirmDialog } from '../app.js';
import { CARDS, CARD_LIST, RELICS, ORIGINS, CONSTITUTIONS, CONFLUENCES, ENEMIES, PATHS, REALMS } from '../../data/index.js';
import { RECOLLECTIONS, ACHIEVEMENTS } from '../../data/recollections.js';
import { newRun } from '../../core/run.js';
import { availableOrigins, availableConsts, buyRecollection, canBuyRecollection, rememberedPool, codexCounts, SCRUTINY_TEXT } from '../../core/meta.js';
import { Rng, makeRngState, newSeed } from '../../core/rng.js';
import { renderCard } from '../cardview.js';
import { resetAll, exportSave, importSave } from '../../core/save.js';
import { sfx, setMood } from '../audio.js';
import { t } from '../../i18n.js';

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
      h('p.tagline', null, 'Heaven may ordain your destiny. It shall not dictate your conclusion.'),
      h('div.title-menu', null,
        hasRun ? h('button.btn.big', { onclick: () => { App.view = 'run'; render(); } }, t('Continue'), h('small', null, ` · ${REALMS[App.run.realm - 1].name}, life ${App.run.lifeNo}`)) : null,
        h('button.btn.big', { onclick: () => startNewLifeFlow() }, t('New Life')),
        h('button.btn', { onclick: () => startDaily() }, t('Daily Trial'), m.daily[today] ? h('small', null, ` · best: realm ${m.daily[today].realm}`) : null),
        h('div.row', null,
          h('button.btn.ghost', { onclick: () => { App.view = 'page'; render(); } }, t('The Unwritten Page'), m.ink ? h('small', null, ` · ${m.ink} Ink`) : null),
          h('button.btn.ghost', { onclick: () => { App.view = 'codex'; render(); } }, t('Codex')),
          h('button.btn.ghost', { onclick: () => { App.view = 'history'; render(); } }, t('Chronicle')),
          h('button.btn.ghost', { onclick: () => { App.returnTo = 'title'; App.view = 'settings'; render(); } }, t('Settings')))),
      m.lives ? h('p.dim.small', null, `${m.lives} li${m.lives === 1 ? 'fe' : 'ves'} lived · deepest realm: ${m.best.realm ? REALMS[m.best.realm - 1].name : '—'}${m.titles.length ? ' · ' + m.titles[0].name : ''}`) : null)));

  function startNewLifeFlow(force) {
    if (hasRun && !force) { confirmDialog('A life is already in progress. Abandon it and begin a new one? (It will not be recorded.)', 'Begin anew', () => startNewLifeFlow(true)); return; }
    if (!m.seen.intro) { App.view = 'intro'; render(); return; }
    if (m.lives === 0) { beginLife({ origin: 'orphan' }); return; }
    App.view = 'newlife'; render();
  }
  function startDaily(force) {
    if (hasRun && !force) { confirmDialog('Abandon your current life for the Daily Trial?', 'Begin the trial', () => startDaily(true)); return; }
    const r = new Rng(makeRngState('daily:' + today));
    const origins = Object.keys(ORIGINS).filter((o) => !ORIGINS[o].path || ['sword', 'blood', 'time', 'soul', 'fortune'].includes(ORIGINS[o].path));
    const consts = Object.keys(CONSTITUTIONS);
    beginLife({ seed: 'DAILY-' + today, daily: today, origin: r.pick(origins), constitution: r.pick(consts), scrutiny: 2, allPaths: true });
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
  if (o.allPaths) run.unlockedPaths = ['sword', 'blood', 'time', 'soul', 'fortune'];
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
  ];
  let i = 0;
  const p = h('p.intro-line');
  const box = h('div.intro', null, h('div.intro-glyph', null, '页'), p, h('button.btn.ghost', { onclick: next }, 'Continue'), h('button.btn.link', { onclick: done }, 'Skip'));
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
  const st = App.newLife || (App.newLife = { origin: 'orphan', constitution: 'common_root', scrutiny: 0, seed: '' });
  const origins = availableOrigins(m);
  if (!origins.includes(st.origin)) st.origin = origins[0];
  const consts = availableConsts(m);
  const lockedOrigins = Object.keys(ORIGINS).filter((o) => !origins.includes(o));
  root.appendChild(h('div.panel.newlife', null,
    h('h2', null, `Life ${m.lives + 1}`, h('span.dim', null, ' — choose the circumstances of your birth')),
    h('h3', null, t('Origin')),
    h('div.origin-grid', null, Object.keys(ORIGINS).map((id) => {
      const O = ORIGINS[id];
      const locked = !origins.includes(id);
      return h('button', { class: 'origin' + (st.origin === id ? ' sel' : '') + (locked ? ' locked' : ''), disabled: locked, onclick: () => { st.origin = id; render(); } },
        h('span.og', null, icon(O.path ? pathArt(O.path) : 'wax-seal')),
        h('b', null, locked ? '???' : O.name), h('span.zh', null, locked ? '' : O.zh),
        h('p', null, locked ? 'Not yet remembered.' : O.text),
        locked ? null : h('p.small.dim', null, `${O.hp} HP · ${O.stones}◈ · ${RELICS[O.relic].name}`));
    })),
    lockedOrigins.length ? null : null,
    h('h3', null, t('Constitution')),
    h('div.const-row', null, consts.map((id) => h('button', { class: 'chip' + (st.constitution === id ? ' sel' : ''), 'data-tip': 'const:' + id, onclick: () => { st.constitution = id; render(); } }, CONSTITUTIONS[id].name, ' ', h('span.zh', null, CONSTITUTIONS[id].zh)))),
    h('p.small.dim', null, CONSTITUTIONS[st.constitution].text),
    m.scrutinyMax > 0 ? h('div', null, h('h3', null, t('Heaven\'s Scrutiny')),
      h('div.const-row', null, Array.from({ length: m.scrutinyMax + 1 }, (_, i) => h('button', { class: 'chip' + (st.scrutiny === i ? ' sel' : ''), onclick: () => { st.scrutiny = i; render(); } }, String(i)))),
      h('p.small.dim', null, SCRUTINY_TEXT.slice(1, st.scrutiny + 1).join(' ') || SCRUTINY_TEXT[0])) : null,
    h('details', null, h('summary', null, 'Seed'), h('input', { type: 'text', placeholder: 'random', value: st.seed, oninput: (e) => { st.seed = e.target.value.trim().toUpperCase(); } })),
    h('div.row', null,
      h('button.btn.ghost', { onclick: () => { App.view = 'title'; render(); } }, t('Back')),
      h('button.btn.big', { onclick: () => beginLife({ origin: st.origin, constitution: st.constitution, scrutiny: st.scrutiny, seed: st.seed || undefined }) }, t('Begin')))));
});

// ------------------------------------------------------------ the Unwritten Page (meta progression)
registerScreen('page', (root) => {
  const m = App.meta;
  const list = Object.entries(RECOLLECTIONS);
  root.appendChild(h('div.panel.page', null,
    h('div.page-head', null,
      h('div.page-glyph', null, '页'),
      h('div', null, h('h2', null, 'The Unwritten Page ', h('span.zh', null, '无字页')),
        h('p.lore', null, m.lives ? `${m.lives} line${m.lives > 1 ? 's' : ''} of ink cover the page — each one a life that truly happened. The ink can be spent: memories bleed from it into your next life.` : 'A blank leaf torn from the Ledger of Heaven. Every life you lose will be written here.'),
        h('p.ink-count', null, h('b', null, `${m.ink}`), ' Ink'))),
    h('h3', null, 'Recollections'),
    h('div.recall-grid', null, list.map(([id, r]) => {
      const owned = !!m.unlocked.recollections[id];
      const reqOk = !r.req || r.req(m);
      if (r.free && !owned) return h('div.recall.locked', null, h('b', null, '???'), h('p', null, 'This memory will surface on its own.'));
      return h('div', { class: 'recall' + (owned ? ' owned' : '') + (!reqOk ? ' locked' : '') },
        h('b', null, reqOk || owned ? r.name : '???'), ' ', h('span.zh', null, reqOk || owned ? r.zh : ''),
        h('p', null, reqOk || owned ? r.text : 'Not yet within reach.'),
        owned ? h('span.dim', null, 'Remembered') : h('button.btn.sm', { disabled: !canBuyRecollection(m, id), onclick: () => { if (buyRecollection(m, id)) { sfx('heal'); save(); render(); } } }, `${r.cost} Ink`));
    })),
    m.titles.length ? h('div', null, h('h3', null, 'Sovereign titles earned'), m.titles.map((ti) => h('div.title-card.small', null, h('span.tz', null, ti.zh), ' ', h('b', null, ti.name), h('p.dim', null, ti.epitaph)))) : null,
    h('h3', null, 'Achievements'),
    h('div.ach-grid', null, ACHIEVEMENTS.map((a) => h('div', { class: 'ach' + (m.achievements[a.id] ? ' got' : '') }, h('b', null, a.name), h('p', null, a.text)))),
    h('div.row', null, h('button.btn.ghost', { onclick: () => { App.view = 'title'; render(); } }, t('Back')), h('button.btn', { onclick: () => { App.view = m.lives ? 'newlife' : 'title'; render(); } }, t('New Life')))));
});

// ------------------------------------------------------------ codex
registerScreen('codex', (root) => {
  const m = App.meta;
  const tab = App.codexTab || 'cards';
  const counts = codexCounts(m);
  const tabs = h('div.tabs', null, [['cards', 'Techniques'], ['confs', 'Confluences'], ['relics', 'Treasures'], ['enemies', 'Foes']].map(([k, l]) =>
    h('button', { class: 'tab' + (tab === k ? ' sel' : ''), onclick: () => { App.codexTab = k; render(); } }, `${l} ${counts[k][0]}/${counts[k][1]}`)));
  let body;
  if (tab === 'cards') {
    const byPath = {};
    for (const c of CARD_LIST) if (c.rarity !== 'special') (byPath[c.path] = byPath[c.path] || []).push(c);
    body = h('div', null, Object.entries(byPath).map(([p, cs]) => h('div', null, h('h3', null, PATHS[p].name, ' ', h('span.zh', null, PATHS[p].zh)), h('p.dim.small', null, PATHS[p].desc),
      h('div.card-grid', null, cs.map((c) => (m.codex.cards[c.id] ? renderCard({ id: c.id }, { discovered: m.codex.confs }) : h('div.card.unknown', null, h('div.card-art', null, '?'))))))));
  } else if (tab === 'confs') {
    body = h('div.conf-list', null, CONFLUENCES.map((cf) => {
      const found = !!m.codex.confs[cf.id];
      return h('div', { class: 'conf-entry' + (found ? ' found' : '') }, h('span.conf-zh', null, found ? cf.zh : '？'),
        h('div', null, h('b', null, found ? cf.name : 'Undiscovered Confluence'), h('p', null, h('i', null, cf.hint)), found ? h('p', null, cf.text) : null,
          h('p.small.dim', null, (cf.paths || []).map((p) => PATHS[p] ? PATHS[p].name : p).join(' + '))));
    }));
  } else if (tab === 'relics') {
    body = h('div.relic-list', null, Object.entries(RELICS).map(([id, r]) => (m.codex.relics[id]
      ? h('div.relic-entry', null, h('span.relic-big', null, icon(relicArt(id, r))), h('div', null, h('b', null, r.name), ' ', h('span.zh', null, r.zh), h('p', null, r.text)))
      : h('div.relic-entry.unknown', null, h('span.relic-big', null, '?'), h('div', null, h('b', null, '???'))))));
  } else {
    body = h('div.relic-list', null, Object.entries(ENEMIES).map(([id, e]) => (m.codex.enemies[id]
      ? h('div.relic-entry', null, h('span.relic-big', null, icon(enemyArt(id, e))), h('div', null, h('b', null, e.name), ' ', h('span.zh', null, e.zh), e.lore ? h('p', null, e.lore) : null))
      : h('div.relic-entry.unknown', null, h('span.relic-big', null, '?'), h('div', null, h('b', null, '???'))))));
  }
  root.appendChild(h('div.panel.codex', null, h('h2', null, 'Codex ', h('span.zh', null, '典籍')), tabs, body, h('button.btn.ghost', { onclick: () => { App.view = 'title'; render(); } }, t('Back'))));
});

// ------------------------------------------------------------ history
registerScreen('history', (root) => {
  const m = App.meta;
  root.appendChild(h('div.panel.history', null,
    h('h2', null, 'Chronicle of Former Lives ', h('span.zh', null, '往世录')),
    m.history.length ? m.history.map((e) => h('details.life', null,
      h('summary', null, h('span.seal.sm', { class: e.outcome === 'death' ? '' : 'gold' }, e.outcome === 'death' ? '死' : '尊'),
        h('b', null, ` Life ${e.life}`), ` — ${ORIGINS[e.origin] ? ORIGINS[e.origin].name : e.origin}, ${REALMS[e.realm - 1].name}`,
        e.title ? h('span.gold', null, ` · ${e.title}`) : e.deathBy ? h('span.dim', null, ` · slain by ${e.deathBy}`) : null),
      h('p.small', null, `Path: ${PATHS[e.path] ? PATHS[e.path].name : e.path} · Gaze ${e.gaze} · ${e.stats.kills} foes · greatest blow ${e.stats.maxHit} · +${e.ink} ink · seed ${e.seed}${e.daily ? ' (daily)' : ''}`),
      h('div.chronicle', null, (e.chronicle || []).map((c) => h('p.small', null, c.text))),
      h('button.btn.sm', { onclick: () => beginLife({ seed: e.seed, origin: e.origin, constitution: e.constitution, scrutiny: e.scrutiny }) }, 'Relive this seed'))) : h('p.dim', null, 'No lives have ended yet.'),
    h('button.btn.ghost', { onclick: () => { App.view = 'title'; render(); } }, t('Back'))));
});

// ------------------------------------------------------------ settings
registerScreen('settings', (root) => {
  const s = App.meta.settings;
  const toggle = (key, label) => h('label.toggle', null, h('input', { type: 'checkbox', checked: !!s[key], onchange: (e) => { s[key] = e.target.checked; applySettings(); save(); } }), h('span', null, t(label)));
  root.appendChild(h('div.panel.settings', null,
    h('h2', null, t('Settings')),
    toggle('sound', 'Sound'), toggle('music', 'Music'), toggle('fast', 'Fast animations'), toggle('reduceMotion', 'Reduce motion'), toggle('quickCast', 'Quick cast (one tap plays)'),
    toggle('hanzi', 'Show Chinese names and calligraphy on cards and labels'),
    h('label.toggle', null, h('span', null, t('Language') + ' '), h('select', { onchange: (e) => { s.lang = e.target.value; applySettings(); save(); render(); } },
      h('option', { value: 'en', selected: s.lang === 'en' }, 'English'), h('option', { value: 'zh', selected: s.lang === 'zh' }, '简体中文 (partial)'))),
    h('h3', null, 'Save data'),
    h('div.row', null,
      h('button.btn.sm', { onclick: () => modal(h('textarea.export', { readonly: true }, exportSave(App.meta)), { title: 'Copy this to back up your Page' }) }, 'Export'),
      h('button.btn.sm', { onclick: () => importDialog() }, 'Import'),
      h('button.btn.sm.danger', { onclick: () => resetDialog() }, t('Reset all progress'))),
    h('p.small.dim', null, 'Illustrations from game-icons.net by Lorc, Delapouite and contributors, licensed CC BY 3.0.'),
    h('p.small.dim', null, 'Keys: 1–9 select techniques · Tab cycles targets · Enter confirms · E ends turn · D shows deck · Esc closes.'),
    h('button.btn', { onclick: () => { App.view = App.returnTo === 'run' && App.run ? 'run' : 'title'; render(); } }, t('Back'))));
});

function importDialog() {
  const ta = h('textarea.export', { placeholder: 'Paste an exported save here' });
  const msg = h('p.small.warn');
  modal(h('div', null, ta, msg, h('div.row', null, h('button.btn', { onclick: () => {
    try { App.meta = importSave(ta.value.trim()); save(); closeModal(); render(); } catch { msg.textContent = 'That save could not be read.'; }
  } }, 'Import'))), { title: 'Import a saved Page' });
}

function resetDialog() {
  modal(h('div', null, h('p', null, 'Erase ALL progress, every life and every unlock? This cannot be undone.'),
    h('div.row', null, h('button.btn.ghost', { onclick: () => closeModal() }, t('Back')),
      h('button.btn.danger', { onclick: () => { resetAll(); location.reload(); } }, t('Reset all progress')))), { title: 'Reset everything' });
}

void CARDS;
