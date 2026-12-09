// Balance simulator: node tools/sim.js [runs=40] [seedPrefix=S] [origin] [scrutiny]
import { newRun } from '../src/core/run.js';
import { newMeta } from '../src/core/meta.js';
import { botPlayRun } from './bot.js';
import { ORIGINS } from '../src/data/index.js';

const N = Number(process.argv[2] || 40);
const prefix = process.argv[3] || 'S';
const originArg = process.argv[4];
const scrutiny = Number(process.argv[5] || 0);
const meta = newMeta();
meta.unlocked.paths = ['sword', 'blood', 'time', 'soul', 'fortune', 'body'];
const realms = Array(10).fill(0);
const deaths = {};
const t0 = Date.now();
let outcomes = {};
const origins = originArg ? [originArg] : Object.keys(ORIGINS);
const byOrigin = {};
for (let i = 0; i < N; i++) {
  const origin = origins[i % origins.length];
  const run = newRun(meta, { seed: `${prefix}${i}`, origin, scrutiny });
  run.unlockedPaths = meta.unlocked.paths.slice();
  try { botPlayRun(run, meta); } catch (e) { console.error('CRASH seed', run.seed, origin, e.stack); process.exitCode = 1; continue; }
  realms[run.realm]++;
  outcomes[run.end.outcome] = (outcomes[run.end.outcome] || 0) + 1;
  const k = `R${run.realm} ${run.deathBy || run.end.outcome}`;
  deaths[k] = (deaths[k] || 0) + 1;
  (byOrigin[origin] = byOrigin[origin] || []).push(run.realm);
}
console.log(`runs=${N} in ${Date.now() - t0}ms  outcomes=${JSON.stringify(outcomes)}`);
console.log('final realm distribution:', realms.slice(1).map((n, i) => `R${i + 1}:${n}`).join(' '));
for (const [o, rs] of Object.entries(byOrigin)) console.log(`  ${o.padEnd(10)} avg realm ${(rs.reduce((a, b) => a + b, 0) / rs.length).toFixed(2)}`);
console.log('top causes:', Object.entries(deaths).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k}×${v}`).join(' | '));
