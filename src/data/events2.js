// Events, second volume: the middle and late realms (Golden Hearth → Fate Severer), consequence chains,
// Heaven's Gaze extremes, and echoes of former lives. Same schema as events.js (see its header comment).
import { NEUTRAL } from './cards/neutral.js';
import { SWORD } from './cards/sword.js';
import { BLOOD } from './cards/blood.js';
import { TIME } from './cards/time.js';
import { SOUL } from './cards/soul.js';
import { FORTUNE } from './cards/fortune.js';
import { RELICS } from './relics.js';
import { LAWS } from './fate.js';

const ALL_CARDS = () => Object.fromEntries([...NEUTRAL, ...SWORD, ...BLOOD, ...TIME, ...SOUL, ...FORTUNE].map((c) => [c.id, c]));
const REALM_NAMES = ['', 'Kindling', 'Flowing Vein', 'Jade Bone', 'Golden Hearth', 'Lantern Soul', 'Dao Seed', 'Law Bearer', 'Domain Lord', 'Fate Severer'];
const PATH_NAMES = { sword: 'Sword', blood: 'Blood', time: 'Time', soul: 'Soul', fortune: 'Fortune' };

const leave = { text: 'Walk on.', hint: '', do: () => 'You leave it behind.' };

/** Gain a relic of a rarity (falls back to stones if none remain). Returns a phrase. */
function gift(a, rar) {
  const id = a.rollRelic(rar);
  const n = id ? a.relic(id) : null;
  return n || `${a.stones(60)} spirit stones`;
}
/** Gain a specific relic, or a rolled one of `rar` if already owned. */
function giftOr(a, id, rar) { return a.hasRelic(id) || !RELICS[id] ? gift(a, rar) : a.relic(id); }
/** Lose a random non-starter treasure. Returns its name or null. */
function loseRelic(a) {
  const own = a.run.relics.filter((id) => RELICS[id] && RELICS[id].rarity !== 'starter' && RELICS[id].rarity !== 'special');
  if (!own.length) return null;
  const id = a.r.pick(own);
  a.run.relics.splice(a.run.relics.indexOf(id), 1);
  return RELICS[id].name;
}
function hasLosableRelic(a) { return a.run.relics.some((id) => RELICS[id] && RELICS[id].rarity !== 'starter' && RELICS[id].rarity !== 'special'); }
/** Remove every affliction. Returns how many. */
function purgeCurses(a, max = 99) { let n = 0; while (n < max && a.removeCard((d) => d.path === 'curse')) n++; return n; }
/** Distinct, still-existing, non-curse card ids a former life held. */
function pastCards(a) {
  const C = ALL_CARDS();
  const deck = (a.pastLife && a.pastLife.deck) || [];
  return deck.filter((c, i) => C[c.id] && C[c.id].path !== 'curse' && deck.findIndex((x) => x.id === c.id) === i);
}
function lostMaxHp(a, p) { const n = Math.max(1, Math.round(a.run.maxHp * p)); a.maxHp(-n); return n; }

export const EVENTS2 = [
  // ======================================================================= Golden Hearth (4)
  {
    id: 'ev2_pill_debt', title: 'Credit at the Tide Market', zh: '潮市赊丹', glyph: '赊', realms: [4, 5],
    pages: { start: { text: 'Auntie Qian of the Tide Market caravan weighs you with one glance. "A Hearth that new still leaks. I have a Furnace-Sealing Pill. You pay later. Everybody pays later."', choices: [
      { text: 'Take the pill on credit.', hint: '+14 Max HP, heal to full. The debt comes due in two realms', do: (a) => { a.maxHp(14); a.hpPct(1); a.flag('ev2_debt', 'pill'); a.schedule(a.realm + 2, 'ev2_pill_collector'); a.chronicle('Took a Furnace-Sealing Pill on credit from the Tide Market.'); return 'It tastes of iron and honey. Your furnace stops leaking. Somewhere, an abacus clicks.'; } },
      { text: 'Take a treasure on credit.', hint: 'Gain an uncommon treasure. The debt comes due in two realms', do: (a) => { const n = gift(a, 'uncommon'); a.flag('ev2_debt', 'relic'); a.schedule(a.realm + 2, 'ev2_pill_collector'); return `She wraps ${n} in oilcloth and writes your name in a very small book.`; } },
      { text: (a) => `Buy it outright: ${a.scaledStones(80)} stones.`, hint: 'Lose stones, +8 Max HP', cond: (a) => a.hasStones(80), do: (a) => { a.stones(-80); a.maxHp(8); return '"No credit?" She looks almost hurt. "How unusual. How boring."'; } },
      leave,
    ] } },
  },
  {
    id: 'ev2_pill_collector', title: 'The Abacus Clicks', zh: '讨债', glyph: '债', forced: true,
    pages: { start: { text: 'A man with a ledger-sized abacus strapped to his back falls into step beside you. "Auntie Qian sends her regards. And the interest."', choices: [
      { text: (a) => `Pay ${a.scaledStones(120)} stones.`, hint: 'Lose stones. Debt settled', cond: (a) => a.hasStones(120), do: (a) => { a.stones(-120); a.flag('ev2_debt', 'paid'); a.renown(1); return 'He clicks three beads and bows. "The caravan remembers good customers." So does everyone else.'; } },
      { text: 'Pay in flesh.', hint: '−15% Max HP', do: (a) => { const n = lostMaxHp(a, 0.15); a.flag('ev2_debt', 'flesh'); return `He takes it the old way: ${n} years of vitality, drawn out through the palm. He is very polite about it.`; } },
      { text: 'Pay with a treasure.', hint: 'Lose a random treasure', cond: (a) => hasLosableRelic(a), do: (a) => { const n = loseRelic(a); a.flag('ev2_debt', 'paid'); return `He appraises ${n} at a fraction of its worth. Debtors never set the price.`; } },
      { text: 'Default.', hint: 'Elite battle, +2 Infamy, +Karmic Debt', do: (a) => { a.infamy(2); a.curse('curse_debt'); a.flag('ev2_debt', 'default'); return { fight: { enemies: a.realm >= 6 ? ['sect_elder'] : ['demon_alchemist'], kind: 'elite' } }; } },
    ] } },
  },
  {
    id: 'ev2_cauldron_child', title: 'The Living Pill', zh: '人丹', glyph: '丹', realms: [4, 6],
    pages: { start: { text: 'A Crimson Lotus alchemist tends a cauldron the size of a hut. Inside, on a bed of herbs, a child sleeps — raised for nine years on medicine to become a single Hearth-Opening Pill. "Ready by dawn," he says. "Would you like to bid?"', choices: [
      { text: 'Smash the cauldron.', hint: 'Elite battle, +3 Renown, +2 Gaze', do: (a) => { a.renown(3); a.gaze(2); a.chronicle('Smashed a Crimson Lotus pill-cauldron and freed the child inside.'); return { fight: { enemies: ['demon_alchemist'], kind: 'elite' } }; } },
      { text: (a) => `Buy the pill: ${a.scaledStones(70)} stones.`, hint: 'Lose stones, +20 Max HP, +3 Infamy, +4 Gaze', cond: (a) => a.hasStones(70), do: (a) => { a.stones(-70); a.maxHp(20); a.infamy(3); a.gaze(4); a.forbidden(); a.chronicle('Swallowed a pill made of a child.'); return 'It is the most potent thing you have ever swallowed. You do not sleep well for a while.'; } },
      { text: 'Offer your own blood in the child\'s place.', hint: '−12 Max HP, +2 Renown, refine 2 techniques', do: (a) => { a.maxHp(-12); a.renown(2); return { prompt: 'refine', count: 2, text: 'The alchemist shrugs: a pill is a pill. Your blood boils in the cauldron, and something in your own furnace burns cleaner for it. The child wakes and runs.' }; } },
      leave,
    ] } },
  },
  {
    id: 'ev2_furnace_tomb', title: 'Tomb of the Nine-Fire Alchemist', zh: '九火丹师墓', glyph: '墓', realms: [4, 5], secret: true,
    pages: { start: { text: 'Behind a sealed door, a furnace still burns — fed for three thousand years by nothing at all. Its master sits cross-legged before it, dust where his eyes should be. The fire turns toward you like a hungry animal.', choices: [
      { text: 'Feed it two techniques.', hint: 'Transform 2 techniques, then 1 random technique is refined', do: (a) => { a.refineRandom(1); return { prompt: 'transform', count: 2, text: 'The furnace roars. What comes out is not what went in.' }; } },
      { text: 'Kneel and accept the inheritance.', hint: 'Lose 20% HP: choose a sealed rare technique', do: (a) => { a.hpPct(-0.2); return { reward: { cards: a.cardChoices({ rarity: 'rare', n: 3, sealedOk: true }) } }; } },
      { text: 'Pry the core out of the furnace.', hint: 'Elite battle against its guardian. Gain Bronze Furnace Core (or another treasure)', do: (a) => ({ fight: { enemies: ['cauldron'], kind: 'elite', after: { relic: a.hasRelic('furnace_core') ? a.rollRelic('rare') : 'furnace_core' } } }) },
    ] } },
  },
  {
    id: 'ev2_page_margin', title: 'The Margins of the Page', zh: '页边', glyph: '页', realms: [4, 9], cond: (r) => r.livesBefore >= 3,
    pages: { start: { text: (a) => `In meditation you unfold the Unwritten Page. Its margins are no longer blank: ${a.run.livesBefore} tally marks, each in a different hand — all of them yours. Every return leaves something behind.`, choices: [
      { text: 'Read the oldest marks.', hint: (a) => `Refine up to ${Math.min(4, a.run.livesBefore)} random techniques`, do: (a) => { const n = a.refineRandom(Math.min(4, a.run.livesBefore)); return n ? `Lessons from dead hands: ${n} techniques sharpen.` : 'You already know everything they had to teach.'; } },
      { text: 'Count your deaths.', hint: (a) => `+${Math.min(16, 2 * a.run.livesBefore)} Max HP`, do: (a) => { a.maxHp(Math.min(16, 2 * a.run.livesBefore)); return 'Your body remembers each death, and declines to repeat them.'; } },
      { text: 'Write a line of your own.', hint: '+10 Gaze, choose a sealed rare technique', do: (a) => { a.gaze(10); a.forbidden(); return { reward: { cards: a.cardChoices({ rarity: 'rare', n: 3, sealedOk: true }) } }; } },
    ] } },
  },
  {
    id: 'ev2_spurned_rebirth', title: 'Tomb of the Heaven-Spurned', zh: '天弃者墓', glyph: '弃', realms: [4, 8], secret: true, weight: 0.3,
    cond: (r) => r.constitution !== 'spurned',
    pages: { start: { text: 'A tomb with no name, only a warning chiselled by Heaven itself: STRUCK FROM THE LEDGER. Inside, the bones of a cultivator whose marrow still burns black. They could become yours. Everything you were born with would be burned away.', choices: [
      { text: 'Take the spurned marrow.', hint: 'Your constitution becomes Heaven-Spurned Physique (+1 Qi every turn, all Gaze gains doubled). +10 Gaze, gain Heaven\'s Brand', do: (a) => { a.run.constitution = 'spurned'; a.gaze(10); a.curse('curse_brand'); a.forbidden(); a.chronicle('Took the marrow of the Heaven-Spurned.'); return 'Your old body burns out of you like a fever breaking. You are stronger. You are hated. The sky has a new favorite target.'; } },
      { text: 'Grind the bones for their remaining fire.', hint: '+8 Max HP, refine 1 technique', do: (a) => { a.maxHp(8); return { prompt: 'refine', text: 'A safer theft. The dead do not object.' }; } },
      { text: 'Seal the tomb again.', hint: '−6 Gaze', do: (a) => { a.gaze(-6); return 'Some doors are best closed from the outside.'; } },
    ] } },
  },
  {
    id: 'ev2_beneath_notice', title: 'Beneath Notice', zh: '天不见', glyph: '隐', realms: [4, 9], weight: 0.8, cond: (r) => r.gaze <= 10,
    pages: { start: { text: 'Heaven\'s attention slides past you as if you were furniture. In a city of the righteous, the Clear Bell sutra vault stands guarded by men — and by nothing that truly watches. You could walk in. You could walk away just as unremarked.', choices: [
      { text: 'Study in the vault for a season.', hint: 'Refine 2 techniques, +6 Gaze', do: (a) => { a.gaze(6); return { prompt: 'refine', count: 2, text: 'No one thinks to ask who you are. That, too, is a kind of power.' }; } },
      { text: 'Rob the vault blind.', hint: 'Gain a rare treasure, +3 Infamy, +12 Gaze', do: (a) => { a.infamy(3); a.gaze(12); return `You leave with ${gift(a, 'rare')}. Only afterwards does the sky seem to turn its head.`; } },
      { text: 'Stay forgotten.', hint: '+6 Max HP, heal 25% HP', do: (a) => { a.maxHp(6); a.hpPct(0.25); return 'You live a quiet month as nobody. It is the first rest you have had in several lifetimes.'; } },
    ] } },
  },
  {
    id: 'ev2_path_exchange', title: 'The Exchange of Roads', zh: '易道', glyph: '易', realms: [4, 5], weight: 0.25,
    cond: (r) => Object.values(r.paths || {}).some((v) => v >= 4),
    pages: { start: { text: (a) => `At a crossroads stands a stall with no merchant, only a sign: ROADS EXCHANGED. NO RETURNS. You feel the ${PATH_NAMES[a.mainPath()] || 'chosen'} path in you like a river — and understand you could pour all of it out, and drink another.`, choices: [
      ...['sword', 'blood', 'time', 'soul', 'fortune'].map((p) => ({
        text: `Trade your road for the ${PATH_NAMES[p]} path.`,
        hint: `Every technique of your main path becomes a random ${PATH_NAMES[p]} technique (the first is rare). +8 Gaze`,
        cond: (a) => !!a.mainPath() && a.mainPath() !== p && a.mainPath() !== 'neutral',
        do: (a) => {
          const old = a.mainPath();
          let n = 0;
          while (a.removeCard((d) => d.path === old)) n++;
          a.run.paths[old] = 0;
          a.unlockPath(p);
          const got = [];
          for (let k = 0; k < n; k++) {
            const ids = a.cardChoices({ path: p, n: 1, rarity: k === 0 ? 'rare' : undefined });
            const id = ids[0] || a.cardChoices({ path: 'neutral', n: 1 })[0];
            if (id) got.push(a.card(id));
          }
          a.gaze(8);
          a.chronicle(`Exchanged the ${PATH_NAMES[old] || old} path for the ${PATH_NAMES[p]} path.`);
          return `You pour out ${n} techniques of ${PATH_NAMES[old] || old}. In their place: ${got.join(', ') || 'silence'}. Your hands feel like someone else's, for a while.`;
        },
      })),
      leave,
    ] } },
  },

  // ======================================================================= Lantern Soul (5)
  {
    id: 'ev2_lantern_disciple', title: 'The Lamplighter\'s Orphan', zh: '点灯孤女', glyph: '徒', realms: [5, 6], cond: (r) => !r.flags.ev2_disciple,
    pages: { start: { text: 'A girl of ten follows you for three days. She can see your soul lantern; no mortal should. "Teach me," she says, "or I will just keep following." Her own lantern is small, and very bright.', choices: [
      { text: 'Take her as your disciple, and teach her truly.', hint: 'Give her a technique (remove one), +1 Renown. She will return', do: (a) => { a.flag('ev2_disciple', 'kind'); a.renown(1); a.schedule(a.realm + 2, 'ev2_disciple_grown'); a.chronicle('Took the lamplighter\'s orphan as a disciple.'); return { prompt: 'remove', text: 'You teach her something you know, and find you no longer need it.' }; } },
      { text: 'Take her as a servant who copies your manuals.', hint: 'Duplicate a technique, +1 Infamy. She will return', do: (a) => { a.flag('ev2_disciple', 'harsh'); a.infamy(1); a.schedule(a.realm + 2, 'ev2_disciple_grown'); return { prompt: 'duplicate', text: 'She copies by lantern light until her fingers bleed. She does not complain. She remembers.' }; } },
      { text: 'Burn her lantern into yours.', hint: 'Choose a Soul technique, +6 Max HP, +3 Infamy, +Heart Demon', do: (a) => { a.flag('ev2_disciple', 'eaten'); a.infamy(3); a.maxHp(6); a.curse('curse_demon'); a.unlockPath('soul'); a.forbidden(); return { reward: { cards: a.cardChoices({ path: 'soul', n: 3 }) } }; } },
      { text: 'Send her away.', hint: '', do: () => 'She stops following on the fourth day. You are mostly relieved.' },
    ] } },
  },
  {
    id: 'ev2_disciple_grown', title: 'The Disciple Returns', zh: '徒归', glyph: '徒', forced: true,
    pages: {
      start: {
        text: (a) => (a.flag('ev2_disciple') === 'harsh'
          ? 'She is grown now, and her lantern burns with a cold blue flame. She is not alone — the people behind her wear masks. "You taught me what a person is worth," she says. "I sold you for exactly that much."'
          : a.run.infamy > a.run.renown
            ? 'She is grown now. She has heard the stories about you, and she has come to see if they are true. Behind her, a Righteous Alliance avenger waits for her word.'
            : 'She finds you at your lowest hour — bleeding, outnumbered, far from home — and steps between you and the dark as though she has been practicing for years. She has.'),
        choices: [
          { text: 'Fight your way out.', hint: 'Elite battle (assassin), gain a treasure', cond: (a) => a.flag('ev2_disciple') === 'harsh', do: () => ({ fight: { enemies: ['demon_assassin'], kind: 'elite' } }) },
          { text: 'Let her take what she was paid to take.', hint: 'Lose a random treasure', cond: (a) => a.flag('ev2_disciple') === 'harsh' && hasLosableRelic(a), do: (a) => { const n = loseRelic(a); return `She takes ${n} and does not look back. You trained her well.`; } },
          { text: 'Tell her the truth.', hint: 'Refine 2 random techniques, −1 Infamy', cond: (a) => a.flag('ev2_disciple') !== 'harsh' && a.run.infamy > a.run.renown, do: (a) => { a.infamy(-1); const n = a.refineRandom(2); a.chronicle('Told your disciple the truth.'); return `She listens to all of it. She sends the avenger away. Before leaving, she corrects your forms the way you once corrected hers (${n} refined).`; } },
          { text: 'Silence her before she speaks.', hint: 'Elite battle, +3 Infamy', cond: (a) => a.flag('ev2_disciple') !== 'harsh' && a.run.infamy > a.run.renown, do: (a) => { a.infamy(3); a.forbidden(); a.chronicle('Killed your own disciple.'); return { fight: { enemies: ['righteous_avenger'], kind: 'elite' } }; } },
          { text: 'Accept her help.', hint: 'Heal 40% HP, gain an uncommon treasure', cond: (a) => a.flag('ev2_disciple') !== 'harsh' && a.run.infamy <= a.run.renown, do: (a) => { a.hpPct(0.4); return `Together you walk out of the dark. She presses ${gift(a, 'uncommon')} into your hand: "Master's share."`; } },
          { text: 'Send her home where it is safe.', hint: '+2 Renown, remove up to 2 Afflictions', cond: (a) => a.flag('ev2_disciple') !== 'harsh' && a.run.infamy <= a.run.renown, do: (a) => { a.renown(2); const n = purgeCurses(a, 2); return `She argues. You win, barely. Her lantern-light lingers on you for days${n ? `, burning away ${n} affliction${n > 1 ? 's' : ''}` : ''}.`; } },
        ],
      },
    },
  },
  {
    id: 'ev2_lantern_ferry', title: 'The Ferry of Unlit Lanterns', zh: '灯渡', glyph: '渡', realms: [5, 7], requires: 'echoes', cond: (r) => !!r.pastLife,
    pages: { start: { text: (a) => `The ferryman of the Lantern River poles toward you with a single passenger: a lantern painted with your face, its flame nearly out. "Yours," he says. "From the life that reached ${REALM_NAMES[a.pastLife ? a.pastLife.realm : 1]} and ended ${a.pastLife && a.pastLife.deathBy ? 'at the hands of ' + a.pastLife.deathBy : 'quietly'}. It never reached the far shore."`, choices: [
      { text: 'Relight it with your own soul.', hint: '−8 Max HP: gain a refined technique your former self knew', cond: (a) => pastCards(a).length > 0, do: (a) => {
        a.maxHp(-8);
        const C = ALL_CARDS();
        const pool = pastCards(a);
        const pick = a.r.pick(pool.filter((c) => c.up).length ? pool.filter((c) => c.up) : pool);
        const up = pick.up || (C[pick.id].upgrades ? 'a' : null);
        return `The flame steadies. You remember ${a.card(pick.id, up)} — not as you learned it, but as you mastered it.`;
      } },
      { text: 'Let it cross.', hint: 'Heal to full, remove a technique', do: (a) => { a.hpPct(1); return { prompt: 'remove', text: 'The lantern drifts to the far shore and goes out gently. You put something down with it.' }; } },
      { text: 'Drink its oil.', hint: 'Gain Heart-Lamp of the Vigil (or a rare treasure), +5 Gaze, gain Inner Doubt', do: (a) => { const n = giftOr(a, 'heart_lamp', 'rare'); a.gaze(5); a.curse('curse_doubt'); a.forbidden(); return `Your former self burns inside you now. You gain ${n}. At night, it asks why you let it die.`; } },
    ] } },
  },
  {
    id: 'ev2_enforcer_parley', title: 'A Quota to Fill', zh: '天罚之额', glyph: '额', realms: [5, 9], cond: (r) => r.gaze >= 60,
    pages: { start: { text: 'An Enforcer of the Ordinance lands before you and does not strike. Its face is a blank page. "Quota," it says. "One anomaly per province. Give me another name, and I record you as resolved."', choices: [
      { text: 'Give it a name.', hint: '−20 Gaze, +3 Infamy, gain Karmic Debt', do: (a) => { a.gaze(-20); a.infamy(3); a.curse('curse_debt'); a.forbidden(); a.chronicle('Sold another cultivator to Heaven\'s Enforcer.'); return 'You name a hermit who once shared his fire with you. The Enforcer writes it down. Far away, a fire goes out.'; } },
      { text: 'Let it take evidence.', hint: '−15% Max HP, −25 Gaze', do: (a) => { const n = lostMaxHp(a, 0.15); a.gaze(-25); return `It takes ${n} years of your life as proof that the anomaly was dealt with. The sky is quieter. So are you.`; } },
      { text: 'Refuse.', hint: 'Elite battle against the Enforcer, +5 Gaze, gain a rare treasure', do: (a) => { a.gaze(5); return { fight: { enemies: ['gaze_enforcer'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }; } },
    ] } },
  },

  // ======================================================================= Dao Seed (6)
  {
    id: 'ev2_dao_debate', title: 'Debate on Mirror Lake', zh: '镜湖论道', glyph: '论', realms: [6, 7],
    pages: { start: { text: 'On a frozen lake, a Clear Bell abbot and a preacher of the Hungry Moon have argued for nine days: is the Dao restraint, or appetite? A crowd of cultivators waits to see who you side with. Neither man is wrong.', choices: [
      { text: 'Side with the abbot: restraint.', hint: '+2 Renown, refine 2 techniques', do: (a) => { a.renown(2); return { prompt: 'refine', count: 2, text: 'You speak of the blade that is never drawn. The abbot bows. Your own forms grow cleaner.' }; } },
      { text: 'Side with the preacher: appetite.', hint: '+2 Infamy, duplicate a technique', do: (a) => { a.infamy(2); return { prompt: 'duplicate', text: 'You speak of the river that swallows every stream. The preacher laughs, delighted. You want more — and take it.' }; } },
      { text: 'Tell them both they are wrong.', hint: '+8 Gaze, −1 Renown, +1 Infamy, choose a rare technique', do: (a) => { a.gaze(8); a.renown(-1); a.infamy(1); return { reward: { cards: a.cardChoices({ rarity: 'rare', n: 3 }) } }; } },
      { text: 'End the debate permanently.', hint: 'Elite battle against both, +2 Infamy, +4 Gaze, extra stones', do: (a) => { a.infamy(2); a.gaze(4); return { fight: { enemies: ['sect_elder', 'heart_demon'], kind: 'elite', after: { stones: 80 } } }; } },
    ] } },
  },
  {
    id: 'ev2_ledger_clerk', title: 'A Clerk of the Ledger', zh: '天命册吏', glyph: '吏', realms: [6, 7],
    pages: { start: { text: 'A small, tired functionary of the Ordinance sits on a milestone, ink on his sleeves. "You are making a great deal of paperwork," he sighs. "I could pencil you in. Temporarily. Heaven would stop looking. Of course, pencil gets inked eventually."', choices: [
      { text: 'Let him pencil you in.', hint: 'Gaze becomes 0, gain a rare treasure. Your written fate arrives in two realms', do: (a) => { a.gaze(-a.run.gaze); const n = gift(a, 'rare'); a.flag('ev2_pencilled', true); a.schedule(a.realm + 2, 'ev2_clerk_collects'); a.chronicle('Was pencilled into the Ledger of Heaven.'); return `He writes a line with a stub of graphite and hands you ${n} "for your trouble." The sky forgets you at once.`; } },
      { text: 'Kill the clerk and take his pages.', hint: 'Battle, +10 Gaze, gain a rare treasure', do: (a) => { a.gaze(10); a.forbidden(); return { fight: { enemies: ['scribe_hand', 'scribe_hand'], kind: 'battle', after: { relic: a.rollRelic('rare') } } }; } },
      { text: 'Ask what is written for Bai Zhaoyang.', hint: '+3 Gaze, refine 1 technique', cond: (a) => !!a.flag('baiMet'), do: (a) => { a.gaze(3); a.flag('ev2_readBai', true); return { prompt: 'refine', text: 'He reads you a paragraph. Bai Zhaoyang\'s whole life, every triumph, in advance. You know his next move now. You know everyone\'s, a little.' }; } },
      leave,
    ] } },
  },
  {
    id: 'ev2_clerk_collects', title: 'The Pencil Is Inked', zh: '墨定', glyph: '墨', forced: true,
    pages: { start: { text: 'The clerk returns, no longer tired. Behind him, the air is ruled into lines. "Your entry has been finalized," he says. "Cause of death: here. Date: today."', choices: [
      { text: 'Meet your written death.', hint: 'Elite battle against your Karmic Avatar, gain a rare treasure', do: (a) => ({ fight: { enemies: ['karmic_avatar'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }) },
      { text: 'Accept a lesser fate.', hint: '−20% Max HP, gain Fated Wound', do: (a) => { const n = lostMaxHp(a, 0.2); a.curse('curse_fated'); return `He amends the entry: not death, merely ruin. ${n} years are struck out in a neat hand.`; } },
      { text: 'Tear your line out of his book.', hint: '+20 Gaze, gain Heaven-Defying Will, gain Heaven\'s Brand', do: (a) => { a.gaze(20); a.card('defy_heaven'); a.curse('curse_brand'); a.forbidden(); a.chronicle('Tore your own entry out of the Ledger.'); return 'The page rips with a sound like thunder a long way off. The clerk stares at the gap. "That," he says, "is going to be a great deal of paperwork."'; } },
    ] } },
  },
  {
    id: 'ev2_seed_garden', title: 'Garden of Withered Seeds', zh: '枯种园', glyph: '园', realms: [6, 8], secret: true,
    pages: { start: { text: 'A hidden valley where ancient cultivators planted their Dao Seeds before dying, hoping someone would tend them. Most are husks. One still pulses, and a beast made of bark and hunger guards it.', choices: [
      { text: 'Graft your insight onto the living seed.', hint: (a) => `Choose a sealed rare ${PATH_NAMES[a.mainPath()] || ''} technique`.replace('  ', ' '), do: (a) => ({ reward: { cards: a.cardChoices({ rarity: 'rare', n: 3, sealedOk: true, path: PATH_NAMES[a.mainPath()] ? a.mainPath() : undefined }) } }) },
      { text: 'Eat a withered seed.', hint: '+14 Max HP, gain Inner Doubt', do: (a) => { a.maxHp(14); a.curse('curse_doubt'); return 'Someone else\'s understanding takes root in you. It disagrees with yours.'; } },
      { text: 'Slay the guardian and take the seed whole.', hint: 'Elite battle, gain a rare treasure, +2 Gaze', do: (a) => { a.gaze(2); return { fight: { enemies: ['seed_devourer'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }; } },
    ] } },
  },
  {
    id: 'ev2_eye_upon_you', title: 'The Eye Opens', zh: '天目开', glyph: '目', realms: [6, 9], weight: 1.2, cond: (r) => r.gaze >= 80,
    pages: { start: { text: 'The sky does not darken. It opens. An eye the size of a province regards you, and every leaf in the forest turns to face you. Birds fall silent mid-song. Heaven is no longer glancing.', choices: [
      { text: 'Stare back.', hint: '+10 Gaze, gain Fate-Breaking Nail (or a rare treasure), gain Heaven\'s Brand', do: (a) => { a.gaze(10); const n = giftOr(a, 'fate_nail', 'rare'); a.curse('curse_brand'); a.chronicle('Stared into the open Eye of Heaven.'); return `You do not blink. Something in the sky does. Where its gaze burned the ground, you find ${n}.`; } },
      { text: 'Bury your cultivation.', hint: '−30 Gaze, up to 2 refined techniques lose their refinement', do: (a) => { a.gaze(-30); const ups = a.r.sample(a.run.deck.filter((c) => c.up), 2); for (const c of ups) c.up = null; return `You crush your own light down to an ember. ${ups.length ? ups.length + ' hard-won refinements gutter out.' : 'There was little to lose.'} The Eye drifts on, unsure.`; } },
      { text: 'Give it a city to look at instead.', hint: '−40 Gaze, +4 Infamy, gain Heart Demon', do: (a) => { a.gaze(-40); a.infamy(4); a.curse('curse_demon'); a.forbidden(); a.chronicle('Turned Heaven\'s Eye upon a mortal city.'); return 'You set a mortal city alight with forbidden fire. The Eye turns toward the smoke. You walk away while it is looking.'; } },
    ] } },
  },

  // ======================================================================= Law Bearer (7)
  {
    id: 'ev2_law_arbiter', title: 'Court of Unmade Laws', zh: '废律庭', glyph: '庭', realms: [7, 9], weight: 0.35, cond: (r) => !!r.law,
    onEnter(a) {
      const ids = Object.keys(LAWS).filter((id) => id !== a.run.law && (!LAWS[id].path || a.run.unlockedPaths.includes(LAWS[id].path)));
      a.flag('ev2_lawOffer', a.r.sample(ids, 2));
    },
    pages: { start: { text: (a) => `An empty courtroom floats in the clouds, its benches lined with the shades of Law Bearers who changed their minds. The Arbiter's chair is vacant. On the table: your Law, ${LAWS[a.run.law] ? LAWS[a.run.law].name : 'unnamed'}, and two others, unclaimed.`, choices: [
      ...[0, 1].map((k) => ({
        text: (a) => { const id = (a.flag('ev2_lawOffer') || [])[k]; return id ? `Bear the ${LAWS[id].name} instead.` : 'An empty page.'; },
        hint: (a) => { const id = (a.flag('ev2_lawOffer') || [])[k]; return id ? `Replace your Law: ${LAWS[id].text} −10% Max HP, +6 Gaze` : ''; },
        cond: (a) => !!(a.flag('ev2_lawOffer') || [])[k],
        do: (a) => { const id = a.flag('ev2_lawOffer')[k]; const old = LAWS[a.run.law] ? LAWS[a.run.law].name : 'your old Law'; a.run.law = id; lostMaxHp(a, 0.1); a.gaze(6); a.chronicle(`Unmade ${old} and took up the ${LAWS[id].name}.`); return `You tear ${old} out of yourself. It hurts the way only true change hurts. The ${LAWS[id].name} settles into the gap.`; },
      })),
      { text: 'Sit in the Arbiter\'s chair.', hint: 'Battle against the court\'s shades, +3 Renown, gain a rare treasure', do: (a) => { a.renown(3); return { fight: { enemies: ['law_enforcer', 'chain_warden'], kind: 'battle', after: { relic: a.rollRelic('rare') } } }; } },
      { text: 'Keep your Law.', hint: 'Refine 1 technique', do: () => ({ prompt: 'refine', text: 'Doubt considered and refused makes a Law heavier.' }) },
    ] } },
  },
  {
    id: 'ev2_lotus_pledge', title: 'The Protector\'s Seat', zh: '护法之席', glyph: '莲', realms: [7, 8],
    pages: { start: { text: 'The Crimson Lotus Hall needs a Law Bearer as its Protector, and they have chosen you. The red-silk envoy offers the Hall\'s seal on a lacquered tray. "Our enemies become yours. So do our treasuries."', choices: [
      { text: 'Accept the seat.', hint: 'Gain Seal of the Crimson Emperor (or a rare treasure), +2 Infamy. The Hall will call on you', do: (a) => { a.unlockPath('blood'); const n = giftOr(a, 'crimson_seal', 'rare'); a.infamy(2); a.flag('ev2_lotus', 'protector'); a.schedule(a.realm + 1, 'ev2_lotus_summons'); a.chronicle('Became Protector of the Crimson Lotus Hall.'); return `You take ${n}. It is warm, as if recently held by someone who is no longer alive.`; } },
      { text: 'Accept — and report it to the Pavilion.', hint: 'Gain the seal (or a rare treasure), +1 Renown. A dangerous double game', cond: (a) => a.flag('sect') === 'clear_bell', do: (a) => { a.unlockPath('blood'); const n = giftOr(a, 'crimson_seal', 'rare'); a.renown(1); a.flag('ev2_lotus', 'spy'); a.schedule(a.realm + 1, 'ev2_lotus_summons'); return `You take ${n} with a demon's smile and send a crane to the Clear Bell Pavilion that same night.`; } },
      { text: 'Refuse to their faces.', hint: 'Elite battle against the envoy\'s escort, +2 Renown', do: (a) => { a.renown(2); return { fight: { enemies: ['demon_assassin', 'demon_assassin'], kind: 'elite' } }; } },
      leave,
    ] } },
  },
  {
    id: 'ev2_lotus_summons', title: 'The Lotus Calls Its Protector', zh: '莲召', glyph: '召', forced: true,
    pages: { start: { text: (a) => (a.flag('ev2_lotus') === 'spy'
      ? 'The Hall\'s summons arrives: kill the Clear Bell elder who guards the northern pass. The same night, a Pavilion crane arrives too: the Hall\'s masters will gather at the pass to watch. One trap, two sides, and you holding the string.'
      : 'The Hall\'s summons arrives, sealed in blood: kill the Clear Bell elder who guards the northern pass. "A Protector protects," the envoy reminds you, "by removing threats."'), choices: [
      { text: 'Kill the elder.', hint: 'Elite battle, +3 Infamy, −2 Renown, gain a rare treasure', do: (a) => { a.infamy(3); a.renown(-2); a.flag('ev2_lotus', 'loyal'); a.chronicle('Slew a Clear Bell elder for the Crimson Lotus.'); return { fight: { enemies: ['sect_elder'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }; } },
      { text: 'Spring the trap on the Lotus masters.', hint: 'Elite battle against two assassins, +4 Renown, gain a rare treasure', cond: (a) => a.flag('ev2_lotus') === 'spy', do: (a) => { a.renown(4); a.flag('ev2_lotus', 'betrayed'); a.chronicle('Betrayed the Crimson Lotus Hall at the northern pass.'); return { fight: { enemies: ['demon_assassin', 'demon_assassin'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }; } },
      { text: 'Refuse the summons.', hint: 'Lose the Seal of the Crimson Emperor (if held), gain Heart Demon', do: (a) => { const i = a.run.relics.indexOf('crimson_seal'); if (i >= 0) a.run.relics.splice(i, 1); a.curse('curse_demon'); a.flag('ev2_lotus', 'oathbreaker'); return 'The seal crumbles to red dust in your pocket. In its place, the Hall leaves a whisper that never quite stops.'; } },
    ] } },
  },
  {
    id: 'ev2_bai_crown', title: 'The Assembly of Domains', zh: '域主大会', glyph: '冠', realms: [7, 8], cond: (r) => !!r.flags.baiMet,
    pages: { start: { text: (a) => `At the Assembly of Domains, Bai Zhaoyang is crowned first among the young lords. ${a.flag('baiMet') === 'thief' ? 'His eyes find you across the hall; he has never forgotten the thread you stole.' : a.flag('rivalDefeated') ? 'He remembers losing to you. It is the only thing in his life that was not written.' : 'He greets you warmly, as he greets everyone.'} The crowd parts to see what the unwritten one will do.`, choices: [
      { text: 'Challenge him before the assembly.', hint: 'Fight Bai Zhaoyang, the Destined Sovereign. Gain a rare treasure', do: (a) => ({ fight: { enemies: ['rival_bai2'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }) },
      { text: 'Show him that every victory he has was written.', hint: '+8 Gaze. He will come looking for you next realm', do: (a) => { a.gaze(8); a.flag('ev2_baiShown', true); a.schedule(a.realm + 1, 'ev2_bai_unwritten'); a.chronicle('Showed Bai Zhaoyang that his life was written.'); return `${a.flag('ev2_readBai') ? 'You recite his next ten years to him, word for word.' : 'You tell him what he will say next — and he says it.'} The smile slides off his face for the first time in his life. He leaves the hall without his crown.`; } },
      { text: 'Bow and congratulate him.', hint: (a) => (a.flag('baiMet') === 'thief' ? '−10 Gaze' : '−10 Gaze, +1 Renown, gain an uncommon treasure'), do: (a) => { a.gaze(-10); if (a.flag('baiMet') === 'thief') return 'He accepts your bow coldly. Heaven, at least, is pleased to see you kneel.'; a.renown(1); return `He embraces you like a brother and gifts you ${gift(a, 'uncommon')}. Heaven relaxes. Its favorite is happy.`; } },
    ] } },
  },

  // ======================================================================= Domain Lord (8)
  {
    id: 'ev2_bai_unwritten', title: 'Bai Zhaoyang, Unwritten', zh: '无命白昭阳', glyph: '昭', forced: true,
    pages: { start: { text: 'He finds you in the rain, and the rain does not part for him anymore. His fortune has drained like water from a cracked bowl. "Everything I did was dictated," he says. "Then tell me — what are you? Show me how to live without a script."', choices: [
      { text: 'Stand with him against the Ordinance.', hint: '+10 Gaze, gain a rare treasure, gain Heaven-Defying Will', do: (a) => { a.gaze(10); const n = gift(a, 'rare'); a.card('defy_heaven'); a.flag('baiAlly', true); a.chronicle('Bai Zhaoyang, cut loose from his fate, swore himself to your cause.'); return `He gives you ${n} — "it was written for me; I choose to give it away" — and for the first time in his life, does something no one expected.`; } },
      { text: 'Finish him while he is weak.', hint: 'Fight the diminished Bai Zhaoyang, +2 Infamy, gain a rare treasure', do: (a) => { a.infamy(2); return { fight: { enemies: ['rival_bai'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }; } },
      { text: 'Turn him away.', hint: '−6 Gaze, heal 20% HP', do: (a) => { a.gaze(-6); a.hpPct(0.2); return 'You leave him in the rain. Heaven, watching, decides you were never as dangerous as it feared.'; } },
    ] } },
  },
  {
    id: 'ev2_domain_collision', title: 'Two Domains, One Valley', zh: '双域相撞', glyph: '域', realms: [8, 9],
    pages: { start: { text: 'Your Domain unfurls — and meets another. An old Domain Lord has claimed this valley for four centuries; where your worlds touch, the grass grows in two directions at once. "Yield," he says, "or one of us stops existing."', choices: [
      { text: 'Make him stop existing.', hint: 'Elite battle against the Domain Lord, gain a rare treasure', do: (a) => ({ fight: { enemies: ['domain_lord'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }) },
      { text: 'Yield the valley.', hint: '−8 Gaze, lose a random treasure, +2 Renown', cond: (a) => hasLosableRelic(a), do: (a) => { a.gaze(-8); a.renown(2); const n = loseRelic(a); return `You fold your Domain away and leave ${n} as tribute. He seems surprised anyone still has manners.`; } },
      { text: 'Merge the two Domains.', hint: '−15% Max HP, refine 3 techniques, +5 Gaze', do: (a) => { lostMaxHp(a, 0.15); a.gaze(5); return { prompt: 'refine', count: 3, text: 'Two worlds grind together and become one stranger world. You come out of it smaller, and far more precise.' }; } },
    ] } },
  },
  {
    id: 'ev2_thread_of_another', title: 'A Thread Written Short', zh: '短线', glyph: '线', realms: [8, 9],
    pages: { start: { text: 'With your Fate-sight you see a ferryman\'s daughter laughing on the riverbank. Her thread ends tomorrow, in a neat and indifferent hand. Nothing special will kill her. The Ledger simply did not need her any longer.', choices: [
      { text: 'Cut away the line of her death.', hint: '+12 Gaze, +2 Renown, gain Red Thread of Karma (or a rare treasure)', do: (a) => { a.gaze(12); a.renown(2); const n = giftOr(a, 'red_thread', 'rare'); a.chronicle('Severed a stranger\'s written death.'); return `The cut thread curls into your palm and becomes ${n}. Tomorrow comes; she does not notice it was meant to be her last.`; } },
      { text: 'Let the Ledger stand.', hint: '−6 Gaze, heal 20% HP', do: (a) => { a.gaze(-6); a.hpPct(0.2); return 'You are not everyone\'s Page. You walk on before tomorrow arrives.'; } },
      { text: 'Take her unspent years for yourself.', hint: '+20 Max HP, +3 Infamy, gain Heart Demon', do: (a) => { a.maxHp(20); a.infamy(3); a.curse('curse_demon'); a.forbidden(); return 'She was going to die anyway. You tell yourself this several times. The years fit you perfectly.'; } },
    ] } },
  },
  {
    id: 'ev2_heaven_fragment', title: 'A Shard of the Ordinance', zh: '天律残片', glyph: '律', realms: [7, 9], secret: true,
    pages: { start: { text: 'In a crater of glass lies something that should not be able to fall: a shard of Heaven\'s own will, still humming with rules. Near it, the rain falls upward and then, embarrassed, corrects itself.', choices: [
      { text: 'Absorb it.', hint: '+15 Max HP, gain a rare treasure, +15 Gaze, gain Heaven\'s Brand', do: (a) => { a.maxHp(15); const n = gift(a, 'rare'); a.gaze(15); a.curse('curse_brand'); a.forbidden(); a.chronicle('Absorbed a shard of the Ordinance.'); return `A piece of law becomes a piece of you, and ${n} crystallizes from what remains. The sky looks at you the way you look at a splinter.`; } },
      { text: 'Study its rules.', hint: 'Refine 3 techniques, +6 Gaze', do: (a) => { a.gaze(6); return { prompt: 'refine', count: 3, text: 'For a day and a night, you read the grammar of Heaven.' }; } },
      { text: 'Return it to the sky.', hint: '−20 Gaze, heal to full', do: (a) => { a.gaze(-20); a.hpPct(1); return 'You throw it upward. It does not come down. Heaven, grudgingly, owes you one.'; } },
    ] } },
  },

  // ======================================================================= Fate Severer (9)
  {
    id: 'ev2_karma_scale', title: 'The Scale of Karma', zh: '业秤', glyph: '秤', realms: [9, 9],
    pages: { start: { text: (a) => `At the edge of the world hangs a bronze scale, and every deed of your life is already on it. Renown in one pan (${a.run.renown}), infamy in the other (${a.run.infamy}). It has been waiting for you to arrive before it settles.`, choices: [
      { text: 'Let the scale settle.', hint: 'Renown heavier: +15 Max HP and remove all Afflictions. Infamy heavier: gain a rare treasure and 2 Karmic Debts. Even: refine 2 random', do: (a) => {
        const R = a.run.renown; const I = a.run.infamy;
        if (R > I) { a.maxHp(15); const n = purgeCurses(a); return `The scale tips toward mercy. Your body is made whole${n ? `, and ${n} affliction${n > 1 ? 's' : ''} fall away` : ''}.`; }
        if (I > R) { const n = gift(a, 'rare'); a.curse('curse_debt'); a.curse('curse_debt'); return `The scale tips toward hunger. It pays you in kind: ${n}, and the bill.`; }
        const n = a.refineRandom(2); return `The scale hangs perfectly level, which it has never done. ${n} techniques sharpen in the stillness.`;
      } },
      { text: 'Sever your karma entirely.', hint: 'Renown and Infamy become 0, remove all Afflictions, +15 Gaze', do: (a) => { a.renown(-a.run.renown); a.infamy(-a.run.infamy); purgeCurses(a); a.gaze(15); a.chronicle('Severed every karmic thread.'); return 'You cut both chains. The pans fall empty. No one remembers your good deeds or your crimes — and the Ordinance, which runs on cause and effect, finds you suddenly hard to hold.'; } },
      { text: 'Put a thumb on the scale.', hint: '+3 Infamy, +5 Gaze, gain Red Thread of Karma (or a rare treasure)', do: (a) => { a.infamy(3); a.gaze(5); return `You press down. The scale reads what you tell it to — and something comes loose in your hand: ${giftOr(a, 'red_thread', 'rare')}.`; } },
    ] } },
  },
];
