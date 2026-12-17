import {store} from '../legacy/core/store.js';
import {LESSON_MAP} from '../legacy/data/index.js';
import {getDB} from './core/database/db';
import {recomputeConceptMastery} from './core/services/masteryService';
/** Reconcile recorded answers, not inferred scores. Stable ids make replay idempotent. */
export async function reconcileLearning(){
 const db=getDB(),tables=store.state.studentOS?.tables;if(!tables)return;
 const attempts=(store.state.learning?.answers||[]).filter(a=>a.kind!=='arena'&&a.lessonId&&LESSON_MAP[a.lessonId]).map(a=>({id:`host-answer:${a.qid}:${a.at}`,exerciseId:a.qid,conceptId:'lesson:'+a.lessonId,subjectId:LESSON_MAP[a.lessonId].sub,at:a.at,correct:!!a.ok,givenAnswer:String(a.given??''),hintsUsed:typeof a.hintsUsed==='number'?a.hintsUsed:0,durationMs:0,difficulty:([1,2,3,4,5].includes(a.difficulty)?a.difficulty:2),source:'brain' as const}));
 const known=new Set(tables.attempts.map(a=>a.id)),fresh=attempts.filter(a=>!known.has(a.id));
 if(fresh.length){await db.attempts.bulkPut(fresh);for(const id of new Set(fresh.map(a=>a.conceptId)))await recomputeConceptMastery(String(id));await db.timeline.bulkPut(fresh.map(a=>({id:'timeline:'+a.id,at:a.at,module:'brain',kind:'exercice',title:LESSON_MAP[a.conceptId.slice(7)].title,detail:a.correct?'Réussi dans les exercices STUDYX':'Erreur à retravailler',subjectId:a.subjectId,conceptIds:[a.conceptId]})));}
 const errors=(store.state.errors||[]).filter(e=>e.source!=='arena');
 const imported=errors.map(e=>({id:'host-error:'+e.id,subjectId:e.subject,chapterId:e.lessonId,conceptId:e.lessonId?'lesson:'+e.lessonId:null,exerciseId:e.qid,title:e.notion||e.text||'Erreur à revoir',prompt:e.text||e.notion||'',givenAnswer:String(e.given??''),correctAnswer:String(e.right??''),explanation:'Correction enregistrée dans STUDYX : '+String(e.right??''),method:'Revoir le cours associé et reformuler la correction.',category:'comprehension' as const,createdAt:e.at,updatedAt:e.at,status:(e.mastery>=3?'maitrise':'a-revoir') as any,reviews:[],nextReviewAt:e.reviewedAt?e.reviewedAt+86400000:e.at,consecutiveSuccess:e.mastery||0,origin:'auto' as const}));
 const changed=imported.filter(e=>{const old=tables.mistakes.find(m=>m.id===e.id);return !old||old.updatedAt!==e.updatedAt||old.consecutiveSuccess!==e.consecutiveSuccess||old.givenAnswer!==e.givenAnswer;});
 if(changed.length)await db.mistakes.bulkPut(changed);
}
export function observeLearning(){
 let timer:ReturnType<typeof setTimeout>,running=false,dirty=false;
 const schedule=()=>{clearTimeout(timer);timer=setTimeout(async()=>{if(running){dirty=true;return;}running=true;try{await reconcileLearning();}catch{store.emit('storage-error','La mise à jour des connaissances a échoué. Tes réponses restent conservées.');}finally{running=false;if(dirty){dirty=false;schedule();}}},250);};
 const off=store.on((type)=>{if(['errors','progress','srs','change','saved'].includes(type))schedule();});
 schedule();return()=>{off();clearTimeout(timer);};
}
