// Simplified Chinese overlay for src/data/events3.js (same shape as events.zh.js / events2.zh.js).
const L = ['继续赶路。', ''];
const smiths = (a) => a.flag('ev3_smiths') === 'all';
const kept = (a) => a.flag('ev3_ransom') === 'kept';

export const EVENTS3_ZH = {
  // ---------------------------------------------------------------- Golden Hearth
  ev3_smith_wager: {
    title: '九砧',
    pages: { start: { text: '路边一座铁铺里，一个铁匠在黑砧上锤打。风箱由六个锁着铁链的学徒拉动，个个瘦得像铁钳。"你想锻什么，"他说，"我这些小子都能锻。他们收得便宜。他们没得选。"', choices: [
      [(a) => `订一柄刀：${a.scaledStones(50)}枚灵石。`, '失去灵石，精炼2门功法，魔名+1'],
      [(a) => `为一个学徒赎身：${a.scaledStones(90)}枚灵石。`, '失去灵石，义名+1，获得一颗丹药。他会记得'],
      ['砸断所有铁链。', '恶战（九砧铸师），义名+2。他们会记得'],
      L,
    ] } },
    r: {
      'The work is superb. You try not to look at their wrists.': '手艺无可挑剔。你尽量不去看他们的手腕。',
      'The smith shrugs and unlocks one chain. The boy presses {0} into your hand and runs.': '铁匠耸耸肩，解开一条铁链。那少年把{0}塞进你手里，转身就跑。',
      'Broke the chains at the Ninth Anvil.': '在九砧砸断了铁链。',
    },
  },
  ev3_forge_debt: {
    title: '铁债',
    pages: { start: { text: (a) => (smiths(a)
      ? '六个系着干净围裙的铁匠拦在路上，咧嘴笑着。他们的手腕上留着铁链磨出的疤。"我们自己开了铺子，"年纪最大的那个说，"您的第一单不收钱。往后每一单都不收。"'
      : '一个年轻铁匠招手拦下你。你认不出他，直到他给你看手腕上那道旧疤。"六个里的一个。另外五个还在砧前。我赎不出他们。但我能报答你。"'), choices: [
      ['收下他们的杰作。', (a) => (smiths(a) ? '获得再锻锭（或一件稀有法宝）' : '获得一件罕见法宝')],
      ['请他们淬炼你的功法。', (a) => `随机精炼${smiths(a) ? 3 : 1}门功法`],
      ['让他们去解救其他人。', '义名+2'],
    ] } },
    r: {
      'They hand you {0}, still warm.': '他们递给你{0}，还是温的。',
      'He gives you {0}. It is not his best work. It is his only work.': '他给了你{0}。这不是他最好的作品。这是他唯一的作品。',
      'They work through the night. {0} of your techniques come out of the quench sharper.': '他们干了一整夜。你有{0}门功法自淬水中出来，更锋利了。',
      'They look at each other, then nod. Somewhere a smith is about to have a very bad day.': '他们相互看了一眼，点点头。某处，有个铁匠要倒大霉了。',
    },
  },
  ev3_slag_heap: {
    title: '废丹山',
    pages: { start: { text: '丹宗的院墙后面，耸着一座熔渣堆成的山：千年来炼废的丹，至今微温。山里睡着个庞然大物，呼出阵阵烟气。拾荒人在山脚翻找半熔的功法。', choices: [
      ['在熔渣里翻找。', '失去15%气血：选择一门封印中的罕见功法'],
      ['把你自己的一门功法喂给渣山。', '移除一门功法，获得一颗丹药'],
      ['唤醒山里睡着的东西。', '恶战（熔渣巨人），获得一件稀有法宝'],
      L,
    ] } },
    r: {
      'The slag swallows it and spits out {0}. Alchemy is mostly accounting.': '熔渣吞下它，吐出了{0}。炼丹大半是算账。',
    },
  },
  ev3_bellows_village: {
    title: '鼓风村',
    pages: { start: { text: '一座炉火永不熄灭的矿村。他们的秘密：封在陶罐里的鼓风魅，每烧一天火，便耗去一个村民一年的寿命。村长三十岁便已苍老。"没有它们，我们饿死，"他说，"有了它们，我们早死。换了你，你选哪个？"', choices: [
      ['砸碎陶罐，与里面出来的东西一战。', '战斗（两只鼓风魅）。义名+2，村子失去生计'],
      ['教他们以灵气代替鼓风。', '气血上限−10%，义名+1，精炼一门功法'],
      [(a) => `买下这些陶罐：${a.scaledStones(60)}枚灵石。`, (a) => `失去${a.scaledStones(60)}枚灵石，获得重鼎盖（或一件法宝），魔名+2`],
      L,
    ] } },
    r: {
      'Freed a village from its bellows imps — and from its forges.': '让一座村子摆脱了鼓风魅——也摆脱了它的炉火。',
      'It takes {0} years of your own vitality to open their meridians. Their fires burn cleaner. So, oddly, do yours.': '打通他们的经脉，耗去你{0}年生机。他们的炉火烧得更净了。说来奇怪，你的也是。',
      'The headman weeps with relief and takes your money. You carry the imps away to burn someone else\'s years, and {0} besides.': '村长如释重负地哭着收下你的钱。你带走那些魅去烧别人的寿命，另外还得了{0}。',
    },
  },
  // ---------------------------------------------------------------- Lantern Soul
  ev3_lamp_market: {
    title: '灯市',
    pages: { start: { text: '无月的夜空下，一座纸灯集市。每盏灯里装着一个魂，按亮度论价。一盏孩子的灯，便宜而黯淡，在最底层的架子上闪烁。万灯守看着每一笔买卖。', choices: [
      [(a) => `买下那孩子的灯，放它走：${a.scaledStones(40)}枚灵石。`, '失去灵石，义名+2，清除至多2个业障'],
      [(a) => `为自己买下最亮的魂：${a.scaledStones(100)}枚灵石。`, '失去灵石，选择一门魂道功法，获得长夜灯（或一件稀有法宝），魔名+3'],
      ['砸了货架。', '恶战（万灯守），义名+2，天目+4'],
      L,
    ] } },
    r: {
      'You open the lamp. The little light circles you once and goes up.': '你打开灯。那点小小的光绕你一圈，升了上去。',
      'You open the lamp. The little light circles you once and goes up, taking {0} affliction with it.': '你打开灯。那点小小的光绕你一圈，升了上去，带走了{0}个业障。',
      'You open the lamp. The little light circles you once and goes up, taking {0} afflictions with it.': '你打开灯。那点小小的光绕你一圈，升了上去，带走了{0}个业障。',
      'Bought a soul at the Night Market of Lamps.': '在灯市买了一个魂。',
    },
  },
  ev3_soul_ransom: {
    title: '赎魂',
    pages: { start: { text: '河边坐着一个隐者，线上拴着十几个魂，像钓上来的鱼。"在这儿溺死的旅人，"他说，"谁握着线，就归谁。想握着吗？还是想花钱剪断？"', choices: [
      ['以寿元剪断这些线。', '气血上限−10，义名+2。他们会记得'],
      ['杀了隐者。', '战斗（缚魂隐者）。杀了他，魂便得自由；杀了魂，他便更强'],
      ['买下这些线，留下这些魂。', '获得纸扎祖像（或一件法宝）与一颗丹药，魔名+3。他们会记得'],
      L,
    ] } },
    r: {
      'Each thread costs you a little life to cut. The souls drift downstream, toward wherever souls go.': '每剪断一根线，都耗去你一点性命。那些魂顺流而下，漂向魂该去的地方。',
      'Bought a dozen drowned souls on threads.': '买下了线上拴着的十几个溺魂。',
      'The hermit hands over the threads, {0} and {1}. The souls tug gently, all night.': '隐者交出那些线，还有{0}与{1}。那些魂轻轻拽了一整夜。',
    },
  },
  ev3_ransom_returns: {
    title: '溺魂归',
    pages: { start: { text: (a) => (kept(a)
      ? '你买下的那些线已经磨细了。一天夜里，它们断了——十几个溺死的魂站在你的篝火周围，滴着水。其中一些已经学会了做影子。'
      : '在一处险滩，河水在你脚下静止了。十几张苍白的脸自河床仰望，一路托着你过了河。'), choices: [
      ['把它们打退。', '恶战，获得一件稀有法宝'],
      ['让它们取回你买下的东西。', '失去一件随机法宝，魔名−2'],
      ['向它们道谢。', '回满气血，获得一颗丹药'],
      ['问它们在河底看见了什么。', '选择一门稀有魂道功法'],
    ] } },
    r: {
      'They take {0} and go downstream at last.': '它们拿走{0}，终于顺流而去。',
      'On the far bank you find {0} and feel lighter than you have in years.': '在对岸，你找到了{0}，感到多年来未有的轻松。',
    },
  },
  // ---------------------------------------------------------------- Dao Seed
  ev3_sutra_window: {
    title: '窗下猿',
    pages: { start: { text: '一座破败经堂的窗下，蹲着一只白眉猿。它听了三百年的讲经；僧人早已不在。它看着你，像在等下一堂课。', choices: [
      ['给它讲一堂。', '移除一门功法，义名+1'],
      ['请它给你讲。', '精炼2门功法，获得心疑'],
      ['强夺它的座位。', '战斗（猿与一株窃来的道芽），魔名+1，获得一件罕见法宝'],
      L,
    ] } },
    r: {
      'You explain one of your techniques so thoroughly that you understand you never needed it. The ape nods slowly.': '你把一门功法讲得如此透彻，以至于明白了自己从来不需要它。猿缓缓点头。',
      'It cannot speak. It shows you instead. Some of what it shows you, you wish you could unsee.': '它不会说话。它比划给你看。其中有些，你宁愿没看见。',
    },
  },
  ev3_examination: {
    title: '道试',
    pages: { start: { text: '每隔百年，道试官便在山顶开考。考中者被写入天命册，成为圣人。落第者则根本不被写下。而你，当然，本来就从未被写下。', choices: [
      ['老老实实地应试。', '50%：选择一门你道途的稀有功法。否则精炼1门功法并获得心疑'],
      ['贿赂监考，买下答案。', (a) => `失去${a.scaledStones(70)}枚灵石，魔名+2，随机精炼3门功法`],
      ['考一考考官。', '恶战，天目+6，获得他园野种（或一件法宝）'],
      L,
    ] } },
    r: {
      '"Insufficient." The word follows you down the mountain, but so does what you learned.': '"不足。"这两个字一路跟你下了山，但你学到的东西也跟着。',
      'You pass with honours. {0} techniques sharpen with answers you did not earn.': '你以优等通过。{0}门功法凭着并非你挣来的答案变得锋利。',
    },
  },
  ev3_stolen_seed: {
    title: '错园之种',
    pages: { start: { text: '一个农夫的萝卜地里，有一颗道种生了根——是别人的，在一场斗法中被挖出来扔到了这里。它已经抽出了卷须，农夫的孩子们开始懂得一些孩子不该懂的事。', choices: [
      ['把它嫁接到你自己的道种上。', '获得他园野种（或一件法宝），获得心魔'],
      ['找到它的主人，物归原主。', '失去15%气血，义名+3，选择一门功法'],
      ['趁它没长大，拔掉它。', '战斗（两株道芽），气血上限+6'],
      L,
    ] } },
    r: {
      'Two Daos argue inside you for a week. Neither wins. You keep {0}.': '两条道在你体内争了一个星期。谁也没赢。你留下了{0}。',
      'Returned a stolen Dao Seed to its owner.': '把一颗被盗的道种还给了它的主人。',
    },
  },
  // ---------------------------------------------------------------- Law Bearer
  ev3_unjust_statute: {
    title: '债律',
    pages: { start: { text: '在这个县，城门上刻着一条天律：欠债不还者，以命抵偿。一名循律捕快正要把它用在一个欠了十一枚灵石的织女身上。围观的人都说，这是律法。', choices: [
      ['维护律法。', '获得灵石，义名+1（守法者赞许）。获得业债'],
      ['替她还债。', (a) => `失去${a.scaledStones(30)}枚灵石，义名+1`],
      ['以你自己的律改写这一条。', '天目+8，获得等律镜（或一件法宝）。新律将会传开'],
      ['破了这律，也破了这捕快。', '战斗（捕快与书吏），义名+2，天目+4'],
    ] } },
    r: {
      'The bailiff pays you {0} stones for your "assistance". The weaver does not look at you. That is the last thing she does.': '捕快付给你{0}枚灵石，酬谢你的"协助"。织女没有看你。那是她做的最后一件事。',
      'The bailiff accepts the payment with perfect courtesy. Due process has been served. Tomorrow there will be another debtor.': '捕快礼数周全地收下钱。程序已然走完。明天还会有另一个欠债的人。',
      'You lay your hand on the gate and the words crawl into a new order. The bailiff stares at the stone, then at {0} in your hand.': '你把手按在城门上，那些字爬动着排成新的次序。捕快盯着石头，又盯着你手中的{0}。',
      'Rewrote a statute of the Ordinance.': '改写了天律中的一条。',
    },
  },
  ev3_statute_returns: {
    title: '律行',
    pages: { start: { text: (a) => (a.run.infamy > a.run.renown
      ? '你刻下的那一条已经一县传过一县——却是照着你的心性来读的。如今以命抵偿的，换成了债主。新上任的判官们想谢你。旧的那些想要你的命。'
      : '如今已有三个县把你的条文刻上城门。没人知道你的名字；他们称之为"游者之恕"。一名量律书吏前来稽查它。'), choices: [
      ['捍卫这一条。', '恶战（反律判官），获得一件稀有法宝'],
      ['让他们修订。', '天目−10，随机精炼2门功法'],
      ['接受他们的谢意。', '获得一颗丹药与灵石'],
    ] } },
    r: {
      'A compromise, carefully worded. Your own techniques feel more precise for it ({0} refined).': '一个措辞谨慎的折中。你自己的功法也因此更精准了（精炼{0}门）。',
      'Petitioners leave gifts at your camp: {0} and {1} stones.': '请愿者在你的营地留下礼物：{0}，以及{1}枚灵石。',
    },
  },
  ev3_law_scales: {
    title: '称量',
    pages: { start: { text: '一名量律书吏带着一副铜秤拦在山口。"超过一定分量的修士须缴过路费。你的功法嘛，"它嗤了一声，"超重了。"', choices: [
      ['减轻你的负担。', '气血上限−8%，移除2门功法'],
      ['在秤上按一根手指。', '魔名+2，获得一颗丹药与灵石'],
      ['要求以更高的律来称量。', '战斗（书吏与判例官），获得一件罕见法宝'],
      L,
    ] } },
    r: {
      'The clerk takes {0} years and two techniques, and stamps your forehead PASSED.': '书吏收走{0}年寿元与两门功法，在你额头盖上"已过"二字。',
      'The clerk never notices. You walk on with {0} and {1} stones of its toll box.': '书吏毫无察觉。你带着{0}和它钱箱里的{1}枚灵石继续上路。',
    },
  },
  // ---------------------------------------------------------------- Domain Lord
  ev3_border_dispute: {
    title: '两域之间',
    pages: { start: { text: '两位小域主把各自的小天地铺展在同一片青翠山谷上。两域重叠之处，河水倒流上山，村民一天老两回。两位域主各派一名界碑守来问你站哪一边。', choices: [
      ['调停：把重叠之处收进你自己的域。', '失去15%气血，义名+2，获得杯中界（或一件法宝）'],
      ['站在强的那一边。', '战斗（弱方的止水塔与界碑守），获得灵石'],
      ['把山谷据为己有。', '恶战（窃地图师），魔名+3，天目+6，获得征图（或一件法宝）'],
      L,
    ] } },
    r: {
      'For a day and a night you hold the valley in your own world while the lords sign a treaty. They gift you {0}.': '一天一夜，你把山谷托在自己的天地里，等两位域主签下和约。他们赠你{0}。',
    },
  },
  ev3_drowned_banner: {
    title: '沉域之旗',
    pages: { start: { text: '一片曾是一方域的湖。湖心一面战旗仍直立在水面之上，沉没域主的兵卒仍在湖底操练，等着一道再也无人下达的军令。', choices: [
      ['下令解散。', '义名+2，回复30%气血，清除一个业障'],
      ['拿走战旗，连同那支军队。', '气血上限+10，魔名+2，获得心魔'],
      ['拔倒战旗。', '战斗（战旗与一只残域怨灵），获得一件稀有法宝'],
      L,
    ] } },
    r: {
      'The drowned salute, and go still for good. The lake turns clear.': '溺卒们敬了个礼，从此再也不动。湖水变清了。',
      'The drowned salute, and go still for good. The lake turns clear, and so does something in you.': '溺卒们敬了个礼，从此再也不动。湖水变清了，你心里的某样东西也是。',
      'They follow you out of the lake, unseen. You feel taller. You hear marching when you sleep.': '它们无形地跟着你走出了湖。你觉得自己高大了些。你睡着时听得见行军声。',
    },
  },
  // ---------------------------------------------------------------- Fate Severer
  ev3_herald_hour: {
    title: '定时',
    pages: { start: { text: '一个戴钟形帽的身影在你营地摇了三下手铃。"依天命册：九日之后丑时，你当死。我只负责通报。"它客气地等着，看你如何处置这个消息。', choices: [
      ['接受这个时辰，好好度过余下的日子。', '气血上限−12%，天目−15，随机精炼3门功法'],
      ['把你的时辰让给别人。', '魔名+3，获得业债，获得一件稀有法宝'],
      ['在第四声钟响之前杀了这报时者。', '战斗（定时使与织者），天目+6，获得一颗丹药'],
    ] } },
    r: {
      'Heaven stops watching a man already written off. You lose {0} years to the Ledger, and use the quiet to perfect {1} techniques.': '天道不再看一个已被勾销的人。你失去{0}年寿元归入天命册，借这份清静精炼了{1}门功法。',
      'The Herald writes another name. Somewhere a stranger will die at the hour of the ox. In exchange, Heaven\'s clerk leaves {0}.': '报时者写下另一个名字。某处，一个陌生人将在丑时死去。作为交换，天道的书吏留下了{0}。',
      'Gave your appointed hour to a stranger.': '把自己的死期让给了一个陌生人。',
    },
  },
  ev3_loom_weaver: {
    title: '万缕命机',
    pages: { start: { text: '在世界尽头的一座殿里，一架织机自己在织。每一根线都是一个命数。你找到了你自己的：根本不是一根线，而是布上的一道空隙，光从那里透进来。', choices: [
      ['绕着你的空隙重新编织。', '转化3门功法'],
      ['把织机从它的线上剪下。', '恶战（万缕命机），天目+8，获得断缘剪（或一件法宝）'],
      ['为一个无名的孩子织一根线。', '失去一件随机法宝，义名+3，回满气血，清除所有业障'],
      L,
    ] } },
    r: {
      'You tug at the threads that touch you. Everything you know comes out of the loom a little different.': '你拽了拽与你相连的那些线。你所会的一切，从织机上下来都有了些许不同。',
      'You unpick {0} and spin it into the cloth. Somewhere a child who was going to die young will not. You feel clean.': '你拆开{0}，把它纺进布里。某处，一个本该早夭的孩子不会死了。你觉得干净了。',
      'You unpick {0} and spin it into the cloth. Somewhere a child who was going to die young will not. You feel clean ({1} afflictions gone).': '你拆开{0}，把它纺进布里。某处，一个本该早夭的孩子不会死了。你觉得干净了（{1}个业障消散）。',
    },
  },
  ev3_karma_mirror: {
    title: '报应镜',
    pages: { start: { text: (a) => `一面铜镜立在一处无人记得的古战场上。镜中，你看见这一世被你杀死的每一个人——共${a.run.stats.kills}个——在你身后耐心地排成一列。`, choices: [
      ['赎罪。', (a) => `失去${a.scaledStones(Math.min(150, 2 * a.run.stats.kills))}枚灵石（不足则尽数付出），天目−10，清除至多2个业障`],
      ['打碎它。', '战斗（报应镜与一只织命蛛），获得一件稀有法宝'],
      ['一直盯着，直到亡者移开目光。', (a) => (a.run.renown >= a.run.infamy ? '气血上限+8' : '获得业债，选择一门稀有功法')],
      L,
    ] } },
    r: {
      'You pay {0} stones for rites, one by one down the line. The line grows a little shorter.': '你付了{0}枚灵石做法事，沿着队列一个一个超度。队列短了一些。',
      'You pay {0} stones for rites, one by one down the line. The line grows a little shorter, and {1} affliction lift.': '你付了{0}枚灵石做法事，沿着队列一个一个超度。队列短了一些，{1}个业障随之消散。',
      'You pay {0} stones for rites, one by one down the line. The line grows a little shorter, and {1} afflictions lift.': '你付了{0}枚灵石做法事，沿着队列一个一个超度。队列短了一些，{1}个业障随之消散。',
      'They look away first. You have nothing to apologise for — or at least, less than most.': '它们先移开了目光。你没什么需要道歉的——或者说，比大多数人少。',
    },
  },
};
