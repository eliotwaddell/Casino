import { disgorge } from './statuses.js';

// Foes. Numbers are written at Realm-1 scale; the realm's hpMul/dmgMul scale them.
// moves: { key: { name, intent, dmg, hits, guard, st(self), stAll(all foes), debuff(player), heal, add:{id,n,to}, summon, fn, w, once } }
// pattern (cycle) | opening + pattern | ai(api, e, rng) | weighted random by w.

const A = 'attack', D = 'defend', B = 'buff', X = 'debuff', S = 'special';

/**
 * Summon caps (same idea as the Lamp Warden): a summoner follows `opening` + `pattern`, but its summon move
 * is swapped for `instead` while `alive` or more of its minions still stand, or once it has already raised
 * `total` minions this battle. The choice is made when the intent is shown, and minions can only fall
 * between then and the foe's turn, so the intent the player sees is the move that happens.
 */
export const SUMMON_CAPS = {
  anvil_sage: { move: 'forge', minion: 'living_blade', alive: 2, total: 4, instead: 'hammer' },
  soul_binder: { move: 'bind', minion: 'bound_soul', alive: 2, total: 3, instead: 'lash' },
  cartographer: { move: 'plant', minion: 'boundary_stone', alive: 2, total: 3, instead: 'survey' },
  fate_loom: { move: 'spin', minion: 'fate_thread', alive: 2, total: 6, instead: 'knot' },
  demon_alchemist: { move: 'brew', minion: 'furnace_imp', alive: 1, total: 3, instead: 'hurl' },
  ghost_general: { move: 'raise', minion: 'drowned', alive: 2, total: 4, instead: 'halberd' },
};
function cappedSummoner(id) {
  return (api, e) => {
    const { opening = [], pattern } = ENEMIES[id];
    const n = e.hist.length;
    const k = n < opening.length ? opening[n] : pattern[(n - opening.length) % pattern.length];
    const cap = SUMMON_CAPS[id];
    if (k !== cap.move) return k;
    const mine = api.c.enemies.filter((x) => x.id === cap.minion);
    return mine.filter((x) => x.alive).length >= cap.alive || mine.length >= cap.total ? cap.instead : k;
  };
}

export const ENEMIES = {
  // ================= Realm 1 · Kindling =================
  mud_wolf: {
    name: 'Mudback Wolf', zh: '泥背狼', glyph: '狼', hp: [17, 21],
    moves: { bite: { name: 'Bite', intent: A, dmg: 6, w: 3 }, howl: { name: 'Howl', intent: B, st: { might: 2 }, w: 1 } },
  },
  bandit: {
    name: 'Ridge Bandit', zh: '岭匪', glyph: '匪', hp: [22, 26],
    pattern: ['slash', 'brace', 'slash'],
    moves: { slash: { name: 'Machete', intent: A, dmg: 8 }, brace: { name: 'Brace', intent: 'attackDefend', dmg: 4, guard: 6 } },
  },
  moths: {
    name: 'Ash Moth Swarm', zh: '灰蛾群', glyph: '蛾', hp: [14, 17],
    moves: { flutter: { name: 'Flutter', intent: A, dmg: 2, hits: 3, w: 2 }, dust: { name: 'Choking Dust', intent: X, debuff: { sapped: 1 }, dmg: 2, w: 1 } },
  },
  enforcer: {
    name: 'Clan Enforcer', zh: '族中打手', glyph: '打', hp: [32, 36],
    opening: ['sneer'], pattern: ['strike', 'strike', 'sneer'],
    moves: { strike: { name: 'Iron Fist', intent: A, dmg: 7 }, sneer: { name: 'Know Your Place', intent: 'attackDebuff', dmg: 4, debuff: { exposed: 1 } } },
  },
  boar_king: {
    name: 'Iron-Bristle Boar', zh: '铁鬃猪王', glyph: '猪', hp: [58, 62], st: { bristle: 1 }, elite: true,
    pattern: ['root', 'charge', 'gore'],
    moves: { root: { name: 'Root & Snort', intent: 'defendBuff', guard: 10, st: { might: 2 } }, charge: { name: 'Charge', intent: A, dmg: 12 }, gore: { name: 'Gore', intent: A, dmg: 6, hits: 2 } },
  },
  rogue_disciple: {
    name: 'Expelled Disciple', zh: '弃徒', glyph: '徒', hp: [58, 62], elite: true,
    opening: ['curse'], pattern: ['flurry', 'qi_burn', 'flurry'],
    moves: {
      curse: { name: 'Bitter Words', intent: X, debuff: { frail: 2 }, add: { id: 'curse_doubt', n: 1, to: 'discard' } },
      flurry: { name: 'Stolen Technique', intent: A, dmg: 4, hits: 3 },
      qi_burn: { name: 'Burning Meridians', intent: 'attackBuff', dmg: 9, st: { might: 1 } },
    },
  },
  trib_fever: {
    name: 'Fever of the Unwritten', zh: '凡热劫', glyph: '热', hp: 100, boss: true,
    title: 'First Tribulation', lore: 'The body of a mortal was not written to hold Qi. Heaven sends a fever to correct the mistake.',
    pattern: ['chills', 'burn', 'sweat', 'burn'],
    moves: {
      chills: { name: 'Chills of Doubt', intent: 'attackDebuff', dmg: 8, add: { id: 'curse_doubt', n: 1, to: 'discard' } },
      burn: { name: 'Burning Blood', intent: A, dmg: 5, hits: 2 },
      sweat: { name: 'Feverish Resolve', intent: 'defendBuff', guard: 10, st: { might: 1 } },
    },
  },

  trib_night: {
    name: 'The Night That Smothers Sparks', zh: '掩火长夜', glyph: '夜', hp: 100, boss: true, st: { smother: 15 },
    title: 'First Tribulation', lore: 'A spark was struck where none was written. Heaven does not strike back; it simply lets the dark close in. Burn brightest when it leans in to smother you.',
    pattern: ['creep', 'gather', 'smother'],
    moves: {
      creep: { name: 'Creeping Dark', intent: 'attackDebuff', dmg: 7, debuff: { frail: 1 } },
      gather: { name: 'Gather the Night', intent: 'defendBuff', guard: 9, st: { might: 1 } },
      smother: { name: 'Smother', intent: A, dmg: 17 },
    },
  },

  // ================= Realm 2 · Flowing Vein =================
  river_serpent: {
    name: 'Reed River Serpent', zh: '苇河蛇', glyph: '蛇', hp: [28, 32],
    moves: { coil: { name: 'Coil', intent: 'attackDefend', dmg: 5, guard: 8, w: 1 }, strike: { name: 'Strike', intent: A, dmg: 10, w: 2 } },
  },
  outer_disciple: {
    name: 'Clear Bell Outer Disciple', zh: '清钟外门', glyph: '钟', hp: [30, 34],
    pattern: ['chime', 'strike', 'strike'],
    moves: { chime: { name: 'Chime of Order', intent: X, debuff: { sapped: 2 }, dmg: 3 }, strike: { name: 'Bell Palm', intent: A, dmg: 8 } },
  },
  venom_toad: {
    name: 'Marsh Venom Toad', zh: '沼毒蟾', glyph: '蟾', hp: [24, 28],
    pattern: ['spit', 'tongue'],
    moves: { spit: { name: 'Venom Spit', intent: X, debuff: { bleed: 2 }, dmg: 2 }, tongue: { name: 'Tongue Lash', intent: A, dmg: 9 } },
  },
  mist_thief: {
    name: 'Mist Thief', zh: '雾贼', glyph: '贼', hp: [22, 25],
    moves: {
      cut: { name: 'Purse Cutter', intent: A, dmg: 6, w: 2, fn(api) { api.stones(-8); } },
      smoke: { name: 'Smoke', intent: D, guard: 10, w: 1 },
    },
  },
  twin_blade: {
    name: 'Twin Blade Sister', zh: '双刃姐妹', glyph: '姊', hp: [30, 33], elite: true,
    moves: { dance: { name: 'Mirror Dance', intent: A, dmg: 5, hits: 2, w: 2 }, vow: { name: 'Sister\'s Vow', intent: B, stAll: { might: 1 }, w: 1 } },
  },
  croc: {
    name: 'Black River Crocodile', zh: '黑河鳄', glyph: '鳄', hp: [92, 98], elite: true,
    pattern: ['submerge', 'roll', 'snap'],
    moves: { submerge: { name: 'Submerge', intent: D, guard: 16 }, roll: { name: 'Death Roll', intent: A, dmg: 6, hits: 3 }, snap: { name: 'Snap', intent: 'attackDebuff', dmg: 10, debuff: { frail: 1 } } },
  },
  trib_meridian: {
    name: 'Coiled Lightning Serpent', zh: '缠雷蛇', glyph: '雷', hp: 120, boss: true,
    title: 'Second Tribulation', lore: 'Your meridians open like rivers. Heaven pours lightning into them to see if they burst.',
    pattern: ['coil', 'arc', 'surge', 'arc'],
    moves: {
      coil: { name: 'Coil of Storms', intent: 'defendBuff', guard: 12, st: { might: 1 } },
      arc: { name: 'Arc Lightning', intent: A, dmg: 3, hits: 3 },
      surge: { name: 'Meridian Surge', intent: 'attackDebuff', dmg: 9, debuff: { exposed: 1 } },
    },
  },

  trib_tide: {
    name: 'The Moon-Drawn Tide', zh: '牵月潮', glyph: '潮', hp: 95, boss: true, st: { floodTide: 50 },
    title: 'Second Tribulation', lore: 'Your Qi flows like water, so Heaven sends water: a tide pulled by a moon that is not in the sky. At flood it cannot be hurt; at ebb it is laid bare. Carry your Qi across the turning.',
    pattern: ['swell', 'crash', 'undertow', 'breaker'],
    moves: {
      swell: { name: 'Swell', intent: 'defendBuff', guard: 12, st: { might: 1 } },
      crash: { name: 'Crashing Wave', intent: A, dmg: 10 },
      undertow: { name: 'Undertow', intent: 'attackDebuff', dmg: 7, debuff: { sapped: 1 } },
      breaker: { name: 'Breakers', intent: A, dmg: 4, hits: 3 },
    },
  },

  // ================= Realm 3 · Jade Bone =================
  stone_ape: {
    name: 'Stone-Fist Ape', zh: '石拳猿', glyph: '猿', hp: [38, 42],
    pattern: ['harden', 'pound', 'pound'],
    moves: { harden: { name: 'Harden', intent: 'defendBuff', guard: 10, st: { might: 1 } }, pound: { name: 'Pound', intent: A, dmg: 10 } },
  },
  jade_scorpion: {
    name: 'Jade Scorpion', zh: '玉蝎', glyph: '蝎', hp: [24, 27],
    moves: { sting: { name: 'Sting', intent: 'attackDebuff', dmg: 5, debuff: { bleed: 1 }, w: 2 }, shell: { name: 'Jade Shell', intent: D, guard: 9, w: 1 } },
  },
  sect_hunter: {
    name: 'Righteous Hunter', zh: '正道猎人', glyph: '猎', hp: [34, 38],
    opening: ['mark'], pattern: ['volley', 'volley', 'mark'],
    moves: { mark: { name: 'Mark the Heretic', intent: X, debuff: { exposed: 1 }, guard: 6 }, volley: { name: 'Volley', intent: A, dmg: 4, hits: 2 } },
  },
  bone_monk: {
    name: 'Bone-Tempering Monk', zh: '炼骨僧', glyph: '僧', hp: [98, 104], elite: true, st: { fortify: 99 },
    pattern: ['body', 'palms', 'palms', 'bell'],
    moves: {
      body: { name: 'Vajra Body', intent: D, guard: 18 },
      palms: { name: 'Arhat Palms', intent: A, dmg: 7, hits: 2 },
      bell: { name: 'Golden Bell', intent: 'attackDebuff', dmg: 12, debuff: { frail: 2 } },
    },
  },
  thunder_hawk: {
    name: 'Thunder-Crest Hawk', zh: '雷冠鹰', glyph: '鹰', hp: [78, 84], elite: true,
    pattern: ['rise', 'dive', 'rake'],
    moves: { rise: { name: 'Rise Into Clouds', intent: 'defendBuff', guard: 8, st: { ward: 1, might: 2 } }, dive: { name: 'Thunder Dive', intent: A, dmg: 17 }, rake: { name: 'Rake', intent: A, dmg: 4, hits: 3 } },
  },
  trib_jade: {
    name: 'Mountain-Bearing Colossus', zh: '负山巨像', glyph: '山', hp: 170, boss: true, st: { fortify: 99 },
    title: 'Third Tribulation', lore: 'Bones of jade must bear a mountain. Heaven lowers one onto your shoulders.',
    pattern: ['brace', 'quake', 'lift', 'crush'],
    moves: {
      brace: { name: 'Bear the Weight', intent: D, guard: 14 },
      quake: { name: 'Quake', intent: 'attackDebuff', dmg: 7, debuff: { frail: 2 } },
      lift: { name: 'Lift the Mountain', intent: B, st: { might: 3 } },
      crush: { name: 'Mountain Falls', intent: A, dmg: 17 },
    },
  },

  trib_effigy: {
    name: 'The Flawless Jade Effigy', zh: '无瑕玉像', glyph: '像', hp: 115, boss: true, st: { jadeLayers: 4 },
    title: 'Third Tribulation', lore: 'Heaven carves your likeness in jade without a single flaw and asks which of you is real. It breaks only one layer at a time, and each layer hides a harder stance.',
    // four stances, one per layer of jade; the stance is chosen when the intent is shown
    ai(api, e) {
      const layers = Math.max(1, Math.min(4, Math.ceil(e.hp / (e.maxHp / 4))));
      const seq = { 4: ['gleam', 'strike'], 3: ['shard', 'strike'], 2: ['splinter', 'shard'], 1: ['core', 'gleam'] }[layers];
      if (e.mem.layer !== layers) { e.mem.layer = layers; e.mem.stanceAt = e.hist.length; }
      return seq[(e.hist.length - e.mem.stanceAt) % seq.length];
    },
    moves: {
      gleam: { name: 'Flawless Gleam', intent: 'defendBuff', guard: 12, st: { might: 1 } },
      strike: { name: 'Jade Palm', intent: A, dmg: 9 },
      shard: { name: 'Shards of Self', intent: A, dmg: 4, hits: 3 },
      splinter: { name: 'Splinter', intent: 'attackDebuff', dmg: 8, debuff: { frail: 2 } },
      core: { name: 'Heart of Jade', intent: A, dmg: 16 },
    },
  },

  // ================= Realm 4 · Golden Hearth =================
  pill_golem: {
    name: 'Failed Pill Golem', zh: '废丹傀', glyph: '丹', hp: [42, 46],
    moves: { slam: { name: 'Slam', intent: A, dmg: 9, w: 2 }, leak: { name: 'Leaking Elixir', intent: 'defendBuff', guard: 8, heal: 6, w: 1 } },
  },
  furnace_imp: {
    name: 'Furnace Imp', zh: '炉魅', glyph: '魅', hp: [24, 28], st: { vengeance: 6 },
    moves: { cinder: { name: 'Cinders', intent: A, dmg: 3, hits: 2, w: 2 }, stoke: { name: 'Stoke', intent: B, st: { might: 1 }, w: 1 } },
  },
  alchemist: {
    name: 'Pill Sect Alchemist', zh: '丹宗丹师', glyph: '师', hp: [36, 40],
    pattern: ['tonic', 'acid', 'acid'],
    moves: { tonic: { name: 'Tonic for All', intent: B, stAll: { might: 1 }, heal: 5 }, acid: { name: 'Acid Pill', intent: 'attackDebuff', dmg: 7, debuff: { exposed: 1 } } },
  },
  cauldron: {
    name: 'Nine-Mouth Cauldron Beast', zh: '九口鼎兽', glyph: '鼎', hp: [118, 124], elite: true,
    pattern: ['swallow', 'boil', 'spew'],
    moves: {
      swallow: { name: 'Swallow Whole', intent: 'attackDefend', dmg: 8, guard: 14 },
      boil: { name: 'Boil', intent: B, st: { might: 2 } },
      spew: { name: 'Spew Slag', intent: A, dmg: 4, hits: 3, add: { id: 'curse_fated', n: 1, to: 'draw' } },
    },
  },
  demon_alchemist: {
    name: 'Demonic Alchemist', zh: '魔丹师', glyph: '魔', hp: [104, 110], elite: true,
    opening: ['brew'], pattern: ['hurl', 'brew', 'hurl', 'hurl'],
    ai: cappedSummoner('demon_alchemist'),
    moves: { brew: { name: 'Brew Imps', intent: 'summon', summon: 'furnace_imp' }, hurl: { name: 'Hurl Poison Pill', intent: 'attackDebuff', dmg: 9, debuff: { bleed: 1 } } },
  },
  // -- Golden Hearth, second wave: the forge fights back --
  bellows_imp: {
    name: 'Bellows Imp', zh: '鼓风魅', glyph: '鼓', hp: [26, 30], st: { backdraft: 2 },
    lore: 'Born in a forge-bellows. Every flurry of motion near it is air for its fire: play fewer, heavier techniques.',
    moves: { puff: { name: 'Hot Breath', intent: A, dmg: 6, w: 2 }, stoke: { name: 'Stoke Itself', intent: 'defendBuff', guard: 6, st: { might: 1 }, w: 1 } },
  },
  anneal_golem: {
    name: 'Annealed Bronze Golem', zh: '淬铜傀', glyph: '铜', hp: [34, 38], st: { annealing: 3 },
    lore: 'Each blow it survives tempers it further. Break it early, or not at all.',
    pattern: ['hammer', 'hammer', 'quench'],
    moves: { hammer: { name: 'Bronze Hammer', intent: A, dmg: 8 }, quench: { name: 'Quench', intent: 'attackDefend', dmg: 5, guard: 6 } },
  },
  tong_apprentice: {
    name: 'Tong-Bearing Apprentice', zh: '持钳学徒', glyph: '钳', hp: [30, 34], st: { tongs: 2 },
    lore: 'A smith\'s apprentice who learned to hold the hot iron of other people\'s techniques.',
    moves: { pincer: { name: 'Pincer', intent: A, dmg: 4, hits: 2, w: 2 }, scorch: { name: 'Scorch', intent: 'attackDebuff', dmg: 6, debuff: { frail: 1 }, w: 1 } },
  },
  anvil_sage: {
    name: 'Smith of the Ninth Anvil', zh: '九砧铸师', glyph: '砧', hp: [94, 100], elite: true,
    lore: 'He forges blades that walk. Kill the smith and the half-made blades cool where they stand.',
    opening: ['forge'], pattern: ['hammer', 'temper', 'forge', 'hammer'],
    ai: cappedSummoner('anvil_sage'),
    moves: {
      forge: { name: 'Forge a Living Blade', intent: 'summon', summon: 'living_blade' },
      hammer: { name: 'Anvil Blow', intent: A, dmg: 13 },
      temper: { name: 'Temper the Edge', intent: 'defendBuff', guard: 12, stAll: { might: 2 } },
    },
  },
  living_blade: {
    name: 'Living Blade', zh: '活刃', glyph: '刃', hp: [14, 16], minion: true, st: { bristle: 4 },
    moves: { cut: { name: 'Cut', intent: A, dmg: 6 } },
  },
  slag_titan: {
    name: 'Slag Titan', zh: '熔渣巨人', glyph: '渣', hp: [104, 110], elite: true,
    lore: 'A furnace that walked away from its master. It smelts what you have already used and grows on the slag.',
    pattern: ['smelt', 'slam', 'pour'],
    moves: {
      smelt: {
        name: 'Smelt Your Technique', intent: S, st: { might: 1 },
        fn(api, e) {
          const pool = api.c.discard.filter((x) => !x.temp);
          if (!pool.length) return;
          api.exhaustCard(api.rng.pick(pool));
          api.apply(e, 'might', 2, { src: e });
          api.say('The Titan smelts one of your spent techniques away for this battle, and grows on the slag.');
        },
      },
      slam: { name: 'Slag Slam', intent: A, dmg: 11 },
      pour: { name: 'Pour Molten Slag', intent: 'attackDebuff', dmg: 4, hits: 3, debuff: { frail: 1 } },
    },
  },
  trib_furnace: {
    name: 'Heart-Fire Furnace', zh: '心火炉', glyph: '炉', hp: 225, boss: true,
    title: 'Fourth Tribulation', lore: 'You sealed your dantian into a furnace. Heaven lights it from the inside.',
    pattern: ['stoke', 'blaze', 'smelt', 'blaze'],
    moves: {
      stoke: { name: 'Stoke the Heart-Fire', intent: 'defendBuff', guard: 16, st: { might: 2 } },
      blaze: { name: 'Blaze', intent: A, dmg: 5, hits: 2 },
      smelt: { name: 'Smelt the Unworthy', intent: 'attackDebuff', dmg: 10, add: { id: 'curse_fated', n: 2, to: 'draw' } },
    },
  },

  trib_elixir: {
    name: 'The Nine-Turn Golden Elixir', zh: '九转金丹', glyph: '金', hp: 200, boss: true, st: { pillHeat: 1 },
    title: 'Fourth Tribulation', lore: 'You made your body a furnace, so Heaven makes you the pill. Its fire climbs every turn; only what you are willing to smelt away can starve it.',
    pattern: ['turn', 'pour', 'press', 'temper'],
    moves: {
      turn: { name: 'Turn the Pill', intent: 'defendBuff', guard: 16, st: { might: 1 } },
      pour: { name: 'Pour Molten Gold', intent: A, dmg: 3, hits: 2 },
      press: { name: 'Press in the Mould', intent: 'attackDebuff', dmg: 7, debuff: { frail: 1 } },
      temper: { name: 'Golden Temper', intent: A, dmg: 12 },
    },
  },

  // ================= Realm 5 · Lantern Soul =================
  wailing_ghost: {
    name: 'Wailing Ghost', zh: '哭鬼', glyph: '哭', hp: [32, 36],
    moves: { wail: { name: 'Wail', intent: X, debuff: { sapped: 2, frail: 1 }, w: 1 }, claw: { name: 'Grave Claw', intent: A, dmg: 8, w: 2 } },
  },
  soul_eater: {
    name: 'Soul-Eating Leech', zh: '噬魂蛭', glyph: '蛭', hp: [40, 44],
    moves: {
      suck: { name: 'Suck Soul', intent: 'attackBuff', dmg: 7, st: { might: 1 }, w: 2, fn(api) { const sp = api.p.spirits[0]; if (sp) { sp.power--; if (sp.power <= 0) api.sacrifice(sp); } } },
      swell: { name: 'Swell', intent: D, guard: 10, w: 1 },
    },
  },
  lantern_thief: {
    name: 'Lantern Thief', zh: '盗灯人', glyph: '盗', hp: [34, 38],
    pattern: ['snuff', 'cut', 'cut'],
    moves: { snuff: { name: 'Snuff the Wick', intent: X, debuff: { exposed: 2 }, dmg: 4 }, cut: { name: 'Shadow Cut', intent: A, dmg: 9 } },
  },
  rival_bai: {
    name: 'Bai Zhaoyang, Child of the Written Dawn', zh: '白昭阳', glyph: '昭', hp: [128, 132], elite: true, rival: true,
    lore: 'The Ledger\'s favorite son. Every coincidence in the world bends toward him. He has never once been surprised.',
    opening: ['favor'], pattern: ['dawn', 'dawn', 'ordained', 'favor'],
    moves: {
      favor: { name: 'Heaven\'s Favor', intent: B, st: { might: 2, ward: 1 }, heal: 10 },
      dawn: { name: 'Written Dawn Sword', intent: A, dmg: 7, hits: 2 },
      ordained: { name: 'Ordained Victory', intent: A, dmg: 20 },
    },
  },
  ghost_general: {
    name: 'Drowned Ghost General', zh: '溺鬼将军', glyph: '将', hp: [132, 138], elite: true,
    opening: ['raise'], pattern: ['halberd', 'raise', 'halberd', 'drown'],
    ai: cappedSummoner('ghost_general'),
    moves: {
      raise: { name: 'Raise the Drowned', intent: 'summon', summon: 'drowned' },
      halberd: { name: 'Halberd Sweep', intent: A, dmg: 13 },
      drown: { name: 'Drown', intent: 'attackDebuff', dmg: 8, debuff: { sapped: 2 } },
    },
  },
  drowned: {
    name: 'Drowned Soldier', zh: '溺卒', glyph: '卒', hp: [14, 16], minion: true,
    moves: { stab: { name: 'Rusted Spear', intent: A, dmg: 5 } },
  },
  // -- Lantern Soul, second wave: the souls that walk without bodies --
  lantern_shade: {
    name: 'Shadow Under the Lantern', zh: '灯下影', glyph: '影', hp: [32, 36], st: { shadowing: 3 },
    lore: 'Your soul is lit; this is the shadow it casts. It strikes as hard as you just struck.',
    pattern: ['mimic', 'mimic', 'veil'],
    moves: { mimic: { name: 'Mimic Your Blow', intent: A, dmg: 6 }, veil: { name: 'Fold Into Shade', intent: 'attackDefend', dmg: 4, guard: 6 } },
  },
  unbodied_ghost: {
    name: 'Unbodied Ghost', zh: '无身鬼', glyph: '无', hp: [26, 30], st: { unbodied: 50 },
    lore: 'Fists pass through it. Fire, spirits and bleeding wounds do not.',
    moves: { chill: { name: 'Grave Chill', intent: 'attackDebuff', dmg: 6, debuff: { sapped: 1 }, w: 1 }, rake: { name: 'Hollow Rake', intent: A, dmg: 8, w: 2 } },
  },
  soul_binder: {
    name: 'Soul-Binding Hermit', zh: '缚魂隐者', glyph: '缚', hp: [34, 38], st: { soulbond: 2 },
    lore: 'He keeps the souls of drowned travellers on threads. Kill the souls and he feeds on them; kill him and they go free.',
    opening: ['bind'], pattern: ['lash', 'lash', 'bind'],
    ai: cappedSummoner('soul_binder'),
    onDeath(api) { for (const o of api.enemies()) if (o.id === 'bound_soul') { o.alive = false; o.hp = 0; api.log({ k: 'death', uid: o.uid }); } api.say('The bound souls are set free.'); },
    moves: { bind: { name: 'Bind a Soul', intent: 'summon', summon: 'bound_soul', guard: 6 }, lash: { name: 'Soul Lash', intent: A, dmg: 8 } },
  },
  bound_soul: {
    name: 'Bound Soul', zh: '缚魂', glyph: '魄', hp: [10, 12], minion: true,
    moves: { grasp: { name: 'Desperate Grasp', intent: A, dmg: 5 } },
  },
  lamp_warden: {
    name: 'Warden of Ten Thousand Lamps', zh: '万灯守', glyph: '守', hp: [88, 94], elite: true, st: { lampLit: 50 },
    lore: 'Each lamp it keeps is a soul it refuses to let rest. While a lamp burns, the warden is hard to touch.',
    // lights its lamps at most three times, and never while two still burn
    ai(api, e) {
      const k = ['light', 'toll', 'snuff', 'toll'][e.hist.length % 4];
      if (k !== 'light') return k;
      const lit = e.hist.filter((h) => h === 'light').length;
      return lit >= 3 || api.enemies().filter((x) => x.id === 'soul_lamp').length >= 2 ? 'gloom' : 'light';
    },
    moves: {
      light: { name: 'Light the Lamps', intent: 'summon', summon: ['soul_lamp', 'soul_lamp'] },
      toll: { name: 'Toll for the Dead', intent: A, dmg: 14 },
      snuff: { name: 'Snuff Your Wick', intent: 'attackDebuff', dmg: 8, debuff: { exposed: 1 } },
      gloom: { name: 'Gathering Gloom', intent: 'attackDefend', dmg: 9, guard: 10 },
    },
  },
  soul_lamp: {
    name: 'Soul Lamp', zh: '魂盏', glyph: '盏', hp: [12, 14], minion: true,
    moves: { flare: { name: 'Flare', intent: A, dmg: 4 } },
  },
  trib_lantern: {
    name: 'Soul-Extinguishing Wind', zh: '灭魂风', glyph: '风', hp: 240, boss: true,
    title: 'Fifth Tribulation', lore: 'Your soul is lit. Heaven sends the wind that blows out lamps.',
    pattern: ['gust', 'howl', 'extinguish', 'gale'],
    moves: {
      gust: { name: 'Gust', intent: A, dmg: 4, hits: 3 },
      howl: { name: 'Howling Dark', intent: 'defendBuff', guard: 18, st: { might: 2 } },
      extinguish: { name: 'Extinguish', intent: 'attackDebuff', dmg: 10, debuff: { frail: 2 }, fn(api) { const sps = api.p.spirits; if (sps.length) { const s = sps.reduce((a, b) => (a.power >= b.power ? a : b)); api.sacrifice(s); api.say('The wind snuffs out a spirit.'); } } },
      gale: { name: 'Black Gale', intent: A, dmg: 13 },
    },
  },

  trib_ferryman: {
    name: 'Ferryman of the Lamp-Lit River', zh: '灯河渡者', glyph: '渡', hp: 240, boss: true, st: { ferryToll: 1 },
    title: 'Fifth Tribulation', lore: 'A lit soul must cross the river of lamps, and the ferryman charges for every burden you carry aboard. Empty your hands before he counts them.',
    pattern: ['pole', 'coin', 'oar', 'crossing'],
    moves: {
      pole: { name: 'Punt Pole', intent: A, dmg: 12 },
      coin: { name: 'Coin for the Crossing', intent: X, guard: 12, add: { id: 'curse_doubt', n: 1, to: 'hand' } },
      oar: { name: 'Oar Sweep', intent: A, dmg: 5, hits: 3 },
      crossing: { name: 'The Far Shore', intent: 'attackDebuff', dmg: 15, debuff: { frail: 1 } },
    },
  },

  // ================= Realm 6 · Dao Seed =================
  heart_demon: {
    name: 'Manifested Heart Demon', zh: '显化心魔', glyph: '魔', hp: [46, 50],
    moves: { whisper: { name: 'Whisper', intent: X, add: { id: 'curse_demon', n: 1, to: 'hand' }, w: 1 }, gnaw: { name: 'Gnaw', intent: A, dmg: 10, w: 2 } },
  },
  dao_beast: {
    name: 'Dao-Grazing Qilin Calf', zh: '食道麟犊', glyph: '麟', hp: [52, 56],
    pattern: ['graze', 'trample', 'trample'],
    moves: { graze: { name: 'Graze on Insight', intent: 'defendBuff', guard: 12, st: { might: 2 } }, trample: { name: 'Trample', intent: A, dmg: 9 } },
  },
  illusion_fox: {
    name: 'Nine-Mirror Fox', zh: '九镜狐', glyph: '狐', hp: [34, 38], st: { ward: 1 },
    moves: { charm: { name: 'Charm', intent: X, debuff: { sapped: 2, exposed: 1 }, w: 1 }, bite: { name: 'Illusory Bite', intent: A, dmg: 5, hits: 2, w: 2 } },
  },
  sect_elder: {
    name: 'Elder of the Clear Bell Pavilion', zh: '清钟阁长老', glyph: '老', hp: [148, 154], elite: true,
    pattern: ['decree', 'bell', 'bell', 'seal'],
    moves: {
      decree: { name: 'Righteous Decree', intent: X, debuff: { frail: 2, sapped: 2 } },
      bell: { name: 'Bell of Judgment', intent: A, dmg: 15 },
      seal: { name: 'Sealing Formation', intent: 'defendBuff', guard: 24, st: { might: 2 } },
    },
  },
  seed_devourer: {
    name: 'Seed-Devouring Worm', zh: '噬种蠕', glyph: '蠕', hp: [156, 162], elite: true, st: { regrow: 6 },
    moves: { devour: { name: 'Devour Insight', intent: 'attackDebuff', dmg: 16, w: 2, fn(api) { api.c.insight = Math.max(0, api.c.insight - 2); } }, burrow: { name: 'Burrow', intent: D, guard: 18, w: 1 } },
  },
  // -- Dao Seed, second wave: foes that understand --
  sutra_ape: {
    name: 'Ape Who Listened at the Sutra Hall', zh: '听经猿', glyph: '猿', hp: [46, 50], st: { comprehension: 20 },
    lore: 'Three hundred years beneath the lecture-hall window. It learns every blow by the second time it sees one.',
    moves: { pound: { name: 'Enlightened Fist', intent: A, dmg: 10, w: 2 }, sit: { name: 'Sit in Stillness', intent: 'defendBuff', guard: 10, st: { might: 1 }, w: 1 } },
  },
  dao_sprout: {
    name: 'Sprout of a Stolen Dao', zh: '窃道芽', glyph: '芽', hp: [34, 38], st: { flourish: 2 },
    lore: 'Someone else\'s Dao Seed, dropped on fertile ground. Every turn it is left alone it grows a little more certain.',
    pattern: ['lash', 'lash', 'root'],
    moves: { lash: { name: 'Tendril Lash', intent: A, dmg: 5 }, root: { name: 'Take Root', intent: 'attackDefend', dmg: 3, guard: 8 } },
  },
  plagiarist: {
    name: 'Plagiarist of the Hundred Schools', zh: '百家窃者', glyph: '窃', hp: [40, 44], st: { plagiarize: 1 },
    lore: 'He owns no technique of his own; he wears yours. Show him only forms, and he forgets.',
    pattern: ['forms', 'forms', 'study'],
    moves: { forms: { name: 'Borrowed Forms', intent: A, dmg: 2, hits: 3 }, study: { name: 'Study You', intent: 'defendBuff', guard: 10, st: { might: 1 } } },
  },
  dao_examiner: {
    name: 'Examiner of the Seed', zh: '道试官', glyph: '试', hp: [140, 148], elite: true, st: { examForce: 2 },
    lore: 'Every turn it asks a question — of Force, then of Form. Answer, and it opens itself to you. Fail, and it marks you down.',
    pattern: ['ponder', 'rebuke', 'rebuke'],
    moves: {
      ponder: { name: 'Ponder Your Answer', intent: 'defendBuff', guard: 14, st: { might: 1 } },
      rebuke: { name: 'Rebuke', intent: A, dmg: 7, hits: 2 },
    },
  },
  trib_seed: {
    name: 'Your Unwritten Reflection', zh: '无字之影', glyph: '影', hp: 265, boss: true,
    title: 'Sixth Tribulation', lore: 'When the Dao takes root, Heaven shows you the one who will strangle it: yourself.',
    pattern: ['mirror', 'strike', 'doubt', 'strike'],
    moves: {
      mirror: { name: 'Mirror Your Strength', intent: B, fn(api, e) { const m = api.p.st.might || 0; if (m > 0) api.apply(e, 'might', m, { src: e }); api.guard(14, e); } },
      strike: { name: 'Your Own Technique', intent: A, dmg: 7, hits: 2 },
      doubt: { name: 'Seed of Doubt', intent: 'attackDebuff', dmg: 10, add: { id: 'curse_demon', n: 2, to: 'draw' } },
    },
  },

  trib_frost: {
    name: 'The Frost Before Flowering', zh: '倒春寒', glyph: '寒', hp: 265, boss: true, st: { lateFrost: 40 },
    title: 'Sixth Tribulation', lore: 'A seed that has taken root fears one thing: a frost that comes after spring. Until your Dao flowers, the cold will not yield to you.',
    pattern: ['rime', 'nip', 'wither', 'nip'],
    moves: {
      rime: { name: 'Rime', intent: X, guard: 14, debuff: { frail: 2, sapped: 1 }, st: { might: 1 } },
      nip: { name: 'Frost-Nip', intent: A, dmg: 7, hits: 2 },
      wither: { name: 'Wither the Bud', intent: A, dmg: 17 },
    },
  },

  // ================= Realm 7 · Law Bearer =================
  law_enforcer: {
    name: 'Ordinance Enforcer', zh: '天律卫', glyph: '律', hp: [58, 62], st: { ordained: 40 },
    moves: { judge: { name: 'Judgment', intent: A, dmg: 11, w: 2 }, bind: { name: 'Bind to Law', intent: X, debuff: { frail: 2 }, guard: 8, w: 1 } },
  },
  gravity_beast: {
    name: 'Gravity-Swallowing Toad', zh: '吞重蟾', glyph: '重', hp: [64, 68],
    pattern: ['weigh', 'crush'],
    moves: { weigh: { name: 'Increase Weight', intent: X, debuff: { sapped: 2 }, guard: 10 }, crush: { name: 'Crush', intent: A, dmg: 15 } },
  },
  chain_warden: {
    name: 'Chain Warden', zh: '锁狱者', glyph: '锁', hp: [56, 60],
    moves: { chain: { name: 'Chains', intent: A, dmg: 3, hits: 3, w: 2 }, lock: { name: 'Lock Meridians', intent: X, fn(api) { api.nextTurnQi(-1); }, dmg: 5, w: 1 } },
  },
  law_qilin: {
    name: 'Law-Bearing Qilin', zh: '负律麒麟', glyph: '麒', hp: [176, 184], elite: true, st: { ward: 2 },
    pattern: ['horn', 'verdict', 'horn', 'law'],
    moves: {
      horn: { name: 'Horn of Justice', intent: A, dmg: 14 },
      verdict: { name: 'Verdict', intent: 'attackDebuff', dmg: 8, debuff: { exposed: 2, frail: 1 } },
      law: { name: 'Proclaim Law', intent: 'defendBuff', guard: 22, st: { might: 3, ward: 1 } },
    },
  },
  // -- Law Bearer, second wave: the clerks of the Ordinance --
  measure_clerk: {
    name: 'Clerk of the Measured Hand', zh: '量律书吏', glyph: '量', hp: [44, 48], st: { lawMeasure: 1 },
    lore: 'Its law is moderation. Three techniques a turn are permitted; every one beyond is taxed.',
    moves: { tally: { name: 'Tally Stroke', intent: A, dmg: 8, w: 2 }, stamp: { name: 'Stamp of Measure', intent: 'attackDebuff', dmg: 6, debuff: { frail: 1 }, w: 1 } },
  },
  due_bailiff: {
    name: 'Bailiff of Due Process', zh: '循律捕快', glyph: '捕', hp: [56, 60], st: { dueProcess: 4 },
    lore: 'Every curse you lay on it is filed, stamped, and answered with a wall of procedure. Strike it plainly.',
    pattern: ['cudgel', 'cudgel', 'summons'],
    moves: { cudgel: { name: 'Lawful Cudgel', intent: A, dmg: 8 }, summons: { name: 'Serve a Summons', intent: 'attackDebuff', dmg: 6, debuff: { sapped: 1 } } },
  },
  precedent_judge: {
    name: 'Judge of Precedent', zh: '判例官', glyph: '判', hp: [40, 44], st: { precedent: 1 },
    lore: 'Whatever you do first, it rules, is what you must keep doing. Commit, or pay for changing your mind.',
    moves: { gavel: { name: 'Gavel', intent: A, dmg: 4, hits: 2, w: 2 }, ruling: { name: 'Binding Ruling', intent: 'defendBuff', guard: 10, st: { might: 1 }, w: 1 } },
  },
  inverted_magistrate: {
    name: 'Magistrate of the Inverted Law', zh: '反律判官', glyph: '反', hp: [150, 158], elite: true, st: { lawIron: 40 },
    lore: 'It proclaims one law, then its opposite. Under Brittle Iron, strike; under Dull Blades, brace.',
    pattern: ['decree', 'sentence'],
    moves: {
      decree: { name: 'Proclaim the Law', intent: 'defendBuff', guard: 18, st: { might: 2 } },
      sentence: { name: 'Sentence', intent: A, dmg: 10, hits: 2 },
    },
  },
  trib_law: {
    name: 'The Twin Arbiters of Yin and Yang', zh: '阴阳二判', glyph: '判', hp: 290, boss: true,
    title: 'Seventh Tribulation', lore: 'You carry a law of your own. Heaven sends two laws that contradict it — and each other.',
    opening: ['split'], pattern: ['yin', 'yang', 'balance', 'yin', 'yang'],
    moves: {
      split: { name: 'Divide', intent: 'summon', summon: 'arbiter_shade' },
      yin: { name: 'Yin Verdict', intent: 'attackDebuff', dmg: 9, hits: 2, debuff: { sapped: 1 } },
      yang: { name: 'Yang Verdict', intent: A, dmg: 18 },
      balance: { name: 'Restore Balance', intent: 'defendBuff', guard: 25, st: { might: 3 }, heal: 15 },
    },
  },
  arbiter_shade: {
    name: 'Arbiter\'s Shade', zh: '判影', glyph: '阴', hp: [50, 54], minion: true,
    moves: { echo: { name: 'Echo Verdict', intent: A, dmg: 7 } },
  },

  trib_statute: {
    name: 'The Ever-Turning Statute', zh: '流转天条', glyph: '条', hp: 290, boss: true, st: { lawOfChange: 1 },
    title: 'Seventh Tribulation', lore: 'You carry one law. Heaven answers with the oldest law of all: that nothing stays. It turns through the four seasons and punishes anyone who repeats themselves.',
    pattern: ['spring', 'summer', 'autumn', 'winter'],
    moves: {
      spring: { name: 'Spring Renews', intent: 'defendBuff', guard: 20, heal: 10, st: { might: 1 } },
      summer: { name: 'Summer Blaze', intent: A, dmg: 19 },
      autumn: { name: 'Autumn Reaping', intent: 'attackDebuff', dmg: 8, hits: 2, debuff: { frail: 1 } },
      winter: { name: 'Winter Stillness', intent: 'attackDebuff', dmg: 12, debuff: { sapped: 2 } },
    },
  },

  // ================= Realm 8 · Domain Lord =================
  domain_wraith: {
    name: 'Wraith of a Broken Domain', zh: '残域怨灵', glyph: '怨', hp: [66, 72],
    moves: { tear: { name: 'Tear Space', intent: A, dmg: 6, hits: 2, w: 2 }, fold: { name: 'Fold Space', intent: D, guard: 14, st: { intangible: 1 }, w: 1 } },
  },
  star_devourer: {
    name: 'Star-Devouring Kun', zh: '吞星鲲', glyph: '鲲', hp: [78, 84],
    pattern: ['inhale', 'swallow'],
    moves: { inhale: { name: 'Inhale the Stars', intent: B, st: { might: 3 }, guard: 12 }, swallow: { name: 'Swallow', intent: A, dmg: 16 } },
  },
  void_crane: {
    name: 'Void Crane', zh: '虚空鹤', glyph: '鹤', hp: [60, 64],
    moves: { peck: { name: 'Void Peck', intent: 'attackDebuff', dmg: 9, debuff: { exposed: 1 }, w: 2 }, glide: { name: 'Glide Between', intent: D, guard: 16, w: 1 } },
  },
  rival_bai2: {
    name: 'Bai Zhaoyang, the Destined Sovereign', zh: '天命白昭阳', glyph: '昭', hp: [218, 226], elite: true, rival: true, st: { ward: 2 },
    lore: 'He has climbed exactly as the Ledger wrote. He has finally noticed you — the one line Heaven never wrote.',
    opening: ['favor'], pattern: ['dawn', 'domain', 'ordained', 'favor', 'dawn'],
    moves: {
      favor: { name: 'Heaven\'s Favor', intent: B, st: { might: 3, ward: 1 }, heal: 20 },
      dawn: { name: 'Written Dawn Sword', intent: A, dmg: 8, hits: 3 },
      domain: { name: 'Domain of the Destined', intent: 'attackDebuff', dmg: 10, debuff: { sapped: 2, exposed: 2 } },
      ordained: { name: 'Ordained Victory', intent: A, dmg: 26 },
    },
  },
  domain_lord: {
    name: 'Lord of the Sunken Domain', zh: '沉域之主', glyph: '主', hp: [226, 234], elite: true,
    pattern: ['unfurl', 'press', 'press', 'collapse'],
    moves: {
      unfurl: { name: 'Unfurl Domain', intent: 'debuff', debuff: { frail: 3, sapped: 1 }, st: { might: 2 } },
      press: { name: 'Domain Pressure', intent: A, dmg: 13 },
      collapse: { name: 'Collapse', intent: A, dmg: 5, hits: 4 },
    },
  },
  // -- Domain Lord, second wave: small worlds with their own rules --
  mire_banner: {
    name: 'Banner of the Drowned Domain', zh: '沉泽旗', glyph: '旗', hp: [56, 60], st: { domainMire: 1 },
    lore: 'A war-banner still planted in a domain that sank. Where it stands, the ground pulls at your hands.',
    moves: { sweep: { name: 'Banner Sweep', intent: A, dmg: 6, hits: 2, w: 2 }, sink: { name: 'Sink', intent: 'attackDebuff', dmg: 8, debuff: { sapped: 1 }, w: 1 } },
  },
  still_pagoda: {
    name: 'Pagoda of Still Water', zh: '止水塔', glyph: '塔', hp: [58, 64], st: { domainStill: 40 },
    lore: 'Its domain makes every other thing in it calm and hard to wound. It is not itself protected. Topple it first.',
    pattern: ['toll', 'toll', 'settle'],
    moves: { toll: { name: 'Still Bell', intent: A, dmg: 12 }, settle: { name: 'Settle the Waters', intent: 'defendBuff', guard: 12, stAll: { might: 1 } } },
  },
  boundary_warden: {
    name: 'Warden of the Boundary Stone', zh: '界碑守', glyph: '碑', hp: [58, 62], st: { boundary: 1 },
    lore: 'Nothing crosses its line twice in a turn without permission. The first blow only finds the border.',
    moves: { spear: { name: 'Border Spear', intent: A, dmg: 13, w: 2 }, wall: { name: 'Raise the Wall', intent: D, guard: 14, w: 1 } },
  },
  cartographer: {
    name: 'Cartographer of Stolen Lands', zh: '窃地图师', glyph: '图', hp: [256, 266], elite: true, st: { claimed: 6 },
    lore: 'It does not conquer. It surveys, plants a stone, and the land is simply its. Every stone it plants makes it stronger.',
    opening: ['plant'], pattern: ['survey', 'plant', 'annex'],
    ai: cappedSummoner('cartographer'),
    moves: {
      plant: { name: 'Plant a Boundary Stone', intent: 'summon', summon: 'boundary_stone', guard: 12 },
      survey: { name: 'Survey', intent: 'attackDebuff', dmg: 12, debuff: { exposed: 1 } },
      annex: { name: 'Annex', intent: A, dmg: 7, hits: 3 },
    },
  },
  boundary_stone: {
    name: 'Boundary Stone', zh: '界石', glyph: '石', hp: [30, 34], minion: true,
    moves: { stand: { name: 'Stand', intent: D, guard: 6 } },
  },
  trib_domain: {
    name: 'The Sky That Falls', zh: '塌天', glyph: '天', hp: 320, boss: true,
    title: 'Eighth Tribulation', lore: 'You wrote a small world of your own. Heaven answers by dropping its own world on top of it.',
    pattern: ['crack', 'rain', 'press', 'fall'],
    moves: {
      crack: { name: 'The Sky Cracks', intent: 'defendBuff', guard: 30, st: { might: 3 } },
      rain: { name: 'Rain of Stars', intent: A, dmg: 3, hits: 5 },
      press: { name: 'Pressing Heaven', intent: 'attackDebuff', dmg: 12, debuff: { frail: 2, sapped: 1 } },
      fall: { name: 'The Sky Falls', intent: A, dmg: 34 },
    },
  },

  trib_maw: {
    name: 'The World-Swallowing Maw', zh: '吞界巨口', glyph: '吞', hp: 300, boss: true,
    title: 'Eighth Tribulation', lore: 'You wrote a small world of your own. Heaven does not crush it; it swallows it whole and grows fat on it. Cut it open and take your world back.',
    // never swallows twice: while it still holds your Domain, the swallow is replaced by a gnash
    ai(api, e) {
      const k = ['inhale', 'grind', 'digest', 'crush'][e.hist.length % 4];
      return k === 'inhale' && e.st.swallowedDomain ? 'gnash' : k;
    },
    onDeath(api, e) { disgorge(api, e); },
    moves: {
      inhale: {
        name: 'Swallow Your World', intent: 'attackDebuff', dmg: 10,
        fn(api, e) {
          if (!api.c.domain || e.st.swallowedDomain) return;
          e.mem.domain = api.c.domain; e.mem.cut = 0;
          api.c.domain = null;
          api.apply(e, 'swallowedDomain', 20, { src: e });
          api.say('The Maw swallows your Domain whole.');
        },
      },
      gnash: { name: 'Gnash', intent: A, dmg: 6, hits: 3 },
      grind: { name: 'Grinding Teeth', intent: A, dmg: 3, hits: 4 },
      digest: { name: 'Digest', intent: 'defendBuff', guard: 24, st: { might: 2 } },
      crush: { name: 'Close the Jaws', intent: A, dmg: 26 },
    },
  },

  // ================= Realm 9 · Fate Severer =================
  fate_spider: {
    name: 'Fate-Weaving Spider', zh: '织命蛛', glyph: '蛛', hp: [74, 80],
    moves: { weave: { name: 'Weave Fate', intent: X, debuff: { sapped: 2, frail: 2 }, guard: 12, w: 1 }, bite: { name: 'Thread Bite', intent: A, dmg: 7, hits: 2, w: 2 } },
  },
  scribe_hand: {
    name: 'Hand of the Scribe', zh: '书吏之手', glyph: '手', hp: [70, 76],
    pattern: ['write', 'strike', 'strike'],
    moves: { write: { name: 'Write a Fate', intent: X, add: { id: 'curse_brand', n: 1, to: 'draw' }, guard: 10 }, strike: { name: 'Brush Stroke', intent: A, dmg: 12 } },
  },
  ledger_guard: {
    name: 'Ledger Guardian', zh: '护册神将', glyph: '护', hp: [86, 92], st: { ordained: 60 },
    moves: { halberd: { name: 'Celestial Halberd', intent: A, dmg: 15, w: 2 }, stand: { name: 'Stand Guard', intent: 'defendBuff', guard: 20, st: { might: 2 }, w: 1 } },
  },
  karmic_avatar: {
    name: 'Avatar of Accumulated Karma', zh: '业力化身', glyph: '业', hp: [256, 264], elite: true,
    lore: 'Everything you have killed across every life, gathered into one shape.',
    ai(api, e) { const k = ['tally', 'repay', 'repay', 'debt']; return k[e.hist.length % 4]; },
    moves: {
      tally: { name: 'Tally the Dead', intent: B, fn(api, e) { api.apply(e, 'might', Math.min(10, Math.floor((api.c.flags.kills || 0) / 4)), { src: e }); }, guard: 20 },
      repay: { name: 'Repayment', intent: A, dmg: 9, hits: 2 },
      debt: { name: 'Collect the Debt', intent: 'attackDebuff', dmg: 14, add: { id: 'curse_debt', n: 1, to: 'draw' } },
    },
  },
  former_self: {
    name: 'Echo of a Former Self', zh: '前世残影', glyph: '我', hp: [210, 220], elite: true,
    lore: 'You died here once. That version of you did not get to come back. It remembers.',
    pattern: ['remember', 'strike', 'strike', 'resent'],
    moves: {
      remember: { name: 'I Remember Dying', intent: 'defendBuff', guard: 18, st: { might: 3 } },
      strike: { name: 'Your Old Technique', intent: A, dmg: 9, hits: 2 },
      resent: { name: 'Why Did You Live?', intent: 'attackDebuff', dmg: 20, debuff: { sapped: 2 } },
    },
  },
  // -- Fate Severer, second wave: karma, causality, threads --
  karma_mirror: {
    name: 'Mirror of Retribution', zh: '报应镜', glyph: '镜', hp: [106, 112], st: { karmaReflect: 30 },
    lore: 'Whatever wound you open in it opens a little in you. Spirits, bleeding and Guard are cleaner ways to break a mirror.',
    moves: { glare: { name: 'Reflected Glare', intent: A, dmg: 15, w: 2 }, polish: { name: 'Polish the Surface', intent: 'defendBuff', guard: 14, st: { might: 1 }, w: 1 } },
  },
  causality_weaver: {
    name: 'Weaver of Cause and Effect', zh: '因果织者', glyph: '因', hp: [92, 98], st: { causeBound: 3 },
    lore: 'Each technique you aim at it is a cause. It always arrives at the effect.',
    moves: { thread: { name: 'Pull the Thread', intent: A, dmg: 7, hits: 2, w: 2 }, knot: { name: 'Tie a Knot', intent: X, debuff: { frail: 2, sapped: 1 }, guard: 10, w: 1 } },
  },
  doom_herald: {
    name: 'Herald of the Appointed Hour', zh: '定时使', glyph: '时', hp: [94, 100],
    lore: 'It announces the hour of your death, three times. On the fourth toll it delivers it.',
    ai(api, e) {
      const k = ['toll', 'toll', 'toll', 'hour'][e.hist.length % 4];
      const left = 3 - (e.hist.length % 4);
      if (left > 0) e.st.doomclock = left; else delete e.st.doomclock;
      return k;
    },
    moves: {
      toll: { name: 'Toll the Hour', intent: 'attackDefend', dmg: 8, guard: 10 },
      hour: { name: 'The Appointed Hour', intent: A, dmg: 32 },
    },
  },
  fate_loom: {
    name: 'Loom of Ten Thousand Threads', zh: '万缕命机', glyph: '机', hp: [330, 340], elite: true, st: { threadbound: 10 },
    lore: 'It weaves fates for a living. Its own fate is in the threads: cut them and it unravels.',
    opening: ['spin'], pattern: ['reel', 'knot', 'spin', 'reel'],
    ai: cappedSummoner('fate_loom'),
    moves: {
      spin: { name: 'Spin Fate Threads', intent: 'summon', summon: ['fate_thread', 'fate_thread'], guard: 14 },
      reel: { name: 'Reel You In', intent: A, dmg: 32 },
      knot: { name: 'Knot of Fate', intent: 'attackDebuff', dmg: 12, debuff: { sapped: 2 } },
    },
  },
  fate_thread: {
    name: 'Fate Thread', zh: '命线', glyph: '线', hp: [30, 34], minion: true,
    moves: { tug: { name: 'Tug', intent: A, dmg: 6, w: 2 }, bind: { name: 'Bind', intent: X, debuff: { frail: 1 }, w: 1 } },
  },
  trib_scribe: {
    name: 'The Heavenly Scribe', zh: '天书吏', glyph: '书', hp: 380, boss: true, st: { ward: 2 },
    title: 'Ninth Tribulation', lore: 'Nobody has seen the one who writes the Ledger. You are the first who could see it without being written.',
    opening: ['ink'], pattern: ['stroke', 'erase', 'stroke', 'write', 'final'],
    moves: {
      ink: { name: 'Prepare the Ink', intent: 'defendBuff', guard: 30, st: { might: 3 } },
      stroke: { name: 'Stroke of Fate', intent: A, dmg: 11, hits: 3 },
      erase: { name: 'Erase', intent: 'attackDebuff', dmg: 10, debuff: { frail: 2 }, fn(api) { const c = api.c; const pool = c.discard.filter((x) => !x.temp); if (pool.length) { const inst = api.rng.pick(pool); api.exhaustCard(inst); api.say('The Scribe erases one of your techniques.'); } } },
      write: { name: 'Write Your Death', intent: X, add: [{ id: 'curse_fated', n: 2, to: 'draw' }, { id: 'curse_brand', n: 1, to: 'draw' }], st: { might: 3 } },
      final: { name: 'The Final Stroke', intent: A, dmg: 44 },
    },
  },
  the_ledger: {
    name: 'The Ledger of Heaven', zh: '天命册', glyph: '册', hp: 560, boss: true, st: { ward: 3, ordained: 400 },
    title: 'The Unwritable Battle', lore: 'Not a god. A book. Every fate that ever was, open to the page with your missing name.',
    opening: ['open'], pattern: ['recite', 'correct', 'recite', 'rewrite', 'close'],
    moves: {
      open: { name: 'Open to Your Page', intent: 'defendBuff', guard: 40, st: { might: 4 } },
      recite: { name: 'Recite the Fated', intent: A, dmg: 6, hits: 4 },
      correct: { name: 'Correction', intent: 'attackDebuff', dmg: 14, debuff: { sapped: 2, frail: 2 }, add: { id: 'curse_fated', n: 2, to: 'draw' } },
      rewrite: { name: 'Rewrite', intent: S, summon: ['scribe_hand', 'ledger_guard'], st: { might: 2 } },
      close: { name: 'Close the Book', intent: A, dmg: 44 },
    },
  },

  trib_shears: {
    name: 'The Hand That Holds the Shears', zh: '执剪者', glyph: '剪', hp: 540, boss: true, st: { severMark: 3, ward: 2 },
    title: 'Ninth Tribulation', lore: 'Before you, another held a blank page. Heaven did not erase her; it handed her its shears and made her its Severer. She has cut every thread that reached this summit. Past her lies the summit — to sit upon, or to tear.',
    // four phases as her thread runs out: Measure, Unravel, Open the Shears, Last Cut
    ai(api, e) {
      const f = e.hp / e.maxHp;
      const phase = f > 0.75 ? 1 : f > 0.5 ? 2 : f > 0.25 ? 3 : 4;
      const seq = { 1: ['measure', 'snip'], 2: ['snip', 'unravel'], 3: ['open', 'cut'], 4: ['snip', 'cut'] }[phase];
      if (e.mem.phase !== phase) { e.mem.phase = phase; e.mem.phaseAt = e.hist.length; }
      return seq[(e.hist.length - e.mem.phaseAt) % seq.length];
    },
    moves: {
      measure: { name: 'Measure Your Thread', intent: 'defendBuff', guard: 26, st: { might: 3 } },
      snip: { name: 'Snip', intent: A, dmg: 13, hits: 3 },
      unravel: { name: 'Unravel', intent: 'attackDebuff', dmg: 16, debuff: { sapped: 2, frail: 2 } },
      open: { name: 'Open the Shears', intent: 'defendBuff', guard: 22, st: { might: 3 } },
      cut: { name: 'The Last Cut', intent: A, dmg: 56 },
    },
  },

  // ================= Heaven's & world's hunters (scale to any realm) =================
  gaze_enforcer: {
    name: 'Enforcer of the Ordinance', zh: '天罚使', glyph: '罚', hp: [80, 86], elite: true, st: { thunder: 2 },
    lore: 'Sent when Heaven\'s Gaze settles on a single mortal for too long.',
    pattern: ['brand', 'smite', 'smite'],
    moves: {
      brand: { name: 'Brand the Anomaly', intent: X, add: { id: 'curse_brand', n: 1, to: 'draw' }, debuff: { exposed: 1 }, guard: 10 },
      smite: { name: 'Smite', intent: A, dmg: 12 },
    },
  },
  righteous_avenger: {
    name: 'Avenger of the Righteous Alliance', zh: '正盟复仇者', glyph: '义', hp: [78, 84], elite: true,
    pattern: ['oath', 'sword', 'sword'],
    moves: { oath: { name: 'Oath of Vengeance', intent: B, st: { might: 3, ward: 1 } }, sword: { name: 'Righteous Sword', intent: A, dmg: 7, hits: 2 } },
  },
  demon_assassin: {
    name: 'Crimson Lotus Assassin', zh: '赤莲刺客', glyph: '刺', hp: [64, 70], elite: true,
    pattern: ['veil', 'stab', 'poison'],
    moves: { veil: { name: 'Veil', intent: D, guard: 14, st: { intangible: 1 } }, stab: { name: 'Backstab', intent: A, dmg: 18 }, poison: { name: 'Lotus Poison', intent: 'attackDebuff', dmg: 6, debuff: { bleed: 5 } } },
  },
};

// Encounter tables per realm (index realm-1).
export const ENCOUNTERS = [
  { battle: [['mud_wolf', 'mud_wolf'], ['bandit'], ['moths', 'mud_wolf'], ['enforcer']], hard: [['bandit', 'moths'], ['enforcer', 'mud_wolf']], elite: [['boar_king'], ['rogue_disciple']] },
  { battle: [['river_serpent', 'venom_toad'], ['outer_disciple', 'mist_thief'], ['venom_toad', 'venom_toad'], ['outer_disciple', 'river_serpent']], elite: [['twin_blade', 'twin_blade'], ['croc']] },
  { battle: [['stone_ape', 'jade_scorpion'], ['sect_hunter', 'sect_hunter'], ['jade_scorpion', 'jade_scorpion', 'stone_ape']], elite: [['bone_monk'], ['thunder_hawk']] },
  { battle: [['pill_golem', 'furnace_imp'], ['alchemist', 'pill_golem'], ['furnace_imp', 'furnace_imp', 'alchemist'],
    ['bellows_imp', 'anneal_golem'], ['tong_apprentice', 'pill_golem'], ['anneal_golem', 'tong_apprentice'], ['bellows_imp', 'alchemist']],
    elite: [['cauldron'], ['demon_alchemist'], ['anvil_sage'], ['slag_titan']] },
  { battle: [['wailing_ghost', 'soul_eater'], ['lantern_thief', 'wailing_ghost'], ['soul_eater', 'lantern_thief'],
    ['lantern_shade', 'wailing_ghost'], ['unbodied_ghost', 'lantern_thief'], ['soul_binder', 'unbodied_ghost'], ['lantern_shade', 'soul_binder']],
    elite: [['rival_bai'], ['ghost_general'], ['lamp_warden']] },
  { battle: [['heart_demon', 'illusion_fox'], ['dao_beast', 'heart_demon'], ['illusion_fox', 'illusion_fox', 'dao_beast'],
    ['sutra_ape', 'dao_sprout'], ['plagiarist', 'heart_demon'], ['dao_sprout', 'plagiarist'], ['sutra_ape', 'illusion_fox']],
    elite: [['sect_elder'], ['seed_devourer'], ['dao_examiner']] },
  { battle: [['law_enforcer', 'chain_warden'], ['gravity_beast', 'law_enforcer'], ['chain_warden', 'chain_warden', 'gravity_beast'],
    ['measure_clerk', 'due_bailiff'], ['precedent_judge', 'chain_warden'], ['due_bailiff', 'gravity_beast'], ['precedent_judge', 'law_enforcer']],
    elite: [['law_qilin'], ['gaze_enforcer', 'law_enforcer'], ['inverted_magistrate']] },
  { battle: [['domain_wraith', 'void_crane'], ['star_devourer', 'domain_wraith'], ['void_crane', 'void_crane', 'star_devourer'],
    ['mire_banner', 'boundary_warden'], ['still_pagoda', 'void_crane'], ['still_pagoda', 'domain_wraith'], ['boundary_warden', 'star_devourer']],
    elite: [['rival_bai2'], ['domain_lord'], ['cartographer']] },
  { battle: [['fate_spider', 'scribe_hand'], ['ledger_guard', 'fate_spider'], ['scribe_hand', 'scribe_hand', 'ledger_guard'],
    ['karma_mirror', 'fate_spider'], ['causality_weaver', 'doom_herald'], ['doom_herald', 'scribe_hand'], ['karma_mirror', 'causality_weaver']],
    elite: [['karmic_avatar'], ['former_self'], ['fate_loom']] },
];
