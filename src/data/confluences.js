// Confluences 汇流 — hidden sequences of plays within one turn that trigger "killer moves".
// seq: patterns matched against the last N plays. Pattern: 'tag+tag' (all tags), '#cardId', '*', '!tag' negation.
// Tags on a play: card type, path, card tags (guard, offering, delay, summon, finisher, drain, sacrifice, echo,
// echocopy, defiance), 'free' if it cost 0. hint: shown in Codex before discovery.

export const CONFLUENCES = [
  // ---- Sword ----
  {
    id: 'cf_three_breaths', name: 'Three Breaths, One Blade', zh: '三息一剑', paths: ['sword'],
    seq: ['sword+attack', 'sword+attack', 'sword+attack'],
    hint: 'Three sword strikes without pause.', text: 'Deal 8 damage to ALL foes and gain 3 Sword Intent.',
    effect(api) { api.attackAll(8); api.apply(api.p, 'intent', 3); },
  },
  {
    id: 'cf_return_sheath', name: 'The Sword Returns to Its Sheath', zh: '剑归鞘', paths: ['sword'],
    seq: ['sword+attack', 'sword+guard', 'sword+attack'],
    hint: 'Strike, guard, strike — all with the sword.', text: 'Gain 10 Guard and 4 Sword Intent.',
    effect(api) { api.guard(10); api.apply(api.p, 'intent', 4); },
  },
  {
    id: 'cf_gathered_storm', name: 'Gathered Storm', zh: '聚雷', paths: ['sword'],
    seq: ['sword+skill', 'sword+skill', 'sword+finisher'],
    hint: 'Gather twice before you release.', text: 'The Release strikes again for half its Sword Intent.',
    effect(api, { target }) { const i = api.c.counters.lastRelease || 0; api.attack(target, 6 + 2 * i); },
  },
  {
    id: 'cf_ten_blades', name: 'Ten Blades of Dawn', zh: '十刃晓', paths: ['sword'],
    test(plays) { return plays.length >= 6 && plays.slice(-6).every((p) => p.tags.includes('attack')) && plays.length === plays.filter((p) => p.tags.includes('attack')).length; },
    hint: 'Six attacks, and nothing else, in a single turn.', text: 'Gain 2 Qi. Your next Attack is played twice.',
    effect(api) { api.qi(2); api.apply(api.p, 'echoBlade', 1); },
  },
  // ---- Blood ----
  {
    id: 'cf_blood_moon_water', name: 'Blood Moon on Still Water', zh: '血月映水', paths: ['blood'],
    seq: ['blood+offering', 'blood+offering', 'blood+attack'],
    hint: 'Twice you pay; then you strike.', text: 'Deal damage equal to twice the HP you lost this turn to ALL foes.',
    effect(api) { api.attackAll(2 * api.hpLostTurn(), { raw: true }); },
  },
  {
    id: 'cf_red_river', name: 'Red River Runs Backward', zh: '红河逆流', paths: ['blood'],
    seq: ['blood+skill', 'blood+finisher'],
    hint: 'Prepare the wound, then reap it.', text: 'Every foe\'s Bleed triggers immediately.',
    effect(api) { for (const e of api.enemies()) { const b = api.st(e, 'bleed'); if (b) api.loseHp(e, b); } },
  },
  {
    id: 'cf_vampire', name: 'The Hungry Lotus', zh: '饕莲', paths: ['blood'],
    seq: ['blood+drain', 'blood+drain'],
    hint: 'Drink twice.', text: 'Heal 6 and gain 2 Might.',
    effect(api) { api.heal(6); api.apply(api.p, 'might', 2); },
  },
  // ---- Time ----
  {
    id: 'cf_yesterday', name: 'Yesterday\'s Blade', zh: '昨日之刃', paths: ['time'],
    seq: ['echocopy', 'echocopy'],
    hint: 'Two echoes in a row.', text: 'Gain 1 Qi and add another echo of the last card to your next hand.',
    effect(api) { api.qi(1); const last = api.lastPlay(); if (last) api.c.echoNext.push({ id: last.id, temp: true, free: true, fleeting: true, echoCopy: true }); },
  },
  {
    id: 'cf_moment_hours', name: 'Moment Between Hours', zh: '时隙', paths: ['time'],
    seq: ['time+delay', 'time+delay'],
    hint: 'Set two moments waiting.', text: 'Everything on your timeline moves 1 turn sooner and gains 50% damage.',
    effect(api) {
      const due = [];
      for (const it of api.c.timeline) { if (it.data && it.data.dmg) it.data.dmg = Math.round(it.data.dmg * 1.5); it.in--; if (it.in <= 0) due.push(it); }
      api.c.timeline = api.c.timeline.filter((x) => x.in > 0);
      for (const it of due) api.schedule(0, it.label, it.src, it.data);
    },
  },
  {
    id: 'cf_closed_loop', name: 'Closed Loop', zh: '闭环', paths: ['time'],
    seq: ['#ti_rewind', '*'],
    hint: 'Rewind, then replay.', text: 'Draw 2.',
    effect(api) { api.draw(2); },
  },
  // ---- Soul ----
  {
    id: 'cf_procession', name: 'Lantern Procession', zh: '灯行', paths: ['soul'],
    seq: ['summon', 'summon', 'summon'],
    hint: 'Three calls into the dark.', text: 'Empower all spirits by 1. They act.',
    effect(api) { api.empower(1); api.actSpirits(1); },
  },
  {
    id: 'cf_ghost_tomorrow', name: 'Ghost of Tomorrow', zh: '明日之鬼', paths: ['soul', 'time'],
    seq: ['soul+summon', 'time+delay'],
    hint: 'A spirit, then a promise.', text: 'Summon a Former Self.',
    effect(api) { api.summon('former', 1); },
  },
  {
    id: 'cf_last_light', name: 'Last Light of the Lantern', zh: '灯尽', paths: ['soul'],
    seq: ['sacrifice', 'soul+attack'],
    hint: 'Burn a soul, then strike.', text: 'Deal 20 damage to ALL foes.',
    effect(api) { api.attackAll(20); },
  },
  // ---- Hybrids ----
  {
    id: 'cf_crimson_edge', name: 'Crimson Edge', zh: '血刃', paths: ['blood', 'sword'],
    seq: ['blood+offering', 'sword+attack'],
    hint: 'Pay in blood, then cut.', text: 'Apply Bleed equal to twice your Edge to the target, and Drain-heal 3.',
    effect(api, { target }) { api.apply(target, 'bleed', Math.max(2, 2 * api.edge())); api.heal(3); },
  },
  {
    id: 'cf_feast_ghosts', name: 'Feast of Ghosts', zh: '鬼宴', paths: ['blood', 'soul'],
    seq: ['blood+offering', 'soul+summon'],
    hint: 'Feed the dead your blood.', text: 'Your spirits gain +2 power. They drink: each foe gets 3 Bleed.',
    effect(api) { api.empower(2); api.applyAll('bleed', 3); },
  },
  {
    id: 'cf_severed_moment', name: 'Severed Moment', zh: '断刻', paths: ['time', 'sword'],
    seq: ['time+skill', 'sword+finisher'],
    hint: 'Stop time; release the blade.', text: 'Regain all the Sword Intent you just released.',
    effect(api) { const i = api.c.counters.lastRelease || 0; if (i) api.apply(api.p, 'intent', i); },
  },
  {
    id: 'cf_blade_spirits', name: 'Spirit Blades', zh: '灵剑', paths: ['soul', 'sword'],
    seq: ['soul+summon', 'sword+attack', 'sword+attack'],
    hint: 'A spirit watches two cuts.', text: 'Every spirit becomes a blade: each deals 4 damage per power to a random foe.',
    effect(api) { for (const sp of api.p.spirits) api.damage(null, 4 * sp.power); },
  },
  {
    id: 'cf_iron_breath', name: 'Iron Breath', zh: '铁息', paths: ['neutral'],
    seq: ['guard', 'guard', 'guard'],
    hint: 'Three defenses in one breath.', text: 'Gain 1 Fortify and 8 Guard.',
    effect(api) { api.guard(8); api.apply(api.p, 'fortify', 1); },
  },
  {
    id: 'cf_defiance', name: 'I Refuse', zh: '我不服', paths: ['neutral'],
    seq: ['defiance', 'defiance'],
    hint: 'Defy Heaven twice in a single breath.', text: 'Gain 3 Gaze. Deal 1 damage for every point of Gaze to ALL foes.',
    effect(api) { api.gaze(3); api.attackAll(api.gazeNow() / api.potency); },
  },
  {
    id: 'cf_five_phases', name: 'Five Rivers Become One', zh: '五河归一', paths: ['neutral'],
    test(plays) { const s = new Set(plays.map((p) => p.tags[1])); s.delete('neutral'); s.delete('curse'); return s.size >= 4; },
    hint: 'Four different paths in a single turn.', text: 'Gain 3 Qi, draw 3, and 5 Gaze.',
    effect(api) { api.qi(3); api.draw(3); api.gaze(5); },
  },
  {
    id: 'cf_fortune_wheel', name: 'Heaven\'s Wheel Turns', zh: '天轮转', paths: ['fortune'],
    seq: ['fortune+omen', 'fortune+omen', 'fortune+omen'],
    hint: 'Three omens read in sequence.', text: 'Gain 3 Luck and 1 Qi.',
    effect(api) { api.apply(api.p, 'luck', 3); api.qi(1); },
  },
  // ---- Fortune ----
  {
    id: 'cf_heaven_miscounts', name: 'Heaven Loses Count', zh: '天算有失', paths: ['fortune'],
    test(plays) { return plays.filter((p) => p.tags.includes('omen')).length >= 5; },
    hint: 'Read five omens in a single turn.', text: 'Double your Luck (gain at most 10).',
    effect(api) { api.apply(api.p, 'luck', Math.min(10, api.st(api.p, 'luck'))); },
  },
  // ---- Fortune hybrids ----
  {
    id: 'cf_gamblers_blade', name: 'The Gambler\'s Blade', zh: '赌徒之剑', paths: ['fortune', 'sword'],
    seq: ['fortune+omen', 'sword+attack'],
    hint: 'Read an omen, then cut.', text: 'Gain Sword Intent equal to your Luck (at most 8).',
    effect(api) { const l = Math.min(8, api.st(api.p, 'luck')); if (l) api.apply(api.p, 'intent', l); },
  },
  {
    id: 'cf_blood_wager', name: 'Blood on the Table', zh: '血注', paths: ['fortune', 'blood'],
    seq: ['blood+offering', 'fortune+omen'],
    hint: 'Stake your blood on the dice.', text: 'Gain Luck equal to the HP you lost this turn (at most 6), and heal 3.',
    effect(api) { const l = Math.min(6, api.hpLostTurn()); if (l) api.apply(api.p, 'luck', l); api.heal(3); },
  },
  {
    id: 'cf_fixed_tomorrow', name: 'Tomorrow Is Already Won', zh: '明日已定', paths: ['fortune', 'time'],
    seq: ['time+delay', 'fortune+omen'],
    hint: 'Set tomorrow waiting, then cast the lots.', text: 'Your next 2 Omens are certain to succeed.',
    effect(api) { api.apply(api.p, 'rigged', 2); },
  },
  // ---- Phase 5 ----
  {
    id: 'cf_held_breath', name: 'Two Breaths Held', zh: '屏息两回', paths: ['sword'],
    seq: ['sword+skill', 'sword+skill', 'sword+attack+!finisher'],
    hint: 'Hold your breath twice, then cut once — without Releasing.', text: 'Gain 8 Honed and 2 Sword Intent.',
    effect(api) { api.apply(api.p, 'honed', 8); api.apply(api.p, 'intent', 2); },
  },
  {
    id: 'cf_ripe_hour', name: 'The Hour Is Ripe', zh: '时至', paths: ['sword', 'time'],
    seq: ['patient', 'patient'],
    hint: 'Two techniques that waited, loosed together.', text: 'Deal 10 damage to ALL foes and gain 6 Honed.',
    effect(api) { api.attackAll(10); api.apply(api.p, 'honed', 6); },
  },
  {
    id: 'cf_blood_clock', name: 'Blood Water-Clock', zh: '血漏', paths: ['blood', 'time'],
    seq: ['offering', 'delay'],
    hint: 'Pay in blood, then set a moment waiting.', text: 'Next turn, heal the HP you lost this turn (at most 15).',
    effect(api) {
      const h = Math.min(15, api.hpLostTurn());
      if (h > 0) api.schedule(1, `Blood Water-Clock (${h})`, { type: 'conf', id: 'cf_blood_clock' }, { h });
    },
    onDelay(api, d) { api.heal(d.h, api.p, { raw: true }); },
  },
  {
    id: 'cf_fox_fire', name: 'Fox-Fire Divination', zh: '狐火问卜', paths: ['fortune', 'soul'],
    seq: ['omen', 'summon'],
    hint: 'Read an omen, then call a spirit.', text: 'Empower all spirits by 1 (by 2 if you hold 5+ Luck).',
    effect(api) { api.empower(api.st(api.p, 'luck') >= 5 ? 2 : 1); },
  },
  {
    id: 'cf_fortune_turns', name: 'Misfortune Runs Its Course', zh: '否极泰来', paths: ['fortune'],
    test(plays, c) { return c && c.counters.omenTurnNo === c.turn && (c.counters.omenTurnFails || 0) >= 3; },
    hint: 'Fail three omens in a single turn.', text: 'Your next 2 Omens are certain to succeed. Gain 1 Qi.',
    effect(api) { api.apply(api.p, 'rigged', 2); api.qi(1); },
  },
  // ---- Body ----
  {
    id: 'cf_hammer_anvil', name: 'Hammer Meets Anvil', zh: '锤砧相击', paths: ['body'],
    seq: ['body+guard', 'body+guard', 'body+attack'],
    hint: 'Brace twice, then strike from the body.', text: 'Gain 3 Tempering, and deal damage equal to half your Guard to ALL foes.',
    effect(api) { api.apply(api.p, 'tempering', 3); const g = Math.floor(api.p.guard / 2); if (g > 0) api.attackAll(g, { raw: true }); },
  },
  // ---- Body hybrids ----
  {
    id: 'cf_bell_blade', name: 'The Bell Rings Beneath the Blade', zh: '钟下剑鸣', paths: ['body', 'sword'],
    seq: ['body+guard', 'sword+attack'],
    hint: 'Stand like a bell, then cut.', text: 'Gain 3 Retort for each Edge (at least 3).',
    effect(api) { api.apply(api.p, 'retort', 3 * Math.max(1, api.edge())); },
  },
  {
    id: 'cf_blood_temper', name: 'Quenched in Blood', zh: '血淬', paths: ['body', 'blood'],
    seq: ['offering', 'body+attack'],
    hint: 'Bleed first, then strike with the body.', text: 'Gain Tempering equal to the HP you lost this turn (at most 6).',
    effect(api) { const t = Math.min(6, api.hpLostTurn()); if (t > 0) api.apply(api.p, 'tempering', t); },
  },
  {
    id: 'cf_mountain_gate', name: 'Guardian of the Mountain Gate', zh: '山门守灵', paths: ['body', 'soul'],
    seq: ['summon', 'body+guard'],
    hint: 'Call a spirit, then stand your ground.', text: 'Empower all spirits by 1 and gain 4 Iron Bones.',
    effect(api) { api.empower(1); api.apply(api.p, 'ironBones', 4); },
  },
];
