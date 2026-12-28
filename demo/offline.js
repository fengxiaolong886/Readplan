// This is the public preview only. Never transmit personal records or credentials.
import {merge} from './merge.js';
export const connected=false,personal=false,local=false;
export const progress=()=>undefined;
export function guestChange(field,value){
 const fields=JSON.parse(localStorage.getItem('shumai.guest.changes.v1')||'{}');
 fields[field]={at:Date.now(),value};
 localStorage.setItem('shumai.guest.changes.v1',JSON.stringify(fields));
}
export const change=guestChange;
const button=document.createElement('button');
button.className='sync-control';
button.textContent='仅本机 · 导出';
button.onclick=()=>{
 const data=merge(JSON.parse(localStorage.getItem('shumai.private.state.v1')||'null')||{version:1,fields:{},questions:[]},{
  version:1,fields:JSON.parse(localStorage.getItem('shumai.guest.changes.v1')||'{}'),
  questions:JSON.parse(localStorage.getItem('shumai-universe-v1')||'null')?.questions||[]
 });
 const file=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
 const a=document.createElement('a');a.href=file;a.download='shumai-transfer.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(file),10000);
};
document.querySelector('.atlas-header nav,.topbar')?.append(button);
