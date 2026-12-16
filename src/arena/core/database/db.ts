/** Compatibility facade over STUDYX's existing private, account-scoped IndexedDB.
 * No separate database. Records are cloned, writes await durable persistence.
 */
import {sharedRows,writeShared} from './host';
import { store, blobStore } from '../../../legacy/core/store.js';
import type { CardReviewLog } from '../srs/types';
import type {
  AnnotatedMap,
  Assessment,
  Attempt,
  Chapter,
  CodeProject,
  Concept,
  ConceptLink,
  CustomTimeline,
  DailyGoal,
  Deck,
  Flashcard,
  HistoryEvent,
  HistoryPeriod,
  Homework,
  LangProgress,
  MasteryRecord,
  Mistake,
  OralSession,
  Exercise,
  Preferences,
  Project,
  ReviewSession,
  SearchDoc,
  Subject,
  TimelineEvent,
  TimetableSlot,
  VocabularyList,
} from '../../core/types';


export const DB_NAME = 'STUDYX shared workspace';
export const DB_VERSION = 1;
export const TABLE_NAMES = ['subjects', 'chapters', 'concepts', 'conceptLinks', 'exercises', 'attempts', 'mistakes', 'mastery', 'reviewSessions', 'flashcards', 'cardReviews', 'decks', 'projects', 'timeline', 'oralSessions', 'vocabLists', 'langProgress', 'maps', 'historyEvents', 'historyPeriods', 'customTimelines', 'codeProjects', 'timetable', 'homework', 'assessments', 'goals', 'prefs', 'searchIndex'] as const;
export type Row = Record<string, any>;
let queue: Promise<any> = Promise.resolve();
export function tablesState(): Record<string, Row[]> {
  if (!store.state.studentOS?.tables) throw new Error('Le stockage des espaces est en cours de préparation.');
  return store.state.studentOS.tables;
}
function clone<T>(x:T):T { return structuredClone(x); }
async function unpack(value:any):Promise<any> {
 if (!value || typeof value !== 'object') return value;
 if (value.__arenaBlob) return await blobStore.get(value.__arenaBlob);
 if (Array.isArray(value)) return Promise.all(value.map(unpack));
 return Object.fromEntries(await Promise.all(Object.entries(value).map(async([k,v])=>[k,await unpack(v)])));
}
async function pack(value:any, path:string):Promise<any> {
 if (value instanceof Blob) {
  const key=`arena/${path}/${crypto.randomUUID()}`;
  if (!await blobStore.put(key,value)) throw new Error('Enregistrement du document impossible.');
  return {__arenaBlob:key};
 }
 if (!value || typeof value !== 'object') return value;
 if (Array.isArray(value)) return Promise.all(value.map((v,i)=>pack(v,`${path}/${i}`)));
 return Object.fromEntries(await Promise.all(Object.entries(value).map(async([k,v])=>[k,await pack(v,`${path}/${k}`)])));
}
function blobKeys(value:any,keys=new Set<string>()):Set<string>{if(value&&typeof value==='object'){if(value.__arenaBlob)keys.add(value.__arenaBlob);else for(const v of Object.values(value))blobKeys(v,keys);}return keys;}
export function mutate<T>(fn:()=>Promise<T>|T):Promise<T> {
 const owner=store.state;
 const job=queue.catch(()=>{}).then(async()=>{
  if(store.state!==owner) throw new Error('L’espace actif a changé. Réessaie.');
  const before=clone(owner.studentOS);
  const beforeEvents=clone(owner.events),beforeErrors=clone(owner.errors),beforeLearning=clone(owner.learning);
  const oldBlobs=blobKeys(before);
  try {
   const result=await fn();
   if(store.state!==owner) throw new Error('L’espace actif a changé.');
   store.save();
   if(await store.flush()===false) throw new Error('Sauvegarde locale impossible.');
   const currentBlobs=blobKeys(owner.studentOS);
   for(const key of oldBlobs)if(!currentBlobs.has(key))await blobStore.del(key);
   store.emit('arena');
   return result;
  } catch(error) { if(store.state===owner){const newBlobs=blobKeys(owner.studentOS);for(const key of newBlobs)if(!oldBlobs.has(key))await blobStore.del(key);} owner.studentOS=before; owner.events=beforeEvents;owner.errors=beforeErrors;owner.learning=beforeLearning; store.emit('arena'); throw error; }
 });
 queue=job;
 return job;
}
export class Collection<T extends Row> {
 constructor(protected read:()=>T[], protected filters:Array<(r:T)=>boolean>=[], protected field?:string, protected descending=false){}
 protected values():T[] {
  let rows=this.read().filter(r=>this.filters.every(fn=>fn(r)));
  if(this.field) { const key=this.field; rows.sort((a,b)=>a[key]<b[key]?-1:a[key]>b[key]?1:0); }
  if(this.descending) rows.reverse();
  return rows;
 }
 async toArray():Promise<T[]> { return unpack(clone(this.values())); }
 async count(){ return this.values().length; }
 async first():Promise<T|undefined>{ const row=this.values()[0]; return row ? unpack(clone(row)):undefined; }
 filter(fn:(r:T)=>boolean){ return new Collection(this.read,[...this.filters,fn],this.field,this.descending); }
 reverse(){ return new Collection(this.read,this.filters,this.field,!this.descending); }
 async sortBy(field:string):Promise<T[]> {return new Collection(this.read,this.filters,field,this.descending).toArray();}
}
export class Table<T extends Row> extends Collection<T> {
 constructor(public name:string, private key='id',private workspace=store.state) { super(()=>{if(workspace!==store.state)throw new Error('L’espace actif a changé.');return (sharedRows(name)||tablesState()[name]||[]) as T[];}); }
 private guard(){if(this.workspace!==store.state)throw new Error('L’espace actif a changé.');}
 where(field:string) { return {equals:(v:any)=>this.filter(r=>r[field]===v),anyOf:(vs:any[])=>this.filter(r=>vs.includes(r[field]))}; }
 orderBy(field:string) {return new Collection(this.read,[],field);}
 async get(id:string):Promise<T|undefined> {return this.filter(r=>r[this.key]===id).first();}
 async put(row:T):Promise<string> {return this.bulkPut([row]).then(()=>row[this.key]);}
 async add(row:T):Promise<string> {if(await this.get(row[this.key])) throw new Error('Identifiant déjà utilisé.'); return this.put(row);}
 async bulkPut(rows:T[]):Promise<void>{
  await mutate(async()=>{
   const prepared=await Promise.all(rows.map(r=>pack(r,`${this.name}/${r[this.key]}`)));
   this.guard();
   const values=tablesState()[this.name]||=[];
   for(const row of prepared){if(writeShared(this.name,row))continue;if(!row[this.key])throw new Error('Identifiant manquant.');const i=values.findIndex(v=>v[this.key]===row[this.key]);if(i<0)values.push(row);else values[i]=row;}
  });
 }
 async update(id:string,patch:Partial<T>){const row=await this.get(id);if(!row)return 0;await this.put({...row,...patch});return 1;}
 async delete(id:string){await mutate(()=>{this.guard();writeShared(this.name,{id},true);tablesState()[this.name]=(tablesState()[this.name]||[]).filter(r=>r[this.key]!==id);});}
 async clear(){await mutate(()=>{this.guard();tablesState()[this.name]=[];});}
}
export class StudyxDB {
 readonly workspace=store.state;
 subjects = new Table<Subject>('subjects');
 chapters = new Table<Chapter>('chapters');
 concepts = new Table<Concept>('concepts');
 conceptLinks = new Table<ConceptLink>('conceptLinks');
 exercises = new Table<Exercise>('exercises');
 attempts = new Table<Attempt>('attempts');
 mistakes = new Table<Mistake>('mistakes');
 mastery = new Table<MasteryRecord>('mastery', 'conceptId');
 reviewSessions = new Table<ReviewSession>('reviewSessions');
 flashcards = new Table<Flashcard>('flashcards');
 cardReviews = new Table<CardReviewLog>('cardReviews');
 decks = new Table<Deck>('decks');
 projects = new Table<Project>('projects');
 timeline = new Table<TimelineEvent>('timeline');
 oralSessions = new Table<OralSession>('oralSessions');
 vocabLists = new Table<VocabularyList>('vocabLists');
 langProgress = new Table<LangProgress>('langProgress');
 maps = new Table<AnnotatedMap>('maps');
 historyEvents = new Table<HistoryEvent>('historyEvents');
 historyPeriods = new Table<HistoryPeriod>('historyPeriods');
 customTimelines = new Table<CustomTimeline>('customTimelines');
 codeProjects = new Table<CodeProject>('codeProjects');
 timetable = new Table<TimetableSlot>('timetable');
 homework = new Table<Homework>('homework');
 assessments = new Table<Assessment>('assessments');
 goals = new Table<DailyGoal>('goals');
 prefs = new Table<Preferences>('prefs');
 searchIndex = new Table<SearchDoc>('searchIndex');
 get tables(){return TABLE_NAMES.map(n=>this[n]);}
}
let instance = new StudyxDB();
export function getDB(){if(instance.workspace!==store.state)instance=new StudyxDB();return instance;}
export function setDB(db:StudyxDB){instance=db;}
