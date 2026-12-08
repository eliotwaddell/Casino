// Foes. Numbers are written at Realm-1 scale; the realm's hpMul/dmgMul scale them.
// moves: { key: { name, intent, dmg, hits, guard, st(self), stAll(all foes), debuff(player), heal, add:{id,n,to}, summon, fn, w, once } }
// pattern (cycle) | opening + pattern | ai(api, e, rng) | weighted random by w.

const A = 'attack', D = 'defend', B = 'buff', X = 'debuff', S = 'special';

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
    moves: { dance: { name: 'Mirror Dance', intent: A, dmg: 5, hits: 2, w: 2 }, vow: { name: 'Sister\'s Vow', intent: B, stAll: { might: 2 }, w: 1 } },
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
      surge: { name: 'Meridian Surge', intent: 'attackDebuff', dmg: 11, debuff: { exposed: 1 } },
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
    moves: { sting: { name: 'Sting', intent: 'attackDebuff', dmg: 4, debuff: { bleed: 2 }, w: 2 }, shell: { name: 'Jade Shell', intent: D, guard: 9, w: 1 } },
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
      crush: { name: 'Mountain Falls', intent: A, dmg: 20 },
    },
  },

  // ================= Realm 4 · Golden Hearth =================
  pill_golem: {
    name: 'Failed Pill Golem', zh: '废丹傀', glyph: '丹', hp: [42, 46],
    moves: { slam: { name: 'Slam', intent: A, dmg: 9, w: 2 }, leak: { name: 'Leaking Elixir', intent: 'defendBuff', guard: 8, heal: 6, w: 1 } },
  },
  furnace_imp: {
    name: 'Furnace Imp', zh: '炉魅', glyph: '魅', hp: [24, 28], st: { vengeance: 6 },
    moves: { cinder: { name: 'Cinders', intent: A, dmg: 4, hits: 2, w: 2 }, stoke: { name: 'Stoke', intent: B, st: { might: 2 }, w: 1 } },
  },
  alchemist: {
    name: 'Pill Sect Alchemist', zh: '丹宗丹师', glyph: '师', hp: [36, 40],
    pattern: ['tonic', 'acid', 'acid'],
    moves: { tonic: { name: 'Tonic for All', intent: B, stAll: { might: 2 }, heal: 5 }, acid: { name: 'Acid Pill', intent: 'attackDebuff', dmg: 7, debuff: { exposed: 1 } } },
  },
  cauldron: {
    name: 'Nine-Mouth Cauldron Beast', zh: '九口鼎兽', glyph: '鼎', hp: [118, 124], elite: true,
    pattern: ['swallow', 'boil', 'spew'],
    moves: {
      swallow: { name: 'Swallow Whole', intent: 'attackDefend', dmg: 8, guard: 14 },
      boil: { name: 'Boil', intent: B, st: { might: 3 } },
      spew: { name: 'Spew Slag', intent: A, dmg: 5, hits: 3, add: { id: 'curse_fated', n: 1, to: 'draw' } },
    },
  },
  demon_alchemist: {
    name: 'Demonic Alchemist', zh: '魔丹师', glyph: '魔', hp: [104, 110], elite: true,
    opening: ['brew'], pattern: ['hurl', 'brew', 'hurl', 'hurl'],
    moves: { brew: { name: 'Brew Imps', intent: 'summon', summon: 'furnace_imp' }, hurl: { name: 'Hurl Poison Pill', intent: 'attackDebuff', dmg: 9, debuff: { bleed: 3 } } },
  },
  trib_furnace: {
    name: 'Heart-Fire Furnace', zh: '心火炉', glyph: '炉', hp: 225, boss: true,
    title: 'Fourth Tribulation', lore: 'You sealed your dantian into a furnace. Heaven lights it from the inside.',
    pattern: ['stoke', 'blaze', 'smelt', 'blaze'],
    moves: {
      stoke: { name: 'Stoke the Heart-Fire', intent: 'defendBuff', guard: 16, st: { might: 3 } },
      blaze: { name: 'Blaze', intent: A, dmg: 6, hits: 2 },
      smelt: { name: 'Smelt the Unworthy', intent: 'attackDebuff', dmg: 12, add: { id: 'curse_fated', n: 2, to: 'draw' } },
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
      favor: { name: 'Heaven\'s Favor', intent: B, st: { might: 3, ward: 1 }, heal: 10 },
      dawn: { name: 'Written Dawn Sword', intent: A, dmg: 7, hits: 2 },
      ordained: { name: 'Ordained Victory', intent: A, dmg: 20 },
    },
  },
  ghost_general: {
    name: 'Drowned Ghost General', zh: '溺鬼将军', glyph: '将', hp: [132, 138], elite: true,
    opening: ['raise'], pattern: ['halberd', 'raise', 'halberd', 'drown'],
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
  trib_lantern: {
    name: 'Soul-Extinguishing Wind', zh: '灭魂风', glyph: '风', hp: 240, boss: true,
    title: 'Fifth Tribulation', lore: 'Your soul is lit. Heaven sends the wind that blows out lamps.',
    pattern: ['gust', 'howl', 'extinguish', 'gale'],
    moves: {
      gust: { name: 'Gust', intent: A, dmg: 5, hits: 3 },
      howl: { name: 'Howling Dark', intent: 'defendBuff', guard: 18, st: { might: 3 } },
      extinguish: { name: 'Extinguish', intent: 'attackDebuff', dmg: 10, debuff: { frail: 2 }, fn(api) { const sps = api.p.spirits; if (sps.length) { const s = sps.reduce((a, b) => (a.power >= b.power ? a : b)); api.sacrifice(s); api.say('The wind snuffs out a spirit.'); } } },
      gale: { name: 'Black Gale', intent: A, dmg: 18 },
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
    name: 'Nine-Mirror Fox', zh: '九镜狐', glyph: '狐', hp: [38, 42], st: { ward: 1 },
    moves: { charm: { name: 'Charm', intent: X, debuff: { sapped: 2, exposed: 1 }, w: 1 }, bite: { name: 'Illusory Bite', intent: A, dmg: 6, hits: 2, w: 2 } },
  },
  sect_elder: {
    name: 'Elder of the Clear Bell Pavilion', zh: '清钟阁长老', glyph: '老', hp: [148, 154], elite: true,
    pattern: ['decree', 'bell', 'bell', 'seal'],
    moves: {
      decree: { name: 'Righteous Decree', intent: X, debuff: { frail: 2, sapped: 2 } },
      bell: { name: 'Bell of Judgment', intent: A, dmg: 12 },
      seal: { name: 'Sealing Formation', intent: 'defendBuff', guard: 24, st: { might: 2 } },
    },
  },
  seed_devourer: {
    name: 'Seed-Devouring Worm', zh: '噬种蠕', glyph: '蠕', hp: [156, 162], elite: true, st: { regrow: 6 },
    moves: { devour: { name: 'Devour Insight', intent: 'attackDebuff', dmg: 10, w: 2, fn(api) { api.c.insight = Math.max(0, api.c.insight - 2); } }, burrow: { name: 'Burrow', intent: D, guard: 18, w: 1 } },
  },
  trib_seed: {
    name: 'Your Unwritten Reflection', zh: '无字之影', glyph: '影', hp: 265, boss: true,
    title: 'Sixth Tribulation', lore: 'When the Dao takes root, Heaven shows you the one who will strangle it: yourself.',
    pattern: ['mirror', 'strike', 'doubt', 'strike'],
    moves: {
      mirror: { name: 'Mirror Your Strength', intent: B, fn(api, e) { const m = api.p.st.might || 0; if (m > 0) api.apply(e, 'might', m, { src: e }); api.guard(14, e); } },
      strike: { name: 'Your Own Technique', intent: A, dmg: 8, hits: 2 },
      doubt: { name: 'Seed of Doubt', intent: 'attackDebuff', dmg: 10, add: { id: 'curse_demon', n: 2, to: 'draw' } },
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
    moves: { chain: { name: 'Chains', intent: A, dmg: 4, hits: 3, w: 2 }, lock: { name: 'Lock Meridians', intent: X, fn(api) { api.nextTurnQi(-1); }, dmg: 5, w: 1 } },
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
  trib_law: {
    name: 'The Twin Arbiters of Yin and Yang', zh: '阴阳二判', glyph: '判', hp: 290, boss: true,
    title: 'Seventh Tribulation', lore: 'You carry a law of your own. Heaven sends two laws that contradict it — and each other.',
    opening: ['split'], pattern: ['yin', 'yang', 'balance', 'yin', 'yang'],
    moves: {
      split: { name: 'Divide', intent: 'summon', summon: 'arbiter_shade' },
      yin: { name: 'Yin Verdict', intent: 'attackDebuff', dmg: 9, hits: 2, debuff: { sapped: 1 } },
      yang: { name: 'Yang Verdict', intent: A, dmg: 22 },
      balance: { name: 'Restore Balance', intent: 'defendBuff', guard: 25, st: { might: 3 }, heal: 15 },
    },
  },
  arbiter_shade: {
    name: 'Arbiter\'s Shade', zh: '判影', glyph: '阴', hp: [50, 54], minion: true,
    moves: { echo: { name: 'Echo Verdict', intent: A, dmg: 7 } },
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
      favor: { name: 'Heaven\'s Favor', intent: B, st: { might: 4, ward: 1 }, heal: 20 },
      dawn: { name: 'Written Dawn Sword', intent: A, dmg: 8, hits: 3 },
      domain: { name: 'Domain of the Destined', intent: 'attackDebuff', dmg: 10, debuff: { sapped: 2, exposed: 2 } },
      ordained: { name: 'Ordained Victory', intent: A, dmg: 30 },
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
  trib_domain: {
    name: 'The Sky That Falls', zh: '塌天', glyph: '天', hp: 320, boss: true,
    title: 'Eighth Tribulation', lore: 'You wrote a small world of your own. Heaven answers by dropping its own world on top of it.',
    pattern: ['crack', 'rain', 'press', 'fall'],
    moves: {
      crack: { name: 'The Sky Cracks', intent: 'defendBuff', guard: 30, st: { might: 4 } },
      rain: { name: 'Rain of Stars', intent: A, dmg: 4, hits: 5 },
      press: { name: 'Pressing Heaven', intent: 'attackDebuff', dmg: 12, debuff: { frail: 2, sapped: 1 } },
      fall: { name: 'The Sky Falls', intent: A, dmg: 34 },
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
      strike: { name: 'Your Old Technique', intent: A, dmg: 7, hits: 2 },
      resent: { name: 'Why Did You Live?', intent: 'attackDebuff', dmg: 16, debuff: { sapped: 2 } },
    },
  },
  trib_scribe: {
    name: 'The Heavenly Scribe', zh: '天书吏', glyph: '书', hp: 380, boss: true, st: { ward: 2 },
    title: 'Ninth Tribulation', lore: 'Nobody has seen the one who writes the Ledger. You are the first who could see it without being written.',
    opening: ['ink'], pattern: ['stroke', 'erase', 'stroke', 'write', 'final'],
    moves: {
      ink: { name: 'Prepare the Ink', intent: 'defendBuff', guard: 30, st: { might: 3 } },
      stroke: { name: 'Stroke of Fate', intent: A, dmg: 9, hits: 2 },
      erase: { name: 'Erase', intent: 'attackDebuff', dmg: 10, debuff: { frail: 2 }, fn(api) { const c = api.c; const pool = c.discard.filter((x) => !x.temp); if (pool.length) { const inst = api.rng.pick(pool); api.exhaustCard(inst); api.say('The Scribe erases one of your techniques.'); } } },
      write: { name: 'Write Your Death', intent: X, add: [{ id: 'curse_fated', n: 2, to: 'draw' }, { id: 'curse_brand', n: 1, to: 'draw' }], st: { might: 2 } },
      final: { name: 'The Final Stroke', intent: A, dmg: 36 },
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
  { battle: [['pill_golem', 'furnace_imp'], ['alchemist', 'pill_golem'], ['furnace_imp', 'furnace_imp', 'alchemist']], elite: [['cauldron'], ['demon_alchemist']] },
  { battle: [['wailing_ghost', 'soul_eater'], ['lantern_thief', 'wailing_ghost'], ['soul_eater', 'lantern_thief']], elite: [['rival_bai'], ['ghost_general']] },
  { battle: [['heart_demon', 'illusion_fox'], ['dao_beast', 'heart_demon'], ['illusion_fox', 'illusion_fox', 'dao_beast']], elite: [['sect_elder'], ['seed_devourer']] },
  { battle: [['law_enforcer', 'chain_warden'], ['gravity_beast', 'law_enforcer'], ['chain_warden', 'chain_warden', 'gravity_beast']], elite: [['law_qilin'], ['gaze_enforcer', 'law_enforcer']] },
  { battle: [['domain_wraith', 'void_crane'], ['star_devourer', 'domain_wraith'], ['void_crane', 'void_crane', 'star_devourer']], elite: [['rival_bai2'], ['domain_lord']] },
  { battle: [['fate_spider', 'scribe_hand'], ['ledger_guard', 'fate_spider'], ['scribe_hand', 'scribe_hand', 'ledger_guard']], elite: [['karmic_avatar'], ['former_self']] },
];
