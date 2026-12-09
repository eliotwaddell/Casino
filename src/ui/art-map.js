// Which silhouette illustrates what. Names refer to game-icons.net icons (CC BY 3.0), vendored by
// `node tools/build-icons.mjs` into src/ui/icons.js. Add a name here, rerun the tool, and it is included.

export const ENEMY_ART = {
  mud_wolf: 'wolf-head', bandit: 'hood', moths: 'butterfly', enforcer: 'mailed-fist', boar_king: 'boar',
  rogue_disciple: 'swordman', trib_fever: 'fluffy-flame', river_serpent: 'snake', outer_disciple: 'fencer',
  venom_toad: 'frog', mist_thief: 'ninja-head', twin_blade: 'dervish-swords', croc: 'croc-jaws',
  trib_meridian: 'sea-serpent', stone_ape: 'gorilla', jade_scorpion: 'scorpion', sect_hunter: 'bowman',
  bone_monk: 'monk-face', thunder_hawk: 'eagle-head', trib_jade: 'rock-golem', pill_golem: 'golem-head',
  furnace_imp: 'imp', alchemist: 'round-potion', cauldron: 'cauldron', demon_alchemist: 'potion-of-madness',
  trib_furnace: 'furnace', wailing_ghost: 'ghost', soul_eater: 'leeching-worm', lantern_thief: 'hooded-figure',
  rival_bai: 'sun-priest', ghost_general: 'samurai-helmet', drowned: 'floating-ghost', trib_lantern: 'tornado',
  heart_demon: 'devil-mask', dao_beast: 'unicorn', illusion_fox: 'fox-head', sect_elder: 'wizard-face',
  seed_devourer: 'worm-mouth', trib_seed: 'two-shadows', law_enforcer: 'custodian-helmet',
  gravity_beast: 'toad-teeth', chain_warden: 'crossed-chains', law_qilin: 'lion', trib_law: 'yin-yang',
  arbiter_shade: 'shadow-follower', domain_wraith: 'grim-reaper', star_devourer: 'sperm-whale',
  void_crane: 'paper-crane', rival_bai2: 'imperial-crown', domain_lord: 'crowned-skull', trib_domain: 'meteor-impact',
  fate_spider: 'hanging-spider', scribe_hand: 'evil-hand', ledger_guard: 'bordered-shield',
  karmic_avatar: 'all-seeing-eye', former_self: 'ghost-ally', trib_scribe: 'quill-ink', the_ledger: 'evil-book',
  gaze_enforcer: 'bolt-eye', righteous_avenger: 'bell-shield', demon_assassin: 'hooded-assassin',
  // realms 4–9, second wave
  bellows_imp: 'imp-laugh', anneal_golem: 'metal-golem-head', tong_apprentice: 'striking-clamps', anvil_sage: 'anvil-impact',
  living_blade: 'flying-dagger', slag_titan: 'lava', lantern_shade: 'shadow-grasp', unbodied_ghost: 'spectre',
  soul_binder: 'puppet', bound_soul: 'haunting', lamp_warden: 'asian-lantern', soul_lamp: 'candle-light',
  sutra_ape: 'monkey', dao_sprout: 'ground-sprout', plagiarist: 'scroll-quill', dao_examiner: 'teacher',
  measure_clerk: 'weight', due_bailiff: 'police-officer-head', precedent_judge: 'gavel', inverted_magistrate: 'tarot-20-judgement',
  mire_banner: 'tower-flag', still_pagoda: 'pagoda', boundary_warden: 'stone-tower', cartographer: 'treasure-map',
  boundary_stone: 'stone-pile', karma_mirror: 'mirror-mirror', causality_weaver: 'spider-web', doom_herald: 'death-note',
  fate_loom: 'spinning-wheel', fate_thread: 'sewing-string',
  // second tribulations (one per realm is chosen each life)
  trib_night: 'night-sky', trib_tide: 'high-tide', trib_effigy: 'stone-bust', trib_elixir: 'pill-drop', trib_ferryman: 'paper-boat',
  trib_frost: 'frozen-orb', trib_statute: 'stone-wheel', trib_maw: 'black-hole-bolas', trib_shears: 'shears',
};

/** Fallbacks for enemies without an entry: first keyword found in the id or name wins. */
export const ENEMY_KEYWORDS = [
  ['wolf', 'wolf-head'], ['hound', 'wolf-head'], ['dog', 'wolf-head'], ['fox', 'fox-head'], ['boar', 'boar'],
  ['ape', 'gorilla'], ['monkey', 'gorilla'], ['tiger', 'lion'], ['lion', 'lion'], ['qilin', 'unicorn'],
  ['serpent', 'snake'], ['snake', 'snake'], ['dragon', 'dragon-head'], ['croc', 'croc-jaws'], ['toad', 'frog'], ['frog', 'frog'],
  ['spider', 'hanging-spider'], ['scorpion', 'scorpion'], ['moth', 'butterfly'], ['beetle', 'scarab-beetle'], ['worm', 'worm-mouth'], ['leech', 'leeching-worm'],
  ['hawk', 'eagle-head'], ['crane', 'paper-crane'], ['bird', 'eagle-head'], ['whale', 'sperm-whale'], ['kun', 'sperm-whale'], ['fish', 'fish-monster'],
  ['ghost', 'ghost'], ['wraith', 'grim-reaper'], ['shade', 'shadow-follower'], ['shadow', 'shadow-follower'], ['spirit', 'floating-ghost'], ['soul', 'floating-ghost'],
  ['demon', 'devil-mask'], ['imp', 'imp'], ['golem', 'golem-head'], ['puppet', 'golem-head'], ['colossus', 'rock-golem'], ['statue', 'rock-golem'],
  ['furnace', 'furnace'], ['cauldron', 'cauldron'], ['forge', 'anvil'], ['smith', 'anvil'], ['flame', 'fluffy-flame'], ['fire', 'fluffy-flame'],
  ['mirror', 'mirror-mirror'], ['chain', 'crossed-chains'], ['book', 'evil-book'], ['ledger', 'evil-book'], ['scribe', 'quill-ink'], ['brush', 'quill-ink'],
  ['hand', 'evil-hand'], ['eye', 'all-seeing-eye'], ['karma', 'all-seeing-eye'], ['thread', 'hanging-spider'], ['fate', 'hanging-spider'],
  ['law', 'custodian-helmet'], ['judge', 'yin-yang'], ['arbiter', 'yin-yang'], ['warden', 'custodian-helmet'], ['guard', 'bordered-shield'],
  ['domain', 'crowned-skull'], ['lord', 'crowned-skull'], ['king', 'crowned-skull'], ['general', 'samurai-helmet'], ['soldier', 'samurai-helmet'],
  ['storm', 'tornado'], ['wind', 'tornado'], ['star', 'falling-star'], ['sky', 'meteor-impact'], ['thunder', 'heavy-lightning'], ['lightning', 'heavy-lightning'],
  ['alchemist', 'round-potion'], ['pill', 'round-potion'], ['monk', 'monk-face'], ['elder', 'wizard-face'], ['sage', 'wizard-face'],
  ['assassin', 'hooded-assassin'], ['thief', 'ninja-head'], ['bandit', 'bandit'], ['hunter', 'bowman'], ['archer', 'bowman'],
  ['disciple', 'fencer'], ['sword', 'swordman'], ['blade', 'dervish-swords'], ['cultivator', 'swordman'],
];
export const ENEMY_DEFAULT = 'hooded-figure';

export const PLAYER_ART = 'meditation';

export const SPIRIT_ART = {
  wisp: 'candle-flame', sentinel: 'bordered-shield', ghost: 'ghost', moth: 'butterfly', lantern: 'asian-lantern',
  ancestor: 'wizard-face', shade: 'shadow-follower', former: 'ghost-ally', serpent: 'snake',
};

export const PATH_ART = {
  sword: 'pointy-sword', blood: 'drop', time: 'hourglass', soul: 'asian-lantern', fortune: 'clover', body: 'muscle-up',
  neutral: 'ink-swirl', curse: 'chained-heart',
};

export const TYPE_ART = { attack: 'crossed-swords', skill: 'bordered-shield', power: 'book-aura', method: 'book-aura', curse: 'chained-heart' };

export const NODE_ART = {
  battle: 'crossed-swords', elite: 'horned-skull', event: 'scroll-unfurled', secret: 'open-treasure-chest',
  market: 'coins', rest: 'campfire', enforcer: 'bolt-eye', ambush: 'hooded-assassin', trib: 'heavy-lightning',
};

export const INTENT_ART = {
  attack: 'pointy-sword', defend: 'bordered-shield', buff: 'upgrade', debuff: 'poison-bottle',
  attackDefend: 'pointy-sword', attackDebuff: 'pointy-sword', attackBuff: 'pointy-sword', defendBuff: 'bordered-shield',
  summon: 'ghost-ally', special: 'magic-swirl', unknown: 'magic-swirl', severed: 'scissors', stunned: 'knocked-out-stars',
};

export const UI_ART = {
  hp: 'heart-drop', gaze: 'semi-closed-eye', deck: 'card-pickup', draw: 'card-draw', discard: 'card-discard', exhaust: 'burning-book',
  smelt: 'anvil', sever: 'scissors', chronicle: 'scroll-quill', ink: 'quill-ink', law: 'law-star', domain: 'castle', seed: 'sprout',
  decree: 'contract',
};

// Heavenly Decrees (run modifiers chosen before a life).
export const DECREE_ART = {
  fat_purses: 'money-stack', narrow_hand: 'open-palm', strife: 'crossed-swords', ceaseless_road: 'horizon-road',
  watching_sky: 'eye-of-horus', glass_bones: 'glass-heart', empty_bowl: 'bowl-of-rice', hasty_foe: 'fist',
  one_road: 'road', burning_incense: 'incense',
};

export const PILL_ART = {
  blood_knit: 'heart-bottle', iron_bone: 'bone-knife', gather_qi: 'water-drop', clear_mind: 'brain', wild_blood: 'fist',
  flaw_powder: 'cracked-shield', limp_mist: 'poison-cloud', thunder_fire: 'lightning-flame', stillness: 'imprisoned',
  marrow_wash: 'water-splash', veil: 'eye-shield', enlightenment: 'lotus-flower', nirvana: 'fire-flower',
  void_step: 'ghost', primal_qi: 'aura', demon_blood: 'bleeding-heart',
  bitter_ash: 'burning-embers', gambler_pill: 'two-coins', fortune_pill: 'coins-pile', borrowed_time: 'stopwatch',
  bone_shatter: 'broken-shield', severance_pill: 'card-burn', nine_turns: 'sun-radiations', heaven_defy: 'hand-of-god',
};
export const PILL_DEFAULT = 'pill';

export const RELIC_ART = {
  willow_pendant: 'willow-tree', clan_seal: 'wax-seal', bloodstone: 'ring', cracked_hourglass: 'empty-hourglass',
  bone_lantern: 'old-lantern', gourd: 'sake-bottle', whetstone: 'stone-block', tassel: 'feather-necklace',
  iron_lotus: 'lotus', twin_fish: 'double-fish', plum_branch: 'tree-branch', leech_jar: 'snake-jar', sand_pouch: 'pouch-with-beads',
  incense: 'candle-flame', stone_purse: 'shiny-purse', ninefold_bell: 'ringing-bell', spear_tip: 'spear-feather',
  crimson_seal: 'stamper', water_clock: 'sundial', bone_flute: 'pan-flute', abacus: 'abacus', tortoise: 'turtle-shell',
  furnace_core: 'fire-bowl', umbrella: 'umbrella', mirror_lives: 'shinto-shrine-mirror', fate_nail: 'nails', phoenix: 'feather',
  ink_deaths: 'quill-ink', ledger_corner: 'scroll-unfurled', seven_star: 'polar-star', dragon_bone: 'backbone-shell',
  heart_lamp: 'lantern-flame', sundial: 'sundial', red_thread: 'sewing-needle', golden_toad: 'frog', lopsided_coin: 'coinflip',
  beckoning_cat: 'cat', quarry_scar: 'stone-sphere', stick_tube: 'tied-scroll', heaven_dice: 'dice-six-faces-five',
  ember_bellows: 'bellows', twice_forged_ingot: 'metal-bar', heavy_cauldron_lid: 'cooking-pot', paper_effigy: 'voodoo-doll',
  vigil_lantern: 'paper-lantern', bodhi_leaf: 'falling-leaf', wild_seed: 'seedling', equal_law_mirror: 'scales',
  consequence_knot: 'sewing-needle', teacup_world: 'teapot', conquest_map: 'stone-tablet', severing_scissors: 'scissors',
  twin_brush: 'paint-brush', straw_sandals: 'sandal', pawn_ticket: 'ticket', soot_kettle: 'teapot-leaves', paper_charm: 'charm',
  fork_signpost: 'direction-signs', tea_bowl: 'bowl-spiral', yin_yang_pendant: 'yin-yang', wanderer_map: 'folded-paper',
  blood_abacus: 'life-in-the-balance', hungry_gourd: 'jug', meditation_mat: 'rolled-cloth', ghost_sheath: 'scabbard',
  blood_hourglass: 'sands-of-time', thousand_cuts: 'crossed-slashes', karmic_scales: 'radial-balance', jade_slip_library: 'bookshelf',
  stolen_brush: 'quill', sky_gourd: 'night-sky', heaven_shackle: 'manacles', crown_red_rivers: 'crowned-heart',
  ledger_inkwell: 'bubbling-bowl', defiant_heart: 'heartburn',
};
export const RELIC_KEYWORDS = [
  ['sword', 'pointy-sword'], ['blade', 'pointy-sword'], ['spear', 'spear-feather'], ['bell', 'ringing-bell'], ['lamp', 'lantern-flame'],
  ['lantern', 'old-lantern'], ['mirror', 'shinto-shrine-mirror'], ['seal', 'wax-seal'], ['coin', 'coinflip'], ['dice', 'dice-six-faces-five'],
  ['bone', 'backbone-shell'], ['blood', 'drop'], ['ring', 'ring'], ['pearl', 'pearl-necklace'], ['jade', 'gem-pendant'], ['gem', 'gem-pendant'],
  ['furnace', 'fire-bowl'], ['cauldron', 'cauldron'], ['hammer', 'anvil'], ['anvil', 'anvil'], ['flame', 'candle-flame'], ['fire', 'candle-flame'],
  ['book', 'book-cover'], ['scroll', 'tied-scroll'], ['brush', 'quill-ink'], ['ink', 'quill-ink'], ['chain', 'crossed-chains'],
  ['feather', 'feather'], ['lotus', 'lotus'], ['flower', 'lotus-flower'], ['leaf', 'willow-tree'], ['tree', 'willow-tree'],
  ['eye', 'all-seeing-eye'], ['crown', 'imperial-crown'], ['star', 'polar-star'], ['moon', 'moon'], ['sun', 'sun'], ['cloud', 'fluffy-cloud'],
  ['shell', 'turtle-shell'], ['fan', 'paper-windmill'], ['banner', 'flying-flag'], ['flag', 'flying-flag'], ['key', 'pendant-key'],
  ['heart', 'heart-drop'], ['thread', 'sewing-needle'], ['needle', 'sewing-needle'], ['pouch', 'pouch-with-beads'], ['purse', 'shiny-purse'],
];
export const RELIC_DEFAULT = 'gem-pendant';

/** Extra names used directly by screens. */
export const EXTRA_ART = ['pill', 'meditation', 'dragon-head', 'scarab-beetle', 'fish-monster', 'falling-star', 'heavy-lightning'];

export const EVENT_ART = {
  ev_quiet_road: 'mountain-road', ev_beggar: 'bowl-of-rice', ev_wounded: 'hand-bandage', ev_disciple_returns: 'coins',
  ev_disciple_revenge: 'duel', ev_sect_recruit: 'ringing-bell', ev_sect_war: 'flying-flag', ev_crimson_lotus: 'lotus-flower',
  ev_spring: 'water-fountain', ev_fortune_teller: 'crystal-ball', ev_gambling: 'dice-six-faces-five', ev_bai_meeting: 'sun-priest',
  ev_bai_vengeance: 'duel', ev_former_self: 'tombstone', ev_ledger_corner: 'burning-book', ev_inheritance: 'sword-in-stone',
  ev_auction: 'gavel', ev_heart_demon: 'devil-mask', ev_village: 'huts-village', ev_heaven_speaks: 'sunbeams',
  ev_furnace: 'furnace', ev_seclusion_cave: 'cave-entrance', ev_hungry_moon: 'evil-moon', ev_star_rain: 'falling-star',
  ev_ghost_market: 'floating-ghost', ev_lantern_festival: 'paper-lantern', ev_hourglass_monk: 'hourglass', ev_tribulation_scar: 'lightning-tree',
  ev2_pill_debt: 'medicine-pills', ev2_pill_collector: 'abacus', ev2_cauldron_child: 'cauldron', ev2_furnace_tomb: 'tombstone',
  ev2_page_margin: 'scroll-quill', ev2_spurned_rebirth: 'graveyard', ev2_beneath_notice: 'semi-closed-eye', ev2_path_exchange: 'arch-bridge',
  ev2_lantern_disciple: 'lantern-flame', ev2_disciple_grown: 'swordman', ev2_lantern_ferry: 'paper-boat', ev2_enforcer_parley: 'bolt-eye',
  ev2_dao_debate: 'yin-yang', ev2_ledger_clerk: 'quill-ink', ev2_clerk_collects: 'evil-book', ev2_seed_garden: 'sprout',
  ev2_eye_upon_you: 'all-seeing-eye', ev2_law_arbiter: 'scales', ev2_lotus_pledge: 'lotus', ev2_lotus_summons: 'lotus-flower',
  ev2_bai_crown: 'imperial-crown', ev2_bai_unwritten: 'sun-priest', ev2_domain_collision: 'castle', ev2_thread_of_another: 'sewing-needle',
  ev2_heaven_fragment: 'heaven-gate', ev2_karma_scale: 'scales',
  ev3_smith_wager: 'anvil-impact', ev3_slag_heap: 'lava', ev3_bellows_village: 'bellows', ev3_forge_debt: 'metal-bar',
  ev3_lamp_market: 'asian-lantern', ev3_soul_ransom: 'haunting', ev3_ransom_returns: 'ghost-ally',
  ev3_sutra_window: 'monkey', ev3_examination: 'teacher', ev3_stolen_seed: 'plant-seed',
  ev3_unjust_statute: 'gavel', ev3_law_scales: 'weight', ev3_statute_returns: 'stone-tablet',
  ev3_border_dispute: 'stone-tower', ev3_drowned_banner: 'tower-flag',
  ev3_herald_hour: 'death-note', ev3_loom_weaver: 'spinning-wheel', ev3_karma_mirror: 'mirror-mirror',
};
export const EVENT_KEYWORDS = [
  ['village', 'huts-village'], ['temple', 'pagoda'], ['pagoda', 'pagoda'], ['shrine', 'shinto-shrine'], ['cave', 'cave-entrance'],
  ['tomb', 'tombstone'], ['grave', 'graveyard'], ['corpse', 'tombstone'], ['auction', 'gavel'], ['court', 'scales'], ['scale', 'scales'],
  ['river', 'paper-boat'], ['ferry', 'paper-boat'], ['lake', 'big-wave'], ['bridge', 'arch-bridge'], ['gate', 'heaven-gate'], ['road', 'mountain-road'],
  ['garden', 'sprout'], ['seed', 'sprout'], ['tree', 'fruit-tree'], ['herb', 'herbs-bundle'], ['spring', 'water-fountain'], ['rain', 'heavy-rain'],
  ['duel', 'duel'], ['dice', 'dice-six-faces-five'], ['gamble', 'dice-six-faces-five'], ['debt', 'coins'], ['merchant', 'coins'], ['market', 'coins'],
  ['library', 'book-cover'], ['archive', 'burning-book'], ['crystal', 'crystal-ball'], ['fortune', 'crystal-ball'], ['moon', 'evil-moon'],
  ['bell', 'ringing-bell'], ['sect', 'ringing-bell'], ['war', 'flying-flag'], ['cauldron', 'cauldron'], ['furnace', 'furnace'], ['pill', 'medicine-pills'],
  ['lantern', 'paper-lantern'], ['lotus', 'lotus-flower'], ['sword', 'sword-in-stone'], ['mirror', 'shinto-shrine-mirror'], ['eye', 'all-seeing-eye'],
  ['thread', 'sewing-needle'], ['ledger', 'evil-book'], ['clerk', 'quill-ink'], ['star', 'falling-star'], ['lightning', 'lightning-tree'], ['heaven', 'sunbeams'],
  ['ghost', 'floating-ghost'], ['demon', 'devil-mask'], ['domain', 'castle'], ['crown', 'imperial-crown'], ['beggar', 'bowl-of-rice'],
];
export const EVENT_DEFAULT = 'scroll-unfurled';

// Realm emblems: shown in place of the realm's calligraphy glyph when Chinese display is off.
export const REALM_ART = {
  kindling: 'candle-flame', vein: 'river', jade: 'crystal-growth', hearth: 'cauldron', lantern: 'lantern-flame',
  seed: 'sprout', law: 'scales', domain: 'pagoda', sever: 'scissors',
};
export const INTRO_ART = 'scroll-unfurled';
// Life outcomes (end screen and chronicle): death, sovereign, transcend (tear the Ledger).
export const END_ART = { death: 'grave-flowers', sovereign: 'laurel-crown', transcend: 'burning-book' };
