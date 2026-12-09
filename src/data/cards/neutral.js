// Neutral (Qi) techniques and Afflictions.
// Card schema: id, name, zh, path, type(attack|skill|power|curse), rarity(starter|common|uncommon|rare|special),
// cost (number|'x'), target('enemy'|'none'), vals{dmg*,blk*,heal*,...}, text (tokens {key} -> value; damage/guard
// keys preview with cultivation), upgrades {a:{vals,cost,text?,name?}, b:{...}}, flags: retain consume innate echo
// fleeting unplayable, realm (minimum realm to play), tags[], play(api, ctx), onDelay, onChoose, onDraw...

const N = 'neutral';
export const NEUTRAL = [
  {
    id: 'palm', name: 'Palm Strike', zh: '掌击', path: N, type: 'attack', rarity: 'starter', cost: 1, target: 'enemy',
    vals: { dmg: 6 }, text: 'Deal {dmg} damage.', upgrades: { a: { vals: { dmg: 9 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); },
  },
  {
    id: 'breath', name: 'Guarding Breath', zh: '守息', path: N, type: 'skill', rarity: 'starter', cost: 1, target: 'none',
    vals: { blk: 5 }, text: 'Gain {blk} Guard.', tags: ['guard'], upgrades: { a: { vals: { blk: 8 } } },
    play(api, { v }) { api.guard(v.blk); },
  },
  {
    id: 'surge', name: 'Qi Surge', zh: '气涌', path: N, type: 'skill', rarity: 'common', cost: 0, target: 'none',
    vals: { q: 1, d: 1 }, text: 'Gain {q} Qi. Draw {d}. [Consume].', consume: true,
    upgrades: { a: { vals: { q: 2 } } },
    play(api, { v }) { api.qi(v.q); api.draw(v.d); },
  },
  {
    id: 'meridian_burst', name: 'Meridian Burst', zh: '脉爆', path: N, type: 'attack', rarity: 'common', cost: 2, target: 'enemy',
    vals: { dmg: 12, ex: 2 }, text: 'Deal {dmg} damage. Apply {ex} [Exposed].', upgrades: { a: { vals: { dmg: 15, ex: 3 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); api.apply(target, 'exposed', v.ex); },
  },
  {
    id: 'stillwater', name: 'Stillwater Stance', zh: '止水', path: N, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 8 }, text: '[Retain]. Gain {blk} Guard.', retain: true, tags: ['guard'], upgrades: { a: { vals: { blk: 11 } } },
    play(api, { v }) { api.guard(v.blk); },
  },
  {
    id: 'insight', name: 'Flash of Insight', zh: '灵光', path: N, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { d: 2 }, text: 'Draw {d} cards.', upgrades: { a: { vals: { d: 3 } } },
    play(api, { v }) { api.draw(v.d); },
  },
  {
    id: 'mountain_palm', name: 'Mountain-Moving Palm', zh: '移山掌', path: N, type: 'attack', rarity: 'common', cost: 2, target: 'enemy',
    vals: { dmg: 15 }, text: 'Deal {dmg} damage.', upgrades: { a: { vals: { dmg: 20 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); },
  },
  {
    id: 'feint', name: 'Empty Feint', zh: '虚招', path: N, type: 'skill', rarity: 'common', cost: 1, target: 'enemy',
    vals: { blk: 4, s: 2 }, text: 'Gain {blk} Guard. Apply {s} [Sapped].', tags: ['guard'], upgrades: { a: { vals: { blk: 6, s: 3 } } },
    play(api, { v, target }) { api.guard(v.blk); api.apply(target, 'sapped', v.s); },
  },
  {
    id: 'cloud_step', name: 'Cloud-Treading Step', zh: '踏云步', path: N, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 6, d: 1 }, text: 'Gain {blk} Guard. Draw {d}.', tags: ['guard'], upgrades: { a: { vals: { blk: 8, d: 2 } } },
    play(api, { v }) { api.guard(v.blk); api.draw(v.d); },
  },
  {
    id: 'twin_palms', name: 'Twin Dragon Palms', zh: '双龙掌', path: N, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { dmg: 4 }, text: 'Deal {dmg} damage twice.', upgrades: { a: { vals: { dmg: 6 } } },
    play(api, { v, target }) { api.attack(target, v.dmg, { hits: 2 }); },
  },
  {
    id: 'iron_skin', name: 'Iron Skin Method', zh: '铁皮功', path: N, type: 'power', rarity: 'rare', cost: 2, target: 'none',
    vals: { blk: 6 }, text: 'Gain {blk} Guard. Guard no longer fades between turns.', upgrades: { a: { cost: 1 } },
    play(api, { v }) { api.guard(v.blk); api.apply(api.p, 'ironskin', 1); },
  },
  {
    id: 'defy_heaven', name: 'Heaven-Defying Will', zh: '逆天意', path: N, type: 'power', rarity: 'rare', cost: 1, target: 'none',
    vals: { pct: 6, g: 3 }, text: 'Gain {g} Heaven\'s Gaze. Your attacks deal +{pct}% damage for every 10 Gaze.',
    upgrades: { a: { vals: { pct: 9 } } }, tags: ['defiance'],
    play(api, { v }) { api.gaze(v.g); api.apply(api.p, 'defiance', v.pct); },
  },
  {
    id: 'still_mind', name: 'Still Mind Sutra', zh: '静心经', path: N, type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { d: 1 }, text: 'Draw {d} more card(s) each turn.', upgrades: { a: { cost: 0 } },
    play(api, { v }) { api.apply(api.p, 'meditation', v.d); },
  },
  {
    id: 'spirit_stone', name: 'Burn Spirit Stones', zh: '燃灵石', path: N, type: 'skill', rarity: 'uncommon', cost: 0, target: 'none',
    vals: { q: 2, st: 15 }, text: 'Spend {st} spirit stones: gain {q} Qi. [Consume].', consume: true,
    upgrades: { a: { vals: { q: 3 } } },
    canPlay(api) { return (api.c.flags.stones || 0) + api.c.stonesGain >= 15; },
    play(api, { v }) { api.stones(-v.st); api.qi(v.q); },
  },
  {
    id: 'reverse_meridian', name: 'Reversed Meridians', zh: '逆脉', path: N, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { dmg: 10, g: 1 }, text: 'Deal {dmg} damage. Gain {g} Heaven\'s Gaze.', tags: ['defiance'],
    upgrades: { a: { vals: { dmg: 14 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); api.gaze(v.g); },
  },
  {
    id: 'ten_directions', name: 'Ten Directions Palm', zh: '十方掌', path: N, type: 'attack', rarity: 'uncommon', cost: 2, target: 'none',
    vals: { dmg: 9 }, text: 'Deal {dmg} damage to ALL foes.', upgrades: { a: { vals: { dmg: 13 } } },
    play(api, { v }) { api.attackAll(v.dmg); },
  },
  {
    id: 'void_heart', name: 'Void Heart', zh: '虚心', path: N, type: 'skill', rarity: 'rare', cost: 0, target: 'none',
    vals: { d: 3 }, text: 'Discard your hand. Draw that many cards +{d}... no: draw {d}. Gain 1 Qi per card discarded.',
    play(api, { v }) {
      const n = api.c.hand.length;
      for (const inst of api.c.hand.slice()) api.discardHandCard(inst);
      api.qi(n > 3 ? 3 : n);
      api.draw(v.d);
    },
  },
  {
    id: 'heaven_ladder', name: 'Ladder to Heaven', zh: '登天梯', path: N, type: 'attack', rarity: 'rare', cost: 3, target: 'enemy', realm: 5,
    vals: { dmg: 10 }, text: 'Deal {dmg} damage, once per realm you have reached.',
    upgrades: { a: { vals: { dmg: 13 } } },
    play(api, { v, target }) { api.attack(target, v.dmg, { hits: api.c.realm }); },
  },
  {
    id: 'mountain_seal', name: 'Mountain Seal', zh: '镇山印', path: N, type: 'skill', rarity: 'uncommon', cost: 2, target: 'none', realm: 3,
    vals: { blk: 16 }, text: 'Gain {blk} Guard. Gain 1 [Fortify].', tags: ['guard'],
    upgrades: { a: { vals: { blk: 22 } } },
    play(api, { v }) { api.guard(v.blk); api.apply(api.p, 'fortify', 1); },
  },
  {
    id: 'origin_return', name: 'Return to Origin', zh: '归元', path: N, type: 'skill', rarity: 'rare', cost: 1, target: 'none', realm: 6,
    vals: {}, text: 'Shuffle your discard pile into your draw pile. Draw 3. Gain 2 Qi. [Consume].', consume: true,
    upgrades: { a: { cost: 0 } },
    play(api) { const c = api.c; c.draw.push(...c.discard.splice(0)); api.rng.shuffle(c.draw); api.draw(3); api.qi(2); },
  },

  // ---------- Phase 5: hybrid glue and utility ----------
  {
    id: 'two_rivers', name: 'Two Rivers Breath', zh: '双河息', path: N, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 6, d: 2 }, text: 'Gain {blk} Guard. If you have played cards of two or more paths this turn (not counting Qi), draw {d}.', tags: ['guard'],
    upgrades: { a: { vals: { blk: 8 } } },
    play(api, { v }) {
      const paths = new Set(api.c.turnPlays.map((r) => r.tags[1]).filter((p) => p !== 'neutral' && p !== 'curse'));
      api.guard(v.blk);
      if (paths.size >= 2) api.draw(v.d);
    },
  },
  {
    id: 'iron_bell', name: 'Iron Bell Fist', zh: '铁钟拳', path: N, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 6, dmg2: 10 }, text: 'Deal {dmg} damage. If you have Guard, deal {dmg2} instead.',
    upgrades: { a: { vals: { dmg: 8, dmg2: 13 } } },
    play(api, { v, target }) { api.attack(target, api.p.guard > 0 ? v.dmg2 : v.dmg); },
  },
  {
    id: 'returning_breath', name: 'Returning Breath', zh: '回气', path: N, type: 'skill', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { blk: 7, q: 1 }, text: 'Gain {blk} Guard. Next turn, gain {q} Qi.', tags: ['guard'],
    upgrades: { a: { vals: { blk: 10 } } },
    play(api, { v }) { api.guard(v.blk); api.nextTurnQi(v.q); },
  },
  {
    id: 'spit_sky', name: 'Spit at the Sky', zh: '唾天', path: N, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { dmg: 6, g: 2 }, text: 'Deal {dmg} damage, +1 for every 5 [Gaze]. Gain {g} [Gaze].', tags: ['defiance'],
    upgrades: { a: { vals: { dmg: 9 } } },
    play(api, { v, target }) { api.attack(target, v.dmg + Math.floor(api.gazeNow() / 5)); api.gaze(v.g); },
  },
  {
    id: 'jade_palm', name: 'Shattered Jade Palm', zh: '碎玉掌', path: N, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { dmg: 6 }, text: 'The target loses all its Guard. Deal {dmg} damage.',
    upgrades: { a: { vals: { dmg: 9 } } },
    play(api, { v, target }) {
      target.guard = 0; // the following hit's damage log carries the new Guard to the UI
      api.attack(target, v.dmg);
    },
  },
  {
    id: 'hundred_rivers', name: 'Hundred Rivers Sutra', zh: '百川经', path: N, type: 'power', rarity: 'rare', cost: 1, target: 'none',
    vals: { blk: 3 }, text: 'Whenever you play a card of a different path than the card before it this turn, gain {blk} Guard.',
    upgrades: { a: { vals: { blk: 4 } } },
    play(api, { v }) { api.apply(api.p, 'hundredRivers', v.blk); },
  },

  // ---------- Afflictions (curses) ----------
  {
    id: 'curse_doubt', name: 'Inner Doubt', zh: '心疑', path: 'curse', type: 'curse', rarity: 'special', cost: 0, target: 'none',
    unplayable: true, text: '[Unplayable]. A whisper that you were never meant for this.',
  },
  {
    id: 'curse_debt', name: 'Karmic Debt', zh: '业债', path: 'curse', type: 'curse', rarity: 'special', cost: 0, target: 'none',
    unplayable: true, vals: { n: 3 }, text: '[Unplayable]. If this is in your hand at end of turn, lose {n} HP.',
    onTurnEndInHand(api, { v }) { api.loseHp(api.p, v.n); },
  },
  {
    id: 'curse_brand', name: 'Heaven\'s Brand', zh: '天印', path: 'curse', type: 'curse', rarity: 'special', cost: 0, target: 'none',
    unplayable: true, text: '[Unplayable]. When drawn, lose 1 Qi.',
    onDraw(api) { api.qi(-1); },
  },
  {
    id: 'curse_demon', name: 'Heart Demon', zh: '心魔', path: 'curse', type: 'curse', rarity: 'special', cost: 1, target: 'none',
    vals: {}, text: 'Costs 1 Qi to suppress. [Consume]. If still in hand at end of turn, gain 2 [Sapped].', consume: true,
    play() {},
    onTurnEndInHand(api) { api.apply(api.p, 'sapped', 2, { src: null }); },
  },
  {
    id: 'curse_fated', name: 'Fated Wound', zh: '命伤', path: 'curse', type: 'curse', rarity: 'special', cost: 0, target: 'none',
    unplayable: true, fleeting: true, text: '[Unplayable]. [Fleeting]. Laid by tribulation lightning.',
  },
];

// fix Void Heart text (kept simple)
NEUTRAL.find((c) => c.id === 'void_heart').text = 'Discard your hand. Gain 1 Qi per card discarded (max 3). Draw {d}.';
