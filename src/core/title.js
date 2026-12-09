// Sovereign titles (尊号) derived from what actually happened in a life.
const PATH_EPI = {
  sword: ['Severing', '剑'], blood: ['Crimson', '血'], time: ['Hourglass', '时'], soul: ['Lantern', '灯'],
  fortune: ['Starfall', '星'], body: ['Adamant', '刚'], neutral: ['Boundless', '元'],
};

export function sovereignTitle(run) {
  const paths = Object.entries(run.paths).sort((a, b) => b[1] - a[1]);
  const main = paths[0] ? paths[0][0] : 'neutral';
  const second = paths[1] && paths[1][1] >= 4 ? paths[1][0] : null;
  const s = run.stats;
  const deeds = [];
  if (run.end && run.end.outcome === 'transcend') deeds.push(['Unwritten', '无命', 100]);
  if (run.gaze >= 90) deeds.push(['Defiant', '逆', 60]);
  if (s.maxHit >= 2000) deeds.push(['Heaven-Splitting', '裂天', 55]);
  if (run.infamy >= 5 && run.renown >= 5) deeds.push(['Two-Faced', '两面', 50]);
  else if (run.infamy >= 5) deeds.push(['Calamity', '祸', 45]);
  else if (run.renown >= 5) deeds.push(['Radiant', '明', 45]);
  if (run.confFound.length >= 6) deeds.push(['Myriad-Confluence', '万流', 44]);
  if (s.perfect >= 6) deeds.push(['Flawless', '无瑕', 40]);
  if (run.deck.length <= 12) deeds.push(['Single-Thought', '一念', 42]);
  if (run.deck.length >= 35) deeds.push(['Ten-Thousand-Art', '万法', 38]);
  if (s.killedRival >= 2) deeds.push(['Fate-Usurping', '夺命', 47]);
  if (run.livesBefore >= 9) deeds.push(['Thousand-Life', '千世', 35]);
  if (s.forbidden >= 3) deeds.push(['Forbidden', '禁', 36]);
  deeds.sort((a, b) => b[2] - a[2]);
  const d = deeds[0] || ['Patient', '忍', 0];
  const [pe, pz] = PATH_EPI[main] || PATH_EPI.neutral;
  const sec = second ? PATH_EPI[second] : null;
  const name = `${d[0]} ${pe}${sec ? '-' + sec[0] : ''} Sovereign`;
  const zh = `${d[1]}${pz}${sec ? sec[1] : ''}尊`;
  const epitaph = buildEpitaph(run, main);
  return { name, zh, epitaph };
}

function buildEpitaph(run, main) {
  const bits = [];
  bits.push(`Born in life ${run.lifeNo} as ${originName(run.origin)}`);
  if (run.renown > run.infamy + 2) bits.push('praised by the righteous');
  else if (run.infamy > run.renown + 2) bits.push('cursed by the righteous');
  bits.push(`walked the ${main} path to the summit`);
  if (run.confFound.length) bits.push(`and found ${run.confFound.length} hidden confluence${run.confFound.length > 1 ? 's' : ''}`);
  return bits.join(', ') + '.';
}
const ORIGIN_SHORT = { orphan: 'an orphan of Willow Ford', cultist: 'a survivor of the Red Altar', hourglass: 'a temple bellringer', lantern: 'a lantern-keeper\'s child', heir: 'the heir of a fallen clan', gambler: 'a dice-hall foundling', quarry: 'a quarry slave' };
function originName(o) { return ORIGIN_SHORT[o] || 'a nobody'; }
