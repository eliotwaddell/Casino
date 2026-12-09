// Versioned localStorage persistence. Pure JSON; corrupted saves are quarantined rather than crashing the game.
import { newMeta, migrateMeta } from './meta.js';
import { RUN_VERSION } from './run.js';

const META_KEY = 'unwritten.meta.v1';
const RUN_KEY = 'unwritten.run.v1';

function store() {
  try { const s = globalThis.localStorage; s.setItem('__t', '1'); s.removeItem('__t'); return s; } catch { return null; }
}
const mem = {};
function get(k) { const s = store(); return s ? s.getItem(k) : mem[k] ?? null; }
function set(k, v) { const s = store(); try { if (s) s.setItem(k, v); else mem[k] = v; } catch (e) { console.warn('save failed', e); } }
function del(k) { const s = store(); if (s) s.removeItem(k); else delete mem[k]; }

export function loadMeta() {
  const raw = get(META_KEY);
  if (!raw) return newMeta();
  try { return migrateMeta(JSON.parse(raw)); } catch (e) {
    console.warn('meta save corrupted; backing up', e);
    set(META_KEY + '.corrupt.' + Date.now(), raw);
    return newMeta();
  }
}
export function saveMeta(meta) { set(META_KEY, JSON.stringify(meta)); }

export function loadRun() {
  const raw = get(RUN_KEY);
  if (!raw) return null;
  try {
    const run = JSON.parse(raw);
    if (!run || run.v !== RUN_VERSION) return migrateRun(run);
    return run;
  } catch (e) {
    console.warn('run save corrupted', e);
    set(RUN_KEY + '.corrupt.' + Date.now(), raw);
    del(RUN_KEY);
    return null;
  }
}
function migrateRun(run) {
  // future versions: transform older run shapes here. Unknown versions are discarded safely.
  if (run && run.v === undefined) return null;
  if (run && run.v === 1) {
    // v1 used a branching node map; v2 walks a lifespan of seasons. Restart the current realm's journey.
    if (run.map && run.map.layers) {
      run.map = { season: 0, seasons: run.map.layers.length + 3, insight: 0, need: run.map.layers.length, opps: [{ type: 'battle', i: 0 }, { type: 'event', i: 1 }, { type: 'rest', i: 2 }], forced: {}, history: [], pos: null, trib: { done: false, active: !!(run.map.trib && run.map.trib.active) } };
    }
    for (const f of run.future || []) if (f.then && !f.then.type) f.thenDone = true;
    if (run.age == null) run.age = 16;
    run.v = 2;
  }
  return run && run.v <= RUN_VERSION ? run : null;
}
export function saveRun(run) { if (!run) { del(RUN_KEY); return; } set(RUN_KEY, JSON.stringify(run)); }
export function clearRun() { del(RUN_KEY); }
export function resetAll() { del(META_KEY); del(RUN_KEY); }

export function exportSave(meta) { return btoa(unescape(encodeURIComponent(JSON.stringify(meta)))); }
export function importSave(str) { const m = JSON.parse(decodeURIComponent(escape(atob(str.trim())))); return migrateMeta(m); }
