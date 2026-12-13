export const themes = [
  { id: 'power', title: '权力怎样受到约束？' },
  { id: 'order', title: '社会秩序靠什么维持？' },
  { id: 'wealth', title: '财富能解决哪些问题？' },
];

const book = (id, title, author, themes, summary) =>
  ({ id: 'book-' + id, bookId: id, title, author, type: '书籍', themes, summary });
const idea = (id, title, type, themes, summary) => ({ id, title, type, themes, summary });
export const nodes = [
  ...themes.map(t => idea(t.id, t.title, '研究问题', [t.id], '沿着关系查看各书提供的视角与适用条件。')),
  book('01', '置身事内', '兰小欢', ['order'], '从地方政府筹资和支出的具体安排理解发展机制及其代价。'),
  book('03', '万历十五年', '黄仁宇', ['order'], '以晚明人物和制度的日常运作呈现治理约束。'),
  book('10', '乡土中国', '费孝通', ['order'], '讨论熟人社会如何借助关系、礼俗与共同经验维持秩序。'),
  book('23', '通往奴役之路', '哈耶克', ['power'], '区分一般规则和针对具体目标的命令，分析经济计划与政治权力。'),
  book('25', '动物农场', '乔治·奥威尔', ['power'], '小说通过规则改写和信息控制表现庄园权力的变化。'),
  book('19', '沉思录', '马可·奥勒留', ['wealth'], '以给自己的札记练习判断、行动与协作。'),
  book('05', '纳瓦尔宝典', '埃里克·乔根森（编）', ['wealth'], '把创造财富和学习幸福组织为两条相关的阅读线索。'),
  idea('orwell-reviewer', '奥威尔的书评', '作者观点', ['power'], '奥威尔在报纸书评中直接回应哈耶克的论证。'),
  idea('rules', '一般规则与具体命令', '核心概念', ['power'], '判断规则是否让人能自行规划行动，以及谁拥有例外裁量。'),
  idea('capacity', '治理能力与资源配置', '核心概念', ['order'], '治理机制既有组织资源的能力，也受财政、社会关系与制度约束。'),
  idea('judgment', '外部条件与内在判断', '核心概念', ['wealth'], '区分物质条件能够改变的事情和需要练习判断的事情。'),
  idea('counterexample', '公共保障何时会扩大裁量？', '待研究疑问', ['power'], '需要加入公共品与社会保障的反面案例来检验。'),
];

const source = (book, label, location, url, kind) => ({ book, label, location, url, kind, level: 2 });
const hayek = source('23', '《通往奴役之路》公开节选', '第六章，关于一般规则与具体命令的比喻', 'https://www.aspeninstitute.org/wp-content/uploads/files/content/docs/HAYEK_ROAD_TO_SERFDOM_CH._6_%28AS08%29.PDF#page=2', '原文出处');
const orwell = source('25', '《动物农场》英文版', '第 5、7、10 章，表决、规则变化与结局', 'https://gutenberg.net.au/ebooks01/0100011h.html', '原文出处');
const lan = source('01', '兰小欢前言、结语摘编', '前言与结语，地方政府如何筹钱和花钱', 'https://rice.fudan.edu.cn/info/1002/1805.htm', '作者材料');
const huang = source('03', '耶鲁大学出版社英文版书介', '书介，晚明人物与行政体系的关系', 'https://yalebooks.yale.edu/book/9780300028843/1587-a-year-of-no-significance/', '出版社说明');
const fei = source('10', '高等教育出版社目录', '《礼治秩序》《无讼》《长老统治》等篇目', 'https://xuanshu.hep.com.cn/front/book/findBookDetails?bookId=666731b674ce561611bda00e', '出版社目录');
const marcus = source('19', '《沉思录》George Long 英译', '第 5 卷第 1 则，舒适与应履行的行动', 'https://www.gutenberg.org/cache/epub/15877/pg15877-images.html', '原文出处');
const naval = source('05', '《纳瓦尔宝典》官方在线版', '目录及财富、幸福两部分', 'https://www.navalmanack.com/almanack-of-naval-ravikant', '原文出处');
const review = source('25', '奥威尔书评 Grounds for Dismay（转录）', '《观察家报》1944 年 4 月 9 日，论集中权力、自由竞争和垄断', 'https://jjmilt.substack.com/p/george-orwells-1944-review-of-the', '作者书评转载');
const hayekSecurity = source('23', '《通往奴役之路》出版方目录', '第九章 Security and Freedom，具体保障区分须回读该章', 'https://www.routledge.com/The-Road-to-Serfdom/Hayek/p/book/9780415253895', '出版社目录');
const lanInterview = source('01', '兰小欢访谈', '土地金融、地方融资及居民收入的讨论', 'https://cces.fudan.edu.cn/info/1022/4008.htm', '作者访谈');
const qiStudy = source('03', '戚继光军事思想研究', '关于戚继光的研究导论与黄仁宇第六章的定位', 'https://www.universiteitleiden.nl/binaries/content/assets/geesteswetenschappen/c-en-m/phd-defence-summary/agenda---promotie-b.-barend-noordam.pdf#page=13', '专题研究');
const feiStudy = source('10', '《乡土中国》与“乡土”世界', '第 7、8 节，核对《礼治秩序》《无讼》节引', 'https://ccj.pku.edu.cn/Article/DownLoad?id=271012139&type=ArticleFile#page=3', '学术论文节引');
const navalWealth = source('05', '《纳瓦尔宝典》官方在线版 · 财富', 'Understanding How Wealth Is Created', 'https://www.navalmanack.com/almanack-of-naval-ravikant/understanding-how-wealth-is-created', '原文出处');
const navalHappiness = source('05', '纳瓦尔访谈 · 幸福', 'Happiness Is a Skill You Can Develop 与 Desire Is a Contract You Make to Be Unhappy 两节', 'https://nav.al/happiness', '作者访谈');
const edge = (id, from, to, type, status, reason, limit, ...evidence) =>
  ({ id, from, to, type, status, reason, limit, evidence });
export const relations = [
  edge('law', 'book-23', 'rules', '支持', 'source', '第六章借交通规则说明，一般规则允许人们自行决定行程，具体命令则替人指定目标。', '这里定位的是作者的论证。它自身无法证明任何监管都会削弱自由。', hayek),
  edge('power-compare', 'book-25', 'book-23', '补充', 'inference', '把庄园中谁能改规则、谁能解释过去，与哈耶克讨论的裁量问题并读。', '小说提供叙事模型。它无法作为经济计划后果的实证，也无法证明两位作者互相影响。', orwell, hayek),
  edge('orwell-review', 'orwell-reviewer', 'book-23', '质疑', 'inference', '奥威尔在书评中认可集中权力的风险，并追问垄断对经济自由的威胁。', '这里能找到直接回应的文本。两种制度在何种条件下表现更好，仍需另做比较。', review, hayek),
  edge('power-question', 'rules', 'power', '补充', 'inference', '把抽象的权力限制转成可追问的规则稳定性、例外授权和申诉渠道。', '规则的公布、执行与申诉需要分别核查。', hayek),
  edge('public-safety', 'power', 'counterexample', '质疑', 'pending', '公共保障是否一定扩大任意裁量，值得用不同制度安排对照。', '当前图谱缺少制度比较或可衡量的反例，暂作研究问题。', hayek, hayekSecurity),
  edge('period', 'book-03', 'book-01', '条件差异', 'inference', '两书都可以用来追问治理安排如何塑造行为。黄仁宇考察晚明行政约束，兰小欢追踪当代地方财政与投资。', '时代、财政工具与分析单位均不同，只适合比较问题框架。', huang, qiStudy, lan, lanInterview),
  edge('resources', 'book-01', 'capacity', '支持', 'source', '作者以地方政府筹集和配置资源作为分析发展的入口。', '发展机制的解释和效果评价仍需按具体地区、政策与时期核查。', lan, lanInterview),
  edge('informal', 'book-10', 'capacity', '补充', 'inference', '礼俗和长期互动提供了财政资源以外的秩序视角，提醒研究者追问规则怎样获得服从。', '学术论文节引可定位礼治和无讼，跨尺度解释属于分析。', fei, feiStudy, lan),
  edge('order-question', 'capacity', 'order', '补充', 'inference', '并排观察资源、组织规则和社会关系，比较它们各自适用的范围。', '行政目标与社区秩序的成效不能用同一个指标直接比较。', lan, fei, feiStudy),
  edge('inner', 'book-19', 'book-05', '条件差异', 'inference', '两书都允许我们追问外部得失与内在判断的区别。一部是古罗马的自我练习，一部是现代访谈与短文编选。', '写作对象和实践目标不同，现有资料不足以支持直接影响关系。', marcus, navalWealth, navalHappiness),
  edge('wealth-idea', 'book-05', 'judgment', '补充', 'source', '财富与幸福在本书中作为两条不同的实践线索组织。', '这是编排和主题层面的依据，无法单凭结构判断财富对幸福的因果效应。', naval, navalWealth, navalHappiness),
  edge('wealth-question', 'judgment', 'wealth', '质疑', 'inference', '读到一个困扰时，分别追问它来自资源限制、个人判断还是两者的交互。', '用来组织阅读，无法取代实证心理学或福利经济学。', marcus, navalWealth, navalHappiness),
];
