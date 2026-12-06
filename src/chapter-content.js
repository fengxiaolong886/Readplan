// Active package uses live ES module bindings so every reading component follows the chapter.
import {libraryPackages} from './chapter-registry.js';
export let activeBookId='china-spirit';
export let chapterContent=libraryPackages[activeBookId][0];
export function setChapterContent(number,bookId=activeBookId){
 const packages=libraryPackages[bookId];if(!packages)throw new Error('Unknown book '+bookId);
 const pack=packages.find(p=>p.chapter.number===number);
 if(!pack)throw new Error('Unknown chapter '+number);
 activeBookId=bookId;chapterContent=pack;return pack;
}
