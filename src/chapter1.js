import {librarySources,libraryBooks} from './chapter-registry.js';
import {setChapterContent,activeBookId} from './chapter-content.js';
export let chapter1,chapter1Spec,chapter1OrderSpec;
export function activateChapter(number,bookId=activeBookId){
 const pack=setChapterContent(number,bookId);
 const {analysis,learning,chapter,production}=pack;
 const label=libraryBooks[bookId].units.find(u=>u.number===number).label;
 chapter1={...librarySources[bookId][number],...analysis,title:chapter.title,number,label,bookId,sourceAuthor:chapter.sourceAuthor,scope:label+'原文精读 · AI 辅助分析初稿，待人工复核',learning,production};
 chapter1OrderSpec={title:label+' · 展开全部材料',caption:'按本章内容查看各处材料；节点不是必须逐个完成的阶段。',spatial:true,nodes:analysis.nodes,edges:analysis.edges};
const positions={
 'c1-root':[0,3,5],'c1-farm':[-7,-1,4],'c1-poetry':[0,-3,-6],'c1-paint':[7,0,-18]
};
const groups={'c1-farm':'生活','c1-poetry':'诗词','c1-paint':'绘画'};
const nodes=analysis.nodes.filter(n=>positions[n.id]).map(n=>({...n,pos:positions[n.id],kind:groups[n.id]?'group':n.kind,label:groups[n.id]||n.label}));
const edges=[];
for(const branch of learning.branches){
 const parent=branch.nodeIds[0];
 edges.push({from:'c1-root',to:parent,type:branch.role,origin:'interpretation',verified:false,evidence:branch.refs,explanation:branch.explanation+' 此线是帮助理解的结构归属，由分析整理，不表示因果或证明强度。'});
}
 if(bookId==='china-spirit'&&number===1){chapter1Spec={title:'第一章 · 自然怎样影响生活和诗画',caption:'先读生活、诗词和绘画这三部分，再回看作者的结论。细节可按需展开。',spatial:true,nodes,edges};}
 else {
  const root=analysis.nodes.find(n=>n.kind==='root');
  const primary=[...new Set([root.id,...analysis.tour])];
  const visible=analysis.nodes.filter(n=>primary.includes(n.id));
  const links=primary.filter(id=>id!==root.id).map(id=>{const guide=analysis.guides[id];return {from:root.id,to:id,type:'主要内容',origin:'interpretation',verified:false,evidence:[...new Set(guide.paragraphs.flatMap(p=>p.blocks))],explanation:guide.title+'。此线是分析整理的阅读分组，不表示因果或证明强度。'};});
  chapter1Spec={title:label+' · '+chapter.title,caption:learning.core.plain,spatial:true,nodes:visible,edges:links};
 }
 return chapter1;
}
activateChapter(1);
