// Simplified Chinese overlay for events (src/data/events.js + events2.js + events3.js).
// Shape: { [eventId]: { title, pages: { [pageKey]: { text, choices: [[text, hint], ...] } }, r: { English result: 中文 } } }
// text/hint may be functions of the event api (mirroring the English ones). Results (`r`) are matched by tx():
// {0}, {1}... capture interpolated values (names are localized automatically).
import { EVENTS2_ZH } from './events2.zh.js';
import { EVENTS3_ZH } from './events3.zh.js';
const REALM_ZH = ['', '引火', '通脉', '玉骨', '金炉', '灯魂', '道种', '执律', '域主', '断命'];
const PATH_ZH = { sword: '剑', blood: '血', time: '时', soul: '魂', fortune: '运', neutral: '气' };
const L = ['继续赶路。', ''];

export const EVENTS_ZH = {
  // ================================================================ volume 1
  ev_quiet_road: {
    title: '静路',
    pages: { start: { text: '难得一回，路上没有什么想要你的命。风里是松香。', choices: [
      ['在松下歇息。', '回复15%气血'],
      ['演练招式。', '精炼一门功法'],
    ] } },
    r: { 'You heal {0} HP.': '你回复了{0}点气血。', 'You practice until the form is clean.': '你反复演练，直到招式干净利落。' },
  },
  ev_beggar: {
    title: '老丐',
    pages: { start: { text: '路边一个脏兮兮的老头伸出一只缺口的破碗。他的眼睛清亮得不像乞丐。', choices: [
      [(a) => `给他${a.scaledStones(20)}枚灵石。`, '失去灵石。？？？'],
      ['分他些干粮。', '失去5%气血。？？？'],
      ['一脚踢翻破碗。', '魔名+1'],
    ] } },
    r: {
      'He eats, belches, and taps your forehead. A technique blooms in your mind: {0}.': '他吃完，打个嗝，在你额头一点。一门功法在你心中绽开：{0}。',
      'He eats, belches, and falls asleep. Perhaps he really is just a beggar.': '他吃完，打个嗝，睡着了。也许他真的只是个乞丐。',
      'He laughs as you walk away. You feel, absurdly, that you have failed a test.': '你走开时他在笑。你荒唐地觉得，自己没通过某场考验。',
    },
  },
  ev_wounded: {
    title: '伤徒',
    pages: { start: { text: '一名清钟阁的年轻弟子倒在芦苇丛中流血，胸前紧攥着一枚玉牌。"魔修……求你……"', choices: [
      [(a) => `为他包扎伤口，再给他${a.scaledStones(25)}枚灵石买药。`, '失去灵石，义名+2，他会记得你'],
      ['拿走玉牌，丢下他。', '获得灵石，魔名+2，获得一门功法'],
      L,
    ] } },
    r: {
      'He swears on his sect that he will repay you. Righteous people say such things often. Occasionally they mean it.': '他以宗门起誓必报此恩。正道中人常说这种话。偶尔也当真。',
      'The token holds a technique: {0}. Behind you, he stops calling out.': '玉牌中藏着一门功法：{0}。身后，他不再呼喊了。',
      'Saved a wounded Clear Bell disciple.': '救下一名受伤的清钟阁弟子。',
      'Robbed a dying Clear Bell disciple.': '抢劫了一名垂死的清钟阁弟子。',
    },
  },
  ev_disciple_returns: {
    title: '报恩',
    pages: { start: { text: '一位身着清钟白衣的修士拦住你的去路——随即深深一拜。正是你救下的那名弟子，如今已是内门。"清钟阁有恩必报。"', choices: [
      ['接受他的礼物。', '获得一件法宝'],
      ['请他教你功法。', '选择一门稀有功法'],
    ] } },
    r: { 'He presents {0}.': '他奉上{0}。' },
  },
  ev_disciple_revenge: {
    title: '复仇',
    pages: { start: { text: '他活了下来。如今更强了，还从正道联盟带来一位朋友。"还记得我吗？"', choices: [
      ['战。', '恶战'],
      [(a) => `付血钱：${a.scaledStones(60)}枚灵石。`, '失去灵石'],
    ] } },
    r: { 'He takes the stones without a word. Some debts are cheaper than others.': '他一言不发收下灵石。有些债，比别的便宜。' },
  },
  ev_sect_recruit: {
    title: '清钟阁',
    pages: { start: { text: '清钟阁钟声长鸣，正在开山收徒。一位长老注意到你不寻常的灵气。"阁中正缺你这样的人。当然，宗门的仇敌也会成为你的仇敌。"', choices: [
      ['加入清钟阁。', '义名+2，删除一门功法（门规），日后须尽义务'],
      ['潜入藏经阁偷书。', '获得稀有功法，魔名+2，天目+4'],
      L,
    ] } },
    r: { 'Sect discipline strips away a bad habit.': '门规磨去了一个坏习惯。', 'Joined the Clear Bell Pavilion.': '加入了清钟阁。' },
  },
  ev_sect_war: {
    title: '钟鸣战',
    pages: { start: { text: '一只传信纸鹤找到了你。清钟阁与赤莲堂开战，所有弟子都被召回。', choices: [
      ['应召。', '恶战，义名+2，法宝'],
      ['烧掉召令。', '义名−3，魔名+1，获得业债'],
    ] } },
    r: { 'Deserters are written into a different kind of ledger.': '逃兵会被写进另一种账册。', 'Deserted the Clear Bell Pavilion.': '叛离了清钟阁。' },
  },
  ev_crimson_lotus: {
    title: '赤莲之约',
    pages: { start: { text: '一个红绸女子坐在一池不是水的池边。"不论你做什么，正道都会叫你魔头。何不收些酬劳？"', choices: [
      ['接受禁法。', '获得一门强大的血道功法，魔名+2，天目+3，获得心魔'],
      ['以血换宝。', '气血上限−8，获得一件法宝'],
      ['拒绝。', '义名+1'],
    ] } },
    r: {
      'You learn {0}. Something else learns you back.': '你学会了{0}。另有某物，也学会了你。',
      'She drinks and smiles. You receive {0}.': '她饮下，微笑。你得到了{0}。',
      '"They will never thank you," she says. She is right.': '"他们永远不会谢你。"她说。她说得对。',
      'Took a forbidden method from the Crimson Lotus.': '从赤莲处取得禁法。',
    },
  },
  ev_spring: {
    title: '灵泉',
    pages: { start: { text: '一眼灵泉蒸汽升腾，灵气浓得连青苔都在发光。', choices: [
      ['沐浴。', '回复30%气血'],
      ['痛饮。', '气血上限+5，天目+1'],
      ['装瓶去卖。', '获得灵石'],
    ] } },
    r: { 'Your body remembers being more than mortal.': '你的身体忆起了自己曾不止是凡人。', 'You earn {0} spirit stones.': '你赚得{0}枚灵石。' },
  },
  ev_fortune_teller: {
    title: '盲卜',
    pages: { start: { text: '一位盲眼妇人摇动蓍草。草茎落成一个她从未见过的形状。"你的名字……不在书上。真有意思。"', choices: [
      [(a) => `付${a.scaledStones(30)}灵石，改写你的命。`, '转化一门功法'],
      [(a) => `付${a.scaledStones(30)}灵石，听一道隐秘汇流。`, '在典籍中揭示一种未发现的汇流'],
      ['问你如何死去。', '天目+2。？？？'],
    ] } },
    r: {
      'She erases one thing you were and writes another.': '她抹去你曾是的一样东西，写上另一样。',
      'She whispers a sequence of motions. It sounds like a poem. It is a killing move.': '她低声念出一串动作。听着像首诗。其实是一记杀招。',
      '"You already have," she says. "{0}"': '"你已经死过了。"她说，"{0}"',
      'Slain by {0}, last time.': '上一回，死于{0}之手。',
      'You simply have not noticed yet.': '只是你还没察觉罢了。',
    },
  },
  ev_gambling: {
    title: '三足蟾赌坊',
    pages: {
      start: { text: '修士们拿灵石赌骨骰。庄家永远赢——除非你的命不在书上。', choices: [
        [(a) => `押${a.scaledStones(30)}枚灵石。`, '约50%：翻倍'],
        L,
      ] },
      won: { text: '人群窃窃私语。坊主眯起了眼。', choices: [
        [(a) => `连本带利再押（${a.scaledStones(60)}）。`, '约40%：翻倍'],
        ['见好就收。', ''],
      ] },
      lost: { text: '坊主笑了，牙齿多得不对劲。', choices: [
        ['指控他们出千。', '战斗，魔名+1'],
        ['认输。', ''],
      ] },
    },
    r: {
      'The dice land in your favor.': '骰子落定，对你有利。',
      'The dice land against you.': '骰子落定，对你不利。',
      'You win again. The owner offers you tea, and a seat at the private tables. You decline both.': '你又赢了。坊主请你喝茶，又请你上雅座。你都谢绝了。',
      'Of course.': '果然。',
      'Rarest of all gamblers: one who stops.': '赌徒中最罕见的一种：懂得收手的人。',
      'Heaven\'s dice are loaded. You knew that.': '天道的骰子是灌了铅的。你早就知道。',
      'Broke the bank at the Three-Legged Toad.': '在三足蟾赌坊赢空了庄家。',
    },
  },
  ev_bai_meeting: {
    title: '昭阳',
    pages: { start: { text: '一个白衣少年走过。鸟儿落在他肩头。一片坠瓦擦着他的发丝落下，仿佛有人吩咐过它。这便是白昭阳，整个世界都围着他书写。', choices: [
      ['行礼，自报姓名。', '义名+1，获得一门功法'],
      ['偷他一丝气运。', '天目+8，获得稀有法宝，他会追杀你'],
      ['向他挑战。', '挑战远高于你境界的天之骄子。重赏'],
    ] } },
    r: {
      'He smiles kindly — the smile of someone who has never needed anything from anyone. He gifts you {0}.': '他和善地一笑——那是从不需要向任何人求取什么的人才有的笑。他赠你{0}。',
      'For an instant you pull on the threads that bind luck to him. One snaps free into your hand: {0}. He turns, puzzled. He has never been robbed before.': '刹那间，你拉扯那些把气运系在他身上的丝线。一根挣断，落入你手：{0}。他回过头，满脸困惑。他从未被偷过。',
      'Stole a thread of fortune from Bai Zhaoyang.': '从白昭阳身上偷走一缕气运。',
    },
  },
  ev_bai_vengeance: {
    title: '昭阳寻仇',
    pages: { start: { text: '他当然找到了你。是这世界亲口告诉他你在哪儿。"把你拿走的还来。那是为我写的。"', choices: [
      ['休想。', '与白昭阳一战'],
      ['还给他。', '失去最近获得的法宝，天目−5'],
    ] } },
    r: { 'You return it. He nods, already forgetting you. ': '你还给了他。他点点头，已经开始忘记你。', 'You return it. He nods, already forgetting you.': '你还给了他。他点点头，已经开始忘记你。' },
  },
  ev_former_self: {
    title: '己尸',
    pages: { start: { text: (a) => `老树下的树洞里躺着一具尸体，穿着你曾穿过的衣服。那是你——来自一条${a.pastLife ? '终结于' + REALM_ZH[a.pastLife.realm] + '境' : '早已终结'}的时间线。时间折回了；它却没有。`, choices: [
      ['搜它的遗物寻找功法。', '选择一门前世的你会的功法'],
      ['好好安葬你自己。', '气血上限+6，删除一门功法'],
      ['把它的骨头磨成墨。', '获得千死墨，天目+5'],
      ['唤醒它。', '与你的前身一战（恶战）。重赏'],
    ] } },
    r: {
      'You bury who you were. It is lighter than you expected.': '你埋葬了曾经的自己。比你想的要轻。',
      'Every death you have ever died is in this ink. It writes beautifully.': '你经历过的每一次死亡都在这墨里。它写起字来很美。',
    },
  },
  ev_ledger_corner: {
    title: '焚档',
    pages: { start: { text: '一个被抹去历史的宗门的档案库。一切都化为灰烬，只剩一角火烧不着的纸。你一移开视线，上面的字便自行重排。那是天命册的一片。', choices: [
      ['取走残角。', '获得天命册残角，天目+10，获得天印'],
      ['留下它。有些东西就该是灰。', '天目−5'],
    ] } },
    r: {
      'The moment you touch it, the sky darkens by a single shade. Heaven has noticed what you hold.': '你一触到它，天色便暗了一分。天道已注意到你手中之物。',
      'You walk out. Behind you, ash settles over the corner again.': '你走了出去。身后，灰烬重新覆上那一角。',
      'Found a torn corner of the Ledger of Heaven.': '寻得天命册的一角残页。',
    },
  },
  ev_inheritance: {
    title: '剑祖洞府',
    pages: { start: { text: '一座洞府，被一柄插在石中万年的剑封住。旁边刻着字："唯能承我剑意者，方可取我传承。"', choices: [
      ['握住那柄剑。', '失去15%气血：选择一门封印中的稀有功法（可能来自更高境界）'],
      ['研读石刻。', '精炼2门功法'],
      ['搜刮剑祖遗骨。', '获得一件法宝，魔名+1，与守护者一战'],
    ] } },
    r: { 'The carvings are not words. They are motions.': '那些石刻不是字。是招式。' },
  },
  ev_auction: {
    title: '潮市拍卖',
    pages: { start: { text: (a) => `潮市商队举行拍卖。今夜的拍品：${a.flag('auctionRelic') ? '一件稀有法宝' : '没什么值得你费心的'}。一位大族子弟也在竞价。`, choices: [
      [(a) => `出价${a.scaledStones(110)}枚灵石。`, '赢得法宝'],
      ['让那子弟赢，再伏击他。', '战斗，获得法宝，魔名+2'],
      ['改为卖点东西。', '删除一门功法，获得灵石'],
    ] } },
    r: { 'You win: {0}.': '你拍得：{0}。', 'Someone pays good money for your old habits.': '有人出大价钱买下你的旧习惯。' },
  },
  ev_heart_demon: {
    title: '心魔劫',
    pages: { start: { text: '入定之中，你遇见了自己，脸上挂着你从未有过的笑。"每一世你都随手扔掉。你还记得他们的名字吗？"', choices: [
      ['直面它。', '战斗。之后清除所有业障'],
      ['压制它。', '获得心魔，气血上限+6'],
      ['认同它。', '获得逆天意，天目+6'],
    ] } },
    r: {
      'It goes quiet. It does not go away.': '它安静了。却没有离开。',
      '"Yes," you say. "And I will throw away a thousand more." It laughs, delighted, and becomes you.': '"是。"你说，"我还会再扔掉一千世。"它开怀大笑，化作了你。',
    },
  },
  ev_village: {
    title: '柳渡烽烟',
    pages: { start: { text: '匪徒正在洗劫一个村子，像极了你长大的那个。在另一世里，你就死于这样一场劫掠。', choices: [
      ['保卫村子。', '战斗，义名+2，村民会酬谢你'],
      ['索要保护费。', '获得灵石，魔名+1'],
      L,
    ] } },
    r: { 'The bandits flee from your Qi. The villagers pay {0} stones. They do not thank you.': '匪徒在你的灵气前逃散。村民付了{0}枚灵石。他们没有道谢。' },
  },
  ev_heaven_speaks: {
    title: '天语',
    pages: { start: { text: '云层分开。一个没有喉咙的声音充满天地："回到你的位置去，异数，你将得到宽恕。"', choices: [
      ['跪下。', '天目−25，气血上限+8，删除一门功法'],
      ['拒绝。', '天目+10，获得破命钉或逆天意'],
    ] } },
    r: {
      'The pressure lifts. You feel smaller, and safer, and ashamed.': '威压散去。你觉得自己更渺小，更安全，也更羞愧。',
      'You say a single word. Lightning splits a mountain behind you; you do not turn around. You pick up {0} from the smoking rubble.': '你只说了一个字。雷霆劈开你身后的山；你没有回头。你从冒烟的碎石中拾起{0}。',
      'You say a single word. You learn {0}.': '你只说了一个字。你学会了{0}。',
      'Knelt before Heaven.': '向天道下跪。',
      'Refused Heaven to its face.': '当面拒绝了天道。',
    },
  },
  ev_furnace: {
    title: '游方炉师',
    pages: { start: { text: '一个独臂丹师背着一尊青铜炉。"功法不过是矿石。给我，我把它们熔成更好的东西。或者更坏。多半更好。"', choices: [
      ['随机精炼两门功法。', '随机两门未精炼的功法得到精炼'],
      ['熔铸两门功法。', '转化2门功法'],
      ['复制一门功法。', (a) => `支付${a.scaledStones(50)}枚灵石`],
    ] } },
    r: {
      'He returns {0} techniques, gleaming.': '他交还{0}门功法，熠熠生辉。',
      'He finds nothing worth melting.': '他没找到值得熔炼的东西。',
      'He hammers. Sparks fly. Something new cools on the anvil.': '他抡锤。火星飞溅。砧上冷却出一件新东西。',
      'He casts a second mold.': '他又浇铸了一个模子。',
    },
  },
  ev_seclusion_cave: {
    title: '隐洞',
    pages: { start: { text: '一个深得连天目都得眯起眼的洞穴。闭关修炼的绝佳之所。', choices: [
      ['闭关。', '精炼一门功法，天目−6'],
      ['苦练至见血。', '失去10%气血，选择一门本道途功法'],
    ] } },
    r: { 'Time passes. Heaven loses track of you, a little.': '时光流逝。天道稍稍跟丢了你。' },
  },
  ev_hungry_moon: {
    title: '饿月殿',
    pages: { start: { text: '一座凿在崖壁阴面的神殿。这里的魔修崇拜饥饿本身。"喂饱月亮，月亮便喂饱你。"', choices: [
      ['以你的生机喂它。', '气血上限−12，获得稀有法宝，魔名+2'],
      ['以一门功法喂它。', '删除一门功法，获得灵石'],
      ['肃清此殿。', '恶战，义名+3'],
    ] } },
    r: { 'The moon eats. You receive {0}.': '月亮进食了。你得到了{0}。', 'The moon eats. It is not satisfied. It never is.': '月亮进食了。它不满足。它从不满足。' },
  },
  ev_star_rain: {
    title: '星雨',
    pages: { start: { text: '群星划过夜空，每一颗都是某种上古领悟的碎片。你可以接住一颗——只要你够快，只要天道没注意。', choices: [
      ['接住一颗星。', '选择一门稀有功法，天目+3'],
      ['只是看着。', '回复20%气血，天目−3'],
    ] } },
    r: { 'Some things are only beautiful because you let them go.': '有些东西之所以美，只因你放手了。' },
  },
  ev_ghost_market: {
    title: '鬼市',
    pages: { start: { text: '子夜时分，灯笼引向一座亡者的集市。他们不要你的灵石。他们要你的年岁。', choices: [
      ['以十年阳寿交易。', '气血上限−10，获得稀有法宝'],
      ['以一段记忆交易。', '删除2门功法'],
      ['以一个承诺交易。', '获得2件随机法宝，获得业债×2'],
    ] } },
    r: {
      'A merchant with no face wraps {0} in paper money.': '一个没有脸的商人用纸钱包起{0}。',
      'You forget something. You cannot remember what.': '你忘了某样东西。你想不起是什么。',
      'You receive {0} and {1}. The ghosts will collect.': '你得到了{0}与{1}。鬼会来收账的。',
    },
  },
  ev_lantern_festival: {
    title: '河灯节',
    pages: { start: { text: '凡人们为亡者放河灯。其中漂着几盏，画着你的脸。', choices: [
      ['收拢你的灯。', '选择一门魂道功法'],
      ['为自己放一盏。', '回满气血。天目−1'],
    ] } },
    r: { 'You mourn the people you were. It helps more than it should.': '你哀悼曾经的那些自己。这比想象中更有用。' },
  },
  ev_hourglass_monk: {
    title: '数息僧',
    pages: { start: { text: '一位僧人数着沙漏中流过的沙粒。"九万一千四百零六。你来过这里。你不记得了。我记得。"', choices: [
      ['"教我我所遗忘的。"', '选择一门时道功法'],
      ['"多少次了？"', '？？？'],
    ] } },
    r: { '"This is your {0}th visit," he says. "Last time you asked the same question." Your body remembers enough to grow sturdier.': '"这是你第{0}次来。"他说，"上回你也问了同样的问题。"你的身体记得足够多，变得更结实了。' },
  },
  ev_tribulation_scar: {
    title: '劫痕',
    pages: { start: { text: '一处别人渡劫时留下的坑。雷光仍在琉璃化的地面上爬动。站在这里的人，没有渡过去。', choices: [
      ['吸收残余雷霆。', '失去10%气血。选择一门稀有功法'],
      ['搜寻坑底。', '获得灵石'],
    ] } },
    r: { 'You find {0} stones in the glass, and a name that no one remembers.': '你在琉璃中找到{0}枚灵石，和一个无人记得的名字。' },
  },
  ...EVENTS2_ZH,
  ...EVENTS3_ZH,
};
