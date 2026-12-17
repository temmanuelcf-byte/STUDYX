/** Installation additive; the existing private workspace remains the sole store. */
import {store,blobStore} from '../legacy/core/store.js';
import {SUBJECTS,LESSONS,getMaps} from '../legacy/data/index.js';
import {getDB,TABLE_NAMES} from './core/database/db';
import {CHAPTERS,CONCEPTS,CONCEPT_LINKS,EXERCISES,DECKS,VOCAB_LISTS,HISTORY_EVENTS,HISTORY_PERIODS} from './core/database/seedData';
import {usePrefs} from './core/store';
import {installDemoEventListeners} from './core/events/listeners';
import {reconcileLearning} from './hostBridge';
import {resourceIndex} from '../search/model.mjs';
let owner:any=null,pending:Promise<void>|null=null,listeners=false;
export function initializeArena():Promise<void>{
 if(owner===store.state&&pending)return pending;
 owner=store.state;const workspace=owner;
 pending=(async()=>{
  if((workspace.studentOS?.version||0)<2){
   const previous=workspace.studentOS;
   const snapshot=JSON.stringify(workspace);
   if(!await blobStore.put('arena-before-v2',new Blob([snapshot],{type:'application/json'})))throw new Error('La sauvegarde de sécurité locale a échoué.');
   if(workspace!==store.state)throw new Error('Changement d’espace.');
   const tables=Object.fromEntries(TABLE_NAMES.map(t=>[t,[]]));
   const colors=['primary','danger','warn','violet','ok'];
   tables.subjects=SUBJECTS.map((s,i)=>({...s,icon:'BookOpen',color:colors[i%colors.length],order:i}));
   tables.chapters=[...LESSONS.map((l,i)=>({id:l.id,subjectId:l.sub,name:l.title,description:l.intro||'',order:i})),...CHAPTERS.map(c=>({...c,name:'Complément · '+c.name}))];
   tables.concepts=[...CONCEPTS,...LESSONS.map((l,i)=>({id:'lesson:'+l.id,subjectId:l.sub,chapterId:l.id,title:l.title,description:l.intro||'',prerequisiteIds:[],resources:[{type:'document',label:l.title,refId:'course:'+l.id}],position:{x:(i%5)*280,y:Math.floor(i/5)*160},createdAt:0,updatedAt:0}))];
   tables.chapters.push({id:'language-es',subjectId:'es',name:'Langue espagnole',order:999},{id:'atlas-geo',subjectId:'hg',name:'Repères géographiques',order:999});
   tables.concepts.push(...[{id:'language:es',subjectId:'es',chapterId:'language-es',title:'Vocabulaire espagnol'},{id:'atlas-capitales',subjectId:'hg',chapterId:'atlas-geo',title:'Capitales du monde'}].map(c=>({...c,description:'Entraînement complémentaire',prerequisiteIds:[],resources:[],createdAt:0,updatedAt:0})));
   tables.conceptLinks=CONCEPT_LINKS;
   tables.exercises=EXERCISES;
   tables.decks=DECKS;
   tables.vocabLists=VOCAB_LISTS;
   tables.historyEvents=HISTORY_EVENTS;
   tables.historyPeriods=HISTORY_PERIODS;
   if(previous?.tables)for(const name of TABLE_NAMES){const key=name==='mastery'?'conceptId':'id';const old=previous.tables[name]||[],seen=new Set(old.map(row=>row[key]));tables[name]=[...old,...tables[name].filter(row=>!seen.has(row[key]))];}
   workspace.studentOS={...previous,version:2,installedAt:previous?.installedAt||Date.now(),tables};
   if(await store.flush()===false){if(previous)workspace.studentOS=previous;else delete workspace.studentOS;throw new Error('Installation impossible : stockage local indisponible.');}
  }
  if (!Array.isArray(workspace.studentOS.tables.cardReviews)) {
   workspace.studentOS.tables.cardReviews=[];
   if(await store.flush()===false) {
    delete workspace.studentOS.tables.cardReviews;
    throw new Error('Impossible de préparer l’historique de révision.');
   }
  }
  await reconcileLearning();
  await usePrefs.getState().load();
  if(!listeners){installDemoEventListeners();listeners=true;}
  const db=getDB();
  // The same course and library index feeds both Command and existing search.
  const index=resourceIndex(store.state,LESSONS,getMaps()).map(x=>({id:x.key,module:'brain' as const,type:x.kind,title:x.title,subtitle:'STUDYX',body:x.text,route:x.path,updatedAt:0}));
  await db.searchIndex.bulkPut(index);
 })();
 pending.catch(()=>{if(owner===workspace)pending=null;});
 return pending;
}
