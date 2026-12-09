// Recollections — what the Unwritten Page lets you carry between lives (bought with Ink).
// They expand possibility rather than inflate numbers.

export const RECOLLECTIONS = {
  path_time: { name: 'Memory of the Hourglass', zh: '沙漏之忆', cost: 0, path: 'time', origin: 'hourglass', text: 'The Time path, and the life of the Bellringer.', free: true },
  path_soul: { name: 'Memory of Lanterns', zh: '灯之忆', cost: 0, path: 'soul', origin: 'lantern', text: 'The Soul path, and the life of the Lantern-Keeper\'s Child.', free: true },
  path_fortune: { name: 'Memory of Dice', zh: '骰之忆', cost: 0, path: 'fortune', origin: 'gambler', text: 'The Fortune path, and the life of the Dice-Hall Foundling.', free: true },
  path_body: { name: 'Memory of the Quarry', zh: '石场之忆', cost: 30, path: 'body', origin: 'quarry', text: 'The Body path, and the life of the Quarry Slave of Iron Hill.', req: (m) => m.lives >= 1 },
  origin_heir: { name: 'A Name Struck Out', zh: '除名', cost: 30, origin: 'heir', text: 'You may be born the Heir of a Fallen Clan: rich, indebted, hunted.' },
  market_memory: { name: 'Memory of Prices', zh: '价之忆', cost: 25, text: 'You remember where coin is buried. Begin each life with +40 spirit stones.' },
  rerolls: { name: 'Memory of Alternatives', zh: '歧路之忆', cost: 35, text: 'Once per life, reroll a set of offered techniques.' },
  remembered_technique: { name: 'Remembered Technique', zh: '残忆之术', cost: 55, text: 'Begin each life by choosing one technique you have held in a former life (from 3).' },
  heirloom: { name: 'Heirloom of a Dead Timeline', zh: '亡时遗物', cost: 60, text: 'Begin each life with a random common treasure recovered from a discarded timeline.' },
  deeper_insight: { name: 'Seed Remembered', zh: '种忆', cost: 45, text: 'Your Dao Seed blossoms after 5 Insight instead of 7.', req: (m) => m.best.realm >= 6 },
  echoes: { name: 'Echoes of the Dead Selves', zh: '亡我之响', cost: 40, text: 'Remnants of your former lives may appear in later ones — for good or ill.', req: (m) => m.lives >= 2 },
  const_edge: { name: 'Hundred-Edged Meridians', zh: '百锋脉', cost: 35, constitution: 'hundred_edge', text: 'Unlock a constitution: each turn begins with 1 Edge.' },
  const_scarlet: { name: 'Scarlet Marrow Body', zh: '赤髓体', cost: 35, constitution: 'scarlet_marrow', text: 'Unlock a constitution: Offerings cost half.' },
  const_hourglass: { name: 'Hourglass Pulse', zh: '沙漏脉', cost: 35, constitution: 'hourglass_pulse', text: 'Unlock a constitution: Echo copies hit 30% harder.', req: (m) => m.unlocked.paths.includes('time') },
  const_lantern: { name: 'Lantern Heart', zh: '灯心', cost: 35, constitution: 'lantern_heart', text: 'Unlock a constitution: begin each battle with a Jade Sentinel.', req: (m) => m.unlocked.paths.includes('soul') },
  const_thousand: { name: 'Thousand-Life Vessel', zh: '千生器', cost: 60, constitution: 'thousand_life', text: 'Unlock a constitution: +2 Max HP per life lived.', req: (m) => m.lives >= 3 },
  const_star: { name: 'Starborn Luck', zh: '星命', cost: 50, constitution: 'starborn', text: 'Unlock a constitution: begin battles with Luck; 4 technique choices.', req: (m) => m.unlocked.paths.includes('fortune') },
  const_spurned: { name: 'Heaven-Spurned Physique', zh: '天弃体', cost: 80, constitution: 'spurned', text: 'Unlock a constitution: +1 Qi every turn, but Heaven\'s Gaze doubles.', req: (m) => m.best.realm >= 6 },
};

export const ACHIEVEMENTS = [
  { id: 'first_death', name: 'The First Line', text: 'Die, and return.', check: (r, m) => m.lives >= 1 },
  { id: 'realm3', name: 'Jade in the Bones', text: 'Reach Jade Bone.', check: (r) => r.realm >= 3 },
  { id: 'realm5', name: 'A Lamp Is Lit', text: 'Reach Lantern Soul.', check: (r) => r.realm >= 5 },
  { id: 'realm7', name: 'Lawgiver', text: 'Reach Law Bearer.', check: (r) => r.realm >= 7 },
  { id: 'realm9', name: 'Thread-Cutter', text: 'Reach Fate Severer.', check: (r) => r.realm >= 9 },
  { id: 'sovereign', name: 'Sovereign', text: 'Ascend at the summit of the Nine Realms.', check: (r) => r.end && r.end.outcome === 'sovereign' },
  { id: 'transcend', name: 'Unwritten', text: 'Tear the Ledger of Heaven.', check: (r) => r.end && r.end.outcome === 'transcend' },
  { id: 'hit1000', name: 'One Thousand Cuts in One', text: 'Deal 1,000 damage in a single hit.', check: (r) => r.stats.maxHit >= 1000 },
  { id: 'conf5', name: 'Confluence of Five', text: 'Discover 5 Confluences in one life.', check: (r) => r.confFound.length >= 5 },
  { id: 'gaze100', name: 'Under the Full Gaze', text: 'Reach 100 Heaven\'s Gaze.', check: (r) => r.gaze >= 100 },
  { id: 'rival', name: 'The Unwritten Beats the Written', text: 'Defeat Bai Zhaoyang.', check: (r) => r.stats.killedRival > 0 },
  { id: 'thin', name: 'Empty Hand', text: 'Reach Golden Hearth with 8 or fewer techniques.', check: (r) => r.realm >= 4 && r.deck.length <= 8 },
  { id: 'fat', name: 'Library of the Fallen', text: 'Hold 40 techniques at once.', check: (r) => r.deck.length >= 40 },
  { id: 'lives10', name: 'Ten Lines on the Page', text: 'Live ten lives.', check: (r, m) => m.lives >= 10 },
  { id: 'perfect5', name: 'Flawless Foundation', text: 'Make 5 Perfect Breakthroughs in one life.', check: (r) => r.stats.perfect >= 5 },
  { id: 'righteous', name: 'Pillar of the Righteous', text: 'End a life with 6+ Renown.', check: (r) => r.renown >= 6 },
  { id: 'demonic', name: 'Name That Stops Children Crying', text: 'End a life with 6+ Infamy.', check: (r) => r.infamy >= 6 },
];
