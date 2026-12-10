import {chromium} from 'playwright';import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true});const c=await b.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
await c.addInitScript(()=>{if(window===window.top)localStorage.setItem('studyx.guest','1')});
await c.route('**/*.supabase.co/**',r=>r.abort());await c.route('**/api/pronote/**',r=>r.fulfill({status:503,body:'{}'}));
const p=await c.newPage(),errors=[],sync=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/api\/studyx-sync|https:\/\/cdn\.jsdelivr\.net\/pyodide|huggingface\.co|mlc-ai\.org/.test(r.url()))sync.push(r.url())});
try{
 await p.goto('http://127.0.0.1:5177/#/mastery');await p.locator('.arena-navigation').waitFor();
 const result=await p.evaluate(async()=>{
  const {initializeArena}=await import('/src/arena/bootstrap.ts');await initializeArena();
  const {store}=await import('/src/legacy/core/store.js');const {getDB}=await import('/src/arena/core/database/db.ts');const db=getDB();
  const counts={attempts:await db.attempts.count(),mistakes:await db.mistakes.count(),projects:await db.projects.count(),history:await db.timeline.count(),events:store.state.events.length};
  const {recordAttempt}=await import('/src/arena/core/services/attemptService.ts');const exercise=(await db.exercises.toArray())[0];
  const outcome=await recordAttempt({exercise,given:'réponse de test incorrecte',source:'math',durationMs:12000});
  const mistake=await db.mistakes.get(outcome.mistakeId),mastery=await db.mastery.get(exercise.conceptId);
  const timeline=await db.timeline.toArray(),index=await db.searchIndex.toArray();const oldErrors=store.state.errors.some(e=>e.source==='arena'&&e.qid==='arena:'+outcome.mistakeId),oldAnswers=store.state.learning.answers.some(a=>a.kind==='arena'&&a.qid==='arena:'+outcome.attempt.id);
  await db.homework.put({id:'test-homework',title:'Devoir partagé de test',subjectId:'math',dueAt:new Date('2026-12-12T08:00:00-10:00').getTime(),done:false,estimatedMinutes:20,priority:'haute',createdAt:Date.now()});
  const host=store.state.events.find(e=>e.id==='test-homework');
  host.done=true;const after=await db.homework.get('test-homework');
  const project={id:'test-project',title:'Exposé synthétique',subjectId:'hg',description:'Test',template:'libre',conceptIds:[],notes:'',documents:[],participants:[],startAt:Date.now(),dueAt:null,priority:'normale',createdAt:Date.now(),updatedAt:Date.now(),tasks:[{id:'task',title:'Préparer le plan',due:Date.now()+86400000,done:false}],archived:false};await db.projects.put(project);
  const linked=store.state.events.filter(e=>e.id==='project:test-project:task').length;
  await db.projects.put({...project,tasks:[{...project.tasks[0],done:true}]});
  const duplicate=store.state.events.filter(e=>e.id==='project:test-project:task').length;
  await db.oralSessions.put({id:'test-audio',title:'Audio synthétique',mode:'expose',subjectId:'fr',plan:[],targetSec:120,juryQuestions:[],createdAt:Date.now(),updatedAt:Date.now(),recordings:[{id:'r1',blob:new Blob(['test-audio'],{type:'audio/webm'})}]});
  const audio=await db.oralSessions.get('test-audio');const blobText=await audio.recordings[0].blob.text();
  const serialized=JSON.stringify(store.state.studentOS.tables.oralSessions);
  const clone=await db.homework.get('test-homework');clone.title='must not mutate';const immutable=(await db.homework.get('test-homework')).title;
  const {reconcileLearning}=await import('/src/arena/hostBridge.ts');const lesson=(await db.concepts.toArray()).find(c=>c.id.startsWith('lesson:'));
  store.state.learning||={answers:[],diagnostics:[]};store.state.learning.answers.push({qid:'synthetic-existing',lessonId:lesson.chapterId,ok:true,at:123456});await reconcileLearning();await reconcileLearning();
  return{counts,outcome,oldErrors,oldAnswers,mistake:!!mistake,mastery:mastery.score,timeline:timeline.length,indexed:index.some(d=>d.id.includes(outcome.mistakeId)),host:host?.date,after:after.done,linked,duplicate,blobText,serialized,immutable,dedup:(await db.attempts.toArray()).filter(a=>a.exerciseId==='synthetic-existing').length};
 });
 assert.deepEqual(result.counts,{attempts:0,mistakes:0,projects:0,history:0,events:0});assert.equal(result.outcome.correct,false);assert(result.mistake);assert(result.oldErrors);assert(result.oldAnswers);assert.equal(typeof result.mastery,'number');assert(result.timeline>0);assert(result.indexed);assert.equal(result.host,'2026-12-12');assert(result.after);assert.equal(result.linked,1);assert.equal(result.duplicate,1);assert.equal(result.blobText,'test-audio');assert(result.serialized.includes('__arenaBlob'));assert.equal(result.immutable,'Devoir partagé de test');assert.equal(result.dedup,1);
 await p.reload();await p.locator('.arena-navigation').waitFor();
 const persisted=await p.evaluate(async()=>{const{getDB}=await import('/src/arena/core/database/db.ts');return{attempts:await getDB().attempts.count(),audio:await(await getDB().oralSessions.get('test-audio')).recordings[0].blob.text()}});assert.equal(persisted.attempts,2);assert.equal(persisted.audio,'test-audio');
 const safety=await p.evaluate(async()=>{
  const {store,blobStore,exportComplete,restoreComplete,switchWorkspace}=await import('/src/legacy/core/store.js');const{getDB}=await import('/src/arena/core/database/db.ts');const {initializeArena}=await import('/src/arena/bootstrap.ts');
  const db=getDB();const sharedMistake=(await db.mistakes.toArray()).find(m=>m.hostErrorId);for(let i=0;i<3;i++)store.resolveError(sharedMistake.hostErrorId);const reviewed=(await db.mistakes.get(sharedMistake.id)).status;const before=JSON.stringify(store.state.studentOS.tables.goals),originalFlush=store.flush;
  store.flush=async()=>false;let rejected=false;try{await db.goals.put({id:'must-rollback',day:'2026-12-09',text:'Rollback test',done:false,createdAt:0})}catch{rejected=true}finally{store.flush=originalFlush}
  const rollback=before===JSON.stringify(store.state.studentOS.tables.goals);
  const saved=structuredClone(await exportComplete());await db.goals.put({id:'not-in-backup',day:'2026-12-09',text:'Remove by restore',done:false,createdAt:0});await restoreComplete(saved);await initializeArena();
  const restored=!(await getDB().goals.get('not-in-backup'))&&(await(await getDB().oralSessions.get('test-audio')).recordings[0].blob.text())==='test-audio';
  const stale=getDB();await switchWorkspace('arena-isolation-test');await initializeArena();const privateEmpty=await getDB().attempts.count()===0;let staleRejected=false;try{await stale.goals.put({id:'old-workspace'})}catch{staleRejected=true}
  await switchWorkspace('');await initializeArena();const original=await getDB().attempts.count()===2;
  const row=await getDB().oralSessions.get('test-audio'),key=store.state.studentOS.tables.oralSessions.find(r=>r.id==='test-audio').recordings[0].blob.__arenaBlob;
  await getDB().oralSessions.delete('test-audio');const removed=await blobStore.get(key)===null;
  return{reviewed,rejected,rollback,restored,privateEmpty,staleRejected,original,removed};
 });
 assert.deepEqual(safety,{reviewed:'maitrise',rejected:true,rollback:true,restored:true,privateEmpty:true,staleRejected:true,original:true,removed:true});
 console.log('PASS: failed save rollback, complete backup/restore including audio, private workspaces, stale writes rejected, audio actually removed.');
 console.log('PASS: empty start, attempt → mistake/mastery/timeline/search, shared agenda/projects, immutable reads, audio persistence, replay without duplicates.');
 for(const route of ['briefing','mastery','mistakes','projects','oral','languages','atlas-monde','code','timeline','math','brain','command']){
  await p.goto('http://127.0.0.1:5177/#/'+route);await p.locator('.arena-navigation').waitFor();
  await p.locator('#main-content h1').waitFor({timeout:60000});
  assert.equal(await p.locator('vite-error-overlay').count(),0,route);console.log('ROUTE',route,await p.locator('#main-content h1').textContent());
 }
 assert.deepEqual(errors,[]);assert.deepEqual(sync,[]);
}finally{await b.close()}
