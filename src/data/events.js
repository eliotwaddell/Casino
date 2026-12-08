// Encounters between battles. Each event: { id, title, zh, glyph, realms:[min,max], weight, secret, forced, once, requires,
// cond(run), pages:{ start:{ text, choices:[{ text, hint, cond(api), do(api) }] } } }.
// do() returns: string (result) | {goto, text} | {fight:{enemies, kind, after:{relic}}} | {prompt:'remove'|'refine'|'transform'|'duplicate', text, count} | {reward:{cards, relic}}.
// Stones in api.stones(n) scale with realm. hp(n) scales with cultivation. hpPct uses Max HP.

const leave = { text: 'Walk on.', hint: '', do: () => 'You leave it behind.' };

export const EVENTS = [
  {
    id: 'ev_quiet_road', title: 'A Quiet Road', zh: '静路', glyph: '路', realms: [1, 9], weight: 0.2, once: false,
    pages: { start: { text: 'For once, nothing on the road wants you dead. The wind smells of pine.', choices: [
      { text: 'Rest under the pines.', hint: 'Heal 15% HP', do: (a) => `You heal ${a.hpPct(0.15)} HP.` },
      { text: 'Practice your forms.', hint: 'Refine a technique', do: () => ({ prompt: 'refine', text: 'You practice until the form is clean.' }) },
    ] } },
  },
  {
    id: 'ev_beggar', title: 'The Old Beggar', zh: '老丐', glyph: '丐', realms: [1, 3],
    pages: { start: { text: 'A filthy old man at the roadside holds out a chipped bowl. His eyes are much too clear for a beggar.', choices: [
      { text: (a) => `Give him ${a.scaledStones(20)} spirit stones.`, hint: 'Lose stones. ???', cond: (a) => a.hasStones(20), do: (a) => {
        a.stones(-20); a.renown(1);
        const ids = a.cardChoices({ rarity: 'rare', n: 3 });
        return { reward: { cards: ids }, text: '' };
      } },
      { text: 'Share your rations.', hint: 'Lose 5% HP. ???', do: (a) => { a.hpPct(-0.05); if (a.r.chance(0.5)) { const n = a.randomCard({ rarity: 'uncommon' }); return `He eats, belches, and taps your forehead. A technique blooms in your mind: ${n}.`; } return 'He eats, belches, and falls asleep. Perhaps he really is just a beggar.'; } },
      { text: 'Kick the bowl over.', hint: '+1 Infamy', do: (a) => { a.infamy(1); return 'He laughs as you walk away. You feel, absurdly, that you have failed a test.'; } },
    ] } },
  },
  {
    id: 'ev_wounded', title: 'The Wounded Disciple', zh: '伤徒', glyph: '伤', realms: [1, 4],
    pages: { start: { text: 'A young disciple of the Clear Bell Pavilion lies bleeding in the reeds, a jade token clutched to his chest. "Demonic cultivators... please..."', choices: [
      { text: (a) => `Bind his wounds and give him ${a.scaledStones(25)} stones for medicine.`, hint: 'Lose stones, +2 Renown, he will remember', cond: (a) => a.hasStones(25), do: (a) => { a.stones(-25); a.renown(2); a.schedule(a.realm + 2, 'ev_disciple_returns'); a.flag('savedDisciple', true); a.chronicle('Saved a wounded Clear Bell disciple.'); return 'He swears on his sect that he will repay you. Righteous people say such things often. Occasionally they mean it.'; } },
      { text: 'Take the jade token and leave him.', hint: '+Stones, +2 Infamy, gain a technique', do: (a) => { a.stones(40); a.infamy(2); const n = a.randomCard({ rarity: 'uncommon' }); a.schedule(a.realm + 2, 'ev_disciple_revenge'); a.chronicle('Robbed a dying Clear Bell disciple.'); return `The token holds a technique: ${n}. Behind you, he stops calling out.`; } },
      leave,
    ] } },
  },
  {
    id: 'ev_disciple_returns', title: 'A Debt Repaid', zh: '报恩', glyph: '恩', forced: true,
    pages: { start: { text: 'A cultivator in Clear Bell white blocks your path — then bows deeply. It is the disciple you saved, now an inner disciple. "The Pavilion repays its debts."', choices: [
      { text: 'Accept his gift.', hint: 'Gain a treasure', do: (a) => `He presents ${a.relic(a.rollRelic('uncommon'))}.` },
      { text: 'Ask him to teach you instead.', hint: 'Choose a rare technique', do: (a) => ({ reward: { cards: a.cardChoices({ rarity: 'rare', n: 3 }) } }) },
    ] } },
  },
  {
    id: 'ev_disciple_revenge', title: 'The One You Left', zh: '复仇', glyph: '仇', forced: true,
    pages: { start: { text: 'He survived. He is stronger now, and he has brought a friend from the Righteous Alliance. "Remember me?"', choices: [
      { text: 'Fight.', hint: 'Elite battle', do: () => ({ fight: { enemies: ['righteous_avenger'], kind: 'elite' } }) },
      { text: (a) => `Pay blood money: ${a.scaledStones(60)} stones.`, hint: 'Lose stones', cond: (a) => a.hasStones(60), do: (a) => { a.stones(-60); return 'He takes the stones without a word. Some debts are cheaper than others.'; } },
    ] } },
  },
  {
    id: 'ev_sect_recruit', title: 'The Clear Bell Pavilion', zh: '清钟阁', glyph: '钟', realms: [2, 5], cond: (r) => !r.flags.sect,
    pages: { start: { text: 'The Pavilion\'s bells ring for an entrance trial. An elder notes your unusual Qi. "We could use someone like you. Of course, the sect\'s enemies would become yours."', choices: [
      { text: 'Join the Pavilion.', hint: '+2 Renown, remove a technique (sect discipline), obligation later', do: (a) => { a.renown(2); a.flag('sect', 'clear_bell'); a.schedule(a.realm + 2, 'ev_sect_war'); a.chronicle('Joined the Clear Bell Pavilion.'); return { prompt: 'remove', text: 'Sect discipline strips away a bad habit.' }; } },
      { text: 'Steal from their scripture hall.', hint: '+Rare technique, +2 Infamy, +4 Gaze', do: (a) => { a.infamy(2); a.gaze(4); a.forbidden(); return { reward: { cards: a.cardChoices({ rarity: 'rare', n: 2 }) } }; } },
      leave,
    ] } },
  },
  {
    id: 'ev_sect_war', title: 'The Bell Tolls for War', zh: '钟鸣战', glyph: '战', forced: true,
    pages: { start: { text: 'A messenger crane finds you. The Clear Bell Pavilion is at war with the Crimson Lotus Hall. Every disciple is summoned.', choices: [
      { text: 'Answer the call.', hint: 'Elite battle, +2 Renown, treasure', do: (a) => { a.renown(2); return { fight: { enemies: ['demon_assassin'], kind: 'elite' } }; } },
      { text: 'Burn the summons.', hint: '−3 Renown, +1 Infamy, gain Karmic Debt', do: (a) => { a.renown(-3); a.infamy(1); a.curse('curse_debt'); a.flag('sect', 'deserter'); a.chronicle('Deserted the Clear Bell Pavilion.'); return 'Deserters are written into a different kind of ledger.'; } },
    ] } },
  },
  {
    id: 'ev_crimson_lotus', title: 'The Crimson Lotus Offer', zh: '赤莲之约', glyph: '莲', realms: [2, 6],
    pages: { start: { text: 'A woman in red silk sits beside a pool that is not water. "The righteous will call you a demon whatever you do. Why not be paid for it?"', choices: [
      { text: 'Accept the forbidden method.', hint: 'Gain a powerful Blood technique, +2 Infamy, +3 Gaze, gain a Heart Demon', do: (a) => { a.unlockPath('blood'); const n = a.card(a.r.pick(['bl_life', 'bl_moon', 'bl_boil'])); a.infamy(2); a.gaze(3); a.curse('curse_demon'); a.forbidden(); a.chronicle('Took a forbidden method from the Crimson Lotus.'); return `You learn ${n}. Something else learns you back.`; } },
      { text: 'Trade blood for treasure.', hint: '−8 Max HP, gain a treasure', do: (a) => { a.maxHp(-8); return `She drinks and smiles. You receive ${a.relic(a.rollRelic('uncommon'))}.`; } },
      { text: 'Refuse.', hint: '+1 Renown', do: (a) => { a.renown(1); return '"They will never thank you," she says. She is right.'; } },
    ] } },
  },
  {
    id: 'ev_spring', title: 'Spirit Spring', zh: '灵泉', glyph: '泉', realms: [1, 6],
    pages: { start: { text: 'Steam rises from a spring so thick with Qi that the moss glows.', choices: [
      { text: 'Bathe.', hint: 'Heal 30% HP', do: (a) => `You heal ${a.hpPct(0.3)} HP.` },
      { text: 'Drink deeply.', hint: '+5 Max HP, +1 Gaze', do: (a) => { a.maxHp(5); a.gaze(1); return 'Your body remembers being more than mortal.'; } },
      { text: 'Bottle it to sell.', hint: 'Gain stones', do: (a) => `You earn ${a.stones(45)} spirit stones.` },
    ] } },
  },
  {
    id: 'ev_fortune_teller', title: 'The Blind Fortune-Teller', zh: '盲卜', glyph: '卜', realms: [1, 9],
    pages: { start: { text: 'A blind woman shakes yarrow stalks. They fall into a shape she has never seen. "Your name... is not in the book. How very interesting."', choices: [
      { text: (a) => `Pay ${a.scaledStones(30)} to have your fate rewritten.`, hint: 'Transform a technique', cond: (a) => a.hasStones(30), do: (a) => { a.stones(-30); return { prompt: 'transform', text: 'She erases one thing you were and writes another.' }; } },
      { text: (a) => `Pay ${a.scaledStones(30)} to hear a hidden Confluence.`, hint: 'Reveals an undiscovered Confluence in the Codex', cond: (a) => a.hasStones(30), do: (a) => { a.stones(-30); a.flag('revealConf', (a.flag('revealConf') || 0) + 1); return 'She whispers a sequence of motions. It sounds like a poem. It is a killing move.'; } },
      { text: 'Ask how you die.', hint: '+2 Gaze. ???', do: (a) => { a.gaze(2); return `"You already have," she says. "${a.pastLife ? 'Slain by ' + (a.pastLife.deathBy || 'Heaven') + ', last time.' : 'You simply have not noticed yet.'}"`; } },
    ] } },
  },
  {
    id: 'ev_gambling', title: 'Dice Hall of the Three-Legged Toad', zh: '三足蟾赌坊', glyph: '骰', realms: [1, 9],
    pages: {
      start: { text: 'Cultivators gamble spirit stones on bone dice. The house always wins — unless your fate is not written.', choices: [
        { text: (a) => `Wager ${a.scaledStones(30)} stones.`, hint: '≈50%: double it', cond: (a) => a.hasStones(30), do: (a) => {
          if (a.r.chance(0.5 + (a.run.unlockedPaths.includes('fortune') && a.mainPath() === 'fortune' ? 0.2 : 0))) { a.stones(30); return { goto: 'won', text: 'The dice land in your favor.' }; }
          a.stones(-30); return { goto: 'lost', text: 'The dice land against you.' };
        } },
        leave,
      ] },
      won: { text: 'The crowd murmurs. The owner\'s eyes narrow.', choices: [
        { text: (a) => `Let it ride (${a.scaledStones(60)}).`, hint: '≈40%: double it', do: (a) => { if (a.r.chance(0.4)) { a.stones(60); a.chronicle('Broke the bank at the Three-Legged Toad.'); return 'You win again. The owner offers you tea, and a seat at the private tables. You decline both.'; } a.stones(-60); return 'Of course.'; } },
        { text: 'Walk away a winner.', do: () => 'Rarest of all gamblers: one who stops.' },
      ] },
      lost: { text: 'The owner smiles with too many teeth.', choices: [
        { text: 'Accuse them of cheating.', hint: 'Fight, +1 Infamy', do: (a) => { a.infamy(1); return { fight: { enemies: a.realm <= 2 ? ['bandit', 'bandit'] : ['mist_thief', 'mist_thief', 'bandit'], kind: 'battle' } }; } },
        { text: 'Accept your loss.', do: () => 'Heaven\'s dice are loaded. You knew that.' },
      ] },
    },
  },
  {
    id: 'ev_bai_meeting', title: 'The Child of the Written Dawn', zh: '昭阳', glyph: '昭', realms: [2, 4], cond: (r) => !r.flags.baiMet,
    pages: { start: { text: 'A youth in white walks past. Birds alight on his shoulders. A falling tile misses him by a hair, as if it had been told to. This is Bai Zhaoyang, and the whole world is written around him.', choices: [
      { text: 'Bow and introduce yourself.', hint: '+1 Renown, gain a technique', do: (a) => { a.flag('baiMet', 'friend'); a.renown(1); const n = a.randomCard({ rarity: 'uncommon', path: 'sword' }); return `He smiles kindly — the smile of someone who has never needed anything from anyone. He gifts you ${n}.`; } },
      { text: 'Steal a fraction of his fortune.', hint: '+8 Gaze, gain a rare treasure, he will hunt you', do: (a) => { a.flag('baiMet', 'thief'); a.gaze(8); const n = a.relic(a.rollRelic('rare')); a.schedule(a.realm + 1, 'ev_bai_vengeance'); a.chronicle('Stole a thread of fortune from Bai Zhaoyang.'); return `For an instant you pull on the threads that bind luck to him. One snaps free into your hand: ${n}. He turns, puzzled. He has never been robbed before.`; } },
      { text: 'Challenge him.', hint: 'Fight Heaven\'s favorite far above your realm. Great reward', do: (a) => { a.flag('baiMet', 'rival'); return { fight: { enemies: ['rival_bai'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }; } },
    ] } },
  },
  {
    id: 'ev_bai_vengeance', title: 'Bai Zhaoyang Comes', zh: '昭阳寻仇', glyph: '昭', forced: true,
    pages: { start: { text: 'He finds you, of course. The world itself told him where you were. "Return what you took. It was written for me."', choices: [
      { text: 'Never.', hint: 'Fight Bai Zhaoyang', do: (a) => ({ fight: { enemies: ['rival_bai'], kind: 'elite', after: { relic: a.rollRelic('uncommon') } } }) },
      { text: 'Return it.', hint: 'Lose your most recent treasure, −5 Gaze', do: (a) => { const id = a.run.relics.pop(); a.gaze(-5); return `You return it. He nods, already forgetting you. ${id ? '' : ''}`; } },
    ] } },
  },
  {
    id: 'ev_former_self', title: 'Your Own Corpse', zh: '己尸', glyph: '尸', realms: [2, 9], requires: 'echoes', cond: (r) => !!r.pastLife,
    pages: { start: { text: (a) => `In a hollow beneath an old tree lies a body in clothes you once wore. It is you — from a timeline that ended ${a.pastLife ? 'in the ' + ['', 'Kindling', 'Flowing Vein', 'Jade Bone', 'Golden Hearth', 'Lantern Soul', 'Dao Seed', 'Law Bearer', 'Domain Lord', 'Fate Severer'][a.pastLife.realm] + ' realm' : 'long ago'}. Time folded back; this did not.`, choices: [
      { text: 'Search its belongings for a technique.', hint: 'Choose a technique your former self knew', do: (a) => { const pool = (a.pastLife.deck || []).map((c) => c.id).filter((id, i, arr) => arr.indexOf(id) === i); const ids = a.r.sample(pool, 3); return { reward: { cards: ids } }; } },
      { text: 'Bury yourself properly.', hint: '+6 Max HP, remove a technique', do: (a) => { a.maxHp(6); return { prompt: 'remove', text: 'You bury who you were. It is lighter than you expected.' }; } },
      { text: 'Grind its bones into ink.', hint: 'Gain Ink of a Thousand Deaths, +5 Gaze', cond: (a) => !a.hasRelic('ink_deaths'), do: (a) => { a.relic('ink_deaths'); a.gaze(5); a.forbidden(); return 'Every death you have ever died is in this ink. It writes beautifully.'; } },
      { text: 'Wake it.', hint: 'Fight your Former Self (elite). Great reward', cond: (a) => a.realm >= 4, do: (a) => ({ fight: { enemies: ['former_self'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }) },
    ] } },
  },
  {
    id: 'ev_ledger_corner', title: 'The Burned Archive', zh: '焚档', glyph: '档', realms: [6, 8], secret: true, cond: (r) => r.livesBefore >= 2 && !r.relics.includes('ledger_corner'),
    pages: { start: { text: 'An archive of a sect erased from history. Everything is ash except a single corner of paper that the fire could not touch. The characters on it rearrange themselves when you look away. It is a piece of the Ledger.', choices: [
      { text: 'Take the corner.', hint: 'Gain Torn Corner of the Ledger, +10 Gaze, gain Heaven\'s Brand', do: (a) => { a.relic('ledger_corner'); a.gaze(10); a.curse('curse_brand'); a.chronicle('Found a torn corner of the Ledger of Heaven.'); return 'The moment you touch it, the sky darkens by a single shade. Heaven has noticed what you hold.'; } },
      { text: 'Leave it. Some things should stay ash.', hint: '−5 Gaze', do: (a) => { a.gaze(-5); return 'You walk out. Behind you, ash settles over the corner again.'; } },
    ] } },
  },
  {
    id: 'ev_inheritance', title: 'Cave of the Sword Ancestor', zh: '剑祖洞府', glyph: '洞', realms: [2, 8], secret: true,
    pages: { start: { text: 'A cave sealed by a sword that has stood in the stone for ten thousand years. Words are carved beside it: "Only one who can bear my intent may take my legacy."', choices: [
      { text: 'Grip the sword.', hint: 'Lose 15% HP: choose a sealed rare technique (may be from a higher realm)', do: (a) => { a.hpPct(-0.15); return { reward: { cards: a.cardChoices({ rarity: 'rare', n: 3, sealedOk: true }) } }; } },
      { text: 'Study the carvings.', hint: 'Refine 2 techniques', do: () => ({ prompt: 'refine', count: 2, text: 'The carvings are not words. They are motions.' }) },
      { text: 'Loot the ancestor\'s bones.', hint: 'Gain a treasure, +1 Infamy, fight the guardian', do: (a) => { a.infamy(1); return { fight: { enemies: a.realm >= 5 ? ['ledger_guard'] : ['bone_monk'], kind: 'elite', after: { relic: a.rollRelic('rare') } } }; } },
    ] } },
  },
  {
    id: 'ev_auction', title: 'The Tide Market Auction', zh: '潮市拍卖', glyph: '拍', realms: [3, 8],
    onEnter(a) { a.flag('auctionRelic', a.rollRelic('rare')); },
    pages: { start: { text: (a) => `The Tide Market caravan holds an auction. Tonight's prize: ${a.flag('auctionRelic') ? 'a rare treasure' : 'nothing worth your time'}. A rival from a great clan is bidding.`, choices: [
      { text: (a) => `Bid ${a.scaledStones(110)} stones.`, hint: 'Win the treasure', cond: (a) => a.hasStones(110) && a.flag('auctionRelic'), do: (a) => { a.stones(-110); return `You win: ${a.relic(a.flag('auctionRelic'))}.`; } },
      { text: 'Let the rival win, then ambush him.', hint: 'Fight, gain the treasure, +2 Infamy', cond: (a) => !!a.flag('auctionRelic'), do: (a) => { a.infamy(2); return { fight: { enemies: a.realm >= 6 ? ['sect_elder'] : ['twin_blade', 'twin_blade'], kind: 'elite', after: { relic: a.flag('auctionRelic') } } }; } },
      { text: 'Sell something instead.', hint: 'Remove a technique, gain stones', do: (a) => { a.stones(50); return { prompt: 'remove', text: 'Someone pays good money for your old habits.' }; } },
    ] } },
  },
  {
    id: 'ev_heart_demon', title: 'Heart Demon Trial', zh: '心魔劫', glyph: '魔', realms: [3, 8],
    pages: { start: { text: 'In meditation you meet yourself, wearing a smile you have never worn. "Every life you throw away. Do you even remember their names?"', choices: [
      { text: 'Face it.', hint: 'Battle. Afterwards, remove all Afflictions', do: () => ({ fight: { enemies: ['heart_demon', 'heart_demon'], kind: 'battle', after: { purge: true } } }) },
      { text: 'Suppress it.', hint: 'Gain a Heart Demon, +6 Max HP', do: (a) => { a.curse('curse_demon'); a.maxHp(6); return 'It goes quiet. It does not go away.'; } },
      { text: 'Agree with it.', hint: 'Gain Heaven-Defying Will, +6 Gaze', do: (a) => { a.card('defy_heaven'); a.gaze(6); return '"Yes," you say. "And I will throw away a thousand more." It laughs, delighted, and becomes you.'; } },
    ] } },
  },
  {
    id: 'ev_village', title: 'Smoke Over Willow Ford', zh: '柳渡烽烟', glyph: '村', realms: [1, 3],
    pages: { start: { text: 'Bandits are raiding a village like the one you grew up in. In another life, you died in a raid like this.', choices: [
      { text: 'Defend the village.', hint: 'Battle, +2 Renown, the villagers reward you', do: (a) => { a.renown(2); return { fight: { enemies: a.realm === 1 ? ['bandit', 'mud_wolf'] : ['bandit', 'bandit', 'enforcer'], kind: 'battle', after: { stones: 35 } } }; } },
      { text: 'Demand payment for protection.', hint: '+Stones, +1 Infamy', do: (a) => { a.infamy(1); return `The bandits flee from your Qi. The villagers pay ${a.stones(40)} stones. They do not thank you.`; } },
      leave,
    ] } },
  },
  {
    id: 'ev_heaven_speaks', title: 'Heaven Speaks', zh: '天语', glyph: '天', realms: [3, 9], cond: (r) => r.gaze >= 45,
    pages: { start: { text: 'The clouds part. A voice without a throat fills the world: "RETURN TO YOUR STATION, ANOMALY, AND YOU WILL BE FORGIVEN."', choices: [
      { text: 'Kneel.', hint: '−25 Gaze, +8 Max HP, remove a technique', do: (a) => { a.gaze(-25); a.maxHp(8); a.chronicle('Knelt before Heaven.'); return { prompt: 'remove', text: 'The pressure lifts. You feel smaller, and safer, and ashamed.' }; } },
      { text: 'Refuse.', hint: '+10 Gaze, gain Fate-Breaking Nail or Heaven-Defying Will', do: (a) => { a.gaze(10); a.chronicle('Refused Heaven to its face.'); if (!a.hasRelic('fate_nail')) return `You say a single word. Lightning splits a mountain behind you; you do not turn around. You pick up ${a.relic('fate_nail')} from the smoking rubble.`; return `You say a single word. You learn ${a.card('defy_heaven')}.`; } },
    ] } },
  },
  {
    id: 'ev_furnace', title: 'The Wandering Furnace-Master', zh: '游方炉师', glyph: '炉', realms: [3, 9],
    pages: { start: { text: 'A one-armed alchemist hauls a bronze furnace on his back. "Techniques are just ore. Give me yours and I will melt them into something better. Or worse. Mostly better."', choices: [
      { text: 'Refine two techniques at random.', hint: 'Two random un-refined techniques are refined', do: (a) => { const n = a.refineRandom(2); return n ? `He returns ${n} techniques, gleaming.` : 'He finds nothing worth melting.'; } },
      { text: 'Transmute two techniques.', hint: 'Transform 2 techniques', do: () => ({ prompt: 'transform', count: 2, text: 'He hammers. Sparks fly. Something new cools on the anvil.' }) },
      { text: 'Duplicate one technique.', hint: (a) => `Pay ${a.scaledStones(50)} stones`, cond: (a) => a.hasStones(50), do: (a) => { a.stones(-50); return { prompt: 'duplicate', text: 'He casts a second mold.' }; } },
    ] } },
  },
  {
    id: 'ev_seclusion_cave', title: 'Hidden Cave', zh: '隐洞', glyph: '隐', realms: [2, 9],
    pages: { start: { text: 'A cave so deep that even Heaven\'s eye would have to squint. A perfect place for closed-door cultivation.', choices: [
      { text: 'Enter seclusion.', hint: 'Refine a technique, −6 Gaze', do: (a) => { a.gaze(-6); return { prompt: 'refine', text: 'Time passes. Heaven loses track of you, a little.' }; } },
      { text: 'Train until you bleed.', hint: 'Lose 10% HP, choose a technique of your path', do: (a) => { a.hpPct(-0.1); return { reward: { cards: a.cardChoices({ path: a.mainPath() || 'neutral', n: 3 }) } }; } },
    ] } },
  },
  {
    id: 'ev_hungry_moon', title: 'Hall of the Hungry Moon', zh: '饿月殿', glyph: '月', realms: [5, 8],
    pages: { start: { text: 'A temple carved into the dark side of a cliff. The demonic cultivators here worship hunger itself. "Feed the moon, and the moon feeds you."', choices: [
      { text: 'Feed it your vitality.', hint: '−12 Max HP, gain a rare treasure, +2 Infamy', do: (a) => { a.maxHp(-12); a.infamy(2); a.forbidden(); return `The moon eats. You receive ${a.relic(a.rollRelic('rare'))}.`; } },
      { text: 'Feed it a technique.', hint: 'Remove a technique, gain stones', do: (a) => { a.stones(60); return { prompt: 'remove', text: 'The moon eats. It is not satisfied. It never is.' }; } },
      { text: 'Purge the hall.', hint: 'Elite fight, +3 Renown', do: (a) => { a.renown(3); return { fight: { enemies: ['ghost_general'], kind: 'elite' } }; } },
    ] } },
  },
  {
    id: 'ev_star_rain', title: 'Rain of Falling Stars', zh: '星雨', glyph: '星', realms: [5, 9],
    pages: { start: { text: 'Stars fall through the night sky, each a fragment of some ancient comprehension. You could catch one — if you are fast, and if Heaven doesn\'t notice.', choices: [
      { text: 'Catch a star.', hint: 'Choose a rare technique, +3 Gaze', do: (a) => { a.gaze(3); return { reward: { cards: a.cardChoices({ rarity: 'rare', n: 3 }) } }; } },
      { text: 'Simply watch.', hint: 'Heal 20% HP, −3 Gaze', do: (a) => { a.hpPct(0.2); a.gaze(-3); return 'Some things are only beautiful because you let them go.'; } },
    ] } },
  },
  {
    id: 'ev_ghost_market', title: 'The Ghost Market', zh: '鬼市', glyph: '鬼', realms: [4, 9], secret: true,
    pages: { start: { text: 'At midnight, lanterns open onto a market of the dead. They do not want your stones. They want your years.', choices: [
      { text: 'Trade 10 years of life.', hint: '−10 Max HP, gain a rare treasure', do: (a) => { a.maxHp(-10); return `A merchant with no face wraps ${a.relic(a.rollRelic('rare'))} in paper money.`; } },
      { text: 'Trade a memory.', hint: 'Remove 2 techniques', do: () => ({ prompt: 'remove', count: 2, text: 'You forget something. You cannot remember what.' }) },
      { text: 'Trade a promise.', hint: 'Gain 2 random treasures, gain Karmic Debt ×2', do: (a) => { const x = a.relic(a.rollRelic('common')); const y = a.relic(a.rollRelic('uncommon')); a.curse('curse_debt'); a.curse('curse_debt'); return `You receive ${x} and ${y}. The ghosts will collect.`; } },
    ] } },
  },
  {
    id: 'ev_lantern_festival', title: 'Festival of River Lanterns', zh: '河灯节', glyph: '灯', realms: [3, 7],
    pages: { start: { text: 'Mortals float lanterns down the river for their dead. Among them drift a few lanterns with your face painted on them.', choices: [
      { text: 'Gather your lanterns.', hint: 'Choose a Soul technique', do: (a) => { a.unlockPath('soul'); return { reward: { cards: a.cardChoices({ path: 'soul', n: 3 }) } }; } },
      { text: 'Float one for yourself.', hint: 'Heal to full. −1 Gaze', do: (a) => { a.hpPct(1); a.gaze(-1); return 'You mourn the people you were. It helps more than it should.'; } },
    ] } },
  },
  {
    id: 'ev_hourglass_monk', title: 'The Monk Who Counts', zh: '数息僧', glyph: '漏', realms: [2, 7],
    pages: { start: { text: 'A monk counts grains of sand passing through an hourglass. "Ninety-one thousand, four hundred and six. You have been here before. You do not remember. I do."', choices: [
      { text: '"Teach me what I forgot."', hint: 'Choose a Time technique', do: (a) => { a.unlockPath('time'); return { reward: { cards: a.cardChoices({ path: 'time', n: 3 }) } }; } },
      { text: '"How many times?"', hint: '???', do: (a) => { const n = (a.run.livesBefore || 0) + 1; a.maxHp(n >= 5 ? 5 : n); return `"This is your ${n}th visit," he says. "Last time you asked the same question." Your body remembers enough to grow sturdier.`; } },
    ] } },
  },
  {
    id: 'ev_tribulation_scar', title: 'Tribulation Scar', zh: '劫痕', glyph: '痕', realms: [3, 9],
    pages: { start: { text: 'A crater where someone else\'s tribulation struck. Lightning still crawls along the glassed earth. Whoever stood here failed.', choices: [
      { text: 'Absorb the residual lightning.', hint: 'Lose 10% HP. Choose a rare technique', do: (a) => { a.hpPct(-0.1); return { reward: { cards: a.cardChoices({ rarity: 'rare', n: 3 }) } }; } },
      { text: 'Search the crater.', hint: 'Gain stones', do: (a) => `You find ${a.stones(50)} stones in the glass, and a name that no one remembers.` },
    ] } },
  },
];
