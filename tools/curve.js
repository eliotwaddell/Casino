// Per-realm difficulty curve: average HP% lost per fight kind, and turns, for bot runs.
import { newRun, finishCombat } from '../src/core/run.js';
import * as R from '../src/core/run.js';
import { newMeta } from '../src/core/meta.js';
import { botRunStep, botPlayCombat } from './bot.js';
const N = Number(process.argv[2] || 60);
const meta = newMeta(); meta.unlocked.paths = ['sword', 'blood', 'time', 'soul', 'fortune', 'body'];
const acc = {};
for (let i = 0; i < N; i++) {
  const run = newRun(meta, { seed: 'K' + i, origin: ['orphan','cultist','hourglass','lantern','heir','gambler','quarry'][i % 7] });
  run.unlockedPaths = meta.unlocked.paths.slice();
  let guard = 0;
  while (run.screen !== 'end' && guard++ < 5000) {
    if (run.screen === 'combat') {
      const hp0 = run.combat.player.hp, max = run.combat.player.maxHp, kind = run.combatMeta.kind, realm = run.realm;
      botPlayCombat(run.combat);
      const keys = [`R${realm} ${kind}`];
      if (kind === 'boss') keys.push(`R${realm} boss ${run.combatMeta.enemies[0]}`); // each realm has more than one Tribulation
      for (const k of keys) {
        const a = acc[k] || (acc[k] = { n: 0, loss: 0, turns: 0, deaths: 0 });
        a.n++; a.loss += (hp0 - Math.max(0, run.combat.player.hp)) / max; a.turns += run.combat.turn; if (run.combat.phase === 'lost') a.deaths++;
      }
      R.finishCombat(run);
    } else botRunStep(run, meta);
  }
}
for (const k of Object.keys(acc).sort()) { const a = acc[k]; console.log(k.padEnd(k.includes('trib') ? 24 : 10), 'n', String(a.n).padStart(4), 'loss%', (100 * a.loss / a.n).toFixed(0).padStart(4), 'turns', (a.turns / a.n).toFixed(1).padStart(5), 'deaths', a.deaths); }
