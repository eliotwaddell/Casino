// Simplified Chinese overlay for src/data/events2.js (same shape as events.zh.js).
import { tx } from '../i18n.js';

const REALM_ZH = ['', '引火', '通脉', '玉骨', '金炉', '灯魂', '道种', '执律', '域主', '断命'];
const PATH_ZH = { sword: '剑', blood: '血', time: '时', soul: '魂', fortune: '运' };
const LAWS_ZH = { law_echoes: '回响律', law_blood: '血主律', law_accumulation: '积律', law_inevitability: '必然律', law_multitude: '众律', law_iron: '铁律', law_momentum: '势律', law_hunger: '饥律', law_defiance: '逆律' };
const LAW_TEXT_ZH = {
  law_echoes: '每回合你打出的第一张牌打出两次。',
  law_blood: '灵气不足时，每缺1点可支付3点气血代替。献祭给予1点劲力。',
  law_accumulation: '回合结束时，每点未用灵气化为5点护体（受修为倍增）。',
  law_inevitability: '迟发效果提前1回合发动，且伤害翻倍。',
  law_multitude: '你的灵行动两次。召灵时抽1张牌。',
  law_iron: '护体永不消散。获得的护体减少10%。',
  law_momentum: '每张牌都增加锋。每点锋使攻击伤害+2（受修为倍增）。',
  law_hunger: '每有敌人死去，获得2点灵气、抽2张，并回复5%气血上限。',
  law_defiance: '每场战斗开始时，获得等同天目÷15的劲力。',
};
const L = ['继续赶路。', ''];
const lawOffer = (a, k) => (a.flag('ev2_lawOffer') || [])[k];

export const EVENTS2_ZH = {
  // ---------------------------------------------------------------- Golden Hearth
  ev2_pill_debt: {
    title: '潮市赊丹',
    pages: { start: { text: '潮市商队的钱婶只瞥了你一眼便掂出了斤两。"炉子这么新，还在漏。我这儿有一颗封炉丹。你以后再付。人人都是以后再付。"', choices: [
      ['赊下这颗丹。', '气血上限+14，回满气血。两个境界后到期还债'],
      ['赊一件法宝。', '获得一件罕见法宝。两个境界后到期还债'],
      [(a) => `直接买下：${a.scaledStones(80)}枚灵石。`, '失去灵石，气血上限+8'],
      L,
    ] } },
    r: {
      'It tastes of iron and honey. Your furnace stops leaking. Somewhere, an abacus clicks.': '它尝起来有铁锈和蜂蜜的味道。你的炉不再漏了。某处，一只算盘响了一声。',
      'She wraps {0} in oilcloth and writes your name in a very small book.': '她用油布包好{0}，在一本很小的册子上写下你的名字。',
      '"No credit?" She looks almost hurt. "How unusual. How boring."': '"不赊账？"她几乎有些受伤，"真少见。真无趣。"',
      'Took a Furnace-Sealing Pill on credit from the Tide Market.': '在潮市赊了一颗封炉丹。',
    },
  },
  ev2_pill_collector: {
    title: '讨债',
    pages: { start: { text: '一个背着账册大小算盘的男人走到你身边，与你并肩而行。"钱婶向您问好。还有利息。"', choices: [
      [(a) => `支付${a.scaledStones(120)}枚灵石。`, '失去灵石。债务两清'],
      ['以血肉偿还。', '气血上限−15%'],
      ['以法宝抵债。', '失去一件随机法宝'],
      ['赖账。', '恶战，魔名+2，获得业债'],
    ] } },
    r: {
      'He clicks three beads and bows. "The caravan remembers good customers." So does everyone else.': '他拨了三颗珠子，躬身一礼。"商队记得好主顾。"别人也都记得。',
      'He takes it the old way: {0} years of vitality, drawn out through the palm. He is very polite about it.': '他用老法子收账：从你掌心抽走{0}年生机。他做得十分客气。',
      'He appraises {0} at a fraction of its worth. Debtors never set the price.': '他把{0}估了个零头。欠债的人从来定不了价。',
    },
  },
  ev2_cauldron_child: {
    title: '人丹',
    pages: { start: { text: '一个赤莲丹师守着一口小屋大小的丹鼎。鼎中药草铺底，睡着一个孩子——用药养了九年，只为炼成一颗开炉丹。"天亮就好，"他说，"要出个价吗？"', choices: [
      ['砸了丹鼎。', '恶战，义名+3，天目+2'],
      [(a) => `买下这颗丹：${a.scaledStones(70)}枚灵石。`, '失去灵石，气血上限+20，魔名+3，天目+4'],
      ['以你自己的血代替那孩子。', '气血上限−12，义名+2，精炼2门功法'],
      L,
    ] } },
    r: {
      'It is the most potent thing you have ever swallowed. You do not sleep well for a while.': '这是你吞下过的最猛烈的东西。之后很久你都睡不安稳。',
      'The alchemist shrugs: a pill is a pill. Your blood boils in the cauldron, and something in your own furnace burns cleaner for it. The child wakes and runs.': '丹师耸耸肩：丹就是丹。你的血在鼎中沸腾，你自己炉中也有什么因此烧得更纯。孩子醒来，跑了。',
      'Smashed a Crimson Lotus pill-cauldron and freed the child inside.': '砸毁赤莲丹鼎，救出鼎中孩童。',
      'Swallowed a pill made of a child.': '吞下了一颗以孩童炼成的丹。',
    },
  },
  ev2_furnace_tomb: {
    title: '九火丹师墓',
    pages: { start: { text: '封死的门后，一尊丹炉仍在燃烧——三千年来，没有任何东西喂它。炉主盘坐炉前，眼窝里只剩尘土。炉火像饥饿的野兽般转向你。', choices: [
      ['喂它两门功法。', '转化2门功法，随后随机精炼1门'],
      ['跪下，承接传承。', '失去20%气血：选择一门封印中的稀有功法'],
      ['把炉心撬出来。', '与其守护者恶战。获得铜炉心（或其他法宝）'],
    ] } },
    r: { 'The furnace roars. What comes out is not what went in.': '丹炉怒吼。出来的，已不是进去的。' },
  },
  ev2_page_margin: {
    title: '页边',
    pages: { start: { text: (a) => `入定中，你展开无字页。页边已不再空白：${a.run.livesBefore}道刻痕，笔迹各异——全都出自你手。每一次归来，都会留下些什么。`, choices: [
      ['细读最早的刻痕。', (a) => `随机精炼至多${Math.min(4, a.run.livesBefore)}门功法`],
      ['数一数你的死亡。', (a) => `气血上限+${Math.min(16, 2 * a.run.livesBefore)}`],
      ['写下一行你自己的字。', '天目+10，选择一门封印中的稀有功法'],
    ] } },
    r: {
      'Lessons from dead hands: {0} techniques sharpen.': '亡者之手的教诲：{0}门功法变得锋利。',
      'You already know everything they had to teach.': '它们能教的，你都已经会了。',
      'Your body remembers each death, and declines to repeat them.': '你的身体记得每一次死亡，并拒绝重蹈覆辙。',
    },
  },
  ev2_spurned_rebirth: {
    title: '天弃者墓',
    pages: { start: { text: '一座无名之墓，只有天道亲手凿下的警告：自天命册除名。墓中一具修士遗骨，骨髓仍燃着黑火。它可以成为你的。你与生俱来的一切，都将被焚尽。', choices: [
      ['取走天弃之髓。', '你的体质变为天弃体（每回合灵气+1，所获天目翻倍）。天目+10，获得天印'],
      ['研磨骨头，取其余火。', '气血上限+8，精炼1门功法'],
      ['重新封上墓门。', '天目−6'],
    ] } },
    r: {
      'Your old body burns out of you like a fever breaking. You are stronger. You are hated. The sky has a new favorite target.': '旧躯如高烧退去般从你身上烧尽。你更强了。你被憎恨了。苍天有了新的心头之靶。',
      'A safer theft. The dead do not object.': '更稳妥的偷窃。死者并无异议。',
      'Some doors are best closed from the outside.': '有些门，最好从外面关上。',
      'Took the marrow of the Heaven-Spurned.': '取了天弃者之髓。',
    },
  },
  ev2_beneath_notice: {
    title: '天不见',
    pages: { start: { text: '天道的注意从你身上滑过，仿佛你只是一件家具。在一座正道之城里，清钟藏经库由凡人把守——却没有任何真正在看的东西。你可以走进去。也可以同样无人察觉地走开。', choices: [
      ['在库中研读一季。', '精炼2门功法，天目+6'],
      ['把经库洗劫一空。', '获得一件稀有法宝，魔名+3，天目+12'],
      ['继续被遗忘。', '气血上限+6，回复25%气血'],
    ] } },
    r: {
      'No one thinks to ask who you are. That, too, is a kind of power.': '没人想到问你是谁。这也是一种力量。',
      'You leave with {0}. Only afterwards does the sky seem to turn its head.': '你带着{0}离开。直到事后，苍天才仿佛转过头来。',
      'You live a quiet month as nobody. It is the first rest you have had in several lifetimes.': '你以无名之人的身份安静地过了一个月。这是你几世以来第一次真正歇息。',
    },
  },
  ev2_path_exchange: {
    title: '易道',
    pages: { start: { text: (a) => `十字路口有个无人看守的摊子，只挂着一块牌子：换道。概不退换。你感到体内的${PATH_ZH[a.mainPath()] || '所选'}道如一条河——并明白自己可以把它尽数倒出，再饮下另一条。`, choices: [
      ...['sword', 'blood', 'time', 'soul', 'fortune'].map((p) => [`以你的道换取${PATH_ZH[p]}道。`, `主道途的每门功法都变为随机的${PATH_ZH[p]}道功法（第一门为稀有）。天目+8`]),
      L,
    ] } },
    r: {
      'You pour out {0} techniques of {1}. In their place: {2}. Your hands feel like someone else\'s, for a while.': '你倒出{0}门{1}道功法。取而代之的是：{2}。有好一阵子，你的双手像是别人的。',
      silence: '一片寂静',
      'Exchanged the {0} path for the {1} path.': '以{0}道换取了{1}道。',
    },
  },
  // ---------------------------------------------------------------- Lantern Soul
  ev2_lantern_disciple: {
    title: '点灯孤女',
    pages: { start: { text: '一个十岁的女孩跟了你三天。她看得见你的魂灯；凡人本不该看见。"教我，"她说，"不然我就一直跟着。"她自己的灯很小，却很亮。', choices: [
      ['收她为徒，倾囊相授。', '传她一门功法（删除一门），义名+1。她会回来'],
      ['收她作抄写功法的仆役。', '复制一门功法，魔名+1。她会回来'],
      ['把她的灯烧进你的灯里。', '选择一门魂道功法，气血上限+6，魔名+3，获得心魔'],
      ['打发她走。', ''],
    ] } },
    r: {
      'You teach her something you know, and find you no longer need it.': '你教她一样你会的东西，随后发现自己不再需要它了。',
      'She copies by lantern light until her fingers bleed. She does not complain. She remembers.': '她借着灯光抄写，直到手指流血。她没有抱怨。她记着。',
      'She stops following on the fourth day. You are mostly relieved.': '第四天她不再跟着了。你大体上松了口气。',
      'Took the lamplighter\'s orphan as a disciple.': '收点灯人的孤女为徒。',
    },
  },
  ev2_disciple_grown: {
    title: '徒归',
    pages: { start: {
      text: (a) => (a.flag('ev2_disciple') === 'harsh'
        ? '她已长大，她的灯燃着冰冷的蓝焰。她不是一个人——身后的人都戴着面具。"你教会了我一个人值多少，"她说，"我就按这个价把你卖了。"'
        : a.run.infamy > a.run.renown
          ? '她已长大。她听说了关于你的那些传闻，来看看是否属实。她身后，一名正道联盟的复仇者在等她一句话。'
          : '她在你最落魄的时刻找到你——浑身是血，寡不敌众，远离故乡——然后挡在你与黑暗之间，仿佛为此练习了许多年。她确实练了许多年。'),
      choices: [
        ['杀出一条路。', '恶战（刺客），获得一件法宝'],
        ['让她拿走她受雇来拿的东西。', '失去一件随机法宝'],
        ['把真相告诉她。', '随机精炼2门功法，魔名−1'],
        ['在她开口前让她闭嘴。', '恶战，魔名+3'],
        ['接受她的帮助。', '回复40%气血，获得一件罕见法宝'],
        ['送她回安全的家去。', '义名+2，清除至多2张业障'],
      ],
    } },
    r: {
      'She takes {0} and does not look back. You trained her well.': '她拿走{0}，头也不回。你把她教得很好。',
      'She listens to all of it. She sends the avenger away. Before leaving, she corrects your forms the way you once corrected hers ({0} refined).': '她从头听到尾。她打发走了复仇者。临走前，她像你当年纠正她那样纠正了你的招式（精炼{0}门）。',
      'Together you walk out of the dark. She presses {0} into your hand: "Master\'s share."': '你们一同走出黑暗。她把{0}塞进你手里："师父的那份。"',
      'She argues. You win, barely. Her lantern-light lingers on you for days.': '她争辩。你勉强赢了。她的灯光在你身上留了好几天。',
      'She argues. You win, barely. Her lantern-light lingers on you for days{0}.': '她争辩。你勉强赢了。她的灯光在你身上留了好几天{0}。',
      ', burning away {0} affliction': '，烧去了{0}张业障',
      ', burning away {0} afflictions': '，烧去了{0}张业障',
      'Told your disciple the truth.': '把真相告诉了你的弟子。',
      'Killed your own disciple.': '杀了自己的弟子。',
    },
  },
  ev2_lantern_ferry: {
    title: '灯渡',
    pages: { start: { text: (a) => `灯河的摆渡人撑船而来，船上只有一位乘客：一盏画着你面孔的灯，火苗几近熄灭。"你的，"他说，"来自抵达${REALM_ZH[a.pastLife ? a.pastLife.realm : 1]}境、${a.pastLife && a.pastLife.deathBy ? '死于' + tx(a.pastLife.deathBy) + '之手' : '悄然终结'}的那一世。它从没到过彼岸。"`, choices: [
      ['以你自己的魂重新点燃它。', '气血上限−8：获得一门前身会的、已精炼的功法'],
      ['让它渡过去。', '回满气血，删除一门功法'],
      ['饮下它的灯油。', '获得守夜心灯（或一件稀有法宝），天目+5，获得心疑'],
    ] } },
    r: {
      'The flame steadies. You remember {0} — not as you learned it, but as you mastered it.': '火苗稳住了。你忆起了{0}——不是初学时的样子，而是大成时的样子。',
      'The lantern drifts to the far shore and goes out gently. You put something down with it.': '那盏灯漂到彼岸，轻轻熄灭。你也随它放下了一些东西。',
      'Your former self burns inside you now. You gain {0}. At night, it asks why you let it die.': '如今你的前身在你体内燃烧。你获得了{0}。夜里，它问你为何任它死去。',
    },
  },
  ev2_enforcer_parley: {
    title: '天罚之额',
    pages: { start: { text: '一位天罚使落在你面前，却没有出手。它的脸是一张白纸。"定额，"它说，"一州一个异数。给我另一个名字，我便把你记为已处置。"', choices: [
      ['给它一个名字。', '天目−20，魔名+3，获得业债'],
      ['让它取走凭证。', '气血上限−15%，天目−25'],
      ['拒绝。', '与天罚使恶战，天目+5，获得一件稀有法宝'],
    ] } },
    r: {
      'You name a hermit who once shared his fire with you. The Enforcer writes it down. Far away, a fire goes out.': '你说出一个曾与你分火取暖的隐士之名。天罚使记了下来。远方，一堆火熄灭了。',
      'It takes {0} years of your life as proof that the anomaly was dealt with. The sky is quieter. So are you.': '它取走你{0}年寿命，作为异数已被处置的凭证。天空安静了些。你也是。',
      'Sold another cultivator to Heaven\'s Enforcer.': '把另一名修士出卖给了天罚使。',
    },
  },
  // ---------------------------------------------------------------- Dao Seed
  ev2_dao_debate: {
    title: '镜湖论道',
    pages: { start: { text: '冰封的湖面上，一位清钟方丈与一名饿月布道者已争了九天：道，是克制，还是欲求？一群修士等着看你站在哪边。两人都没有错。', choices: [
      ['站在方丈一边：克制。', '义名+2，精炼2门功法'],
      ['站在布道者一边：欲求。', '魔名+2，复制一门功法'],
      ['告诉他们两人都错了。', '天目+8，义名−1，魔名+1，选择一门稀有功法'],
      ['永远结束这场辩论。', '与二人恶战，魔名+2，天目+4，额外灵石'],
    ] } },
    r: {
      'You speak of the blade that is never drawn. The abbot bows. Your own forms grow cleaner.': '你谈起永不出鞘的剑。方丈躬身。你自己的招式也更纯净了。',
      'You speak of the river that swallows every stream. The preacher laughs, delighted. You want more — and take it.': '你谈起吞没百川的大河。布道者开怀大笑。你想要更多——便取了。',
    },
  },
  ev2_ledger_clerk: {
    title: '天命册吏',
    pages: { start: { text: '一个瘦小疲惫的天律小吏坐在里程碑上，袖口沾着墨。"你给人添了好多文书，"他叹道，"我可以先用铅笔把你记上。暂时的。天道就不会再看你了。当然，铅笔迟早要描墨的。"', choices: [
      ['让他用铅笔记上你。', '天目归零，获得一件稀有法宝。两个境界后，你的命数将至'],
      ['杀了小吏，夺他的册页。', '战斗，天目+10，获得一件稀有法宝'],
      ['问他白昭阳的命里写了什么。', '天目+3，精炼1门功法'],
      L,
    ] } },
    r: {
      'He writes a line with a stub of graphite and hands you {0} "for your trouble." The sky forgets you at once.': '他用一截铅芯写下一行，递给你{0}，"辛苦了。"苍天立刻忘了你。',
      'He reads you a paragraph. Bai Zhaoyang\'s whole life, every triumph, in advance. You know his next move now. You know everyone\'s, a little.': '他给你念了一段。白昭阳的一生，每一场胜利，都预先写好。如今你知道他的下一步了。也稍稍知道了每个人的。',
      'Was pencilled into the Ledger of Heaven.': '被用铅笔记入了天命册。',
    },
  },
  ev2_clerk_collects: {
    title: '墨定',
    pages: { start: { text: '小吏回来了，不再疲惫。他身后的空气被划成一行行格线。"你的条目已经定稿，"他说，"死因：此处。日期：今日。"', choices: [
      ['迎接你被写下的死。', '与你的业力化身恶战，获得一件稀有法宝'],
      ['接受一个较轻的命数。', '气血上限−20%，获得命伤'],
      ['把你那一行从他书里撕掉。', '天目+20，获得逆天意，获得天印'],
    ] } },
    r: {
      'He amends the entry: not death, merely ruin. {0} years are struck out in a neat hand.': '他修订了条目：不是死，只是毁。{0}年被工整地划去。',
      'The page rips with a sound like thunder a long way off. The clerk stares at the gap. "That," he says, "is going to be a great deal of paperwork."': '书页撕开，声如远雷。小吏盯着那道缺口。"这下，"他说，"文书可多了。"',
      'Tore your own entry out of the Ledger.': '把自己的条目从天命册上撕了下来。',
    },
  },
  ev2_seed_garden: {
    title: '枯种园',
    pages: { start: { text: '一座隐秘山谷，上古修士临死前把道种种在这里，盼着有人照料。大多已成空壳。唯有一颗仍在搏动，一头树皮与饥饿化成的兽守着它。', choices: [
      ['把你的感悟嫁接到活种上。', (a) => `选择一门封印中的稀有${PATH_ZH[a.mainPath()] ? PATH_ZH[a.mainPath()] + '道' : ''}功法`],
      ['吃下一颗枯种。', '气血上限+14，获得心疑'],
      ['斩杀守护者，取走完整的种子。', '恶战，获得一件稀有法宝，天目+2'],
    ] } },
    r: { 'Someone else\'s understanding takes root in you. It disagrees with yours.': '别人的感悟在你体内生根。它与你的感悟意见相左。' },
  },
  ev2_eye_upon_you: {
    title: '天目开',
    pages: { start: { text: '天没有暗下来。天睁开了。一只一州大小的眼睛注视着你，林中每一片叶子都转向你。鸟儿歌至一半便噤了声。天道不再只是瞥一眼。', choices: [
      ['瞪回去。', '天目+10，获得破命钉（或一件稀有法宝），获得天印'],
      ['埋藏你的修为。', '天目−30，至多2门已精炼的功法失去精炼'],
      ['给它一座城去看。', '天目−40，魔名+4，获得心魔'],
    ] } },
    r: {
      'You do not blink. Something in the sky does. Where its gaze burned the ground, you find {0}.': '你没有眨眼。天上的某物眨了。在它目光灼过的地面上，你找到了{0}。',
      'You crush your own light down to an ember. {0} The Eye drifts on, unsure.': '你把自己的光压成一点余烬。{0}那只眼迟疑着移开了。',
      '{0} hard-won refinements gutter out.': '{0}门得来不易的精炼就此熄灭。',
      'There was little to lose.': '本就没什么可失去的。',
      'You set a mortal city alight with forbidden fire. The Eye turns toward the smoke. You walk away while it is looking.': '你以禁火点燃一座凡人之城。那只眼转向浓烟。趁它在看，你走开了。',
      'Stared into the open Eye of Heaven.': '直视了睁开的天目。',
      'Turned Heaven\'s Eye upon a mortal city.': '把天目引向了一座凡人之城。',
    },
  },
  // ---------------------------------------------------------------- Law Bearer
  ev2_law_arbiter: {
    title: '废律庭',
    pages: { start: { text: (a) => `一座空荡的法庭浮在云中，长椅上坐满了改变过主意的执律者之影。判官之座空着。案上：你的律——${LAWS_ZH[a.run.law] || '无名'}，以及另外两条无主之律。`, choices: [
      ...[0, 1].map((k) => [
        (a) => { const id = lawOffer(a, k); return id ? `改为背负${LAWS_ZH[id]}。` : '一页白纸。'; },
        (a) => { const id = lawOffer(a, k); return id ? `替换你的律：${LAW_TEXT_ZH[id]}气血上限−10%，天目+6` : ''; },
      ]),
      ['坐上判官之座。', '与法庭之影战斗，义名+3，获得一件稀有法宝'],
      ['守住你的律。', '精炼1门功法'],
    ] } },
    r: {
      'You tear {0} out of yourself. It hurts the way only true change hurts. The {1} settles into the gap.': '你把{0}从自身撕出。那是唯有真正的改变才有的痛。{1}填进了那道缺口。',
      'Unmade {0} and took up the {1}.': '废去{0}，改执{1}。',
      'Doubt considered and refused makes a Law heavier.': '被审视过又被拒绝的疑虑，让一条律更重。',
      'your old Law': '你的旧律',
    },
  },
  ev2_lotus_pledge: {
    title: '护法之席',
    pages: { start: { text: '赤莲堂需要一位执律者做护法，他们选中了你。红绸使者用漆盘奉上堂印。"我们的仇敌便是你的仇敌。我们的宝库也是。"', choices: [
      ['接受护法之席。', '获得赤帝玺（或一件稀有法宝），魔名+2。堂中会召唤你'],
      ['接受——再密报清钟阁。', '获得堂印（或一件稀有法宝），义名+1。一场危险的双面戏'],
      ['当面拒绝。', '与使者的护卫恶战，义名+2'],
      L,
    ] } },
    r: {
      'You take {0}. It is warm, as if recently held by someone who is no longer alive.': '你接过{0}。它是温的，仿佛刚被一个已不在人世的人握过。',
      'You take {0} with a demon\'s smile and send a crane to the Clear Bell Pavilion that same night.': '你带着魔头般的笑接过{0}，当夜便放了一只纸鹤飞往清钟阁。',
      'Became Protector of the Crimson Lotus Hall.': '成为赤莲堂护法。',
    },
  },
  ev2_lotus_summons: {
    title: '莲召',
    pages: { start: { text: (a) => (a.flag('ev2_lotus') === 'spy'
      ? '赤莲堂的召令到了：杀掉镇守北关的清钟长老。同一夜，清钟阁的纸鹤也到了：赤莲堂的几位堂主会聚在关口观战。一个陷阱，两方人马，绳头握在你手里。'
      : '赤莲堂的召令到了，以血封缄：杀掉镇守北关的清钟长老。"护法护法，"使者提醒你，"便是除去威胁。"'), choices: [
      ['杀了长老。', '恶战，魔名+3，义名−2，获得一件稀有法宝'],
      ['对赤莲堂主收网。', '与两名刺客恶战，义名+4，获得一件稀有法宝'],
      ['拒绝召令。', '失去赤帝玺（若持有），获得心魔'],
    ] } },
    r: {
      'The seal crumbles to red dust in your pocket. In its place, the Hall leaves a whisper that never quite stops.': '堂印在你怀中碎成红尘。取而代之的，是赤莲堂留下的一缕永不停歇的低语。',
      'Slew a Clear Bell elder for the Crimson Lotus.': '为赤莲堂斩杀了一名清钟长老。',
      'Betrayed the Crimson Lotus Hall at the northern pass.': '在北关出卖了赤莲堂。',
    },
  },
  ev2_bai_crown: {
    title: '域主大会',
    pages: { start: { text: (a) => `域主大会上，白昭阳被加冕为年轻诸主之首。${a.flag('baiMet') === 'thief' ? '他的目光穿过大殿找到了你；他从未忘记你偷走的那缕丝线。' : a.flag('rivalDefeated') ? '他记得败给你的那一回。那是他一生中唯一没被写下的事。' : '他热情地问候你，一如他问候每一个人。'}人群分开，想看看那个无字之人会做什么。`, choices: [
      ['当着大会向他挑战。', '与天命白昭阳一战。获得一件稀有法宝'],
      ['让他看清他的每一场胜利都是写好的。', '天目+8。下一境界他会来找你'],
      ['躬身道贺。', (a) => (a.flag('baiMet') === 'thief' ? '天目−10' : '天目−10，义名+1，获得一件罕见法宝')],
    ] } },
    r: {
      '{0} The smile slides off his face for the first time in his life. He leaves the hall without his crown.': '{0}这是他生平第一次笑容从脸上滑落。他离开大殿，没有带走他的冠冕。',
      'You recite his next ten years to him, word for word.': '你把他接下来的十年一字不差地背给他听。',
      'You tell him what he will say next — and he says it.': '你告诉他他下一句会说什么——他便说了。',
      'He accepts your bow coldly. Heaven, at least, is pleased to see you kneel.': '他冷冷受了你一拜。至少天道乐于看你屈膝。',
      'He embraces you like a brother and gifts you {0}. Heaven relaxes. Its favorite is happy.': '他像兄弟般拥抱你，赠你{0}。天道放松下来。它的宠儿很开心。',
      'Showed Bai Zhaoyang that his life was written.': '让白昭阳看清他的一生早已写定。',
    },
  },
  // ---------------------------------------------------------------- Domain Lord
  ev2_bai_unwritten: {
    title: '无命白昭阳',
    pages: { start: { text: '他在雨中找到你，雨不再为他分开。他的气运像水从裂碗中流尽。"我做的一切都是被口授的，"他说，"那你告诉我——你是什么？教我怎么活，没有剧本地活。"', choices: [
      ['与他并肩，对抗天律。', '天目+10，获得一件稀有法宝，获得逆天意'],
      ['趁他虚弱了结他。', '与衰落的白昭阳一战，魔名+2，获得一件稀有法宝'],
      ['拒他于门外。', '天目−6，回复20%气血'],
    ] } },
    r: {
      'He gives you {0} — "it was written for me; I choose to give it away" — and for the first time in his life, does something no one expected.': '他把{0}给了你——"这是为我写的；我选择送出去"——这是他生平第一次做了无人预料的事。',
      'You leave him in the rain. Heaven, watching, decides you were never as dangerous as it feared.': '你把他留在雨里。旁观的天道断定，你从来不像它担心的那样危险。',
      'Bai Zhaoyang, cut loose from his fate, swore himself to your cause.': '挣脱了命数的白昭阳，立誓追随于你。',
    },
  },
  ev2_domain_collision: {
    title: '双域相撞',
    pages: { start: { text: '你的领域展开——撞上了另一个。一位老域主已占据这片山谷四百年；在两个世界相接之处，草同时朝两个方向生长。"退让，"他说，"否则我们之中有一个不再存在。"', choices: [
      ['让他不再存在。', '与域主恶战，获得一件稀有法宝'],
      ['让出山谷。', '天目−8，失去一件随机法宝，义名+2'],
      ['融合两个领域。', '气血上限−15%，精炼3门功法，天目+5'],
    ] } },
    r: {
      'You fold your Domain away and leave {0} as tribute. He seems surprised anyone still has manners.': '你收起领域，留下{0}作为贡礼。他似乎很惊讶，竟还有人讲礼数。',
      'Two worlds grind together and become one stranger world. You come out of it smaller, and far more precise.': '两个世界相互碾磨，成了一个更奇异的世界。你从中走出，变得更小，也精准得多。',
    },
  },
  ev2_thread_of_another: {
    title: '短线',
    pages: { start: { text: '以断命之眼，你看见摆渡人的女儿在河岸上笑。她的命线明天就到头了，写得工整而漠然。不会有什么特别的东西杀死她。天命册只是不再需要她了。', choices: [
      ['斩去她的死期。', '天目+12，义名+2，获得红线（或一件稀有法宝）'],
      ['让天命册如其所写。', '天目−6，回复20%气血'],
      ['把她未用的年岁据为己有。', '气血上限+20，魔名+3，获得心魔'],
    ] } },
    r: {
      'The cut thread curls into your palm and becomes {0}. Tomorrow comes; she does not notice it was meant to be her last.': '断线蜷进你掌心，化作{0}。明天来了；她没察觉那本该是她的最后一天。',
      'You are not everyone\'s Page. You walk on before tomorrow arrives.': '你不是所有人的那一页。你在明天到来前走开了。',
      'She was going to die anyway. You tell yourself this several times. The years fit you perfectly.': '她反正也要死的。你这样告诉自己好几遍。那些年岁与你严丝合缝。',
      'Severed a stranger\'s written death.': '斩断了一个陌生人被写下的死。',
    },
  },
  ev2_heaven_fragment: {
    title: '天律残片',
    pages: { start: { text: '琉璃坑中躺着一样本不该会坠落的东西：一片天道意志的碎片，仍嗡鸣着条条规矩。在它附近，雨往上落，随即难为情地纠正过来。', choices: [
      ['吸收它。', '气血上限+15，获得一件稀有法宝，天目+15，获得天印'],
      ['研究其中的规矩。', '精炼3门功法，天目+6'],
      ['把它还给天空。', '天目−20，回满气血'],
    ] } },
    r: {
      'A piece of law becomes a piece of you, and {0} crystallizes from what remains. The sky looks at you the way you look at a splinter.': '一片律成了你的一部分，余下的结晶为{0}。苍天看你的眼神，就像你看一根扎进肉里的刺。',
      'For a day and a night, you read the grammar of Heaven.': '一天一夜，你读着天道的文法。',
      'You throw it upward. It does not come down. Heaven, grudgingly, owes you one.': '你把它抛向天空。它没有落下。天道不情不愿地欠了你一回。',
      'Absorbed a shard of the Ordinance.': '吸收了一片天律残片。',
    },
  },
  // ---------------------------------------------------------------- Fate Severer
  ev2_karma_scale: {
    title: '业秤',
    pages: { start: { text: (a) => `世界尽头悬着一杆青铜秤，你此生的每一件事都已在秤上。一边是义名（${a.run.renown}），一边是魔名（${a.run.infamy}）。它一直在等你到来，方才落定。`, choices: [
      ['让秤落定。', '义名较重：气血上限+15并清除所有业障。魔名较重：获得一件稀有法宝与2张业债。持平：随机精炼2门'],
      ['彻底斩断你的业力。', '义名与魔名归零，清除所有业障，天目+15'],
      ['用拇指压一压秤。', '魔名+3，天目+5，获得红线（或一件稀有法宝）'],
    ] } },
    r: {
      'The scale tips toward mercy. Your body is made whole.': '秤偏向了慈悲。你的身体复归完整。',
      'The scale tips toward mercy. Your body is made whole{0}.': '秤偏向了慈悲。你的身体复归完整{0}。',
      ', and {0} affliction fall away': '，{0}张业障随之脱落',
      ', and {0} afflictions fall away': '，{0}张业障随之脱落',
      'The scale tips toward hunger. It pays you in kind: {0}, and the bill.': '秤偏向了饥渴。它以同样的东西付你：{0}，外加账单。',
      'The scale hangs perfectly level, which it has never done. {0} techniques sharpen in the stillness.': '秤悬得分毫不差地平，这是它从未有过的。{0}门功法在静止中变得锋利。',
      'You cut both chains. The pans fall empty. No one remembers your good deeds or your crimes — and the Ordinance, which runs on cause and effect, finds you suddenly hard to hold.': '你斩断两条链子。秤盘空空落下。没人记得你的善行或罪行——而以因果运转的天律，忽然发现你难以把握。',
      'You press down. The scale reads what you tell it to — and something comes loose in your hand: {0}.': '你按下去。秤读出你让它读的数——有样东西松脱落入你手中：{0}。',
      'Severed every karmic thread.': '斩断了每一缕业线。',
    },
  },
};
