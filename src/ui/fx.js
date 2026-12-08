// Visual effects: floating numbers, banners, shakes, ink bursts, breakthrough spectacle.
import { h, sleep } from './dom.js';
import { t, isZh } from '../i18n.js';

export const fxState = { fast: false, reduce: false };
const T = (ms) => (fxState.fast ? ms * 0.45 : ms);
export const wait = (ms) => sleep(T(ms));

function layer() {
  let l = document.getElementById('fx-layer');
  if (!l) { l = h('div#fx-layer'); l.id = 'fx-layer'; document.body.appendChild(l); }
  return l;
}

export function floatText(targetEl, text, cls = '') {
  if (!targetEl) return;
  const r = targetEl.getBoundingClientRect();
  const el = h('div', { class: 'float-num ' + cls }, text);
  el.style.left = `${r.left + r.width / 2 + (Math.random() * 30 - 15)}px`;
  el.style.top = `${r.top + r.height * 0.35}px`;
  layer().appendChild(el);
  setTimeout(() => el.remove(), T(1100));
}

export function shake(el, strong = false) {
  if (!el || fxState.reduce) return;
  el.classList.remove('shake', 'shake-strong');
  void el.offsetWidth;
  el.classList.add(strong ? 'shake-strong' : 'shake');
  setTimeout(() => el.classList.remove('shake', 'shake-strong'), 450);
}

export function pulse(el, cls = 'pulse') {
  if (!el) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 700);
}

export function inkBurst(targetEl, color = 'var(--ink)') {
  if (!targetEl || fxState.reduce) return;
  const r = targetEl.getBoundingClientRect();
  const el = h('div.ink-burst');
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top + r.height / 2}px`;
  el.style.setProperty('--c', color);
  layer().appendChild(el);
  setTimeout(() => el.remove(), 700);
}

export function slash(targetEl) {
  if (!targetEl || fxState.reduce) return;
  const r = targetEl.getBoundingClientRect();
  const el = h('div.slash');
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top + r.height / 2}px`;
  el.style.transform = `translate(-50%,-50%) rotate(${-35 + Math.random() * 70}deg)`;
  layer().appendChild(el);
  setTimeout(() => el.remove(), 420);
}

export async function banner(title, sub = '', cls = '', ms = 1400) {
  const el = h('div', { class: 'banner ' + cls }, h('div.banner-title', null, title), sub ? h('div.banner-sub', null, sub) : null);
  layer().appendChild(el);
  await sleep(T(ms));
  el.classList.add('out');
  setTimeout(() => el.remove(), 400);
}

export function toast(msg, ms = 2600) {
  const el = h('div.toast', null, msg);
  layer().appendChild(el);
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 400);
}

/** Full-screen breakthrough spectacle. resolves when finished. */
export async function breakthroughFX(realm, perfect) {
  const L = layer();
  const el = h('div.bt-fx', { class: perfect ? 'perfect' : '' },
    h('div.bt-ring.r1'), h('div.bt-ring.r2'), h('div.bt-ring.r3'),
    h('canvas.bt-sparks'),
    h('div.bt-glyph', null, realm.glyph),
    h('div.bt-name', null, h('span.zh', null, realm.zh), h('span.en', null, isZh() ? '' : realm.name)),
    perfect ? h('div.bt-perfect', null, t('Perfect Breakthrough · 圆满')) : null,
  );
  L.appendChild(el);
  if (!fxState.reduce) sparks(el.querySelector('canvas'), perfect);
  await sleep(T(2600));
  el.classList.add('out');
  setTimeout(() => el.remove(), 800);
}

function sparks(canvas, perfect) {
  const W = (canvas.width = innerWidth), H = (canvas.height = innerHeight);
  const g = canvas.getContext('2d');
  const ps = [];
  for (let i = 0; i < (perfect ? 260 : 160); i++) {
    const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 7;
    ps.push({ x: W / 2, y: H / 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 60 + Math.random() * 70, gold: Math.random() < 0.7 });
  }
  let f = 0;
  const step = () => {
    g.clearRect(0, 0, W, H);
    for (const p of ps) {
      if (p.life <= 0) continue;
      p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.vx *= 0.99; p.life--;
      g.globalAlpha = Math.min(1, p.life / 50);
      g.fillStyle = p.gold ? '#e9c46a' : '#fff6e0';
      g.fillRect(p.x, p.y, 2.2, 2.2);
    }
    if (f++ < 170) requestAnimationFrame(step);
  };
  step();
}

export async function confluenceFX(name, zh) {
  const el = h('div.conf-fx', null, h('div.conf-zh', null, zh), h('div.conf-en', null, name), h('div.conf-label', null, t('Confluence')));
  layer().appendChild(el);
  await sleep(T(1300));
  el.classList.add('out');
  setTimeout(() => el.remove(), 500);
}
