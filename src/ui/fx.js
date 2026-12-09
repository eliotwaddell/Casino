// Visual effects: floating numbers, banners, shakes, ink splashes, card flights, breakthrough spectacle.
// All effects are fire-and-forget DOM nodes in #fx-layer animated with the Web Animations API (cheap, no layout).
import { h, sleep } from './dom.js';
import { t, tn, isZh } from '../i18n.js';
import { icon, realmArt } from './art.js';

export const fxState = { fast: false, reduce: false };
const T = (ms) => (fxState.fast ? ms * 0.45 : ms);
export const wait = (ms) => sleep(T(ms));
export const dur = T;

function layer() {
  let l = document.getElementById('fx-layer');
  if (!l) { l = h('div#fx-layer'); l.id = 'fx-layer'; document.body.appendChild(l); }
  return l;
}
const centerOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; };
const anim = (el, kf, opts) => (el.animate ? el.animate(kf, opts) : { finished: Promise.resolve(), cancel() {} });

/** floating number; scale 1 = normal, up to ~2.2 for huge hits */
export function floatText(targetEl, text, cls = '', scale = 1) {
  if (!targetEl) return;
  const r = targetEl.getBoundingClientRect();
  const el = h('div', { class: 'float-num ' + cls }, text);
  el.style.left = `${r.left + r.width / 2 + (Math.random() * 30 - 15)}px`;
  el.style.top = `${r.top + r.height * 0.35}px`;
  if (scale !== 1) el.style.fontSize = `${(1.5 * scale).toFixed(2)}rem`;
  el.style.setProperty('--dx', `${Math.round(Math.random() * 40 - 20)}px`);
  layer().appendChild(el);
  setTimeout(() => el.remove(), T(1100));
}

/** shake an element; strength 0..1 scales the amplitude (true = strong) */
export function shake(el, strength = false) {
  if (!el || fxState.reduce) return;
  const s = strength === true ? 0.8 : strength === false ? 0.25 : Math.max(0, Math.min(1, strength));
  const a = 3 + s * 12, rot = s * 2.5;
  anim(el, [
    { translate: '0 0', rotate: '0deg' },
    { translate: `${-a}px ${a * 0.3}px`, rotate: `${-rot}deg` },
    { translate: `${a * 0.8}px ${-a * 0.25}px`, rotate: `${rot}deg` },
    { translate: `${-a * 0.5}px ${a * 0.15}px`, rotate: '0deg' },
    { translate: `${a * 0.25}px 0`, rotate: '0deg' },
    { translate: '0 0', rotate: '0deg' },
  ], { duration: 260 + s * 160, easing: 'ease-out' });
}

export function pulse(el, cls = 'pulse') {
  if (!el) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 700);
}

export function inkBurst(targetEl, color = 'var(--ink)') {
  if (!targetEl || fxState.reduce) return;
  const { x, y } = centerOf(targetEl);
  const el = h('div.ink-burst');
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.setProperty('--c', color);
  layer().appendChild(el);
  setTimeout(() => el.remove(), 700);
}

/** ink-splash particle burst: n droplets flung outward, count scales with the hit */
export function inkSplash(targetEl, power = 0.3, color = 'var(--ink)') {
  if (!targetEl || fxState.reduce) return;
  const { x, y } = centerOf(targetEl);
  const L = layer();
  const n = Math.round(5 + power * 10);
  for (let i = 0; i < n; i++) {
    const d = h('div.ink-drop');
    const size = 4 + Math.random() * (6 + power * 10);
    d.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${color}`;
    L.appendChild(d);
    const a = Math.random() * Math.PI * 2, dist = 30 + Math.random() * (40 + power * 70);
    const dx = Math.cos(a) * dist, dy = Math.sin(a) * dist * 0.8 + 10;
    anim(d, [
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * 0.8}px), calc(-50% + ${dy * 0.7}px)) scale(1.1)`, opacity: 0.95, offset: 0.45 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 18}px)) scale(.7, 1.3)`, opacity: 0 },
    ], { duration: T(420 + Math.random() * 220), easing: 'cubic-bezier(.15,.8,.3,1)' }).finished.then(() => d.remove(), () => d.remove());
  }
}

export function slash(targetEl) {
  if (!targetEl || fxState.reduce) return;
  const { x, y } = centerOf(targetEl);
  const el = h('div.slash');
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.transform = `translate(-50%,-50%) rotate(${-35 + Math.random() * 70}deg)`;
  layer().appendChild(el);
  setTimeout(() => el.remove(), 420);
}

/** cracked-jade overlay on a medallion when its Guard shatters */
export function guardCrack(targetEl) {
  if (!targetEl) return;
  const m = targetEl.querySelector('.medallion') || targetEl;
  const { x, y, r } = centerOf(m);
  const size = Math.max(r.width, r.height) * 1.25;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-50 -50 100 100');
  svg.setAttribute('class', 'guard-crack');
  svg.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
  let dpath = '';
  const arms = 5 + Math.floor(Math.random() * 3);
  for (let i = 0; i < arms; i++) {
    let a = (i / arms) * Math.PI * 2 + Math.random() * 0.6, px = 0, py = 0;
    dpath += 'M0 0';
    for (let k = 0; k < 3; k++) { a += Math.random() * 0.8 - 0.4; const len = 9 + Math.random() * 9; px += Math.cos(a) * len; py += Math.sin(a) * len; dpath += ` L${px.toFixed(1)} ${py.toFixed(1)}`; }
  }
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', dpath);
  svg.appendChild(p);
  layer().appendChild(svg);
  if (!fxState.reduce) {
    for (let i = 0; i < 7; i++) {
      const s = h('div.shard');
      s.style.cssText = `left:${x}px;top:${y}px`;
      layer().appendChild(s);
      const a = Math.random() * Math.PI * 2, dist = size * (0.4 + Math.random() * 0.5);
      anim(s, [{ transform: 'translate(-50%,-50%) rotate(0deg)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist + 30}px)) rotate(${Math.random() * 540}deg)`, opacity: 0 }],
        { duration: T(520), easing: 'cubic-bezier(.2,.7,.4,1)' }).finished.then(() => s.remove(), () => s.remove());
    }
  }
  setTimeout(() => svg.remove(), T(700));
}

/**
 * The played card flies toward its target (attacks) or rises (skills/powers), leaving a brush stroke.
 * Returns the flight time in ms so the caller can land the hit on arrival.
 */
export function cardFlight(cardEl, targetEl, kind) {
  if (!cardEl) return 0;
  const from = cardEl.getBoundingClientRect();
  if (!from.width) return 0;
  const clone = cardEl.cloneNode(true);
  clone.classList.remove('selected', 'casting', 'unplayable');
  clone.classList.add('card-fly');
  clone.removeAttribute('data-tip');
  clone.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;--card-w:${from.width}px;margin:0`;
  layer().appendChild(clone);
  cardEl.style.visibility = 'hidden';
  const sx = from.left + from.width / 2, sy = from.top + from.height / 2;
  let tx = sx, ty = Math.max(60, sy - from.height * 1.6);
  const attack = kind === 'attack' && targetEl;
  if (attack) { const c = centerOf(targetEl); tx = c.x; ty = c.y; }
  const dx = tx - sx, dy = ty - sy;
  const ms = fxState.reduce ? 120 : T(attack ? 230 : 280);
  if (fxState.reduce) {
    anim(clone, [{ opacity: 1 }, { opacity: 0 }], { duration: ms }).finished.then(() => clone.remove(), () => clone.remove());
    return ms;
  }
  const spin = attack ? (dx > 0 ? 14 : -14) : (Math.random() * 10 - 5);
  anim(clone, attack ? [
    { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
    { transform: `translate(${dx * 0.15}px, ${dy * 0.15 - 40}px) rotate(${spin * 0.3}deg) scale(.9)`, opacity: 1, offset: 0.3 },
    { transform: `translate(${dx}px, ${dy}px) rotate(${spin}deg) scale(.35)`, opacity: 0.2 },
  ] : [
    { transform: 'translate(0,0) scale(1)', opacity: 1, filter: 'brightness(1)' },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.6}px) rotate(${spin}deg) scale(1.05)`, opacity: 1, filter: 'brightness(1.15)', offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) rotate(${spin}deg) scale(.85)`, opacity: 0, filter: 'brightness(1.6)' },
  ], { duration: ms, easing: attack ? 'cubic-bezier(.5,0,.9,.6)' : 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' })
    .finished.then(() => clone.remove(), () => clone.remove());
  brushTrail(sx, sy, tx, ty, ms, kind);
  return ms;
}

function brushTrail(x1, y1, x2, y2, ms, kind) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 20) return;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const el = h('div', { class: 'brush-trail ' + (kind || '') });
  el.style.cssText = `left:${x1}px;top:${y1}px;width:${len}px;transform:rotate(${ang}rad)`;
  layer().appendChild(el);
  anim(el, [
    { clipPath: 'inset(0 100% 0 0)', opacity: 0.9 },
    { clipPath: 'inset(0 0% 0 0)', opacity: 0.85, offset: 0.7 },
    { clipPath: 'inset(0 0 0 100%)', opacity: 0 },
  ], { duration: ms + T(220), easing: 'ease-out' }).finished.then(() => el.remove(), () => el.remove());
}

/** enemy lunge toward the player; direction comes from CSS (sideways on desktop, down on phones) */
export function lunge(el, strong = false) {
  if (!el || fxState.reduce) return;
  const cs = getComputedStyle(el);
  const lx = parseFloat(cs.getPropertyValue('--lunge-x')) || -34, ly = parseFloat(cs.getPropertyValue('--lunge-y')) || 0;
  const k = strong ? 1.35 : 1;
  anim(el, [
    { translate: '0 0', scale: '1' },
    { translate: `${-lx * 0.25}px ${-ly * 0.25}px`, scale: '.97', offset: 0.25 },
    { translate: `${lx * k}px ${ly * k}px`, scale: '1.08', offset: 0.55 },
    { translate: '0 0', scale: '1' },
  ], { duration: T(360), easing: 'cubic-bezier(.3,0,.3,1)' });
}

/** the intent badge flares just before its owner acts */
export function intentFlare(entityEl) {
  const it = entityEl && entityEl.querySelector('.intent');
  if (!it) return;
  anim(it, [
    { scale: '1', filter: 'brightness(1)' },
    { scale: '1.35', filter: 'brightness(1.4) drop-shadow(0 0 8px rgba(164,38,44,.8))', offset: 0.45 },
    { scale: '1', filter: 'brightness(1)' },
  ], { duration: T(fxState.reduce ? 200 : 300), easing: 'ease-out' });
}

export async function banner(title, sub = '', cls = '', ms = 1400) {
  const el = h('div', { class: 'banner ' + cls },
    h('div.banner-stroke'),
    h('div.banner-body', null, sub && sub !== title ? h('div.banner-seal', null, sub) : null, h('div.banner-title', null, title)));
  layer().appendChild(el);
  await sleep(T(ms));
  el.classList.add('out');
  setTimeout(() => el.remove(), 500);
}

export function toast(msg, ms = 2600) {
  const el = h('div.toast', null, msg);
  layer().appendChild(el);
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 400);
}

/**
 * Full-screen breakthrough: an ink wash floods the page, the realm's English name is written large in gold
 * (its glyph a faint watermark unless hanzi are shown), then it fades. Click or key skips. Resolves when done.
 */
export function breakthroughFX(realm, perfect) {
  const L = layer();
  const el = h('div.bt-fx', { class: perfect ? 'perfect' : '', role: 'dialog', 'aria-label': realm.name },
    h('div.bt-wash.w1'), h('div.bt-wash.w2'), h('div.bt-wash.w3'),
    h('div.bt-ring.r1'), h('div.bt-ring.r2'),
    h('canvas.bt-sparks'),
    h('div.bt-glyph.zh-seal', { 'aria-hidden': 'true' }, realm.glyph),
    icon(realmArt(realm.id), 'bt-mark num-seal'),
    h('div.bt-name', null,
      h('div.bt-realm-no', null, t('Realm {n}', { n: realm.n })),
      h('div.bt-en', null, tn(realm)),
      isZh() ? null : h('div.bt-zh.zh', null, realm.zh)),
    perfect ? h('div.bt-perfect', null, t('Perfect Breakthrough · 圆满')) : null,
    h('div.bt-skip', null, t('Click to continue')),
  );
  L.appendChild(el);
  let stopSparks = () => {};
  if (!fxState.reduce) stopSparks = sparks(el.querySelector('canvas'), perfect);
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      removeEventListener('keydown', onKey, true);
      el.classList.add('out');
      setTimeout(() => { stopSparks(); el.remove(); }, T(500));
      resolve();
    };
    const onKey = (e) => { e.preventDefault(); e.stopPropagation(); finish(); };
    const timer = setTimeout(finish, T(fxState.reduce ? 1600 : 3000));
    // ignore the very first moment so the click that triggered the screen does not skip it
    setTimeout(() => { if (!done) { el.addEventListener('click', finish); addEventListener('keydown', onKey, true); } }, 250);
  });
}

function sparks(canvas, perfect) {
  const W = (canvas.width = innerWidth), H = (canvas.height = innerHeight);
  const g = canvas.getContext('2d');
  const ps = [];
  for (let i = 0; i < (perfect ? 220 : 140); i++) {
    const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 6;
    ps.push({ x: W / 2, y: H / 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 60 + Math.random() * 70, gold: Math.random() < 0.7 });
  }
  let f = 0, stop = false;
  const step = () => {
    if (stop) return;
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
  setTimeout(step, 700); // sparks burst as the name lands
  return () => { stop = true; };
}

/** brief full-screen edge wash: 'hurt' (crimson flash) or 'lose' (ink closing in) */
export function vignette(kind = 'hurt') {
  if (fxState.reduce && kind === 'hurt') return;
  const el = h('div', { class: 'vignette ' + kind });
  layer().appendChild(el);
  setTimeout(() => el.remove(), T(kind === 'lose' ? 2200 : 450));
}

/** Confluence: big gold calligraphy. Returns quickly; the effect finishes on its own. */
export async function confluenceFX(name, zh, holdMs = 320) {
  const el = h('div.conf-fx', null, h('div.conf-zh', null, zh), h('div.conf-en', null, name), h('div.conf-label', null, t('Confluence')));
  layer().appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, T(1300));
  await sleep(T(holdMs));
}
