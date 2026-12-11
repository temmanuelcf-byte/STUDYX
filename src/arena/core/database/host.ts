import {dayCourses,clockText} from '../../../school/day.mjs';
import {subjectId} from '../../../pronote/model.mjs';
import {SUBJECTS} from '../../../legacy/data/index.js';
import {store} from '../../../legacy/core/store.js';
const dateKey=(at:number)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Pacific/Tahiti'}).format(at);
const due=(e:any)=>new Date(`${e.date}T${e.time||'08:00'}:00-10:00`).getTime();
export function sharedRows(name:string):any[]|null{
 const s=store.state;
 if(name==='mistakes')return (s.studentOS?.tables.mistakes||[]).map(r=>{if(!r.hostErrorId)return r;const error=s.errors.find(e=>e.id===r.hostErrorId);return {...r,status:!error||error.mastery>=3?'maitrise':error.mastery>0?'en-progression':r.status,consecutiveSuccess:error?.mastery??3};});
 if(name==='projects')return (s.studentOS?.tables.projects||[]).map(p=>({...p,tasks:p.tasks.map(t=>({...t,done:s.events.find(e=>e.id===`project:${p.id}:${t.id}`)?.done??t.done}))}));
 if(name==='homework')return (s.events||[]).filter(e=>e.type==='devoir').map(e=>({id:e.id,subjectId:e.subject||'math',chapterId:e.lessonId||null,title:e.title,details:e.notes||'',dueAt:due(e),done:!!e.done,doneAt:e.doneAt,estimatedMinutes:e.estimatedMinutes||20,priority:e.priority||'moyenne',createdAt:e.createdAt||0}));
 if(name==='assessments')return (s.events||[]).filter(e=>e.type==='controle').map(e=>({id:e.id,subjectId:e.subject||'math',chapterIds:e.lessonId?[e.lessonId]:[],title:e.title,kind:'controle',at:due(e),coefficient:e.coefficient,prepared:!!e.prepared,createdAt:e.createdAt||0}));
 if(name==='timetable'){
  const today=dateKey(Date.now()),monday=new Date(today+'T12:00:00Z');monday.setUTCDate(monday.getUTCDate()-((monday.getUTCDay()+6)%7));
  return Array.from({length:8},(_,i)=>{const d=new Date(monday);d.setUTCDate(d.getUTCDate()+i);const date=d.toISOString().slice(0,10);return dayCourses(s,date).courses.map(c=>({id:date+':'+c.id,week:'ALL',day:d.getUTCDay(),date,start:clockText(c.startMinute),end:clockText(c.endMinute),subjectId:SUBJECTS.some(s=>s.id===c.subject)?c.subject:subjectId(c.subject),room:c.room,teacher:c.teacher}));}).flat();
 }

 return null;
}
export function writeShared(name:string,row:any,remove=false):boolean{
 if(name==='mistakes'&&row.id?.startsWith('host-error:')){const id=row.id.slice(11);const error=store.state.errors.find(e=>e.id===id);if(error){if(remove)store.state.errors=store.state.errors.filter(e=>e.id!==id);else {error.mastery=row.status==='maitrise'?3:(row.consecutiveSuccess||0);error.reviewedAt=row.reviews?.at(-1)?.at||error.reviewedAt;}}}

 if(name==='mistakes'&&!row.id?.startsWith('host-error:')){
  const id=row.hostErrorId||'arena:'+row.id;
  const i=store.state.errors.findIndex(e=>e.id===id);
  if(remove){store.state.errors=store.state.errors.filter(e=>e.id!==id);}else{
   row.hostErrorId=id;
   const error={...(i>=0?store.state.errors[i]:{}),id,qid:'arena:'+row.id,source:'arena',lessonId:row.chapterId,subject:row.subjectId,notion:row.title,text:row.prompt,given:row.givenAnswer,right:row.correctAnswer,at:row.updatedAt||row.createdAt,count:1,mastery:row.status==='maitrise'?3:row.consecutiveSuccess||0};
   if(i<0)store.state.errors.unshift(error);else store.state.errors[i]=error;
  }
 }
 if(name==='attempts'&&!row.id?.startsWith('host-answer:')&&!remove){
  const learning=store.state.learning||={answers:[],diagnostics:[]};learning.answers||=[];
  const id='arena:'+row.id;
  if(!learning.answers.some(a=>a.qid===id)){const concept=store.state.studentOS.tables.concepts.find(c=>c.id===row.conceptId);learning.answers.push({qid:id,lessonId:concept?.chapterId||null,subject:row.subjectId,ok:row.correct,at:row.at,kind:'arena',source:row.source});learning.answers=learning.answers.slice(-1000);}
 }
 if(name==='homework'||name==='assessments'){
  const s=store.state,i=s.events.findIndex(e=>e.id===row.id);
  if(remove){s.events=s.events.filter(e=>e.id!==row.id);return true;}
  const at=name==='homework'?row.dueAt:row.at;
  const old=i<0?{}:s.events[i];
  const event={...old,id:row.id,type:name==='homework'?'devoir':'controle',date:dateKey(at),time:new Intl.DateTimeFormat('en-GB',{timeZone:'Pacific/Tahiti',hour:'2-digit',minute:'2-digit',hour12:false}).format(at),title:row.title,subject:row.subjectId,notes:row.details||old.notes||'',lessonId:row.chapterId||row.chapterIds?.[0]||null,done:!!row.done,doneAt:row.doneAt,prepared:row.prepared,priority:row.priority,estimatedMinutes:row.estimatedMinutes,createdAt:row.createdAt||Date.now()};
  if(i<0)s.events.push(event);else s.events[i]=event;
  return true;
 }
 if(name==='projects'){
  // Tasks are the same homework entries shown by the existing agenda.
  const prefix=`project:${row.id}:`;
  store.state.events=store.state.events.filter(e=>!e.id.startsWith(prefix));
  if(!remove&&!row.archived)for(const t of row.tasks||[])if(t.due){store.state.events.push({id:prefix+t.id,type:'devoir',date:dateKey(t.due),title:`${row.title} · ${t.title}`,subject:row.subjectId||'snt',done:!!t.done,priority:t.priority||'moyenne',source:'studyx-project',projectId:row.id});}
 }
 return false;
}
