// Time Path 时 — Echo (a free, fleeting copy returns next turn), Delay (timeline), Foresight, Rewind.
const P = 'time';
const src = (id) => ({ type: 'card', id });

export const TIME = [
  {
    id: 'ti_moment', name: 'Moment\'s Strike', zh: '刹那击', path: P, type: 'attack', rarity: 'starter', cost: 1, target: 'enemy',
    vals: { dmg: 6 }, text: 'Deal {dmg} damage. [Echo].', echo: true,
    upgrades: { a: { vals: { dmg: 8 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); },
  },
  {
    id: 'ti_delayed', name: 'Delayed Blade', zh: '迟刃', path: P, type: 'attack', rarity: 'starter', cost: 1, target: 'none',
    vals: { dmg: 16, t: 2 }, text: '[Delay] {t}: deal {dmg} damage to a random foe.', tags: ['delay'],
    upgrades: { a: { vals: { dmg: 22 } } },
    play(api, { v }) { api.schedule(v.t, `Delayed Blade (${v.dmg})`, src('ti_delayed'), { dmg: v.dmg }); },
    onDelay(api, d) { api.attack(null, d.dmg); },
  },
  {
    id: 'ti_glimpse', name: 'Glimpse Ahead', zh: '窥前', path: P, type: 'skill', rarity: 'common', cost: 0, target: 'none',
    vals: { n: 3 }, text: '[Foresight] {n}: look at the top {n} cards of your draw pile and draw one.',
    upgrades: { a: { vals: { n: 5 } } },
    play(api, { v }) {
      const c = api.c;
      if (!c.draw.length) { c.draw = c.discard.splice(0); api.rng.shuffle(c.draw); }
      const top = c.draw.slice(-v.n).reverse();
      api.choose('Foresight — draw one', top.map((inst) => ({ inst })), src('ti_glimpse'), 'pick');
    },
    onChoose(api, chosen) {
      const c = api.c;
      for (const o of chosen) { const i = c.draw.indexOf(o.inst); if (i >= 0) { c.draw.splice(i, 1); c.hand.push(o.inst); } }
    },
  },
  {
    id: 'ti_rewind', name: 'Rewind', zh: '倒流', path: P, type: 'skill', rarity: 'uncommon', cost: 1, target: 'none',
    vals: {}, text: 'Return the last card you played this turn (not a Rewind) to your hand. It costs 0 this turn. [Consume].', consume: true,
    upgrades: { a: { cost: 0 } },
    canPlay(api) { const l = api.c.turnPlays[api.c.turnPlays.length - 1]; return !!l && l.id !== 'ti_rewind'; },
    play(api) {
      const c = api.c;
      const last = c.turnPlays[c.turnPlays.length - 1];
      if (!last) return;
      for (const zone of [c.discard, c.exhaust]) {
        for (let i = zone.length - 1; i >= 0; i--) {
          if (zone[i].id === last.id) { const inst = zone.splice(i, 1)[0]; inst.free = true; c.hand.push(inst); return; }
        }
      }
    },
  },
  {
    id: 'ti_hourglass', name: 'Hourglass Guard', zh: '沙漏守', path: P, type: 'skill', rarity: 'starter', cost: 1, target: 'none',
    vals: { blk: 5 }, text: 'Gain {blk} Guard now and {blk} at the start of next turn.', tags: ['guard', 'delay'],
    upgrades: { a: { vals: { blk: 7 } } },
    play(api, { v }) { const g = api.guard(v.blk); api.apply(api.p, 'hourglassGuard', g); },
  },
  {
    id: 'ti_stop', name: 'Stopped Moment', zh: '停滞刻', path: P, type: 'skill', rarity: 'rare', cost: 2, target: 'enemy', realm: 3,
    vals: {}, text: 'The target loses its next action. [Consume].', consume: true,
    upgrades: { a: { cost: 1 } },
    play(api, { target }) { api.stun(target, 1); },
  },
  {
    id: 'ti_accelerate', name: 'Accelerate', zh: '加速', path: P, type: 'skill', rarity: 'common', cost: 0, target: 'none',
    vals: { d: 2 }, text: 'Draw {d}. Next turn, draw 1 fewer.',
    upgrades: { a: { vals: { d: 3 } } },
    play(api, { v }) { api.draw(v.d); api.nextTurnDraw(-1); },
  },
  {
    id: 'ti_borrowed', name: 'Borrowed Time', zh: '借时', path: P, type: 'skill', rarity: 'uncommon', cost: 0, target: 'none',
    vals: { q: 2, debt: 2 }, text: 'Gain {q} Qi. Next turn, gain {debt} less Qi.',
    upgrades: { a: { vals: { q: 3 } } },
    play(api, { v }) { api.qi(v.q); api.nextTurnQi(-v.debt); },
  },
  {
    id: 'ti_resonant', name: 'Resonant Echo', zh: '共鸣', path: P, type: 'power', rarity: 'rare', cost: 1, target: 'none',
    vals: { n: 1 }, text: 'Whenever you play an [Echo] copy, draw {n}.',
    upgrades: { a: { innate: true, text: '[Innate]. Whenever you play an [Echo] copy, draw {n}.' } },
    play(api, { v }) { api.apply(api.p, 'resonance', v.n); },
  },
  {
    id: 'ti_pendulum', name: 'Fate\'s Pendulum', zh: '命摆', path: P, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { dmg: 5 }, text: 'Deal {dmg} damage, once more for each effect waiting on your timeline.',
    upgrades: { a: { vals: { dmg: 7 } } },
    play(api, { v, target }) { api.attack(target, v.dmg, { hits: 1 + api.c.timeline.length }); },
  },
  {
    id: 'ti_river', name: 'River of Years', zh: '岁月长河', path: P, type: 'skill', rarity: 'rare', cost: 2, target: 'none', realm: 4,
    vals: {}, text: 'Every effect on your timeline happens now — twice.',
    upgrades: { a: { cost: 1 } },
    play(api) {
      const items = api.c.timeline.splice(0);
      for (const it of items) { for (let k = 0; k < 2; k++) { const s = it.src; const def = s.type === 'card' ? api.c && api.c.__cards?.[s.id] : null; void def; api.schedule(0, it.label, it.src, it.data); } }
    },
  },
  {
    id: 'ti_compound', name: 'Compounding Moment', zh: '积刻', path: P, type: 'attack', rarity: 'uncommon', cost: 2, target: 'none',
    vals: { dmg: 10, t: 3 }, text: '[Delay] {t}: deal {dmg} damage to ALL foes three times.', tags: ['delay'],
    upgrades: { a: { vals: { dmg: 14 } } },
    play(api, { v }) { api.schedule(v.t, `Compounding Moment (${v.dmg}×3 all)`, src('ti_compound'), { dmg: v.dmg }); },
    onDelay(api, d) { for (let i = 0; i < 3; i++) api.attackAll(d.dmg); },
  },
  {
    id: 'ti_second', name: 'Second Hand', zh: '秒针', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 3 }, text: 'Deal {dmg} damage twice. [Echo].', echo: true,
    upgrades: { a: { vals: { dmg: 4 } } },
    play(api, { v, target }) { api.attack(target, v.dmg, { hits: 2 }); },
  },
  {
    id: 'ti_prescience', name: 'Prescience', zh: '预知', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 6, n: 3 }, text: 'Gain {blk} Guard. [Foresight] {n}.', tags: ['guard'],
    upgrades: { a: { vals: { blk: 8, n: 4 } } },
    play(api, { v }) {
      api.guard(v.blk);
      const c = api.c;
      if (!c.draw.length) { c.draw = c.discard.splice(0); api.rng.shuffle(c.draw); }
      const top = c.draw.slice(-v.n).reverse();
      api.choose('Foresight — draw one', top.map((inst) => ({ inst })), src('ti_glimpse'), 'pick');
    },
  },
  {
    id: 'ti_eternal', name: 'Eternal Return', zh: '永劫回归', path: P, type: 'power', rarity: 'rare', cost: 3, target: 'none', realm: 7,
    vals: { n: 1 }, text: 'The first {n} card(s) you play each turn are played twice.',
    upgrades: { a: { cost: 2 } },
    play(api, { v }) { api.apply(api.p, 'eternalReturn', v.n); },
  },
  {
    id: 'ti_bell', name: 'Morning Bell, Evening Drum', zh: '晨钟暮鼓', path: P, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { dmg: 7, dmg2: 12 }, text: 'Deal {dmg} damage. [Delay] 1: deal {dmg2} damage to a random foe.', tags: ['delay'],
    upgrades: { a: { vals: { dmg: 9, dmg2: 15 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); api.schedule(1, `Evening Drum (${v.dmg2})`, src('ti_bell'), { dmg: v.dmg2 }); },
    onDelay(api, d) { api.attack(null, d.dmg); },
  },
  {
    id: 'ti_stasis', name: 'Stasis Seal', zh: '定时印', path: P, type: 'skill', rarity: 'uncommon', cost: 1, target: 'none', realm: 2,
    vals: { blk: 4 }, text: 'Gain {blk} Guard. Every effect on your timeline happens 1 turn sooner.', tags: ['guard'],
    upgrades: { a: { vals: { blk: 7 } } },
    play(api, { v }) {
      api.guard(v.blk);
      const due = [];
      for (const it of api.c.timeline) { it.in--; if (it.in <= 0) due.push(it); }
      api.c.timeline = api.c.timeline.filter((x) => x.in > 0);
      for (const it of due) api.schedule(0, it.label, it.src, it.data);
    },
  },
  {
    id: 'ti_thousand_autumns', name: 'A Thousand Autumns', zh: '千秋', path: P, type: 'attack', rarity: 'rare', cost: 3, target: 'enemy', realm: 6,
    vals: { dmg: 12 }, text: 'Deal {dmg} damage. [Delay] 1, 2 and 3: deal it again, doubling each time.', tags: ['delay'],
    upgrades: { a: { vals: { dmg: 16 } } },
    play(api, { v, target }) {
      api.attack(target, v.dmg);
      for (let k = 1; k <= 3; k++) api.schedule(k, `Autumn ${k} (${v.dmg * 2 ** k})`, src('ti_thousand_autumns'), { dmg: v.dmg * 2 ** k });
    },
    onDelay(api, d) { api.attack(null, d.dmg); },
  },
  {
    id: 'ti_instant', name: 'Instant Eternity', zh: '刹那永恒', path: P, type: 'skill', rarity: 'rare', cost: 'x', target: 'none', realm: 8,
    vals: {}, text: 'Your next X+1 cards this turn are played twice. [Consume].', consume: true,
    upgrades: { a: { consume: false, text: 'Your next X+1 cards this turn are played twice.' } },
    play(api, { x }) { api.apply(api.p, 'doubleNext', x + 1); },
  },
];

// River of Years: implemented with schedule(0) twice per item
TIME.find((c) => c.id === 'ti_river').play = function (api) {
  const items = api.c.timeline.splice(0);
  for (const it of items) for (let k = 0; k < 2; k++) api.schedule(0, it.label, it.src, it.data);
};
