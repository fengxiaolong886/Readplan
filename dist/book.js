// Sources are intentionally distinct from the prototype's interpretive grouping.
export const sources = {
  publisher: {name:'理想国 · 图书官方页面',url:'https://ilixiangguo.com/book/book/view/id/1405',location:'作者自述／内容简介',kind:'作者自述与出版方介绍'},
  catalog: {name:'豆瓣阅读 · 正版电子书目录',url:'https://read.douban.com/ebook/60020008/',location:'作品目录',kind:'正式目录'},
  library: {name:'对外经济贸易大学图书馆',url:'https://opac.uibe.edu.cn/opac/book/d7b8de0a4c6e2e23daf88cecf9aa0951',location:'2018 年版书目信息',kind:'馆藏书目'}
};
export const book = {
  title:'中国文化的精神',author:'许倬云',publisher:'九州出版社 / 理想国',year:'2018',isbn:'9787510861017',checked:'2026-10-25',
  limitation:'十章正文已接入用户 EPUB 的原文、插图与 AI 辅助分析初稿，均待人工复核与真实试读，可回查段落。三组全书脉络是先前导航重建，不代表作者原有分部；跨章关系尚未逐条核验。'
};
export const groups = [
  {id:'g1',title:'进入日常',subtitle:'从生活经验看文化',chapters:[1,2,3],question:'从哪里观察文化？',body:'把视线放到生活形态与民间故事，建立阅读的入口。这是原型对第一至三章的组织方式，尚待全文核对。'},
  {id:'g2',title:'理解秩序',subtitle:'宇宙、人生与变化',chapters:[4,5,6],question:'这些观念怎样成为整体？',body:'把秩序、变化与生命问题放在一起阅读，观察概念之间如何相互解释。此处展示待检验的阅读线索。'},
  {id:'g3',title:'回到人间',subtitle:'信仰、关系与叙事',chapters:[7,8,9,10],question:'文化如何进入人的实践？',body:'从信仰与人际关系读到小说，追问观念如何被讲述和实践。章节间具体论证关系尚未核验。'}
];
const rows = [
  ['时空中的生活美学','生活经验','时间与空间怎样进入日常生活？','把抽象的文化问题落到可感知的生活经验。','留意作者选择了哪些日常材料，以及这些材料能支持多大的判断。'],
  ['天地人神的世界','世界图景','人与天地、神灵被放在怎样的世界里？','把阅读对象从生活经验扩展到世界图景。','区分作者描述的民间观念与作者本人赞同的观点。'],
  ['神鬼故事的传说','民间叙事','故事如何表达普通人的价值判断？','把叙事作为理解精神生活的一条线索。','记录具体故事、讲述者和语境；不要把故事自动视为历史事实。'],
  ['多元互动的秩序','关系与秩序','多种观念如何互动，而非彼此孤立？','进入全书的重要组织问题：各部分怎样共同形成秩序。','全文导入后，核对作者如何界定“多元”与“互动”。'],
  ['永远变化的宇宙','变化观','如何在变化之中理解世界？','把稳定的关系与持续的变化并置阅读。','寻找作者明确使用的概念、前提和例证，避免替作者补因果。'],
  ['生命存在的意义','人生观','普通人怎样理解生命与自身的位置？','把世界图景与个体生命问题连接起来。','核对这里的“意义”指什么，作者是否保留多种答案。'],
  ['守护人间的众神','民间信仰','神灵怎样与人间生活发生关联？','把信仰放回具体的人间关系与生活需求中。','具体神祇、地区与案例均须从正文提取，目前不填补。'],
  ['世俗化的宗教','宗教实践','宗教进入日常实践时发生了什么变化？','继续观察观念从传统进入实践的过程。','不能仅凭章名推定作者对“世俗化”的完整定义。'],
  ['共生共存的人际网络','社会关系','个人如何处在与他人的关系之中？','把个体、他人与群体关系作为阅读对象。','核对网络的结构、约束与例外；避免概括为无条件和谐。'],
  ['小说传达的境界','文学与价值','小说怎样承载文化经验与评价？','从叙事回望前面的人生、信仰和人际问题。','小说作品、人物与引文待正文导入后逐一定位。']
];
export const chapters = rows.map((r,i)=>({id:'ch'+(i+1),number:i+1,title:r[0],tag:r[1],question:r[2],role:r[3],check:r[4],group:i<3?'g1':i<6?'g2':'g3',status:'目录已核对 · 解释待正文核验',source:'catalog'}));
export const argumentsData = [
  {id:'a1',title:'从普通民众出发',type:'观察立场',body:'作者选择从常民的生活经验理解文化。',evidence:'作者在公开自述中说明自己的观察角度。',quote:'我从普通民众的角度来看这些问题',location:'理想国官方页 · 作者自述第 2 段',nature:'作者自述',source:'publisher',check:'引文已对照网页；无纸书页码。'},
  {id:'a2',title:'传统进入实践',type:'过程描述',body:'继承的观念会经过选择与解释，再进入实践。',evidence:'公开自述交代了传统与日常实践之间的转换。',location:'理想国官方页 · 作者自述第 2 段',nature:'自述转述',source:'publisher',check:'这是对公开自述的概括，非逐字引文。'},
  {id:'a3',title:'关系中的个人',type:'研究对象',body:'研究视野涉及人与自然、他人及群体的关系。',evidence:'公开自述列举了这些关系维度。',location:'理想国官方页 · 作者自述第 2 段',nature:'自述转述',source:'publisher',check:'仅能确认作者列出的研究范围。'},
  {id:'a4',title:'从故事看价值',type:'材料线索',body:'民间故事可以呈现人们的喜恶与评价。',evidence:'出版方介绍将民间叙事列为观察材料。',location:'理想国官方页 · 内容简介',nature:'出版方介绍',source:'publisher',check:'尚未核对书内具体故事，不能充当全书实证。'},
  {id:'a5',title:'常民文化的当代意义',type:'写作关切',body:'作者希望传统文化资源能回应现代文明的困难。',evidence:'作者自述结尾表达这一愿望，采用可能性的语气。',location:'理想国官方页 · 作者自述末段',nature:'自述转述',source:'publisher',check:'这是写作愿望，不能展示为已经证成的效果。'},
  {id:'a6',title:'把分散观念读成整体',type:'分析重建',body:'原型把观察立场、实践过程与关系维度连成阅读路径。',evidence:'此连接由原型组织者提出，须回到全书检验。',location:'本原型 · 阅读路径',nature:'原型重建',source:null,check:'分析关系待核验，不是作者原句，也不是已证成的结论。'}
];
export const tour = ['root','a1','a2','a3','a4','a5'];
export const graphSpecs = {
  logic: {
    title:'文化的精神，如何落在日常生活？',caption:'三组阅读线索是原型重建；连线表示导航归属，不表示因果或证明。',
    nodes:[
      {id:'root',title:'普通人的精神生活',label:'全书的观察入口',kind:'root',pos:[0,4.1,0]},
      ...groups.map((g,i)=>({id:g.id,title:g.title,label:g.subtitle,kind:'group',pos:[(i-1)*4.5,2.2,0]})),
      ...chapters.map((c,i)=>{const k=i<3?i:i<6?i-3:i-6;return {id:c.id,title:c.title,label:String(c.number).padStart(2,'0'),kind:'chapter',pos:[(i<3?-4.5:i<6?0:4.5)+(k%2?0.18:-0.25),0.7-k*1.35,(k%2?0.45:-0.1)]};})
    ],
    edges:[...groups.map(g=>({from:'root',to:g.id,type:'阅读分组',verified:false})),...chapters.map(c=>({from:c.group,to:c.id,type:'导航归属',verified:false}))]
  },
  chapters: {
    title:'沿着原书的十章，循序展开',caption:'章名与顺序据正版电子书目录核对；顺序线不表示论证上的必然依赖。',
    nodes:chapters.map((c,i)=>({id:c.id,title:c.title,label:'第 '+c.number+' 章',kind:'chapter',pos:[(i%5-2)*3,(i<5?1.55:-1.8),i%2?0.4:0]})),
    edges:chapters.slice(0,-1).map((c,i)=>({from:c.id,to:chapters[i+1].id,type:'原书顺序',verified:true}))
  },
  arguments: {
    title:'从作者自述，试读一条论述路径',caption:'实线：公开资料直接对应；虚线：分析重建。样例尚不是全书论证。',
    nodes:argumentsData.map((a,i)=>({id:a.id,title:a.title,label:a.type,kind:i===5?'inference':'argument',pos:[[-4.5,0,4.5,-4.5,0,4.5][i],[1.8,1.8,1.8,-1.7,-1.7,-1.7][i],i%2?0.35:0]})),
    edges:[{from:'a1',to:'a2',type:'自述推进',verified:true},{from:'a2',to:'a3',type:'自述展开',verified:true},{from:'a1',to:'a4',type:'材料补充',verified:false},{from:'a3',to:'a5',type:'目的关联',verified:false},{from:'a4',to:'a6',type:'分析重建',verified:false},{from:'a5',to:'a6',type:'分析重建',verified:false}]
  }
};
console.assert(chapters.length===10 && new Set(chapters.map(c=>c.id)).size===10,'Chapter data must contain 10 distinct chapters');
for(const spec of Object.values(graphSpecs)){const ids=new Set(spec.nodes.map(n=>n.id));console.assert(spec.edges.every(e=>ids.has(e.from)&&ids.has(e.to)),'Every edge must resolve to a visible node');}

