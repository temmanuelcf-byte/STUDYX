import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BookOpen, Calculator, Camera, Download, FileText, Files, FolderOpen, History, ListChecks, Save, Search, Sparkles, Trash2, Upload } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { LESSONS, LESSON_MAP } from '../legacy/data/index.js';
import { importFile } from '../legacy/ai/documents.js';
import { isReady, modelState } from '../legacy/ai/models.js';
import { store } from '../legacy/core/store.js';
import { download } from '../legacy/core/ui.js';
import { sourcePath, type Engine, type Passage, type Result, type Source, type Task } from './contracts';
import { runTask } from './hub';
import { assertSuiteFile } from './import-limits';
import { addDailyCards, addLearnCards, removeResult, savedResults, saveResult } from './storage';
import './ai-suite.css';

const tools = [
  {id:'search', title:'Rechercher', icon:Search},
  {id:'summary', title:'Fiche d’extraits', icon:FileText},
  {id:'compare', title:'Comparer deux documents', icon:Files},
  {id:'cards', title:'Flashcards', icon:BookOpen},
  {id:'quiz', title:'Quiz', icon:ListChecks},
  {id:'calculate', title:'Calculer', icon:Calculator},
  {id:'ask', title:'Poser une question', icon:Sparkles},
] as const;

const taskTitle = (task: Task) => tools.find(tool=>tool.id===task)?.title ?? task;
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase();
const sources = (): Source[] => (store.state.ai.documents ?? []).filter(doc=>Array.isArray(doc.chunks));

function Citation({passage, excerpt = true}: {passage:Passage; excerpt?:boolean}) {
  const available = sources().some(source=>source.id===passage.sourceId);
  return <div className="ai-citation">
    <strong>{passage.title}{passage.page ? (passage.location==='slide'?' · diapositive ':' · page ') + passage.page : ''}</strong>
    {passage.section && <small>{passage.section}</small>}
    {excerpt && <blockquote>{passage.excerpt}</blockquote>}
    {available && passage.page && passage.location!=='slide' && <Link to={sourcePath(passage)}>Ouvrir la page source</Link>}
    {!available && <small>Document retiré des sources locales. Le passage enregistré est conservé.</small>}
  </div>;
}

function ResultPanel({result, onSave, onCards, onDailyCards, onBrain}:{
  result:Result; onSave:()=>void; onCards:()=>void; onDailyCards:()=>void; onBrain:(item:NonNullable<Result['items']>[number])=>void;
}) {
  const [answers,setAnswers]=useState<Record<number,string>>({});
  const [checked,check]=useState(false);
  return <section className="ai-results" aria-label="Résultat">
    <h2>{taskTitle(result.task)}</h2>
    <p>{result.engine==='webllm' ? 'Modèle local · '+result.model : result.task==='ask'?'Réponse par extraits · sur cet appareil':'Traitement déterministe'}</p>
    {result.content&&<p className="ai-output">{result.content}</p>}
    {result.engine==='webllm'&&result.passages.length>0&&<h3>Passages transmis au modèle</h3>}
    {result.compared ? <div className="ai-comparison">
      {result.compared.map(doc=>{
        const matches=result.passages.filter(passage=>passage.sourceId===doc.id);
        return <section key={doc.id} aria-label={doc.title}>
          <h3>{doc.title}</h3>
          {matches.length ? matches.map((passage,i)=><Citation key={i} passage={passage}/>) : <p>Aucun passage trouvé sur ce sujet.</p>}
        </section>;
      })}
    </div> : result.passages.map((passage,i)=><Citation key={i} passage={passage}/>)}
    {!result.compared&&!result.content&&!result.items&&!result.passages.length&&<p>Aucun passage correspondant dans la source sélectionnée.</p>}
    {result.items?.map((item,i)=><div className="ai-question" key={i}>
      {result.task==='quiz' ? <>
        <label>{i+1}. {item.question}<input value={answers[i]??''} onChange={event=>{setAnswers({...answers,[i]:event.target.value});check(false);}}/></label>
        {checked&&<p>{fold(answers[i]??'')===fold(item.answer)?'Correct.':'À revoir.'} Réponse attendue · {item.answer}</p>}
      </> : <><h3>{item.question}</h3><p>{item.answer}</p></>}
      {(result.task==='cards'||checked)&&<Citation passage={item.source} excerpt={result.task==='quiz'}/>}
      {result.task==='cards'&&<button type="button" className="nx-button" onClick={()=>onBrain(item)}>Proposer cette notion à Brain</button>}
    </div>)}
    <div className="ai-actions">
      {result.task==='quiz'&&<button type="button" className="nx-primary" onClick={()=>check(true)}>Vérifier mes réponses</button>}
      {result.task==='cards'&&<>
        <button type="button" className="nx-primary" onClick={onCards}>Ajouter les cartes à Learn</button>
        <button type="button" className="nx-button" onClick={onDailyCards}>Valider les cartes pour les révisions</button>
      </>}
      <button type="button" className="nx-button" onClick={onSave}><Save size={16} aria-hidden="true"/>Enregistrer le résultat</button>
      <button type="button" className="nx-button" onClick={()=>download('studyx-'+result.task+'.json',JSON.stringify(result,null,2),'application/json')}><Download size={16} aria-hidden="true"/>Exporter JSON</button>
    </div>
  </section>;
}

export default function AiSuite() {
  const [params]=useSearchParams();
  const [task,setTask]=useState<Task>('search');
  const [engine,setEngine]=useState<Engine>('automatic');
  const [sourceId,setSourceId]=useState(params.get('source')??'');
  const [comparisonId,setComparisonId]=useState('');
  const [query,setQuery]=useState('');
  const [draft,setDraft]=useState('');
  const [result,setResult]=useState<Result>();
  const [stream,setStream]=useState('');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  const [learn,setLearn]=useState('');
  const [brain,setBrain]=useState('');
  const [related,setRelated]=useState<NonNullable<Result['items']>[number]>();
  const [chapter,setChapter]=useState('');
  const [brainTitle,setBrainTitle]=useState('');
  const [brainDefinition,setBrainDefinition]=useState('');
  const [writing,setWriting]=useState(false);
  const [ready,setReady]=useState(isReady());
  const inputRef=useRef<HTMLInputElement>(null);
  const job=useRef<AbortController | undefined>(undefined);
  const documents=sources();
  const source=documents.find(item=>item.id===sourceId);
  const comparison=documents.find(item=>item.id===comparisonId&&item.id!==sourceId);
  useEffect(()=>{
    const timer=setInterval(()=>setReady(isReady()),1000);
    return ()=>{clearInterval(timer);job.current?.abort();};
  },[]);
  useEffect(()=>{
    setSourceId(params.get('source')??'');
    if(params.get('import')==='1')inputRef.current?.focus();
  },[params]);

  async function perform(action:(signal:AbortSignal)=>Promise<void>) {
    if (job.current) return;
    const controller=new AbortController();
    job.current=controller;
    setBusy(true);setError('');setNotice('');
    try { await action(controller.signal); }
    catch (cause) {
      if (controller.signal.aborted) {setNotice('Traitement annulé.');setStream('');}
      else {setError(cause instanceof Error ? cause.message : 'Le traitement a échoué.');setStream('');}
    } finally { job.current=undefined;setBusy(false); }
  }
  async function ingest(file: File) {
    await perform(async signal=>{
      await assertSuiteFile(file);
      const {doc}=await importFile(file,{
        signal, nativeOnly:true, limits:{maxPages:100,maxChars:200000},
        onProgress:(_,message?:string)=>setNotice(message ?? 'Extraction du texte…'),
      });
      if(await store.flush()===false)throw new Error('Impossible de confirmer la sauvegarde du document.');
      signal.throwIfAborted();
      setSourceId(doc.id);setDraft('');
      setNotice(`${doc.name} · ${doc.chunks.length} passage(s) indexé(s).`);
    });
  }
  function submit(event:FormEvent) {
    event.preventDefault();
    setResult(undefined);setStream('');setRelated(undefined);setLearn('');setBrain('');
    void perform(async signal=>{setResult(await runTask({task,engine,query,source,comparison,signal,onToken:setStream}));setStream('');});
  }
  async function write(action:()=>Promise<void>) {
    if(writing)return;
    setWriting(true);setError('');setNotice('');
    try {await action();}
    catch(cause){setError(cause instanceof Error?cause.message:'Échec de l’enregistrement.');}
    finally{setWriting(false);}
  }
  function propose(item:NonNullable<Result['items']>[number]) {
    const origin=sources().find(doc=>doc.id===item.source.sourceId);
    setRelated(item);setChapter(LESSON_MAP[origin?.lessonId??'']?origin.lessonId:'');
    setBrainTitle(item.question.slice(0,120));setBrainDefinition(item.answer.slice(0,1500));
  }
  const usesQuestion = ['ask','search','compare','calculate'].includes(task);
  return <div className="nx-page ai-suite">
    <header className="ai-hero">
      <p>STUDYX AI Suite</p><h1>Que veux-tu apprendre aujourd’hui ?</h1>
      <nav className="ai-actions" aria-label="Outils associés">
        <Link className="nx-button" to="/scanner"><Camera size={18}/>Photographier un exercice</Link>
        <Link className="nx-button" to="/math"><Calculator size={18}/>Ouvrir Math</Link>
        <Link className="nx-button" to="/ia/modeles">Modèles locaux</Link>
      </nav>
    </header>
    <div className="ai-layout">
      <aside className="nx-widget ai-sources">
        <h2><FolderOpen size={20} aria-hidden="true"/>Sources</h2>
        <label><span className="ai-caption"><Upload size={15} aria-hidden="true"/>Importer un document</span><input ref={inputRef} type="file" accept=".pdf,.docx,.pptx,.txt,.md,.markdown,.csv" disabled={busy} onChange={event=>{
          const file=event.target.files?.[0];event.target.value='';if(file)void ingest(file);
        }}/></label>
        <p>PDF textuel, DOCX, PPTX et texte. Pour relire une photo, utilise Scanner.</p>
        <details><summary>Coller du texte</summary>
          <label>Texte à indexer<textarea value={draft} maxLength={50000} onChange={event=>setDraft(event.target.value)} rows={4}/></label>
          <button type="button" className="nx-button" disabled={busy||!draft.trim()} onClick={()=>void ingest(new File([draft],'Texte collé.txt',{type:'text/plain'}))}>Indexer le texte</button>
        </details>
        <label>Document sélectionné<select value={source?.id??''} disabled={busy} onChange={event=>{setSourceId(event.target.value);if(event.target.value===comparisonId)setComparisonId('');}}>
          <option value="">Choisir un document</option>
          {sources().map(doc=><option key={doc.id} value={doc.id}>{doc.name}</option>)}
        </select></label>
        {task==='compare'&&<label>Deuxième document<select value={comparison?.id??''} disabled={busy} onChange={event=>setComparisonId(event.target.value)}>
          <option value="">Choisir une deuxième source</option>
          {documents.filter(doc=>doc.id!==sourceId).map(doc=><option key={doc.id} value={doc.id}>{doc.name}</option>)}
        </select></label>}
        {!!source?.failedPages?.length&&<p>{source.failedPages.length} {source.kind==='pptx'?'diapositive(s)':'page(s)'} sans texte indexé.</p>}
        <Link to="/ia/documents">Gérer les documents</Link>
        <h2><History size={20} aria-hidden="true"/>Résultats sauvegardés</h2>
        {!savedResults().length&&<p>Aucun résultat enregistré.</p>}
        <ul>{savedResults().map(saved=><li key={saved.id}>
          <button type="button" className="nx-button" disabled={busy} onClick={()=>{setResult(saved);setRelated(undefined);setLearn('');setBrain('');}}>{taskTitle(saved.task)} · {saved.title}</button>
          <button type="button" className="nx-icon" aria-label={'Supprimer le résultat '+saved.title} disabled={writing||busy} onClick={()=>{
            if(confirm('Supprimer ce résultat enregistré ?')) void write(async()=>{await removeResult(saved.id);if(result?.id===saved.id)setResult(undefined);setNotice('Résultat supprimé.');});
          }}><Trash2 size={16} aria-hidden="true"/></button>
        </li>)}</ul>
      </aside>
      <section className="nx-widget ai-work" aria-label="Atelier">
        <h2><Sparkles size={20} aria-hidden="true"/>Atelier</h2>
        <form onSubmit={submit}>
          <div className="ai-tools" role="group" aria-label="Choisir le traitement">
            {tools.map(({id,title,icon:Icon})=><button type="button" className="nx-button" disabled={busy} aria-pressed={task===id} key={id} onClick={()=>setTask(id)}><span className="ai-tool-icon" aria-hidden="true"><Icon size={18}/></span>{title}</button>)}
          </div>
          {(usesQuestion||task==='summary')&&<label>{task==='calculate'?'Expression mathématique':task==='ask'?'Ta question':task==='summary'?'Sujet ciblé (facultatif)':task==='compare'?'Sujet à comparer':'Mots à rechercher'}
            <textarea value={query} rows={3} maxLength={2400} onChange={event=>setQuery(event.target.value)} disabled={busy}/>
          </label>}
          {task==='ask'&&<><label>Moteur<select value={engine} onChange={event=>setEngine(event.target.value as Engine)} disabled={busy}>
            <option value="automatic">Automatique · modèle local ou extraits</option>
            <option value="deterministic">Extraits du document uniquement</option>
            {ready&&<option value="webllm">WebLLM · {modelState().modelId}</option>}
          </select></label><p>{ready?'Modèle local chargé.':'Sélectionne un document pour poser une question et retrouver des extraits. Pour les questions générales, charge un modèle dans Modèles locaux.'}</p></>}
          <div className="ai-actions"><button className="nx-primary" disabled={busy||writing||(task==='compare'&&!comparison)||(usesQuestion&&!query.trim())||(!source&&!['calculate','ask'].includes(task))}>Lancer le traitement</button>
            {busy&&<button className="nx-button" type="button" onClick={()=>job.current?.abort()}>Annuler le traitement</button>}
          </div>
        </form>
        <p role="status">{notice|| (busy?'Traitement en cours…':'')}</p>
        {error&&<p role="alert">{error}</p>}
        {stream&&<p className="ai-output" aria-label="Aperçu de la réponse en cours">{stream}</p>}
        {result&&<ResultPanel key={result.id} result={result} onSave={()=>void write(async()=>{await saveResult(result);setNotice('Résultat enregistré.');})}
          onCards={()=>void write(async()=>{setLearn(await addLearnCards(result,sources().find(doc=>doc.id===result.items?.[0]?.source.sourceId)));setNotice('Cartes ajoutées à Learn.');})}
          onDailyCards={()=>void write(async()=>{
            const count=await addDailyCards(result,sources().find(doc=>doc.id===result.items?.[0]?.source.sourceId));
            setNotice(count ? count+' carte(s) ajoutée(s) aux prochaines révisions.' : 'Ces cartes sont déjà dans tes révisions.');
          })} onBrain={propose}/>}
        {learn&&<Link to={learn}>Réviser ces cartes dans Learn</Link>}
        {related&&<form className="ai-brain" aria-label="Validation Brain" onSubmit={event=>{
          event.preventDefault();
          void write(async()=>{
            if(!chapter)throw new Error('Sélectionne un chapitre.');
            const { createKnowledge }=await import('../arena/modules/brain/universe/repository');
            const id=await createKnowledge({title:brainTitle,description:brainDefinition,chapterId:chapter,
              resource:{type:'document',label:related.source.title+(related.source.page?(related.source.location==='slide'?' · diapositive ':' · p. ')+related.source.page:''),refId:related.source.sourceId,page:related.source.location==='slide'?undefined:related.source.page??undefined}});
            setBrain('/brain/universe?concept='+encodeURIComponent(id));
            setRelated(undefined);setNotice('Notion ajoutée à Brain.');
          });
        }}>
          <h3>Valider la notion et sa source</h3><Citation passage={related.source}/>
          <label>Nom de la notion<input required value={brainTitle} maxLength={120} onChange={event=>setBrainTitle(event.target.value)}/></label>
          <label>Description<textarea required value={brainDefinition} maxLength={1500} onChange={event=>setBrainDefinition(event.target.value)}/></label>
          <label>Chapitre<select required value={chapter} onChange={event=>setChapter(event.target.value)}><option value="">Choisir un chapitre</option>{LESSONS.map(lesson=><option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></label>
          <div className="ai-actions"><button className="nx-primary" disabled={writing||busy}>Ajouter à Brain</button><button type="button" className="nx-button" onClick={()=>setRelated(undefined)}>Annuler</button></div>
        </form>}
        {brain&&<Link to={brain}>Ouvrir la notion dans Brain Universe</Link>}
      </section>
    </div>
  </div>;
}
