import {chapterContent} from './chapter-content.js';
export const chapter1Guides=new Proxy({}, {get:(_,key)=>chapterContent.analysis.guides[key],ownKeys:()=>Object.keys(chapterContent.analysis.guides),getOwnPropertyDescriptor:()=>({enumerable:true,configurable:true})});
