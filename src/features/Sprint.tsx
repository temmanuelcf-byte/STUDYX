import React,{useState} from 'react'
import {ArrowRight,Layers,PenLine,ListChecks,X,RotateCcw} from 'lucide-react'
import {SUBJECTS,LESSONS} from '../legacy/data/index.js'
import {store} from '../legacy/core/store.js'
import {review} from '../legacy/core/srs.js'
import {prepare,mix} from './sprint-round.js'
import './sprint.css'

export default function Sprint({cards,refresh}){
 const [sub,S]=useState(''),[lesson,L]=useState(''),[size,N]=useState(10),[mode,M]=useState('QCM')
 const [round,R]=useState<any[]>([]),[index,I]=useState(0),[miss,E]=useState<any[]>([])
 const [answer,A]=useState(''),[shown,F]=useState(false),[error,B]=useState('')
 const base=cards.filter(c=>c.front&&c.back&&(!sub||c.sub===sub))
 const chapters=new Set(base.map(c=>c.lessonId))
 const pool=base.filter(c=>!lesson||(lesson==='mine'?store.state.customCards.includes(c):c.lessonId===lesson))
 const current=round[index], card=current?.card
 function reset(){A('');F(false);B('')}
 function start(list){
  reset()
  if(!list.length){B('Choisis un autre chapitre ou le mode Cartes. Le QCM demande deux réponses différentes dans la même matière.');return}
  R(list);I(0);E([])
 }
 function grade(ok:boolean){
  if(!ok)E([...miss,current])
  review(card.id,ok?2:0)
  store.emit('srs')
  I(index+1);reset()
 }
 function close(){R([]);reset();refresh()}
 const good=answer===card?.back
 return <section className="sxSprint">
 {!round.length?<><div className="sxArt" aria-hidden="true"><i/><i/><i>✦</i></div>
 <small>STUDYX &nbsp; / &nbsp; RÉVISIONS</small>
 <h2>Session express</h2>
 <p>Les cartes à revoir passent en premier.</p>
 <div className="sxRow">{[Layers,ListChecks,PenLine].map((Icon,i)=>{
 const name=['Cartes','QCM','Écrit'][i]
 return <button key={name} aria-pressed={mode===name} onClick={()=>{M(name);B('')}}><Icon size={17}/>{name}</button>})}</div>
 <div className="sxRow">
 <select aria-label="Matière" value={sub} onChange={e=>{S(e.target.value);L('');B('')}}><option value="">Toutes les matières</option>{SUBJECTS.filter(s=>cards.some(c=>c.sub===s.id)).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>
 <select aria-label="Chapitre" value={lesson} onChange={e=>{L(e.target.value);B('')}}><option value="">Tous les chapitres</option>{base.some(c=>store.state.customCards.includes(c))&&<option value="mine">Mes ajouts</option>}{LESSONS.filter(l=>chapters.has(l.id)).map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select>
 <select aria-label="Nombre maximum de cartes" value={size} onChange={e=>N(+e.target.value)}>{[5,10,20,30].map(n=><option key={n} value={n}>{n} cartes max.</option>)}</select>
 <button className="sxGo" onClick={()=>start(prepare(pool,store.state.srs,size,mode))}>Commencer <ArrowRight size={17}/></button></div>
 {error&&<p role="alert">{error}</p>}</>:<>
 <div className="sxLine"><small>{mode} · {Math.min(index+1,round.length)} / {round.length}</small><button aria-label="Quitter la séance" onClick={close}><X size={18}/></button></div>
 <progress max={round.length} value={index}/>
 {card?<div key={index}><p>{SUBJECTS.find(s=>s.id===card.sub)?.name}</p><h2>{card.front}</h2>
 {mode==='QCM'?<div className="sxAnswers">{current.options.map((o,i)=><button key={i} disabled={shown} data-state={shown?(o===card.back?'yes':o===answer?'no':''):''} onClick={()=>{A(o);F(true)}}>{o}</button>)}</div>:<>
 {mode==='Écrit'&&<textarea placeholder="Écris ta réponse…" aria-label="Ta réponse" value={answer} disabled={shown} onChange={e=>A(e.target.value)}/>}
 {!shown&&<button className="sxGo" disabled={mode==='Écrit'&&!answer.trim()} onClick={()=>F(true)}>{mode==='Écrit'?'Comparer ma réponse':'Retourner la carte'}</button>}</>}
 {shown&&<div aria-live="polite">{mode==='QCM'?<><p>{good?'Bonne réponse !':'À retenir • '+card.back}</p><button className="sxGo" onClick={()=>grade(good)}>Continuer <ArrowRight size={17}/></button></>:<><p className="sxBack">{card.back}</p><div className="sxRow"><button onClick={()=>grade(false)}>À revoir</button><button className="sxGo" onClick={()=>grade(true)}>Je savais</button></div></>}</div>}</div>:<>
 <h2>{round.length-miss.length} / {round.length} réussies</h2>
 <p>{miss.length?'Les erreurs reviendront dans 10 minutes. Tu peux aussi les reprendre maintenant.':'Séance terminée. Les prochaines révisions sont programmées.'}</p>
 <div className="sxRow">{!!miss.length&&<button className="sxGo" onClick={()=>start(mix(miss))}><RotateCcw size={16}/>Revoir mes erreurs ({miss.length})</button>}<button onClick={close}>Terminer</button></div>
 {miss.map(({card:c})=><p key={c.id}><b>{c.front}</b><br/>{c.back}</p>)}</>}</>}
 </section>
}
