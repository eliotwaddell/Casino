// Body Path 体 — Body Cultivation: defensive counter-attack. You win by being hit.
// Tempering: a lasting stack, built mostly by being Struck (hit by a foe's attack, blocked or not), that Body
//   techniques count or spend. Struck counts live in c.counters (struck, struckRound, struckLast) — see combat.js.
// Retort: until your next turn, every attack that lands on you is answered with damage to the attacker.
// Bristle (existing status): the permanent version of Retort.
// Iron Bones: part of your Guard survives the start-of-turn fade. Bulwark attacks hit with your current Guard.
//
// Archetypes — Forge (Tempering): Copper Skin, Anvil Strike, Hammer the Flesh, Open the Furnace Gate, Anvil Heart,
//   Ten Thousand Hammers, Vajra Indestructible Body, Shed the Mortal Skin.
// Counter (Retort/Bristle): Brace the Bones, Returning Palm, Counter Elbow, Thorned Hide, Borrow Force, Repaying Blow,
//   Wrath of the Unbowed, Nine-Furnace Golden Body.
// Bulwark (Iron Bones, Guard-scaling attacks): Iron Mountain Lean, Horse Stance, Bulwark Slam, Bones of the Iron Mountain,
//   Unmoving Mountain, Iron-Wall Pressing Palm, Mountain Collapses on the Sea.
// Splash hooks: Elbow-and-Knee Chain (Sword: Edge), Stone Guardian Pact (Soul: Summon), Bone-Grinding Rite (Blood: Offering).

const P = 'body';

/** times you were Struck during the last enemy round */
export const struckLast = (api) => api.c.counters.struckLast || 0;
const temper = (api) => api.st(api.p, 'tempering');
/** base damage that, after cultivation, adds pct% of your current Guard */
const bulwark = (api, base, pct) => base + Math.floor((api.p.guard * pct) / 100 / api.potency);

export const BODY = [
  // ---- starter ----
  {
    id: 'bo_stone_fist', name: 'Stone-Breaking Fist', zh: '碎石拳', path: P, type: 'attack', rarity: 'starter', cost: 1, target: 'enemy',
    vals: { dmg: 6, per: 1, cap: 6 }, text: 'Deal {dmg} damage, +{per} for each [Tempering] you hold (counts up to {cap}).', tags: ['temper'],
    upgrades: { a: { vals: { dmg: 8, per: 2 } } },
    play(api, { v, target }) { api.attack(target, v.dmg + v.per * Math.min(v.cap, temper(api))); },
  },
  {
    id: 'bo_brace', name: 'Brace the Bones', zh: '撑骨', path: P, type: 'skill', rarity: 'starter', cost: 1, target: 'none',
    vals: { blk: 5, r: 3 }, text: 'Gain {blk} Guard. Gain {r} [Retort].', tags: ['guard', 'counter'],
    upgrades: { a: { vals: { blk: 7, r: 4 } } },
    play(api, { v }) { api.guard(v.blk); api.apply(api.p, 'retort', v.r); },
  },
  // ---- common ----
  {
    id: 'bo_copper_skin', name: 'Copper Skin', zh: '铜皮', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 7, t: 1 }, text: 'Gain {blk} Guard. Gain {t} [Tempering].', tags: ['guard', 'temper'],
    upgrades: { a: { vals: { blk: 9, t: 2 } } },
    play(api, { v }) { api.guard(v.blk); api.apply(api.p, 'tempering', v.t); },
  },
  {
    id: 'bo_shoulder', name: 'Iron Mountain Lean', zh: '铁山靠', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 5, pct: 50 }, text: 'Deal {dmg} damage, plus {pct}% of your current Guard.', tags: ['bulwark'],
    upgrades: {
      a: { vals: { dmg: 7, pct: 60 } },
      b: { name: 'The Mountain Topples', vals: { dmg: 4, pct: 120 }, text: 'Deal {dmg} damage, plus {pct}% of your current Guard. Lose all your Guard.' },
    },
    play(api, { v, target, inst }) {
      api.attack(target, bulwark(api, v.dmg, v.pct));
      if (inst && inst.up === 'b') { api.p.guard = 0; api.log({ k: 'guard', to: 'p', n: 0, guard: 0 }); }
    },
  },
  {
    id: 'bo_return_palm', name: 'Returning Palm', zh: '回掌', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 6, r: 3 }, text: 'Deal {dmg} damage. Gain {r} [Retort].', tags: ['counter'],
    upgrades: { a: { vals: { dmg: 8, r: 4 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); api.apply(api.p, 'retort', v.r); },
  },
  {
    id: 'bo_horse_stance', name: 'Horse Stance', zh: '扎马', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 6, ib: 2 }, text: 'Gain {blk} Guard. Gain {ib} [Iron Bones].', tags: ['guard'],
    upgrades: { a: { vals: { blk: 8, ib: 3 } } },
    play(api, { v }) { api.guard(v.blk); api.apply(api.p, 'ironBones', v.ib); },
  },
  {
    id: 'bo_marrow_breath', name: 'Marrow-Washing Breath', zh: '洗髓吐纳', path: P, type: 'skill', rarity: 'common', cost: 0, target: 'none',
    vals: { d: 1, t: 1, cap: 3 }, text: 'Draw {d}. Gain {t} [Tempering], +1 for each time you were [Struck] last round (at most {cap} more).', tags: ['temper'],
    upgrades: { a: { vals: { d: 2 } } },
    play(api, { v }) { api.draw(v.d); api.apply(api.p, 'tempering', v.t + Math.min(v.cap, struckLast(api))); },
  },
  {
    id: 'bo_anvil_strike', name: 'Anvil Strike', zh: '砧击', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 6, per: 2, cap: 8 }, text: 'Deal {dmg} damage, +{per} for each [Tempering] you hold (counts up to {cap}). Keeps your Tempering.', tags: ['temper'],
    upgrades: { a: { vals: { dmg: 8, per: 3 } } },
    play(api, { v, target }) { api.attack(target, v.dmg + v.per * Math.min(v.cap, temper(api))); },
  },
  {
    id: 'bo_meet_blow', name: 'Meet the Blow', zh: '迎击', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 4, r: 2, t: 1 }, text: 'Gain {blk} Guard, {r} [Retort] and {t} [Tempering].', tags: ['guard', 'counter', 'temper'],
    upgrades: { a: { vals: { blk: 6, r: 3 } } },
    play(api, { v }) { api.guard(v.blk); api.apply(api.p, 'retort', v.r); api.apply(api.p, 'tempering', v.t); },
  },
  {
    id: 'bo_shatter_kick', name: 'Bone-Shatter Kick', zh: '碎骨腿', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 8, t: 2 }, text: 'Deal {dmg} damage. If you were [Struck] last round, gain {t} [Tempering].', tags: ['temper'],
    upgrades: { a: { vals: { dmg: 11 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); if (struckLast(api) > 0) api.apply(api.p, 'tempering', v.t); },
  },
  {
    id: 'bo_iron_shirt', name: 'Iron Shirt', zh: '铁布衫', path: P, type: 'skill', rarity: 'common', cost: 2, target: 'none',
    vals: { blk: 14, t: 2 }, text: 'Gain {blk} Guard. Gain {t} [Tempering].', tags: ['guard', 'temper'],
    upgrades: { a: { vals: { blk: 18 } } },
    play(api, { v }) { api.guard(v.blk); api.apply(api.p, 'tempering', v.t); },
  },
  {
    id: 'bo_counter_elbow', name: 'Counter Elbow', zh: '回肘', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 5 }, text: 'Deal {dmg} damage. If you hold [Retort], deal it twice.', tags: ['counter'],
    upgrades: { a: { vals: { dmg: 7 } } },
    play(api, { v, target }) { api.attack(target, v.dmg, { hits: api.st(api.p, 'retort') > 0 ? 2 : 1 }); },
  },
  {
    id: 'bo_knee_chain', name: 'Elbow-and-Knee Chain', zh: '肘膝连环', path: P, type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    vals: { dmg: 5, blk: 2 }, text: 'Deal {dmg} damage. Then gain {blk} Guard for each [Edge].', tags: ['guard'],
    upgrades: { a: { vals: { dmg: 7, blk: 3 } } },
    play(api, { v, target }) { api.attack(target, v.dmg); const e = api.edge(); if (e > 0) api.guard(v.blk * e); },
  },
  {
    id: 'bo_guardian_pact', name: 'Stone Guardian Pact', zh: '石卫之契', path: P, type: 'skill', rarity: 'common', cost: 1, target: 'none',
    vals: { blk: 5, p: 1 }, text: 'Gain {blk} Guard. [Summon] a Jade Sentinel (power {p}).', tags: ['guard', 'summon'],
    upgrades: { a: { vals: { blk: 7, p: 2 } } },
    play(api, { v }) { api.guard(v.blk); api.summon('sentinel', v.p); },
  },
  // ---- uncommon ----
  {
    id: 'bo_hammer_flesh', name: 'Hammer the Flesh', zh: '千锤炼身', path: P, type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { t: 1 }, text: 'Whenever you are [Struck], gain {t} [Tempering].', tags: ['temper'],
    upgrades: { a: { cost: 0 } },
    play(api, { v }) { api.apply(api.p, 'bodyForge', v.t); },
  },
  {
    id: 'bo_thorn_hide', name: 'Thorned Hide', zh: '荆棘皮', path: P, type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { b: 3 }, text: 'Gain {b} [Bristle] (scales with cultivation).', tags: ['counter'],
    upgrades: { a: { vals: { b: 5 } } },
    play(api, { v }) { api.apply(api.p, 'bristle', api.scale(v.b)); },
  },
  {
    id: 'bo_furnace_gate', name: 'Open the Furnace Gate', zh: '开炉', path: P, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { per: 4 }, text: 'Spend all [Tempering]: deal {per} damage per Tempering spent (before cultivation).', tags: ['temper', 'finisher'],
    upgrades: { a: { vals: { per: 6 } } },
    play(api, { v, target }) { const t = temper(api); api.setSt(api.p, 'tempering', 0); api.attack(target, v.per * t); },
  },
  {
    id: 'bo_bulwark_slam', name: 'Bulwark Slam', zh: '坚壁撞', path: P, type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    vals: { pct: 100 }, text: 'Deal damage equal to {pct}% of your current Guard.', tags: ['bulwark'],
    upgrades: { a: { cost: 0 } },
    play(api, { v, target }) { api.attack(target, bulwark(api, 0, v.pct)); },
  },
  {
    id: 'bo_iron_mountain', name: 'Bones of the Iron Mountain', zh: '铁山骨', path: P, type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { ib: 7 }, text: 'Gain {ib} [Iron Bones].',
    upgrades: { a: { vals: { ib: 11 } } },
    play(api, { v }) { api.apply(api.p, 'ironBones', v.ib); },
  },
  {
    id: 'bo_anvil_heart', name: 'Anvil Heart', zh: '砧心', path: P, type: 'power', rarity: 'uncommon', cost: 2, target: 'none',
    vals: { per: 1 }, text: 'At the end of your turn, gain {per} Guard for each [Tempering] you hold (counts up to 15).', tags: ['temper'],
    upgrades: { a: { cost: 1 } },
    play(api, { v }) { api.apply(api.p, 'anvilHeart', v.per); },
  },
  {
    id: 'bo_borrow_force', name: 'Borrow Force, Return Force', zh: '借力打力', path: P, type: 'skill', rarity: 'uncommon', cost: 1, target: 'none',
    vals: { r: 5, d: 1 }, text: 'Gain {r} [Retort]. Draw {d}.', tags: ['counter'],
    upgrades: { a: { vals: { r: 7 } }, b: { name: 'Lean Into the Blow', vals: { r: 3, d: 2 }, cost: 0 } },
    play(api, { v }) { api.apply(api.p, 'retort', v.r); api.draw(v.d); },
  },
  {
    id: 'bo_repaying_blow', name: 'Repaying Blow', zh: '还手', path: P, type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy',
    vals: { dmg: 6, cap: 5 }, text: 'Deal {dmg} damage once, plus once more for each time you were [Struck] last round (at most {cap} more).', tags: ['counter'],
    upgrades: { a: { vals: { dmg: 8 } } },
    play(api, { v, target }) { api.attack(target, v.dmg, { hits: 1 + Math.min(v.cap, struckLast(api)) }); },
  },
  {
    id: 'bo_grinding_rite', name: 'Bone-Grinding Rite', zh: '磨骨祭', path: P, type: 'skill', rarity: 'uncommon', cost: 0, target: 'none',
    vals: { hp: 3, t: 3, blk: 4 }, text: '[Offering] {hp}. Gain {t} [Tempering] and {blk} Guard.', tags: ['offering', 'temper'],
    upgrades: { a: { vals: { t: 4, blk: 6 } } },
    play(api, { v }) { api.offer(v.hp); api.apply(api.p, 'tempering', v.t); api.guard(v.blk); },
  },
  {
    id: 'bo_unmoving', name: 'Unmoving Mountain', zh: '不动如山', path: P, type: 'skill', rarity: 'uncommon', cost: 2, target: 'none',
    vals: { blk: 8, cap: 30 }, text: 'Gain {blk} Guard. Then double your Guard (gain at most {cap} more, scales).', tags: ['guard'],
    upgrades: { a: { cost: 1 } },
    play(api, { v }) {
      api.guard(v.blk);
      const extra = Math.min(api.p.guard, api.scale(v.cap));
      if (extra > 0) api.guard(extra, api.p, { raw: true });
    },
  },
  {
    id: 'bo_wall_palm', name: 'Iron-Wall Pressing Palm', zh: '铁壁压掌', path: P, type: 'attack', rarity: 'uncommon', cost: 2, target: 'none',
    vals: { pct: 60 }, text: 'Deal damage equal to {pct}% of your current Guard to ALL foes.', tags: ['bulwark'],
    upgrades: { a: { vals: { pct: 80 } } },
    play(api, { v }) { api.attackAll(bulwark(api, 0, v.pct)); },
  },
  // ---- rare ----
  {
    id: 'bo_vajra', name: 'Vajra Indestructible Body', zh: '金刚不坏身', path: P, type: 'power', rarity: 'rare', cost: 3, target: 'none', realm: 4,
    vals: { t: 1 }, text: 'Your Guard no longer fades between turns. Whenever you are [Struck], gain {t} [Tempering].', tags: ['temper'],
    upgrades: { a: { cost: 2 } },
    play(api, { v }) { api.apply(api.p, 'ironskin', 1); api.apply(api.p, 'bodyForge', v.t); },
  },
  {
    id: 'bo_ten_thousand', name: 'Ten Thousand Hammers', zh: '万锤', path: P, type: 'attack', rarity: 'rare', cost: 2, target: 'enemy', realm: 3,
    vals: { dmg: 3, cap: 15 }, text: 'Deal {dmg} damage once for each [Tempering] you hold (up to {cap} times). Then lose half your Tempering.', tags: ['temper', 'finisher'],
    upgrades: { a: { vals: { dmg: 4 } } },
    play(api, { v, target }) {
      const t = temper(api);
      const n = Math.min(v.cap, t);
      if (n > 0) api.attack(target, v.dmg, { hits: n });
      api.setSt(api.p, 'tempering', t - Math.floor(t / 2));
    },
  },
  {
    id: 'bo_mountain_falls', name: 'Mountain Collapses on the Sea', zh: '山崩入海', path: P, type: 'attack', rarity: 'rare', cost: 2, target: 'enemy', realm: 4,
    vals: { pct: 100 }, text: 'Deal damage equal to {pct}% of your current Guard twice. Then lose all your Guard.', tags: ['bulwark', 'finisher'],
    upgrades: { a: { vals: { pct: 130 } } },
    play(api, { v, target }) {
      api.attack(target, bulwark(api, 0, v.pct), { hits: 2 });
      api.p.guard = 0;
      api.log({ k: 'guard', to: 'p', n: 0, guard: 0 });
    },
  },
  {
    id: 'bo_unbowed', name: 'Wrath of the Unbowed', zh: '不屈之怒', path: P, type: 'power', rarity: 'rare', cost: 2, target: 'none', realm: 3,
    vals: { dmg: 3 }, text: 'Whenever you are [Struck], deal {dmg} damage to ALL foes.', tags: ['counter'],
    upgrades: { a: { vals: { dmg: 4 } } },
    play(api, { v }) { api.apply(api.p, 'unbowed', v.dmg); },
  },
  {
    id: 'bo_golden_body', name: 'Nine-Furnace Golden Body', zh: '九炉金身', path: P, type: 'power', rarity: 'rare', cost: 2, target: 'none', realm: 6,
    vals: { cap: 20 }, text: 'At the start of your turn, gain [Retort] equal to your [Tempering] (counts up to {cap}).', tags: ['counter', 'temper'],
    upgrades: { a: { cost: 1 } },
    play(api, { v }) { api.apply(api.p, 'goldenBody', v.cap); },
  },
  {
    id: 'bo_shed_skin', name: 'Shed the Mortal Skin', zh: '蜕凡', path: P, type: 'skill', rarity: 'rare', cost: 1, target: 'none', realm: 5,
    vals: { per: 3, q: 3 }, text: 'Spend all [Tempering]: gain {per} Guard per Tempering spent, and 1 Qi for every 4 spent (at most {q}). [Consume].', tags: ['temper', 'guard'], consume: true,
    upgrades: { a: { vals: { per: 4 } } },
    play(api, { v }) {
      const t = temper(api);
      api.setSt(api.p, 'tempering', 0);
      if (t > 0) api.guard(v.per * t);
      const q = Math.min(v.q, Math.floor(t / 4));
      if (q > 0) api.qi(q);
    },
  },
];
