// Events, third volume: one cluster per late realm (Golden Hearth → Fate Severer), each built on that realm's idea and
// on the second-wave foes of src/data/enemies.js. Same schema as events.js (see its header comment).
// Moral choices are priced honestly: the righteous road usually costs something now, the demonic one later.
import { RELICS } from './relics.js';

const leave = { text: 'Walk on.', hint: '', do: () => 'You leave it behind.' };

/** Gain a specific relic, or a rolled one of `rar` if already owned. Returns a phrase. */
function giftOr(a, id, rar) {
  if (RELICS[id] && !a.hasRelic(id)) return a.relic(id);
  const rid = a.rollRelic(rar);
  return rid ? a.relic(rid) : `${a.stones(60)} spirit stones`;
}
/** Gain a pill (or stones if the pouch is full). Returns a phrase. */
function pillOr(a, id) { return a.pill(id) || `${a.stones(40)} spirit stones (your pill pouch is full)`; }
function hasLosableRelic(a) { return a.run.relics.some((id) => RELICS[id] && !['starter', 'special'].includes(RELICS[id].rarity)); }
function loseRelic(a) {
  const own = a.run.relics.filter((id) => RELICS[id] && !['starter', 'special'].includes(RELICS[id].rarity));
  if (!own.length) return null;
  const id = a.r.pick(own);
  a.run.relics.splice(a.run.relics.indexOf(id), 1);
  return RELICS[id].name;
}
function purgeCurses(a, max = 99) { let n = 0; while (n < max && a.removeCard((d) => d.path === 'curse')) n++; return n; }
const mainOrAny = (a) => { const p = a.mainPath(); return p && p !== 'neutral' ? p : undefined; };

export const EVENTS3 = [
  // ======================================================================= Golden Hearth (4)
  {
    id: 'ev3_smith_wager', title: 'The Ninth Anvil', zh: '九砧', glyph: '砧', realms: [4, 5],
    pages: { start: { text: 'A smith works a black anvil in a roadside forge. The bellows are pumped by six chained apprentices, thin as tongs. "Anything you want forged," he says, "my boys will forge. They work cheap. They have no choice."', choices: [
      { text: (a) => `Commission a blade: ${a.scaledStones(50)} stones.`, hint: 'Lose stones, refine 2 techniques, +1 Infamy', cond: (a) => a.hasStones(50), do: (a) => { a.stones(-50); a.infamy(1); return { prompt: 'refine', count: 2, text: 'The work is superb. You try not to look at their wrists.' }; } },
      { text: (a) => `Buy one apprentice's freedom: ${a.scaledStones(90)} stones.`, hint: 'Lose stones, +1 Renown, gain a pill. He will remember', cond: (a) => a.hasStones(90), do: (a) => { a.stones(-90); a.renown(1); a.flag('ev3_smiths', 'one'); a.schedule(a.realm + 2, 'ev3_forge_debt'); return `The smith shrugs and unlocks one chain. The boy presses ${pillOr(a)} into your hand and runs.`; } },
      { text: 'Break every chain.', hint: 'Elite battle (Smith of the Ninth Anvil), +2 Renown. They will remember', do: (a) => { a.renown(2); a.flag('ev3_smiths', 'all'); a.schedule(a.realm + 2, 'ev3_forge_debt'); a.chronicle('Broke the chains at the Ninth Anvil.'); return { fight: { enemies: ['anvil_sage'], kind: 'elite' } }; } },
      leave,
    ] } },
  },
  {
    id: 'ev3_forge_debt', title: 'Iron Repays Iron', zh: '铁债', glyph: '锭', forced: true,
    pages: { start: { text: (a) => (a.flag('ev3_smiths') === 'all'
      ? 'Six smiths in clean aprons block the road, grinning. Their wrists are scarred where the chains were. "We opened our own forge," says the eldest. "Your first order is on the house. So is every other."'
      : 'A young smith flags you down. You do not recognise him until he shows you the old scar on his wrist. "One of six. The other five are still at the anvil. I couldn\'t buy them out. But I can pay you."'), choices: [
      { text: 'Accept their masterwork.', hint: (a) => (a.flag('ev3_smiths') === 'all' ? 'Gain Twice-Forged Ingot (or a rare treasure)' : 'Gain an uncommon treasure'), do: (a) => (a.flag('ev3_smiths') === 'all' ? `They hand you ${giftOr(a, 'twice_forged_ingot', 'rare')}, still warm.` : `He gives you ${giftOr(a, 'heavy_cauldron_lid', 'uncommon')}. It is not his best work. It is his only work.`) },
      { text: 'Ask them to temper your techniques.', hint: (a) => `Refine ${a.flag('ev3_smiths') === 'all' ? 3 : 1} random technique(s)`, do: (a) => `They work through the night. ${a.refineRandom(a.flag('ev3_smiths') === 'all' ? 3 : 1)} of your techniques come out of the quench sharper.` },
      { text: 'Tell them to free the others instead.', hint: '+2 Renown', do: (a) => { a.renown(2); return 'They look at each other, then nod. Somewhere a smith is about to have a very bad day.'; } },
    ] } },
  },
  {
    id: 'ev3_slag_heap', title: 'The Mountain of Failed Pills', zh: '废丹山', glyph: '渣', realms: [4, 5],
    pages: { start: { text: 'Behind the Pill Sect\'s walls rises a mountain of slag: a thousand years of failed refinements, still faintly warm. Something huge sleeps inside it, breathing smoke. Scavengers pick the edges for half-melted techniques.', choices: [
      { text: 'Dig through the slag.', hint: 'Lose 15% HP: choose a sealed uncommon technique', do: (a) => { a.hpPct(-0.15); return { reward: { cards: a.cardChoices({ rarity: 'uncommon', n: 3, sealedOk: true }) } }; } },
      { text: 'Feed a technique of your own to the heap.', hint: 'Remove a technique, gain a pill', do: (a) => ({ prompt: 'remove', text: `The slag swallows it and spits out ${pillOr(a)}. Alchemy is mostly accounting.` }) },
      { text: 'Wake what sleeps inside.', hint: 'Elite battle (Slag Titan), gain a rare treasure', do: (a) => ({ fight: { enemies: ['slag_titan'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }) },
      leave,
    ] } },
  },
  {
    id: 'ev3_bellows_village', title: 'The Village That Breathes Fire', zh: '鼓风村', glyph: '鼓', realms: [4, 4],
    pages: { start: { text: 'A mining village whose forges never cool. Their secret: bellows imps, bound in clay jars, that burn a year of a villager\'s life for every day of fire. The headman is old at thirty. "Without them we starve," he says. "With them we die. Which would you choose?"', choices: [
      { text: 'Smash the jars and fight what comes out.', hint: 'Battle (two Bellows Imps). +2 Renown, the village loses its living', do: (a) => { a.renown(2); a.chronicle('Freed a village from its bellows imps — and from its forges.'); return { fight: { enemies: ['bellows_imp', 'bellows_imp'], kind: 'battle' } }; } },
      { text: 'Teach them to work the forge with Qi instead.', hint: '−10% Max HP, +1 Renown, refine a technique', do: (a) => { const n = Math.max(1, Math.round(a.run.maxHp * 0.1)); a.maxHp(-n); a.renown(1); return { prompt: 'refine', text: `It takes ${n} years of your own vitality to open their meridians. Their fires burn cleaner. So, oddly, do yours.` }; } },
      { text: 'Buy the jars.', hint: (a) => `Lose ${a.scaledStones(60)} stones, gain Heavy Cauldron Lid (or a treasure), +2 Infamy`, cond: (a) => a.hasStones(60), do: (a) => { a.stones(-60); a.infamy(2); return `The headman weeps with relief and takes your money. You carry the imps away to burn someone else's years, and ${giftOr(a, 'heavy_cauldron_lid', 'uncommon')} besides.`; } },
      leave,
    ] } },
  },

  // ======================================================================= Lantern Soul (5)
  {
    id: 'ev3_lamp_market', title: 'Night Market of Lamps', zh: '灯市', glyph: '灯', realms: [5, 6],
    pages: { start: { text: 'Under a moonless sky, a market of paper lamps. Each holds a soul, priced by brightness. A child\'s lamp, cheap and dim, flickers on the bottom shelf. The Warden of Ten Thousand Lamps watches every sale.', choices: [
      { text: (a) => `Buy the child's lamp and let it go: ${a.scaledStones(40)} stones.`, hint: 'Lose stones, +2 Renown, remove up to 2 Afflictions', cond: (a) => a.hasStones(40), do: (a) => { a.stones(-40); a.renown(2); const n = purgeCurses(a, 2); return `You open the lamp. The little light circles you once and goes up${n ? `, taking ${n} affliction${n > 1 ? 's' : ''} with it` : ''}.`; } },
      { text: (a) => `Buy the brightest soul for yourself: ${a.scaledStones(100)} stones.`, hint: 'Lose stones, choose a Soul technique, gain Lantern of the Long Vigil (or a rare treasure), +3 Infamy', cond: (a) => a.hasStones(100), do: (a) => { a.stones(-100); a.infamy(3); a.forbidden(); a.unlockPath('soul'); a.chronicle('Bought a soul at the Night Market of Lamps.'); return { reward: { cards: a.cardChoices({ path: 'soul', n: 3 }), relic: a.hasRelic('vigil_lantern') ? a.rollRelic('rare') : 'vigil_lantern' } }; } },
      { text: 'Smash the shelves.', hint: 'Elite battle (Warden of Ten Thousand Lamps), +2 Renown, +4 Gaze', do: (a) => { a.renown(2); a.gaze(4); return { fight: { enemies: ['lamp_warden'], kind: 'elite' } }; } },
      leave,
    ] } },
  },
  {
    id: 'ev3_soul_ransom', title: 'Ransom of the Bound', zh: '赎魂', glyph: '赎', realms: [5, 6],
    pages: { start: { text: 'A hermit sits by a river with a dozen souls on threads, like fish on a line. "Travellers who drowned here," he says. "They belong to whoever holds the thread. Want to hold it? Or want to pay to cut it?"', choices: [
      { text: 'Pay in years to cut the threads.', hint: '−10 Max HP, +2 Renown. They will remember', do: (a) => { a.maxHp(-10); a.renown(2); a.flag('ev3_ransom', 'freed'); a.schedule(a.realm + 2, 'ev3_ransom_returns'); return 'Each thread costs you a little life to cut. The souls drift downstream, toward wherever souls go.'; } },
      { text: 'Kill the hermit.', hint: 'Battle (Soul-Binding Hermit). Kill him and the souls go free; kill them and he grows', do: () => ({ fight: { enemies: ['soul_binder', 'unbodied_ghost'], kind: 'battle' } }) },
      { text: 'Buy the threads and keep the souls.', hint: 'Gain Paper Effigy of the Ancestors (or a treasure) and a pill, +3 Infamy. They will remember', do: (a) => { a.infamy(3); a.forbidden(); a.flag('ev3_ransom', 'kept'); a.schedule(a.realm + 2, 'ev3_ransom_returns'); a.chronicle('Bought a dozen drowned souls on threads.'); return `The hermit hands over the threads, ${giftOr(a, 'paper_effigy', 'uncommon')} and ${pillOr(a)}. The souls tug gently, all night.`; } },
      leave,
    ] } },
  },
  {
    id: 'ev3_ransom_returns', title: 'The Drowned Remember', zh: '溺魂归', glyph: '溺', forced: true,
    pages: { start: { text: (a) => (a.flag('ev3_ransom') === 'kept'
      ? 'The threads you bought have worn thin. One night they snap — and a dozen drowned souls stand around your fire, dripping. Some of them have learned to be shadows.'
      : 'At a dangerous ford, the water goes still under your feet. A dozen pale faces look up from the riverbed, and hold you up all the way across.'), choices: [
      { text: 'Fight them off.', hint: 'Elite battle, gain a rare treasure', cond: (a) => a.flag('ev3_ransom') === 'kept', do: (a) => ({ fight: { enemies: ['unbodied_ghost', 'lantern_shade'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }) },
      { text: 'Let them take back what you bought.', hint: 'Lose a random treasure, −2 Infamy', cond: (a) => a.flag('ev3_ransom') === 'kept' && hasLosableRelic(a), do: (a) => { const n = loseRelic(a); a.infamy(-2); return `They take ${n} and go downstream at last.`; } },
      { text: 'Thank them.', hint: 'Heal to full, gain a pill', cond: (a) => a.flag('ev3_ransom') !== 'kept', do: (a) => { a.hpPct(1); return `On the far bank you find ${pillOr(a)} and feel lighter than you have in years.`; } },
      { text: 'Ask them what they saw beneath the river.', hint: 'Choose a rare Soul technique', cond: (a) => a.flag('ev3_ransom') !== 'kept', do: (a) => { a.unlockPath('soul'); return { reward: { cards: a.cardChoices({ path: 'soul', rarity: 'rare', n: 3 }) } }; } },
    ] } },
  },

  // ======================================================================= Dao Seed (6)
  {
    id: 'ev3_sutra_window', title: 'The Ape at the Window', zh: '窗下猿', glyph: '猿', realms: [6, 7],
    pages: { start: { text: 'Beneath the window of a ruined sutra hall squats an ape with white eyebrows. It has listened to lectures for three hundred years; the monks are long gone. It looks at you as if waiting for the next one.', choices: [
      { text: 'Give it a lecture.', hint: 'Remove a technique, +1 Renown', do: (a) => { a.renown(1); return { prompt: 'remove', text: 'You explain one of your techniques so thoroughly that you understand you never needed it. The ape nods slowly.' }; } },
      { text: 'Ask it to lecture you.', hint: 'Refine 2 techniques, gain Inner Doubt', do: (a) => { a.curse('curse_doubt'); return { prompt: 'refine', count: 2, text: 'It cannot speak. It shows you instead. Some of what it shows you, you wish you could unsee.' }; } },
      { text: 'Take its seat by force.', hint: 'Battle (the Ape and a stolen sprout), +1 Infamy, gain an uncommon treasure', do: (a) => { a.infamy(1); return { fight: { enemies: ['sutra_ape', 'dao_sprout'], kind: 'battle', after: { relic: a.rollRelic('uncommon') } } }; } },
      leave,
    ] } },
  },
  {
    id: 'ev3_examination', title: 'The Examination of the Seed', zh: '道试', glyph: '试', realms: [6, 7],
    pages: { start: { text: 'Once a century the Examiner of the Seed holds court on a mountaintop. Candidates who pass are written into the Ledger as Sages. Candidates who fail are not written at all. You, of course, were never written in the first place.', choices: [
      { text: 'Sit the examination honestly.', hint: '50%: choose a rare technique of your path. Otherwise refine 1 technique and gain Inner Doubt', do: (a) => {
        if (a.r.chance(0.5)) return { reward: { cards: a.cardChoices({ rarity: 'rare', n: 3, path: mainOrAny(a) }) } };
        a.curse('curse_doubt');
        return { prompt: 'refine', text: '"Insufficient." The word follows you down the mountain, but so does what you learned.' };
      } },
      { text: 'Bribe a proctor for the answers.', hint: (a) => `Lose ${a.scaledStones(70)} stones, +2 Infamy, refine 3 random techniques`, cond: (a) => a.hasStones(70), do: (a) => { a.stones(-70); a.infamy(2); return `You pass with honours. ${a.refineRandom(3)} techniques sharpen with answers you did not earn.`; } },
      { text: 'Examine the Examiner.', hint: 'Elite battle, +6 Gaze, gain Seed Blown From Another Garden (or a treasure)', do: (a) => { a.gaze(6); return { fight: { enemies: ['dao_examiner'], kind: 'elite', after: { relic: a.hasRelic('wild_seed') ? a.rollRelic('rare') : 'wild_seed' } } }; } },
      leave,
    ] } },
  },
  {
    id: 'ev3_stolen_seed', title: 'A Seed in the Wrong Garden', zh: '错园之种', glyph: '芽', realms: [6, 6],
    pages: { start: { text: 'In a farmer\'s turnip field, a Dao Seed has taken root — someone else\'s, torn out in a duel and flung here. It is already putting out tendrils, and the farmer\'s children have started to understand things no child should.', choices: [
      { text: 'Graft it onto your own Seed.', hint: 'Gain Seed Blown From Another Garden (or a treasure), gain a Heart Demon', do: (a) => { a.curse('curse_demon'); a.forbidden(); return `Two Daos argue inside you for a week. Neither wins. You keep ${giftOr(a, 'wild_seed', 'uncommon')}.`; } },
      { text: 'Find its owner and return it.', hint: '−15% HP, +3 Renown, choose a technique', do: (a) => { a.hpPct(-0.15); a.renown(3); a.chronicle('Returned a stolen Dao Seed to its owner.'); return { reward: { cards: a.cardChoices({ rarity: 'uncommon', n: 3 }) } }; } },
      { text: 'Pull it up before it grows.', hint: 'Battle (two Sprouts), +6 Max HP', do: (a) => { a.maxHp(6); return { fight: { enemies: ['dao_sprout', 'dao_sprout'], kind: 'battle' } }; } },
      leave,
    ] } },
  },

  // ======================================================================= Law Bearer (7)
  {
    id: 'ev3_unjust_statute', title: 'The Debtor\'s Statute', zh: '债律', glyph: '律', realms: [7, 8],
    pages: { start: { text: 'In this county, a Law of the Ordinance is carved on the gate: DEBT UNPAID IS LIFE FORFEIT. A Bailiff of Due Process is about to apply it to a weaver who owes eleven stones. The crowd agrees it is the law.', choices: [
      { text: 'Uphold the law.', hint: 'Gain stones and +1 Renown (the lawful approve). Gain Karmic Debt', do: (a) => { const n = a.stones(50); a.renown(1); a.curse('curse_debt'); return `The bailiff pays you ${n} stones for your "assistance". The weaver does not look at you. That is the last thing she does.`; } },
      { text: 'Pay her debt.', hint: (a) => `Lose ${a.scaledStones(30)} stones, +1 Renown`, cond: (a) => a.hasStones(30), do: (a) => { a.stones(-30); a.renown(1); return 'The bailiff accepts the payment with perfect courtesy. Due process has been served. Tomorrow there will be another debtor.'; } },
      { text: 'Rewrite the clause with your own Law.', hint: '+8 Gaze, gain Mirror of Equal Law (or a treasure). The new law will spread', cond: (a) => !!a.run.law, do: (a) => { a.gaze(8); a.forbidden(); a.schedule(a.realm + 1, 'ev3_statute_returns'); a.chronicle('Rewrote a statute of the Ordinance.'); return `You lay your hand on the gate and the words crawl into a new order. The bailiff stares at the stone, then at ${giftOr(a, 'equal_law_mirror', 'uncommon')} in your hand.`; } },
      { text: 'Break the law, and the bailiff.', hint: 'Battle (Bailiff and Clerk), +2 Renown, +4 Gaze', do: (a) => { a.renown(2); a.gaze(4); return { fight: { enemies: ['due_bailiff', 'measure_clerk'], kind: 'battle' } }; } },
    ] } },
  },
  {
    id: 'ev3_statute_returns', title: 'Your Law, Spreading', zh: '律行', glyph: '律', forced: true,
    pages: { start: { text: (a) => (a.run.infamy > a.run.renown
      ? 'The clause you carved has spread county to county — but it has been read in your spirit. Creditors are now the ones whose lives are forfeit. The new judges want to thank you. The old ones want you dead.'
      : 'Three counties now carve your clause on their gates. Nobody knows your name; they call it "the Wanderer\'s Mercy". A Clerk of the Measured Hand has come to audit it.'), choices: [
      { text: 'Defend the clause.', hint: 'Elite battle (Magistrate of the Inverted Law), gain a rare treasure', do: (a) => ({ fight: { enemies: ['inverted_magistrate'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }) },
      { text: 'Let them amend it.', hint: '−10 Gaze, refine 2 random techniques', do: (a) => { a.gaze(-10); return `A compromise, carefully worded. Your own techniques feel more precise for it (${a.refineRandom(2)} refined).`; } },
      { text: 'Accept the gratitude.', hint: 'Gain a pill and stones', cond: (a) => a.run.renown >= a.run.infamy, do: (a) => `Petitioners leave gifts at your camp: ${pillOr(a)} and ${a.stones(60)} stones.` },
    ] } },
  },
  {
    id: 'ev3_law_scales', title: 'Weighed by the Measured Hand', zh: '称量', glyph: '量', realms: [7, 8],
    pages: { start: { text: 'A Clerk of the Measured Hand blocks a mountain pass with a set of brass scales. "Cultivators above a certain weight pay toll. Your techniques," it sniffs, "are overweight."', choices: [
      { text: 'Lighten your load.', hint: '−8% Max HP, remove 2 techniques', do: (a) => { const n = Math.max(1, Math.round(a.run.maxHp * 0.08)); a.maxHp(-n); return { prompt: 'remove', count: 2, text: `The clerk takes ${n} years and two techniques, and stamps your forehead PASSED.` }; } },
      { text: 'Put a thumb on the scale.', hint: '+2 Infamy, gain a pill and stones', do: (a) => { a.infamy(2); return `The clerk never notices. You walk on with ${pillOr(a)} and ${a.stones(40)} stones of its toll box.`; } },
      { text: 'Demand to be weighed by a higher law.', hint: 'Battle (Clerk and Judge of Precedent), gain an uncommon treasure', do: (a) => ({ fight: { enemies: ['measure_clerk', 'precedent_judge'], kind: 'battle', after: { relic: a.rollRelic('uncommon') } } }) },
      leave,
    ] } },
  },

  // ======================================================================= Domain Lord (8)
  {
    id: 'ev3_border_dispute', title: 'A Valley Between Domains', zh: '两域之间', glyph: '界', realms: [8, 9],
    pages: { start: { text: 'Two minor Domain Lords have unfurled their small worlds over the same green valley. Where the domains overlap, rivers run uphill and the villagers age twice each day. Both lords send a Warden of the Boundary Stone to ask whose side you are on.', choices: [
      { text: 'Mediate: fold the overlap into your own Domain.', hint: '−15% HP, +2 Renown, gain World in a Teacup (or a treasure)', do: (a) => { a.hpPct(-0.15); a.renown(2); return `For a day and a night you hold the valley in your own world while the lords sign a treaty. They gift you ${giftOr(a, 'teacup_world', 'uncommon')}.`; } },
      { text: 'Side with the stronger lord.', hint: 'Battle (the weaker lord\'s Pagoda and Warden), gain stones', do: (a) => { a.stones(40); return { fight: { enemies: ['still_pagoda', 'boundary_warden'], kind: 'battle' } }; } },
      { text: 'Annex the valley for yourself.', hint: 'Elite battle (Cartographer of Stolen Lands), +3 Infamy, +6 Gaze, gain Map of Conquered Lands (or a treasure)', do: (a) => { a.infamy(3); a.gaze(6); a.forbidden(); return { fight: { enemies: ['cartographer'], kind: 'elite', after: { relic: a.hasRelic('conquest_map') ? a.rollRelic('rare') : 'conquest_map' } } }; } },
      leave,
    ] } },
  },
  {
    id: 'ev3_drowned_banner', title: 'The Banner of a Sunken Domain', zh: '沉域之旗', glyph: '旗', realms: [8, 9],
    pages: { start: { text: 'A lake that was once a Domain. In its centre a war-banner still stands upright above the water, and the drowned lord\'s soldiers still drill on the lakebed, waiting for an order no one will give.', choices: [
      { text: 'Give the order to disband.', hint: '+2 Renown, heal 30% HP, remove an Affliction', do: (a) => { a.renown(2); a.hpPct(0.3); const n = purgeCurses(a, 1); return `The drowned salute, and go still for good. The lake turns clear${n ? ', and so does something in you' : ''}.`; } },
      { text: 'Take the banner and the army with it.', hint: '+10 Max HP, +2 Infamy, gain a Heart Demon', do: (a) => { a.maxHp(10); a.infamy(2); a.curse('curse_demon'); a.forbidden(); return 'They follow you out of the lake, unseen. You feel taller. You hear marching when you sleep.'; } },
      { text: 'Pull the banner down.', hint: 'Battle (the Banner and a Wraith), gain a rare treasure', do: (a) => ({ fight: { enemies: ['mire_banner', 'domain_wraith'], kind: 'battle', after: { relic: a.rollRelic('rare') } } }) },
      leave,
    ] } },
  },

  // ======================================================================= Fate Severer (9)
  {
    id: 'ev3_herald_hour', title: 'The Appointed Hour', zh: '定时', glyph: '时', realms: [9, 9],
    pages: { start: { text: 'A figure in a bell-shaped hat rings a handbell three times at your camp. "By the Ledger: you die at the hour of the ox, the ninth day hence. I merely announce." It waits, politely, to see what you will do with the information.', choices: [
      { text: 'Accept the hour, and spend the days well.', hint: '−12% Max HP, −15 Gaze, refine 3 random techniques', do: (a) => { const n = Math.max(1, Math.round(a.run.maxHp * 0.12)); a.maxHp(-n); a.gaze(-15); return `Heaven stops watching a man already written off. You lose ${n} years to the Ledger, and use the quiet to perfect ${a.refineRandom(3)} techniques.`; } },
      { text: 'Give your hour to someone else.', hint: '+3 Infamy, gain Karmic Debt, gain a rare treasure', do: (a) => { a.infamy(3); a.curse('curse_debt'); a.forbidden(); a.chronicle('Gave your appointed hour to a stranger.'); return `The Herald writes another name. Somewhere a stranger will die at the hour of the ox. In exchange, Heaven's clerk leaves ${giftOr(a, 'consequence_knot', 'rare')}.`; } },
      { text: 'Kill the Herald before it reaches the fourth toll.', hint: 'Battle (Herald and Weaver), +6 Gaze, gain a pill', do: (a) => { a.gaze(6); a.pill(); return { fight: { enemies: ['doom_herald', 'causality_weaver'], kind: 'battle' } }; } },
    ] } },
  },
  {
    id: 'ev3_loom_weaver', title: 'The Loom of Ten Thousand Threads', zh: '万缕命机', glyph: '机', realms: [9, 9],
    pages: { start: { text: 'In a hall at the edge of the world, a loom weaves by itself. Every thread is a fate. You find your own: not a thread at all, but a gap in the cloth, through which the light comes.', choices: [
      { text: 'Reweave the threads around your gap.', hint: 'Transform 3 techniques', do: () => ({ prompt: 'transform', count: 3, text: 'You tug at the threads that touch you. Everything you know comes out of the loom a little different.' }) },
      { text: 'Cut the loom free of its threads.', hint: 'Elite battle (Loom of Ten Thousand Threads), +8 Gaze, gain Scissors of the Last Seamstress (or a treasure)', do: (a) => { a.gaze(8); return { fight: { enemies: ['fate_loom'], kind: 'elite', after: { relic: a.hasRelic('severing_scissors') ? a.rollRelic('rare') : 'severing_scissors' } } }; } },
      { text: 'Weave a thread for a nameless child.', hint: 'Lose a random treasure, +3 Renown, heal to full, remove all Afflictions', cond: (a) => hasLosableRelic(a), do: (a) => { const n = loseRelic(a); a.renown(3); a.hpPct(1); const k = purgeCurses(a); return `You unpick ${n} and spin it into the cloth. Somewhere a child who was going to die young will not. You feel clean${k ? ` (${k} afflictions gone)` : ''}.`; } },
      leave,
    ] } },
  },
  {
    id: 'ev3_karma_mirror', title: 'The Mirror of Retribution', zh: '报应镜', glyph: '镜', realms: [8, 9],
    pages: { start: { text: (a) => `A bronze mirror stands on a battlefield no one remembers. In it you see everyone you have killed in this life — ${a.run.stats.kills} of them — standing in a patient line behind you.`, choices: [
      { text: 'Atone.', hint: (a) => `Lose ${a.scaledStones(Math.min(150, 2 * a.run.stats.kills))} stones (or what you have), −10 Gaze, remove up to 2 Afflictions`, do: (a) => { const want = Math.min(150, 2 * a.run.stats.kills); const pay = Math.min(a.run.stones, a.scaledStones(want)); a.run.stones -= pay; a.gaze(-10); const n = purgeCurses(a, 2); return `You pay ${pay} stones for rites, one by one down the line. The line grows a little shorter${n ? `, and ${n} affliction${n > 1 ? 's' : ''} lift` : ''}.`; } },
      { text: 'Shatter it.', hint: 'Battle (Mirror of Retribution and a Fate Spider), gain a rare treasure', do: (a) => ({ fight: { enemies: ['karma_mirror', 'fate_spider'], kind: 'battle', after: { relic: a.rollRelic('rare') } } }) },
      { text: 'Stare until the dead look away.', hint: (a) => (a.run.renown >= a.run.infamy ? 'Gain +8 Max HP' : 'Gain Karmic Debt, choose a rare technique'), do: (a) => {
        if (a.run.renown >= a.run.infamy) { a.maxHp(8); return 'They look away first. You have nothing to apologise for — or at least, less than most.'; }
        a.curse('curse_debt');
        return { reward: { cards: a.cardChoices({ rarity: 'rare', n: 3 }) } };
      } },
      leave,
    ] } },
  },
];
