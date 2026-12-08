// Procedural audio (no assets). Muted by default. Guqin-like plucks, drums, gongs, and a generative pentatonic score.
let ctx = null, master = null, sfxGain = null, musicGain = null, delay = null;
const state = { sound: false, music: false, musicTimer: null, mood: 'calm' };

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
  sfxGain = ctx.createGain(); sfxGain.gain.value = 0.55; sfxGain.connect(master);
  musicGain = ctx.createGain(); musicGain.gain.value = 0.22; musicGain.connect(master);
  // simple feedback delay for space
  delay = ctx.createDelay(1.5); delay.delayTime.value = 0.38;
  const fb = ctx.createGain(); fb.gain.value = 0.35;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
  delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(master);
  return ctx;
}

export function setSound(on) { state.sound = on; if (on) { ensure(); ctx && ctx.resume(); } }
export function setMusic(on) {
  state.music = on;
  if (on) { ensure(); ctx && ctx.resume(); startMusic(); } else stopMusic();
}
export function setMood(m) { state.mood = m; }

function pluck(freq, t0, dur = 1.2, vol = 0.3, dest = sfxGain, bend = 0.985) {
  const o = ctx.createOscillator(); const g = ctx.createGain(); const f = ctx.createBiquadFilter();
  o.type = 'triangle'; o.frequency.setValueAtTime(freq * 1.012, t0); o.frequency.exponentialRampToValueAtTime(freq * bend, t0 + dur);
  f.type = 'lowpass'; f.frequency.setValueAtTime(freq * 6, t0); f.frequency.exponentialRampToValueAtTime(freq * 1.5, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(f); f.connect(g); g.connect(dest); if (delay && dest === musicGain) g.connect(delay);
  o.start(t0); o.stop(t0 + dur + 0.05);
  // harmonic
  const o2 = ctx.createOscillator(); const g2 = ctx.createGain();
  o2.type = 'sine'; o2.frequency.value = freq * 2.01;
  g2.gain.setValueAtTime(0.0001, t0); g2.gain.exponentialRampToValueAtTime(vol * 0.25, t0 + 0.004); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.5);
  o2.connect(g2); g2.connect(dest); o2.start(t0); o2.stop(t0 + dur);
}

function noise(t0, dur, vol, freq = 900, q = 0.8, dest = sfxGain) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(dest); src.start(t0);
}

function gong(t0, base = 110, vol = 0.35) {
  for (const [m, v] of [[1, 1], [1.48, 0.5], [2.03, 0.35], [2.76, 0.2], [3.9, 0.1]]) {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(base * m * 1.02, t0); o.frequency.exponentialRampToValueAtTime(base * m, t0 + 0.4);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol * v, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 4.5);
    o.connect(g); g.connect(sfxGain); if (delay) g.connect(delay); o.start(t0); o.stop(t0 + 4.6);
  }
}

const PENTA = [0, 2, 4, 7, 9];
function note(deg, oct = 0, root = 220) { const n = PENTA[((deg % 5) + 5) % 5] + 12 * (Math.floor(deg / 5) + oct); return root * 2 ** (n / 12); }

export function sfx(kind, arg) {
  if (!state.sound || !ensure()) return;
  const t = ctx.currentTime + 0.01;
  switch (kind) {
    case 'card': pluck(note(arg ?? Math.floor(Math.random() * 7), 1), t, 0.6, 0.18); break;
    case 'attack': noise(t, 0.12, 0.5, 2400, 1.2); pluck(note(1, 0), t, 0.3, 0.12); break;
    case 'hit': noise(t, 0.18, 0.7, 500, 0.7); break;
    case 'bighit': noise(t, 0.35, 0.9, 300, 0.6); noise(t + 0.02, 0.2, 0.5, 1800, 1); break;
    case 'guard': pluck(note(0, -1), t, 0.5, 0.2); noise(t, 0.08, 0.25, 3200, 3); break;
    case 'hurt': noise(t, 0.25, 0.8, 220, 0.6); break;
    case 'heal': [0, 2, 4].forEach((d, i) => pluck(note(d, 1), t + i * 0.07, 0.8, 0.12)); break;
    case 'qi': pluck(note(4, 1), t, 0.5, 0.1); break;
    case 'conf': [0, 2, 4, 5, 7].forEach((d, i) => pluck(note(d, 1), t + i * 0.06, 1.4, 0.16)); gong(t, 220, 0.18); break;
    case 'turn': pluck(note(0, 0), t, 0.9, 0.12); break;
    case 'win': [0, 2, 4, 7].forEach((d, i) => pluck(note(d, 1), t + i * 0.12, 1.6, 0.18)); break;
    case 'lose': gong(t, 82, 0.35); break;
    case 'gong': gong(t, 110, 0.4); break;
    case 'breakthrough': gong(t, 98, 0.45); [0, 2, 4, 5, 7, 9, 10].forEach((d, i) => pluck(note(d, 1), t + 0.4 + i * 0.11, 2.2, 0.15)); break;
    case 'click': pluck(note(2, 2), t, 0.15, 0.06); break;
    case 'omen': noise(t, 0.05, 0.3, 4000, 4); noise(t + 0.08, 0.05, 0.3, 3500, 4); break;
    default: break;
  }
}

function startMusic() {
  if (state.musicTimer || !ensure()) return;
  let step = 0;
  let deg = 2;
  const tick = () => {
    if (!state.music) return;
    const t = ctx.currentTime + 0.05;
    const tense = state.mood === 'battle';
    const root = tense ? 196 : 220;
    // random walk on the pentatonic scale, sparse like a guqin player thinking
    deg += Math.floor(Math.random() * 5) - 2;
    deg = Math.max(-2, Math.min(9, deg));
    if (Math.random() < (tense ? 0.85 : 0.6)) pluck(note(deg, 0, root), t, 2.5, 0.16, musicGain, 0.995);
    if (step % 4 === 0) pluck(note(0, -1, root), t, 3.5, 0.12, musicGain, 0.998);
    if (tense && step % 2 === 1) noise(t, 0.12, 0.12, 180, 0.8, musicGain);
    step++;
    state.musicTimer = setTimeout(tick, (tense ? 420 : 700) + Math.random() * (tense ? 300 : 900));
  };
  tick();
}
function stopMusic() { clearTimeout(state.musicTimer); state.musicTimer = null; }
