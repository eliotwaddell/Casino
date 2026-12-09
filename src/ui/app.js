// App shell: state, router, top bar, tooltips, modals. Screens live in ./screens/*.js.
import { h, clear, $ } from './dom.js';
import { loadMeta, saveMeta, loadRun, saveRun, clearRun } from '../core/save.js';
import { CARDS, RELICS, STATUSES, SPIRITS, CONFLUENCES, REALMS, PATHS, LAWS, DOMAINS, CONSTITUTIONS, PILLS, DECREES } from '../data/index.js';
import { GLOSSARY } from './glossary.js';
import { cardTooltipHTML, renderCard } from './cardview.js';
import { setSound, setMusic, setVolumes, sfx } from './audio.js';
import { fxState } from './fx.js';
import { setLang, t, tn, ct, tx, kwEntry } from '../i18n.js';
import { usePillOnMap, discardPill, canUsePillOnMap } from '../core/run.js';
import { icon, relicArt, pillArt, uiArt, pathArt } from './art.js';

export const App = {
  meta: null,
  run: null,
  view: 'title', // meta-level view when no run screen applies
  overlay: null,
  busy: false,
  screens: {},
  dev: new URLSearchParams(location.search).has('dev'),
};

export function registerScreen(name, fn) { App.screens[name] = fn; }

export function boot() {
  App.meta = loadMeta();
  App.run = loadRun();
  applySettings();
  installTooltips();
  installKeys();
  installClickSound();
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => applySettings());
  window.addEventListener('resize', () => { if (App.view === 'run' && App.run && App.run.screen === 'map') render(); });
  App.view = 'title';
  render();
}

export function applySettings() {
  const s = App.meta.settings;
  setVolumes(s.musicVol ?? 0.6, s.sfxVol ?? 0.8);
  setSound(!!s.sound);
  setMusic(!!s.music);
  fxState.fast = !!s.fast;
  fxState.reduce = !!s.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.body.classList.toggle('reduce-motion', fxState.reduce);
  setLang(s.lang || 'en');
  document.body.classList.toggle('show-hanzi', !!s.hanzi || s.lang === 'zh');
  if (s.quickCast === undefined) s.quickCast = matchMedia('(pointer: fine)').matches;
}

export function save() {
  try { saveMeta(App.meta); if (App.run && App.run.screen !== 'end') saveRun(App.run); } catch (e) { console.warn(e); }
}

export function setRun(run) { App.run = run; if (run) saveRun(run); else clearRun(); }

export function go(view) { App.view = view; render(); }

export function render() {
  const root = $('#app');
  if (App.beforeRender) { try { App.beforeRender(); } catch (e) { console.warn(e); } App.beforeRender = null; }
  hideTip();
  clear(root);
  let screen = App.view;
  if (App.view === 'run' && App.run) screen = App.run.screen;
  document.body.dataset.screen = screen;
  const fn = App.screens[screen];
  if (!fn) { root.appendChild(h('div.panel', null, 'Missing screen: ' + screen)); return; }
  const inRun = App.view === 'run' && App.run;
  if (inRun && screen !== 'end') root.appendChild(topBar(App.run));
  const main = h('main.screen', { class: 'screen-' + screen });
  root.appendChild(main);
  fn(main, App);
  if (App.dev && inRun) root.appendChild(devPanel());
}

// ------------------------------------------------------------ top bar
function topBar(run) {
  const R = REALMS[run.realm - 1];
  const gazeLevel = run.gaze >= 75 ? 'wrath' : run.gaze >= 50 ? 'high' : run.gaze >= 25 ? 'mid' : 'low';
  const c = run.combat;
  const hp = c ? c.player.hp : run.hp;
  const maxHp = c ? c.player.maxHp : run.maxHp;
  return h('header.topbar', null,
    h('div.tb-realm', { 'data-tip': 'txt:' + encodeURIComponent(`${named(R)}<br>${ct('realms', R.id, 'lore', R.lore)}<br><i>${ct('realms', R.id, 'power', R.power)}</i><br>${t('Cultivation')} ×${R.potency}`) },
      h('span.seal', null, h('span.zh-seal', null, R.glyph), h('span.num-seal', null, String(R.n))), h('span.tb-rn', null, h('b', null, tn(R)), h('small', null, `${t('Realm {n}', { n: R.n })} · ×${R.potency}`))),
    h('div.tb-stat.hp', { 'data-tip': 'txt:' + encodeURIComponent(t('Your life. If it reaches 0, this life ends — and the Page remembers.')) }, icon(uiArt('hp')), `${hp}/${maxHp}`),
    h('div.tb-stat.stones', { 'data-tip': 'txt:' + encodeURIComponent(t('Spirit stones — the currency of cultivators.')) }, h('i', null, '◈'), String(run.stones + (c ? c.stonesGain : 0))),
    h('div.tb-stat.gaze', { class: 'g-' + gazeLevel, 'data-tip': 'kw:Gaze' }, icon(uiArt('gaze'), 'eye'), h('span.gbar', null, h('span', { style: { width: `${run.gaze}%` } })), String(run.gaze + (c ? Math.round(c.gazeGain) : 0))),
    run.renown || run.infamy ? h('div.tb-stat.align', { 'data-tip': 'txt:' + encodeURIComponent(t('Renown {r} — the righteous favor you (discounts, sect missions) but demonic assassins hunt you at 3+.<br>Infamy {i} — black markets open to you at 2+, righteous avengers hunt you at 3+.', { r: run.renown, i: run.infamy })) }, h('span.ren', null, icon('bell-shield'), String(run.renown)), h('span.inf', null, icon('devil-mask'), String(run.infamy))) : null,
    h('div.tb-relics', null, run.relics.map((id) => h('span.relic-chip', { 'data-tip': 'relic:' + id }, icon(relicArt(id, RELICS[id])), relicBadge(run, id)))),
    !c && run.pills && run.pills.length ? h('div.tb-pills', null, run.pills.map((id, i) => h('button', { class: `pill sm tier-${PILLS[id].tier}`, 'data-tip': 'pill:' + id, onclick: () => pillMenu(i) }, icon(pillArt(id))))) : null,
    run.law ? h('span.relic-chip.law', { 'data-tip': 'law:' + run.law }, icon(uiArt('law'))) : null,
    run.domain ? h('span.relic-chip.domain', { 'data-tip': 'domain:' + run.domain }, icon(uiArt('domain'))) : null,
    run.decrees && run.decrees.length ? h('span.relic-chip.decree-chip', { 'data-tip': 'decree:' + run.decrees.join(','), 'aria-label': t('Heavenly Decrees') }, icon(uiArt('decree')), h('small.relic-ct', null, String(run.decrees.length))) : null,
    run.daoSeed ? h('span.relic-chip.seed', { 'data-tip': 'txt:' + encodeURIComponent(t('Dao Seed: {p}. Play {p} techniques to build Insight; it Blossoms in battle.', { p: tn(PATHS[run.daoSeed]) })) }, icon(uiArt('seed'))) : null,
    h('div.tb-spacer'),
    h('button.tb-btn', { onclick: () => showDeck(run.deck, t('Deck'), run), title: t('Deck (D)') }, icon(uiArt('deck')), String(run.deck.length)),
    h('button.tb-btn', { onclick: () => showMenu(), title: t('Menu (Esc)') }, '☰'),
    h('div.tb-break'),
  );
}

/** a treasure's live counter (def.badge), shown as a small number on its chip */
function relicBadge(run, id) {
  const R = RELICS[id];
  if (!R || !R.badge) return null;
  let n = null;
  try { n = R.badge(run, run.combat); } catch { n = null; }
  return n == null || n === '' ? null : h('small.relic-ct', null, String(n));
}

// ------------------------------------------------------------ modals
export function modal(content, opts = {}) {
  closeModal();
  const m = h('div.modal-back', { onclick: (e) => { if (e.target === m && !opts.locked) closeModal(); } },
    h('div.modal', { class: opts.cls || '' },
      opts.title ? h('div.modal-title', null, opts.title) : null,
      content,
      opts.locked ? null : h('button.modal-close', { onclick: closeModal, 'aria-label': t('Close') }, '×')));
  document.body.appendChild(m);
  App.overlay = m;
  return m;
}
/** In-page yes/no dialog (the hosted page cannot use window.confirm). */
export function confirmDialog(text, yesLabel, onYes) {
  modal(h('div', null, h('p', null, text), h('div.row', null,
    h('button.btn.ghost', { onclick: () => closeModal() }, t('Back')),
    h('button.btn.danger', { onclick: () => { closeModal(); onYes(); } }, yesLabel))), { title: t('Are you sure?') });
}

export function closeModal() { if (App.overlay) { App.overlay.remove(); App.overlay = null; } hideTip(); }

export function showDeck(cards, title, run, opts = {}) {
  const sorted = cards.slice().sort((a, b) => {
    const da = CARDS[a.id], db = CARDS[b.id];
    const order = { attack: 0, skill: 1, power: 2, curse: 3 };
    return (order[da.type] - order[db.type]) || da.name.localeCompare(db.name);
  });
  const grid = h('div.card-grid', null, sorted.map((inst) => renderCard(inst, { run, discovered: App.meta.codex.confs, onClick: opts.onPick ? (i) => opts.onPick(i) : null })));
  modal(h('div', null, cards.length ? grid : h('p.dim', null, t('Empty.'))), { title: `${title} (${cards.length})`, cls: 'wide' });
}

function showMenu() {
  const run = App.run;
  modal(h('div.menu-list', null,
    h('button.btn', { onclick: () => { closeModal(); } }, t('Resume')),
    h('button.btn', { onclick: () => { closeModal(); App.view = 'settings'; App.returnTo = 'run'; render(); } }, t('Settings')),
    h('button.btn', { onclick: () => { closeModal(); showChronicle(run); } }, t('This life so far')),
    h('button.btn', { onclick: () => { closeModal(); save(); App.view = 'title'; render(); } }, t('Save & return to title')),
    h('button.btn.danger', { onclick: () => {
      confirmDialog(t('Abandon this life? It will end as a death and be written on the Page.'), t('Abandon this life'), () => {
        import('../core/run.js').then((R) => { R.abandonRun(App.run); App.view = 'run'; render(); });
      });
    } }, t('Abandon this life')),
    h('p.dim.small', null, `${t('Seed')} ${run.seed}${run.daily ? ' · ' + t('Daily') + ' ' + run.daily : ''} · ${t('Life {n}', { n: run.lifeNo })}${run.scrutiny ? ' · ' + t('Scrutiny') + ' ' + run.scrutiny : ''}`),
  ), { title: t('Pause') });
}

export function showChronicle(run) {
  modal(h('div.chronicle', null, run.chronicle.slice().reverse().map((e) => h('p', null, h('span.seal.sm', null, String(e.realm)), ' ', tx(e.text)))), { title: t('Chronicle of this life') });
}

// ------------------------------------------------------------ tooltips
let tipEl = null;
function tipBox() { if (!tipEl) { tipEl = h('div#tooltip'); tipEl.id = 'tooltip'; document.body.appendChild(tipEl); } return tipEl; }
function pillMenu(i) {
  const run = App.run;
  const id = run.pills[i];
  const P = PILLS[id];
  if (!P) return;
  const box = h('div', null,
    h('div.modal-title', null, h('span', { class: `pill tier-${P.tier}` }, icon(pillArt(id))), ' ', tn(P), ' ', h('span.zh', null, tn(P) === P.zh ? '' : P.zh)),
    h('p', null, ct('pills', id, 'text', P.text)),
    h('div.row', null,
      P.mapUse && canUsePillOnMap(run, i) ? h('button.btn', { onclick: () => { usePillOnMap(run, i); sfx('pill'); closeModal(); save(); render(); } }, t('Swallow')) : h('span.dim.small', null, t(P.mapUse ? 'Swallow it while standing on the map.' : P.passive ? 'Works on its own.' : 'Use it in battle.')),
      h('button.btn.ghost', { onclick: () => { discardPill(run, i); closeModal(); save(); render(); } }, t('Discard'))));
  modal(box);
}

export function hideTip() { if (tipEl) tipEl.classList.remove('on'); }

/** "<b>Name</b> <span class=zh>名</span>" in English; just "<b>名</b>" in Chinese */
export function named(o) { const n = tn(o); return n === o.name ? `<b>${o.name}</b> <span class="zh">${o.zh || ''}</span>` : `<b>${n}</b>`; }

export function tipHTML(key) {
  if (!key) return '';
  const [kind, ...rest] = key.split(':');
  const arg = rest.join(':');
  switch (kind) {
    case 'txt': return decodeURIComponent(arg);
    case 'kw': { const e = kwEntry(arg, GLOSSARY); return e ? `<b>${e.name}</b><br>${e.text}` : ''; }
    case 'relic': { const r = RELICS[arg]; return r ? `${named(r)}<br>${ct('relics', arg, 'text', r.text)}<br><i class="dim">${t(r.rarity)}</i>` : ''; }
    case 'decree': return `${named({ name: 'Heavenly Decrees', zh: '天命诏' })}<hr>` + arg.split(',').map((id) => { const d = DECREES[id]; return d ? `${named(d)} <i class="dim">+${d.ink}% ${t('Ink')}</i><br>${ct('decrees', id, 'text', d.text)}` : ''; }).join('<br>');
    case 'law': { const r = LAWS[arg]; return r ? `${named(r)}<br>${ct('laws', arg, 'text', r.text)}` : ''; }
    case 'domain': { const r = DOMAINS[arg]; return r ? `${named(r)}<br>${ct('domains', arg, 'text', r.text)}` : ''; }
    case 'const': { const r = CONSTITUTIONS[arg]; return r ? `${named(r)}<br>${ct('constitutions', arg, 'text', r.text)}` : ''; }
    case 'status': { const [k, n] = arg.split(':'); const s = STATUSES[k]; return s ? `${named({ name: s.name, zh: ct('statuses', k, 'name', s.zh) })}<br>${ct('statuses', k, 'desc', s.desc)(Number(n))}` : ''; }
    case 'spirit': { const [k, n] = arg.split(':'); const s = SPIRITS[k]; return s ? `<b>${tn(s)}</b> (${t('power {n}', { n })})<br>${ct('spirits', k, 'desc', s.desc)(Number(n))}<br><i class="dim">${t('Acts at the end of your turn.')}</i>` : ''; }
    case 'conf': return arg.split(',').map((id) => { const cf = CONFLUENCES.find((x) => x.id === id); return cf ? `${named(cf)}<br>${ct('confluences', id, 'hint', cf.hint)}<br><i>${ct('confluences', id, 'text', cf.text)}</i>` : ''; }).join('<hr>');
    case 'pill': { const p = PILLS[arg]; return p ? `${named(p)}<br>${ct('pills', arg, 'text', p.text)}<br><i class="dim">${t(['', 'Lesser', 'Greater', 'Heavenly'][p.tier] + ' pill · free to use')}</i>` : ''; }
    case 'card': { const [id, up] = arg.split('+'); return cardTooltipHTML({ id, up: up || null }); }
    default: { const e = kwEntry(decodeURIComponent(key), GLOSSARY); return e ? `<b>${e.name}</b><br>${e.text}` : ''; }
  }
}

function showTipFor(el) {
  const html = tipHTML(el.dataset.tip);
  if (!html) return;
  const box = tipBox();
  box.innerHTML = html;
  box.classList.add('on');
  const r = el.getBoundingClientRect();
  const bw = box.offsetWidth, bh = box.offsetHeight;
  let x = r.left + r.width / 2 - bw / 2;
  let y = r.top - bh - 8;
  if (y < 4) y = r.bottom + 8;
  x = Math.max(4, Math.min(innerWidth - bw - 4, x));
  y = Math.max(4, Math.min(innerHeight - bh - 4, y));
  box.style.left = x + 'px';
  box.style.top = y + 'px';
}

function installTooltips() {
  let lastTouch = 0;
  document.addEventListener('mouseover', (e) => {
    // Phones fire a fake mouseover on every tap; on touch, tooltips come only from a long-press.
    if (Date.now() - lastTouch < 1000) return;
    const el = e.target.closest('[data-tip]');
    if (el) showTipFor(el); else hideTip();
  });
  let lp = null, lpFired = false;
  document.addEventListener('touchstart', (e) => {
    lastTouch = Date.now();
    const el = e.target.closest('[data-tip]');
    clearTimeout(lp);
    hideTip();
    if (!el) { hideTip(); return; }
    lpFired = false;
    lp = setTimeout(() => { lpFired = true; showTipFor(el); setTimeout(hideTip, 3500); }, 380);
  }, { passive: true });
  // A long-press reads a tooltip; it must not also count as a tap (e.g. playing a card).
  document.addEventListener('click', (e) => { if (lpFired) { lpFired = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('touchend', () => clearTimeout(lp), { passive: true });
  document.addEventListener('touchmove', () => clearTimeout(lp), { passive: true });
}

// ------------------------------------------------------------ keyboard
const keyHandlers = [];
export function onKey(fn) { keyHandlers.length = 0; keyHandlers.push(fn); }
function installKeys() {
  document.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'Escape') { if (App.overlay) { closeModal(); return; } }
    if (App.overlay) return;
    if ((e.key === 'd' || e.key === 'D') && App.view === 'run' && App.run && App.run.screen !== 'combat') { showDeck(App.run.deck, t('Deck'), App.run); return; }
    for (const fn of keyHandlers) fn(e);
  });
}

/** a soft wooden tick for buttons and choices (cards and foes have their own sounds) */
function installClickSound() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button, .node.avail');
    if (!b || b.disabled || b.closest('.card, .dev-panel')) return;
    sfx('click');
  }, true);
}

// ------------------------------------------------------------ dev tools
function devPanel() {
  const run = App.run;
  const act = (fn) => () => { fn(); save(); render(); };
  const box = h('div.dev-panel', null,
    h('b', null, 'DEV'),
    h('button', { onclick: act(() => { if (run.combat) { for (const e of run.combat.enemies) { e.hp = 0; e.alive = false; } run.combat.phase = 'won'; } }) }, 'Win fight'),
    h('button', { onclick: act(() => { run.hp = run.maxHp; if (run.combat) run.combat.player.hp = run.combat.player.maxHp; }) }, 'Heal'),
    h('button', { onclick: act(() => { run.stones += 500; }) }, '+500◈'),
    h('button', { onclick: act(() => { run.gaze = Math.min(100, run.gaze + 20); }) }, '+20 Gaze'),
    h('button', { onclick: act(() => { if (run.combat) run.combat.player.qi += 5; }) }, '+5 Qi'),
    h('button', { onclick: () => import('../core/run.js').then((R) => { run.combat = null; R.beginBreakthrough(run); save(); render(); }) }, 'Breakthrough'),
    h('button', { onclick: () => { const id = prompt('card id'); if (id && CARDS[id]) import('../core/run.js').then((R) => { R.addCardToDeck(run, id); save(); render(); }); } }, '+Card'),
    h('button', { onclick: () => { const id = prompt('relic id'); if (id && RELICS[id]) import('../core/run.js').then((R) => { R.gainRelic(run, id); save(); render(); }); } }, '+Relic'),
    h('button', { onclick: () => { const id = prompt('event id'); if (id) import('../core/run.js').then((R) => { R.startEvent(run, id); save(); render(); }); } }, 'Event'),
    h('button', { onclick: () => { const ids = prompt('enemy ids (comma)'); if (ids) import('../core/run.js').then((R) => { R.startCombat(run, ids.split(',').map((s) => s.trim()), 'elite'); save(); render(); }); } }, 'Fight'),
    h('button', { onclick: act(() => { App.meta.ink += 200; }) }, '+200 Ink'),
  );
  return box;
}

export { sfx };
