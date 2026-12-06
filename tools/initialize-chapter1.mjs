// One-time migration. Refuses to overwrite the canonical chapter package.
import {chapter1} from '../dist/chapter1.js';
import {chapter1Guides} from '../dist/chapter1-guides.js';
import {mkdir,writeFile,access} from 'node:fs/promises';
const target=new URL('../content/chapters/china-spirit/01.json',import.meta.url);
try{await access(target);throw new Error('Canonical package already exists; edit it directly.');}catch(e){if(e.code!=='ENOENT')throw e;}
const refs=(...n)=>n.map(i=>'d008-b'+String(i).padStart(5,'0'));
const learning={
 core:{question:'为什么从农耕、历法，一路讲到诗词和山水画？',plain:'在作者描述的传统生活与审美经验中，时间的流转、周围的环境和人的情绪与生命体验相互联系。',explanation:'自然既安排着农作与节庆，也成为诗人的感受和观画者进入的世界。本章通过生活、诗词、绘画三个方向，解释人并非只在自然之外旁观。',scope:'这是对本章文化与美学解释的白话概括，不是物理学的时空理论，也不表示传统生活总是和谐。',refs:refs(2,25,26,40,49,53)},
 branches:[
  {id:'life',title:'生活：自然进入日常经验',role:'背景与生活材料',nodeIds:['c1-farm','c1-calendar','c1-life','c1-festival'],explanation:'定居农耕需要持续观察环境，历法安排生产与节庆，日常活动培养时间感。',refs:refs(2,16,17,25)},
  {id:'poetry',title:'诗词：情景与生命经验相融',role:'美学解释',nodeIds:['c1-poetry','c1-unity','c1-feeling'],explanation:'诗句里的自然景物可以同时呈现季节、历史、生命与感慨，人的情感也投向景物。',refs:refs(26,39,40,42,44,46)},
  {id:'painting',title:'绘画：观看者进入画中',role:'跨媒介引申',nodeIds:['c1-paint','c1-walk'],explanation:'作者从诗画相通引申到观看方式：读画者沿图移动，想象自身进入环境。',refs:refs(47,49,50,51,52)}
 ],
 concepts:[
  {id:'phenology',title:'物候',explanation:'在本章里，指随季节出现的草木生长、鸟兽迁移等自然现象；它们被记录下来，帮助安排农事。',misreading:'不只是天气冷暖，还包括生物的季节性活动。',nodeIds:['c1-calendar','c1-life'],refs:refs(3,15,16,17)},
  {id:'unity',title:'人、时间与空间三者合一',explanation:'这里可以从经验理解：人通过环境变化感受时间，也把自己的活动、情绪和生命感受放进环境。',misreading:'不是三个物理对象变成一个，也不能直接缩成“人与自然永远和谐”。',nodeIds:['c1-root','c1-unity','c1-end'],refs:refs(40,53)},
  {id:'scene',title:'情景交融',explanation:'作者借诗词说明，景物可以唤起情感，诗人也把情感投向自然，作品中的情与景彼此启发。',misreading:'不能只记住景物清单，忽略景物如何承载感受。',nodeIds:['c1-poetry','c1-feeling'],refs:refs(39,44,45,46)},
  {id:'inside',title:'人在画中',explanation:'在作者的读画方式中，观者想象自己进入图中，沿着景物移动，而不是始终站在一个固定视点。',misreading:'这是对观看经验的解释，不是画里真的增加了一个人物，也不是所有绘画的统一定律。',nodeIds:['c1-paint','c1-walk'],refs:refs(49,50,51,52)}
 ],
 bridges:[
  {id:'life-to-art',atNode:'c1-poetry',title:'为什么从农耕转入诗画？',origin:'interpretation',explanation:'前半章写生活怎样培养对季节与环境的细致感受；第26段明确说这种感受也进入文学艺术。后半章继续说明，景物怎样与人的情绪、时间感和生命体验结合。因此，诗画延续的是人与自然的同一个问题。这个连接是依第26、40段整理的阅读解释，不把先后顺序写成已证成的因果。',refs:refs(16,25,26,40)},
  {id:'poem-to-painting',atNode:'c1-paint',title:'为什么诗词之后要讲绘画？',origin:'explicit',explanation:'第47段直接说把上述诗词美学观点引申于绘画。前面是景与情怎样互相启发，接下来是观画者怎样进入景物；作者从另一种艺术经验继续展开人并非旁观者的理解。',refs:refs(46,47,49)}
 ],
 deepReads:[
  {id:'winter',nodeId:'c1-festival',title:'消寒帖：描一笔，为什么是在学习时间？',type:'sequence',takeaway:'作者借个人回忆说明，时间感可以在与自然周期相联系的生活活动中形成。',limit:'回忆是经验材料，不等于所有儿童都以同样方式形成时间感。',refs:refs(25),stages:[
   {title:'先看发生了什么',text:'作者回忆，冬至起儿童每天在消寒帖上描一个笔画，写完八十一天，柳条垂丝，春天来了。每天做的小事与季节进程被放到一起。',refs:refs(25)},
   {title:'作者怎样解释它',text:'他把这件事称为注意时间的教育。儿童不只知道一个日期，而是在每天的参与和等待中感受冬去春来。',refs:refs(25)},
   {title:'它在本章中起什么作用',text:'历法已经说明自然周期怎样安排生活；消寒帖进一步展示，人怎样在生活里养成时间感。它为人与时间、环境相联系的理解提供具体经验。最后这层角色说明是分析概括。',refs:refs(13,25,53)}]},
  {id:'poem',nodeId:'c1-unity',title:'八个字，怎样容纳几种时间？',type:'poem',takeaway:'在许倬云的读法中，同一景象承载一日、季节、历史与生命的不同时间尺度，也带出人的感慨。',limit:'以下逐词解释来自本书作者，不冒充诗人本人自述的写作意图。',refs:refs(42),stages:[
   {title:'残照：一天的时序',text:'作者把残照联系到一天中的时序。夕照让眼前景物带上即将逝去的时间感。后一句是帮助理解的概括。',token:'残照',refs:refs(42)},
   {title:'西风：季节的转换',text:'作者把西风解释为季节转换的标记。景物由此不只处在某个地点，也处在一年变化中的某个时节。',token:'西风',refs:refs(42)},
   {title:'汉家：朝代的兴亡',text:'作者把汉家联系到朝代兴亡，时间尺度从眼前的一日、一季，扩展到历史。',token:'汉家',refs:refs(42)},
   {title:'陵阙：生死的差异',text:'作者把陵阙联系到生死差异；他接着概括，从一日到生死关口，既有循环，也有不能回头的变化。短句于是连起时空与人的感慨。',token:'陵阙',refs:refs(42)}]},
  {id:'painting',nodeId:'c1-paint',title:'沿《早春图》读一次：视线为什么会移动？',type:'painting',image:'readings/chapter1/t24.jpg',annotationNote:'观看提示为分析示意，不是原书批注，也不是精确的画面分区或路线测量。',takeaway:'作者借观看过程解释人在画中：目光沿山水游历，观看者想象自身进入环境。',limit:'原图保持不变，标记是单独叠层；三远的讲解限于作者在本章的描述，图中文字未 OCR。',refs:refs(47,48,49),stages:[
   {title:'高远：从山下往上看',text:'按原文的描述，先找渚岸，再沿瀑布、岩石和山体把视线引向主峰。此处标记提示向上观看，不标定原书所说的每一条皴痕。',marker:{x:.52,y:.18},refs:refs(47)},
   {title:'平远：把目光向左右展开',text:'作者接着描述山边春水向左右扩散。试着把刚才向上的视线转向横向的山水关系，体会观看方向的改变。',marker:{x:.22,y:.68},refs:refs(47)},
   {title:'深远：想象转到山后',text:'再按作者所说，留意山腰附近一明一隐的路径，想象目光越过眼前景物，走向后方。他在下一段明确总结：视野移动，没有固定的定点。',marker:{x:.44,y:.44},refs:refs(47,49)}]}
 ],
 checkpoints:[
  {id:'why-art',atNode:'c1-poetry',question:'作者为什么先讲历法、节庆，再讲诗词？请试着用自己的话连接起来。',reference:'生活部分说明，人因生产与日常安排而持续感受自然时序；第26段明确把这种感受带入文学艺术。诗词部分继续说明景物、情感与时间体验怎样相互联系。它们是在不同材料中展开人与自然的同一问题。',keyPoints:['生活经验培养自然感受','原文第26段是转场依据','诗词继续解释情景与人的关系'],refs:refs(16,25,26,40)},
  {id:'example-role',atNode:'c1-festival',question:'消寒帖在这一章里有什么作用？除了记住“每天描一笔”，你还能解释什么？',reference:'作者借描红与春天到来相联系的童年活动，说明注意时间的习惯可以在生活中形成。它让历法中的自然周期变成个人参与的经验，并不是只有一件有趣的旧俗。',keyPoints:['个人活动与季节相连','作者明确谈时间教育','经验材料有范围，不能自动代表所有人'],refs:refs(25)},
  {id:'chapter-summary',atNode:'c1-end',question:'不用照抄结论，说说本章在讲什么，再选择一个诗或画的例子说明它为什么放在这里。',reference:'可以从人、时间与环境的相互联系说起。历法与节庆把自然周期带进生活；诗词把景物、时间和感慨结合；绘画使观者想象自己进入景物。任选一个例子解释其中的联系，并区分作者的解释与自己的概括。',keyPoints:['能白话说明核心意思','能解释一个例子的作用','能指出来源与解释的边界'],refs:refs(25,40,42,49,53)}
 ],
 unresolved:['尚无真实读者试读反馈，不能宣称学习效果已经验证。','历史和诗画解释沿用作者论述，未完成外部事实核查。','原图观看点为分析示意，图中文字未 OCR。']
};
const analysis={nodes:structuredClone(chapter1.nodes),edges:chapter1.edges,tour:chapter1.tour,guides:chapter1Guides,limitations:chapter1.limitations};
analysis.nodes[0].title='人、时间与空间相互交融';analysis.nodes[0].label='本章核心理解';analysis.nodes[0].nature='有原文依据的白话概括';analysis.nodes[0].body=learning.core.plain;analysis.nodes[0].reason=learning.core.explanation;
const pack={schemaVersion:'1.0.0',id:'china-spirit-01',revision:2,chapter:{number:1,title:chapter1.title,genre:'argument',sourceAuthor:'许倬云'},source:chapter1.source,analysis,learning,production:{status:'ai_draft',humanReview:{status:'pending',reviewer:null,date:null,record:null},readerTrial:{status:'pending',record:null},changeReason:'补核心理解、转场、三例细读、可选自检与分层图谱；统一生产契约。'}};
await mkdir(new URL('../content/chapters/china-spirit/',import.meta.url),{recursive:true});await writeFile(target,JSON.stringify(pack,null,2)+'\n');
console.log('Created canonical chapter package; existing source and runtime modules unchanged.');
