// Book navigation derives from its own canonical packages; no external book's claims are reused.
export function makeBookModel(info,packages){
 const chapters=packages.map(p=>({id:'ch'+p.chapter.number,number:p.chapter.number,title:p.chapter.title,label:info.units.find(u=>u.number===p.chapter.number).label,tag:p.chapter.genre,question:p.learning.core.question,role:p.learning.core.explanation,check:p.learning.core.scope,sourceAuthor:p.chapter.sourceAuthor,status:'原文精读 AI 初稿 · 待人工复核'}));
 const nodes=chapters.map((c,i)=>{const a=i*2.39996;return {id:c.id,title:c.title,label:c.label,kind:'chapter',pos:[Math.cos(a)*10,Math.sin(a)*5,7-i*1.6]};});
 const edges=chapters.slice(1).map((c,i)=>({from:chapters[i].id,to:c.id,type:'原书篇目顺序',origin:'interpretation',verified:false}));
 const spec={title:info.shortTitle+' · 原书篇目',caption:'序、导言、八讲、结语与附录保留各自身份。连线只表示阅读顺序。',spatial:true,nodes,edges};
 const root={id:'root',title:'从历史联系理解当下与未来',label:'全书阅读入口 · 分析概括',kind:'root',pos:[0,3,8]};
 const overview={title:info.shortTitle+' · 全书阅读入口',caption:'用导言和各篇分析帮助找路；篇目之间的关系是阅读整理，不是已证成的跨章论证。',spatial:true,nodes:[root,...nodes],edges:chapters.map(c=>({from:'root',to:c.id,type:c.label,origin:'interpretation',verified:false}))};
 return {book:{...info,checked:'2026-10-26',limitation:'本书为AI辅助分析初稿，人审及真实试读待完成；当时的现实判断与未来预测按原文年代理解，不作今天的事实确证。'},chapters,groups:[],sources:{},argumentsData:[],graphSpecs:{logic:overview,chapters:spec},tour:[]};
}
