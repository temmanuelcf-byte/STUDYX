import { useState } from 'react';
import { Link } from 'react-router-dom';
import { isProgram, operations, runProgram, type Block, type Operation } from './engine';
import { loadSaved } from './storage';
import { BrainLink, metric, SaveButton, Workspace } from './ui';

const template:Block[] = [{op:'set',value:3},{op:'multiply',value:2},{op:'print',value:0}];
const labels:Record<Operation,string>={set:'Fixer la valeur',add:'Ajouter',multiply:'Multiplier',print:'Afficher'};

export default function Flow() {
  const [program,setProgram]=useState(()=>loadSaved('flow',isProgram,template));
  const [step,setStep]=useState(0);
  const [error,setError]=useState('');
  const [trace,setTrace]=useState<ReturnType<typeof runProgram>>([]);
  function change(calculate:(previous:Block[])=>Block[]){
    setProgram(calculate);setStep(0);setTrace([]);setError('');
  }
  function execute(single:boolean){
    try{
      const data=runProgram(single?program.slice(0,step+1):program);
      setTrace(data);setStep(data.length);setError('');
    }catch(error){setError(error instanceof Error?error.message:'Exécution indisponible.');}
  }
  function move(index:number,offset:number){
    change(old=>{const next=[...old];[next[index],next[index+offset]]=[next[index+offset],next[index]];return next;});
  }
  return <Workspace scene={<><h2>Programme à blocs</h2>
    <ol className="ad-blocks">{program.map((block,index)=><li key={index} data-current={step>0&&index===step-1}>
      <span>{index+1}</span><select aria-label={`Opération du bloc ${index+1}`} value={block.op}
        onChange={event=>change(old=>old.map((item,i)=>i===index?{...item,op:event.target.value as Operation}:item))}>
        {operations.map(op=><option key={op} value={op}>{labels[op]}</option>)}
      </select>
      {block.op!=='print'&&<input type="number" step="any" min={-1e6} max={1e6} aria-label={`Valeur du bloc ${index+1}`} value={block.value}
        onChange={event=>change(old=>old.map((item,i)=>i===index?{...item,value:Number(event.target.value)}:item))}/>}
      <div className="ad-actions"><button className="btn btn-soft" type="button" disabled={index===0} onClick={()=>move(index,-1)} aria-label={`Monter le bloc ${index+1}`}>↑</button>
        <button className="btn btn-soft" type="button" disabled={index===program.length-1} onClick={()=>move(index,1)} aria-label={`Descendre le bloc ${index+1}`}>↓</button>
        <button className="btn btn-soft" type="button" onClick={()=>change(old=>old.filter((_,i)=>i!==index))} aria-label={`Supprimer le bloc ${index+1}`}>Supprimer</button></div>
    </li>)}</ol>
    <div className="ad-actions">
      <button className="btn btn-soft" type="button" disabled={program.length===32} onClick={()=>change(old=>[...old,{op:'add',value:1}])}>Ajouter un bloc</button>
      <button className="btn btn-primary" type="button" disabled={!program.length} onClick={()=>execute(false)}>Exécuter</button>
      <button className="btn btn-soft" type="button" disabled={step>=program.length} onClick={()=>execute(true)}>Étape suivante</button>
      <button className="btn btn-soft" type="button" onClick={()=>{setStep(0);setTrace([]);setError('');}}>Réinitialiser la sortie</button>
    </div>
  </>}><h2>Console pédagogique</h2><p>Une variable numérique, quatre opérations et 32 blocs au maximum.</p>
    {error&&<p role="alert">{error}</p>}
    <div className="ad-output" aria-live="polite">
      <p>Valeur courante <strong>{metric.format(trace.at(-1)?.register??0)}</strong></p>
      <ul>{trace.filter(entry=>entry.output!==null).map(entry=><li key={entry.step}>Sortie {metric.format(entry.output as number)}</li>)}</ul>
    </div>
    <SaveButton id="flow" value={program}/><div className="ad-actions"><BrainLink lesson="math-18"/><Link className="btn btn-soft" to="/code">Ouvrir STUDYX Code</Link></div>
  </Workspace>;
}
