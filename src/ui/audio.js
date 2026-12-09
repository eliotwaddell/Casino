// Procedural audio (no assets). Muted by default.
// Music: a generative pentatonic score, one mood per realm tier (1–3 / 4–6 / 7–9) plus a tension layer for
// elites, tribulations and bosses. Voices: Karplus-Strong guqin plucks, a breathy xiao (sine + filtered noise),
// soft drones and a low tanggu drum. Everything is scheduled on AudioContext time with a short look-ahead and
// suspended while the tab is hidden. Phrases come from our own seeded random (never the game RNG).
let ctx = null, master = null, sfxBus = null, musicBus = null, reverb = null, tensionBus = null, noiseBuf = null;
const S = {
  sound: false, music: false, sfxVol: 0.8, musicVol: 0.6,
  tier: 1, mood: 'calm', layer: null, timer: null, nextStep: 0, step: 0, phrase: null, seed: 0x5eed,
};

// ------------------------------------------------------------ seeded random (music only)
function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
let mrand = mulberry32(S.seed);
const pick = (arr, r = mrand) => arr[Math.floor(r() * arr.length)];
const vary = (x, amt) => x * (1 + (Math.random() * 2 - 1) * amt);

// ------------------------------------------------------------ graph
function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
  comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = 0.85; master.connect(comp);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
  tensionBus = ctx.createGain(); tensionBus.gain.value = 0; tensionBus.connect(musicBus);
  reverb = ctx.createConvolver(); reverb.buffer = impulse(2.6);
  const wet = ctx.createGain(); wet.gain.value = 0.55; reverb.connect(wet); wet.connect(master);
  // sends: music is drenched, sfx gets a touch of room
  const mSend = ctx.createGain(); mSend.gain.value = 0.6; musicBus.connect(mSend); mSend.connect(reverb);
  const sSend = ctx.createGain(); sSend.gain.value = 0.16; sfxBus.connect(sSend); sSend.connect(reverb);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  applyVolumes(true);
  document.addEventListener('visibilitychange', onVisibility);
  // browsers start a context created outside a gesture suspended: wake it on the first touch
  const wake = () => { if (ctx && ctx.state === 'suspended' && !document.hidden && (S.sound || S.music)) ctx.resume(); };
  addEventListener('pointerdown', wake, { passive: true });
  addEventListener('keydown', wake);
  return ctx;
}

function impulse(sec) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) { lp = lp * 0.55 + (Math.random() * 2 - 1) * 0.45; d[i] = lp * (1 - i / len) ** 2.6; }
  }
  return buf;
}

function applyVolumes(instant) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const sv = S.sound ? S.sfxVol : 0;
  const mv = S.music ? S.musicVol * 0.55 : 0;
  sfxBus.gain.cancelScheduledValues(t); sfxBus.gain.setTargetAtTime(sv, t, instant ? 0.001 : 0.05);
  musicBus.gain.cancelScheduledValues(t); musicBus.gain.setTargetAtTime(mv, t, instant ? 0.001 : 0.6);
}

function onVisibility() {
  if (!ctx) return;
  if (document.hidden) { stopScheduler(); ctx.suspend(); return; }
  if (S.sound || S.music) ctx.resume();
  if (S.music) startScheduler();
}

// ------------------------------------------------------------ public API
export function setSound(on) { S.sound = !!on; if (on && ensure()) ctx.resume(); applyVolumes(); }
export function setMusic(on) {
  S.music = !!on;
  if (on) { if (!ensure()) return; ctx.resume(); applyVolumes(); enterLayer(); startScheduler(); }
  else if (ctx) { applyVolumes(); stopScheduler(); setTimeout(() => { if (!S.music) dropLayer(S.layer, 0.5); }, 1600); }
}
/** volumes are 0..1 */
export function setVolumes(music, sound) {
  if (typeof music === 'number') S.musicVol = Math.max(0, Math.min(1, music));
  if (typeof sound === 'number') S.sfxVol = Math.max(0, Math.min(1, sound));
  applyVolumes();
}
/** mood: calm | battle | elite | boss (tribulations count as boss) */
export function setMood(m) {
  if (m === S.mood) return;
  S.mood = m;
  if (ctx && S.music) setTension();
}
/** realm 1–9 → tier 1–3; changing tier crossfades to that tier's mood */
export function setRealm(realm) {
  const tier = realm <= 3 ? 1 : realm <= 6 ? 2 : 3;
  if (tier === S.tier) return;
  S.tier = tier;
  if (ctx && S.music) enterLayer();
}
export function audioState() { return { ...S, ctx: ctx ? ctx.state : 'none', layer: S.layer ? S.layer.tier : null, phrase: undefined }; }

// ------------------------------------------------------------ voices
const ksCache = new Map();
/** Karplus-Strong plucked string rendered once per pitch and cached. */
function ksBuffer(freq, bright) {
  const key = `${Math.round(freq * 2)}|${bright}`;
  let buf = ksCache.get(key);
  if (buf) return buf;
  const sr = ctx.sampleRate;
  const dur = Math.min(3.2, 1.2 + 260 / freq);
  const n = Math.floor(sr * dur);
  buf = ctx.createBuffer(1, n, sr);
  const d = buf.getChannelData(0);
  const L = Math.max(2, Math.floor(sr / freq - 0.5));
  const ring = new Float32Array(L);
  let prev = 0;
  for (let i = 0; i < L; i++) { prev = prev * (1 - bright) + (Math.random() * 2 - 1) * bright; ring[i] = prev; }
  const decay = 0.9965 + Math.min(0.0032, freq / 400000);
  for (let i = 0, idx = 0; i < n; i++) {
    const nx = idx + 1 === L ? 0 : idx + 1;
    const v = ring[idx];
    ring[idx] = decay * 0.5 * (v + ring[nx]);
    d[i] = v;
    idx = nx;
  }
  const fade = Math.floor(n * 0.06);
  for (let i = 0; i < fade; i++) d[n - 1 - i] *= i / fade;
  buf._rate = (L + 0.5) / (sr / freq); // corrects the integer-period tuning error
  if (ksCache.size > 160) ksCache.delete(ksCache.keys().next().value);
  ksCache.set(key, buf);
  return buf;
}

function guqin(freq, t0, vol, dest, opts = {}) {
  const buf = ksBuffer(freq, opts.bright ?? 0.55);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const r = buf._rate;
  if (opts.slide) { src.playbackRate.setValueAtTime(r * opts.slide, t0); src.playbackRate.exponentialRampToValueAtTime(r, t0 + 0.14); }
  else src.playbackRate.setValueAtTime(r, t0);
  if (opts.vib) { src.playbackRate.setValueAtTime(r, t0 + 0.4); src.playbackRate.linearRampToValueAtTime(r * 1.012, t0 + 0.6); src.playbackRate.linearRampToValueAtTime(r * 0.994, t0 + 0.85); src.playbackRate.linearRampToValueAtTime(r, t0 + 1.1); }
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(9000, freq * (opts.lp ?? 7)); f.Q.value = 0.4;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(t0); src.stop(t0 + buf.duration);
}

/** breathy end-blown flute: sine + octave + band-passed breath, scooped attack and delayed vibrato */
function xiao(freq, t0, dur, vol, dest) {
  const o = ctx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(freq * 0.965, t0); o.frequency.exponentialRampToValueAtTime(freq, t0 + 0.12);
  const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq * 2;
  const lfo = ctx.createOscillator(); lfo.frequency.value = vary(5.2, 0.1);
  const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(freq * 0.007, t0 + Math.min(dur, 0.6));
  lfo.connect(lg); lg.connect(o.frequency);
  const nz = ctx.createBufferSource(); nz.buffer = noiseBuf; nz.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq * 1.6; bp.Q.value = 1.4;
  const ng = ctx.createGain(); ng.gain.value = 0.22;
  const g2 = ctx.createGain(); g2.gain.value = 0.12;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(vol, t0 + 0.16);
  env.gain.setValueAtTime(vol, t0 + Math.max(0.17, dur - 0.25));
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.2);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
  o.connect(env); o2.connect(g2); g2.connect(env); nz.connect(bp); bp.connect(ng); ng.connect(env);
  env.connect(lp); lp.connect(dest);
  const end = t0 + dur + 0.25;
  o.start(t0); o2.start(t0); lfo.start(t0); nz.start(t0, Math.random() * 1.5);
  o.stop(end); o2.stop(end); lfo.stop(end); nz.stop(end);
}

function noise(t0, dur, vol, freq = 900, q = 0.8, dest = sfxBus, type = 'bandpass', sweepTo = 0) {
  const src = ctx.createBufferSource(); src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.01, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(t0, Math.random() * 1.5, dur + 0.05);
}

function tone(freq, t0, dur, vol, type = 'sine', dest = sfxBus, toFreq = 0, attack = 0.005) {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.02);
}

function bell(freq, t0, vol, dest = sfxBus, len = 2.2) {
  for (const [m, v] of [[1, 1], [2.76, 0.4], [5.4, 0.18], [8.93, 0.08]]) tone(freq * m, t0, len / Math.sqrt(m), vol * v, 'sine', dest, 0, 0.003);
}

function gong(t0, base = 110, vol = 0.35, dest = sfxBus) {
  for (const [m, v] of [[1, 1], [1.48, 0.5], [2.03, 0.35], [2.76, 0.2], [3.9, 0.1]]) {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(base * m * 1.02, t0); o.frequency.exponentialRampToValueAtTime(base * m, t0 + 0.4);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol * v, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 4.5);
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + 4.6);
  }
}

function drum(t0, vol, dest, pitch = 72) {
  tone(pitch, t0, 0.45, vol, 'sine', dest, pitch * 0.55, 0.004);
  noise(t0, 0.09, vol * 0.35, 260, 0.7, dest, 'lowpass');
}

// ------------------------------------------------------------ scales
const MODES = { gong: [0, 2, 4, 7, 9], shang: [0, 2, 5, 7, 10], zhi: [0, 2, 5, 7, 9], yu: [0, 3, 5, 7, 10] };
const freqOf = (root, mode, deg, oct = 0) => {
  const n = mode[((deg % 5) + 5) % 5] + 12 * (Math.floor(deg / 5) + oct);
  return root * 2 ** (n / 12);
};
const SFX_ROOT = 220;
const sNote = (deg, oct = 0) => freqOf(SFX_ROOT, MODES.gong, deg, oct);

// one mood per realm tier
const TIERS = {
  1: { name: 'mortal', root: 146.83, mode: MODES.gong, bpm: 66, lead: 0.45, density: 0.55, drone: [0.5, 0.75], bright: 0.5 },
  2: { name: 'hearth', root: 164.81, mode: MODES.shang, bpm: 72, lead: 0.7, density: 0.6, drone: [0.5, 1], bright: 0.62 },
  3: { name: 'law', root: 130.81, mode: MODES.yu, bpm: 56, lead: 0.55, density: 0.45, drone: [0.25, 0.5, 0.75], bright: 0.42 },
};
const TENSION = { calm: 0, battle: 0.22, elite: 0.7, boss: 1 };

// ------------------------------------------------------------ music engine
function enterLayer() {
  const old = S.layer;
  if (old && old.tier === S.tier && !old.dying) return;
  const T = TIERS[S.tier];
  const gain = ctx.createGain(); gain.gain.value = 0.0001; gain.connect(musicBus);
  const t = ctx.currentTime;
  gain.gain.setTargetAtTime(1, t, 0.9);
  const layer = { tier: S.tier, T, gain, drones: [] };
  // soft drone: root (low) + fifth/octave sines through a slowly breathing lowpass
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.7;
  const dg = ctx.createGain(); dg.gain.value = 0.09; lp.connect(dg); dg.connect(gain);
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06;
  const lfoG = ctx.createGain(); lfoG.gain.value = 180; lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start(t);
  layer.drones.push(lfo);
  T.drone.forEach((m, i) => {
    const o = ctx.createOscillator(); o.type = i ? 'sine' : 'triangle';
    o.frequency.value = T.root * m * (1 + (i - 1) * 0.0015);
    const og = ctx.createGain(); og.gain.value = i ? 0.5 : 0.8;
    o.connect(og); og.connect(lp); o.start(t);
    layer.drones.push(o);
  });
  S.layer = layer;
  mrand = mulberry32(S.seed + S.tier * 7919 + Math.floor(performance.now()));
  S.phrase = null;
  if (old) dropLayer(old, 1.6);
  setTension();
}

function dropLayer(layer, tc) {
  if (!layer || layer.dying) return;
  layer.dying = true;
  const t = ctx.currentTime;
  layer.gain.gain.cancelScheduledValues(t);
  layer.gain.gain.setTargetAtTime(0.0001, t, tc);
  setTimeout(() => { for (const o of layer.drones) { try { o.stop(); } catch { /* already stopped */ } } layer.gain.disconnect(); }, tc * 6000);
  if (S.layer === layer) S.layer = null;
}

function setTension() {
  const t = ctx.currentTime;
  tensionBus.gain.cancelScheduledValues(t);
  tensionBus.gain.setTargetAtTime(TENSION[S.mood] ?? 0, t, 1.2);
}

function startScheduler() {
  if (S.timer || !ctx || document.hidden) return;
  if (!S.layer) enterLayer();
  S.nextStep = Math.max(S.nextStep, ctx.currentTime + 0.08);
  const tick = () => {
    if (!S.music || !S.layer) { S.timer = null; return; }
    const T = S.layer.T;
    const stepDur = 30 / T.bpm / (S.mood === 'calm' ? 1 : 0.92); // eighth notes, a touch quicker in battle
    while (S.nextStep < ctx.currentTime + 0.45) {
      scheduleStep(S.step, S.nextStep, stepDur);
      S.nextStep += stepDur * (S.step % 2 ? 0.94 : 1.06); // gentle swing, like breath
      S.step++;
    }
    S.timer = setTimeout(tick, 140);
  };
  tick();
}
function stopScheduler() { clearTimeout(S.timer); S.timer = null; }

const STEPS = 16; // a phrase is two bars of eighths
/** generate a phrase: a contour that wanders the pentatonic and resolves to the root or fifth */
function makePhrase(T, intensity) {
  const ev = [];
  const r = mrand;
  const dens = T.density + intensity * 0.25;
  let deg = pick([0, 2, 3, 4, 5]);
  const rhythm = pick([
    [0, 3, 4, 6, 8, 11, 12], [0, 2, 4, 7, 8, 10, 12], [0, 4, 6, 7, 8, 12], [0, 1, 4, 8, 9, 10, 12], [0, 3, 6, 8, 12, 14],
  ]);
  rhythm.forEach((s, i) => {
    if (i && r() > dens + 0.2) return;
    deg += pick([-2, -1, -1, 1, 1, 2, 0, 3]);
    deg = Math.max(-1, Math.min(8, deg));
    if (i === rhythm.length - 1) deg = pick([0, 0, 3, 5]);
    ev.push({ s, deg, slide: r() < 0.18 ? pick([0.94, 0.89]) : 0, vib: r() < 0.25, vol: 0.13 + r() * 0.06 });
  });
  // occasional double-stop octave on the downbeat (a guqin habit)
  if (r() < 0.4) ev.push({ s: 0, deg: ev[0].deg - 5, vol: 0.08 });
  const lead = [];
  if (r() < T.lead) {
    let d = pick([2, 3, 4, 5]);
    const starts = pick([[2, 6, 10], [4, 8, 12], [0, 6, 12], [2, 8]]);
    for (const s of starts) { d += pick([-1, 1, 1, -2, 2]); d = Math.max(0, Math.min(8, d)); lead.push({ s, deg: d, len: pick([3, 4, 5]) }); }
  }
  return { ev, lead };
}

function scheduleStep(step, t, stepDur) {
  const L = S.layer, T = L.T, dest = L.gain;
  const k = step % STEPS;
  const intensity = TENSION[S.mood] ?? 0;
  if (k === 0) S.phrase = (step / STEPS) % 4 === 3 && mrand() < 0.5 ? { ev: [], lead: [] } : makePhrase(T, intensity); // a rest phrase now and then
  const P = S.phrase;
  if (!P) return;
  for (const e of P.ev) if (e.s === k) guqin(freqOf(T.root, T.mode, e.deg, 1), t + Math.random() * 0.012, e.vol, dest, { slide: e.slide, vib: e.vib, bright: T.bright });
  for (const e of P.lead) if (e.s === k) xiao(freqOf(T.root, T.mode, e.deg, 2), t, e.len * stepDur, 0.05, dest);
  // tier colour: high bell-like harmonics in the realms of Law
  if (S.tier === 3 && k === 8 && mrand() < 0.35) bell(freqOf(T.root, T.mode, pick([0, 2, 4]), 3), t, 0.018, dest, 3);
  // low root on each bar
  if (k === 0 || (k === 8 && mrand() < 0.4)) guqin(freqOf(T.root, T.mode, 0, 0), t, 0.1, dest, { bright: 0.35, lp: 4 });
  // tension layer: tanggu pattern + low ostinato, only scheduled when audible
  if (intensity > 0) {
    const tb = tensionBus;
    const pat = intensity >= 0.9 ? [0, 3, 6, 8, 10, 11, 14] : intensity >= 0.6 ? [0, 6, 8, 11] : [0, 8];
    if (pat.includes(k)) drum(t, (k === 0 ? 0.5 : 0.3) * (0.85 + Math.random() * 0.3), tb, k === 0 ? 66 : 80);
    if (intensity >= 0.6 && k % 4 === 2) guqin(freqOf(T.root, T.mode, k % 8 === 2 ? 0 : 3, -1), t, 0.12, tb, { bright: 0.7, lp: 5 });
    if (intensity >= 0.9 && k === 12 && mrand() < 0.5) noise(t, stepDur * 3, 0.05, 1800, 3, tb, 'bandpass', 600);
  }
}

// ------------------------------------------------------------ sound effects
export function sfx(kind, arg) {
  if (!S.sound || !ensure() || document.hidden) return;
  if (ctx.state === 'suspended') ctx.resume();
  const t = ctx.currentTime + 0.01;
  const R = () => Math.floor(Math.random() * 5);
  switch (kind) {
    // card play, by type
    case 'card': case 'card-skill': guqin(sNote(arg ?? R(), 1), t, vary(0.2, 0.15), sfxBus, { bright: 0.6 }); tone(vary(2400, 0.05), t, 0.25, 0.015); break;
    case 'attack': case 'card-attack': noise(t, 0.16, 0.32, vary(700, 0.2), 1.6, sfxBus, 'bandpass', vary(3800, 0.1)); guqin(sNote(R(), 0), t + 0.02, 0.1, sfxBus, { bright: 0.8 }); break;
    case 'card-power': { const d = R(); guqin(sNote(d, 1), t, 0.15, sfxBus); guqin(sNote(d + 2, 1), t + 0.08, 0.13, sfxBus); xiao(sNote(d + 4, 1), t + 0.05, 0.4, 0.05, sfxBus); break; }
    case 'card-curse': guqin(sNote(0, -1) * 1.06, t, 0.2, sfxBus, { bright: 0.3 }); noise(t, 0.4, 0.1, 200, 0.6, sfxBus, 'lowpass'); break;
    // impacts
    case 'hit': noise(t, vary(0.14, 0.15), 0.55, vary(520, 0.2), 0.8); tone(vary(140, 0.1), t, 0.12, 0.25, 'sine', sfxBus, 70); break;
    case 'bighit': tone(vary(110, 0.08), t, 0.5, 0.6, 'sine', sfxBus, 38); noise(t, 0.35, 0.75, 320, 0.6); noise(t + 0.015, 0.16, 0.4, vary(2200, 0.15), 1.2); break;
    case 'hurt': noise(t, 0.25, 0.7, 220, 0.6); tone(vary(95, 0.1), t, 0.3, 0.35, 'sine', sfxBus, 50); break;
    case 'guard': tone(vary(1180, 0.04), t, 0.35, 0.07, 'sine'); tone(vary(1760, 0.04), t, 0.25, 0.04, 'sine'); guqin(sNote(0, -1), t, 0.14, sfxBus, { bright: 0.4 }); noise(t, 0.06, 0.12, 3200, 3); break;
    case 'guardbreak': for (let i = 0; i < 4; i++) noise(t + i * 0.035 + Math.random() * 0.02, 0.09, 0.35 - i * 0.06, vary(4200 - i * 700, 0.1), 2, sfxBus, 'highpass'); tone(1500, t, 0.5, 0.08, 'sine', sfxBus, 700); tone(vary(90, 0.05), t, 0.3, 0.4, 'sine', sfxBus, 45); break;
    case 'bleed': tone(vary(900, 0.1), t, 0.07, 0.12, 'sine', sfxBus, 280); tone(vary(760, 0.1), t + 0.09, 0.07, 0.08, 'sine', sfxBus, 240); break;
    case 'summon': [0, 2, 4, 7].forEach((d, i) => tone(sNote(d + R() % 2, 2), t + i * 0.06, 0.9, 0.05, 'sine', sfxBus, 0, 0.04)); noise(t, 0.6, 0.06, 2400, 2, sfxBus, 'bandpass', 5000); break;
    case 'pill': tone(vary(320, 0.05), t, 0.14, 0.2, 'sine', sfxBus, 150); [0, 2, 4].forEach((d, i) => guqin(sNote(d, 1), t + 0.12 + i * 0.06, 0.1, sfxBus)); break;
    case 'heal': [0, 2, 4].forEach((d, i) => guqin(sNote(d, 1), t + i * 0.07, 0.12, sfxBus)); break;
    case 'coin': for (let i = 0; i < 2 + (arg > 30 ? 2 : 0); i++) { const f = vary(2600, 0.08); tone(f, t + i * 0.06, 0.18, 0.05); tone(f * 1.5, t + i * 0.06, 0.12, 0.03); } break;
    case 'relic': bell(sNote(R(), 1), t, 0.12); [0, 2, 4, 7].forEach((d, i) => tone(sNote(d, 2), t + 0.15 + i * 0.07, 0.6, 0.03)); break;
    case 'qi': guqin(sNote(4, 1), t, 0.1, sfxBus); break;
    case 'death': noise(t, 0.5, 0.35, 2400, 1.2, sfxBus, 'bandpass', 300); tone(vary(80, 0.05), t + 0.05, 0.6, 0.4, 'sine', sfxBus, 35); break;
    case 'conf': [0, 2, 4, 5, 7].forEach((d, i) => guqin(sNote(d, 1), t + i * 0.06, 0.16, sfxBus)); gong(t, 220, 0.16); break;
    case 'turn': guqin(sNote(0, 0), t, 0.12, sfxBus, { bright: 0.45 }); break;
    case 'intent': noise(t, 0.12, 0.08, 1200, 2, sfxBus, 'bandpass', 2600); break;
    case 'win': [0, 2, 4, 7, 9].forEach((d, i) => guqin(sNote(d, 1), t + i * 0.09, 0.18, sfxBus, { vib: i === 4 })); gong(t + 0.4, 196, 0.12); break;
    case 'lose': gong(t, 82, 0.4); xiao(sNote(2, 0), t + 0.3, 0.7, 0.07, sfxBus); xiao(sNote(0, 0), t + 1.0, 1.2, 0.06, sfxBus); break;
    case 'gong': gong(t, 110, 0.4); break;
    case 'breakthrough':
      noise(t, 1.1, 0.3, 300, 0.7, sfxBus, 'lowpass', 4000);
      drum(t + 1.05, 0.8, sfxBus, 60); gong(t + 1.05, 98, 0.45);
      [0, 2, 4, 5, 7, 9, 10].forEach((d, i) => guqin(sNote(d, 1), t + 1.2 + i * 0.1, 0.16, sfxBus, { vib: i > 4 }));
      xiao(sNote(7, 1), t + 1.9, 1.6, 0.06, sfxBus);
      break;
    case 'click': tone(vary(1900, 0.06), t, 0.04, 0.035, 'triangle'); noise(t, 0.025, 0.05, 2600, 3); break;
    case 'omen': noise(t, 0.05, 0.3, 4000, 4); noise(t + 0.08, 0.05, 0.3, 3500, 4); break;
    default: break;
  }
}
