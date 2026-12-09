// The Nine Realms. potency multiplies all card damage/guard/heal. hpMul/dmgMul scale foes native to that realm.
// foeHp is an extra HP multiplier for ordinary and elite foes; eliteHp stacks on it for elites only; bossHp is
// the same for tribulations. Late realms trade raw damage for longer fights (battles ~5–7 turns, elites and
// tribulations ~7–9) so the curve keeps climbing to the Scribe.
// tribulation: the realm's first Tribulation; tribulations: every Tribulation that may await (one is chosen per
// life from the run seed, see tribulationOf in run.js). layers: map layers before the Tribulation. perfect: optional requirement for a Perfect Breakthrough.

export const REALMS = [
  {
    n: 1, id: 'kindling', name: 'Kindling', zh: '引火', glyph: '火',
    potency: 1.0, qi: 3, draw: 5, reservoir: 0, hpMul: 1, dmgMul: 1, layers: 3, maxHpGain: 0, foeHp: 1, eliteHp: 1, bossHp: 1,
    lore: 'A spark is struck in the dark of the body. Mortals call it talent; the Ledger calls it a clerical error.',
    power: 'Qi gathers: 3 Qi each turn.',
    tribulation: 'trib_fever', tribulations: ['trib_fever', 'trib_night'],
    perfect: { text: 'Refine at least one technique.', check: (run) => run.deck.some((c) => c.up) },
  },
  {
    n: 2, id: 'vein', name: 'Flowing Vein', zh: '通脉', glyph: '脉',
    potency: 1.25, qi: 3, draw: 5, reservoir: 2, hpMul: 1.3, dmgMul: 1.15, layers: 4, maxHpGain: 8, foeHp: 0.85, eliteHp: 1, bossHp: 0.8,
    lore: 'Qi learns to run like water. What is not spent today is not lost tomorrow.',
    power: 'Reservoir — up to 2 unspent Qi carries to your next turn.',
    tribulation: 'trib_meridian', tribulations: ['trib_meridian', 'trib_tide'],
    perfect: { text: 'Own 3 techniques of a single path.', check: (run) => maxPathCount(run) >= 3 },
  },
  {
    n: 3, id: 'jade', name: 'Jade Bone', zh: '玉骨', glyph: '骨',
    potency: 1.55, qi: 3, draw: 5, reservoir: 2, hpMul: 1.75, dmgMul: 1.32, layers: 4, maxHpGain: 10, foeHp: 0.85, eliteHp: 1, bossHp: 0.9,
    lore: 'Marrow becomes jade. Blows that once broke you now merely ring.',
    power: 'Tempered Body — keep half your Guard between turns. Refinement may branch.',
    tribulation: 'trib_jade', tribulations: ['trib_jade', 'trib_effigy'],
    perfect: { text: 'Carry no Afflictions in your deck.', check: (run) => !run.deck.some((c) => isCurse(c)) },
  },
  {
    n: 4, id: 'hearth', name: 'Golden Hearth', zh: '金炉', glyph: '炉',
    potency: 1.9, qi: 4, draw: 5, reservoir: 2, hpMul: 2.9, dmgMul: 1.9, layers: 4, maxHpGain: 10, foeHp: 1.2, eliteHp: 1, bossHp: 0.75,
    lore: 'The dantian is sealed into a furnace. Everything that enters can be smelted into something else.',
    power: 'Furnace — +1 Qi. Once per combat, Smelt a card in hand into Qi.',
    tribulation: 'trib_furnace', tribulations: ['trib_furnace', 'trib_elixir'],
    perfect: { text: 'Discover a Confluence in this life.', check: (run) => (run.confFound || []).length >= 1 },
  },
  {
    n: 5, id: 'lantern', name: 'Lantern Soul', zh: '灯魂', glyph: '魂',
    potency: 2.3, qi: 4, draw: 6, reservoir: 2, hpMul: 4.6, dmgMul: 2.75, layers: 4, maxHpGain: 12, foeHp: 1.45, eliteHp: 1, bossHp: 0.75,
    lore: 'The soul is lit like a lamp. It casts a shadow that walks on its own.',
    power: 'Soul Lantern — a Lantern Wisp fights beside you. Draw 6 cards each turn.',
    tribulation: 'trib_lantern', tribulations: ['trib_lantern', 'trib_ferryman'],
    perfect: { text: 'Own 5 techniques of a single path.', check: (run) => maxPathCount(run) >= 5 },
  },
  {
    n: 6, id: 'seed', name: 'Dao Seed', zh: '道种', glyph: '种',
    potency: 2.75, qi: 4, draw: 6, reservoir: 3, hpMul: 7.5, dmgMul: 3.8, layers: 4, maxHpGain: 12, foeHp: 2.0, eliteHp: 1.25, bossHp: 1.2,
    lore: 'Understanding takes root. A cultivator no longer uses a Dao; they begin to grow one.',
    power: 'Dao Seed — playing techniques of your Seed path builds Insight; at 7, the Dao Blossoms.',
    tribulation: 'trib_seed', tribulations: ['trib_seed', 'trib_frost'],
    perfect: { text: 'Hold at least 4 treasures.', check: (run) => run.relics.length >= 4 },
  },
  {
    n: 7, id: 'law', name: 'Law Bearer', zh: '执律', glyph: '律',
    potency: 3.25, qi: 5, draw: 6, reservoir: 3, hpMul: 12, dmgMul: 5.7, layers: 4, maxHpGain: 14, foeHp: 2.4, eliteHp: 1.7, bossHp: 2.0,
    lore: 'You stop obeying the world\'s rules and start carrying one of your own.',
    power: 'Law — +1 Qi. Choose a Law that rewrites the rules of every battle.',
    tribulation: 'trib_law', tribulations: ['trib_law', 'trib_statute'],
    perfect: { text: 'Heaven\'s Gaze of 40 or more.', check: (run) => run.gaze >= 40 },
  },
  {
    n: 8, id: 'domain', name: 'Domain Lord', zh: '域主', glyph: '域',
    potency: 3.8, qi: 5, draw: 6, reservoir: 3, hpMul: 18, dmgMul: 7.6, layers: 4, maxHpGain: 14, foeHp: 2.9, eliteHp: 2.2, bossHp: 3.0,
    lore: 'Your Law spills outward. Within a certain distance, the world is yours to write.',
    power: 'Domain — choose a Domain that is always unfurled in battle.',
    tribulation: 'trib_domain', tribulations: ['trib_domain', 'trib_maw'],
    perfect: { text: 'Discover 3 Confluences in this life.', check: (run) => (run.confFound || []).length >= 3 },
  },
  {
    n: 9, id: 'sever', name: 'Fate Severer', zh: '断命', glyph: '断',
    potency: 4.5, qi: 6, draw: 6, reservoir: 4, hpMul: 26, dmgMul: 12.5, layers: 4, maxHpGain: 20, foeHp: 3.6, eliteHp: 3.0, bossHp: 5.2,
    lore: 'You can see the threads the Ledger has tied to every living thing. You can cut them.',
    power: 'Sever Fate — +1 Qi. Once per combat, cancel a foe\'s intent and cut away its fate.',
    tribulation: 'trib_scribe', tribulations: ['trib_scribe', 'trib_shears'],
    perfect: null,
  },
];

export function pathCounts(run) {
  const out = {};
  for (const c of run.deck) {
    const p = run._cardPath ? run._cardPath(c) : c.path;
    if (p && p !== 'neutral' && p !== 'curse') out[p] = (out[p] || 0) + 1;
  }
  return out;
}

let CARDS_REF = null;
export function bindCards(cards) { CARDS_REF = cards; }
export function maxPathCount(run) {
  const out = {};
  for (const c of run.deck) {
    const d = CARDS_REF && CARDS_REF[c.id];
    if (!d) continue;
    const p = d.path;
    if (p && p !== 'neutral' && p !== 'curse') out[p] = (out[p] || 0) + 1;
  }
  return Math.max(0, ...Object.values(out));
}
export function isCurse(c) { const d = CARDS_REF && CARDS_REF[c.id]; return d && d.path === 'curse'; }
