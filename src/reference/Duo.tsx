import React,{useState} from 'react'
import {SUBJECTS} from '../legacy/data/index.js'
import {buildSession} from '../legacy/gen/quiz.js'

export default function Duo(){
 const [subject,setSubject]=useState(SUBJECTS[0].id)
 const [questions,setQuestions]=useState<any[]>([])
 const [answers,setAnswers]=useState<number[]>([])
 const [names,setNames]=useState(['Joueur 1','Joueur 2'])
 const [pick,setPick]=useState<number|null>(null)
 const [error,setError]=useState('')
 const turn=answers.length%2,q=questions[answers.length]
 const score=(player:number)=>answers.filter((a,i)=>i%2===player&&questions[i].answer.includes(a)).length
 function start(){
  const pool=buildSession({subject,count:10})
  if(pool.length<2){setError('Choisis une autre matière avec plus de questions.');return}
  setQuestions(pool.slice(0,pool.length-pool.length%2));setAnswers([]);setPick(null);setError('')
 }
 return <div className="sx-page"><h1>Réviser à deux</h1>
 {!questions.length?<section className="panel sx-stack">
 <p>Passez-vous l’appareil après chaque question. Chacun joue autant de tours. Les scores restent dans cette partie.</p>
 <div className="sx-line">{names.map((n,i)=><label key={i}>Joueur {i+1}<input className="form-control" maxLength={25} value={n} onChange={e=>setNames(names.map((v,j)=>j===i?e.target.value:v))}/></label>)}</div>
 <label>Matière<select className="form-control" value={subject} onChange={e=>setSubject(e.target.value)}>{SUBJECTS.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
 {error&&<p role="alert">{error}</p>}<button disabled={names.some(n=>!n.trim())} className="primary" onClick={start}>Lancer le défi</button></section>:
 <section className="panel sx-stack"><div className="sx-line">{names.map((n,i)=><b key={i}>{n} · {score(i)} pts</b>)}</div>
 {q?<><progress max={questions.length} value={answers.length}/><span>{names[turn]}, à toi · {answers.length+1} / {questions.length}</span>
 <h2>{q.prompt}</h2>{q.options.map((o,i)=><button key={i} className="secondary" disabled={pick!==null} onClick={()=>setPick(i)}>{o.t}{pick!==null&&(q.answer.includes(i)?' ✓':pick===i?' ×':'')}</button>)}
 {pick!==null&&<><p role="status">{q.answer.includes(pick)?'Bonne réponse !':'À revoir.'} {q.explain}</p><button className="primary" onClick={()=>{setAnswers([...answers,pick]);setPick(null)}}>{answers.length+1===questions.length?'Voir le bilan':'Tour suivant'}</button></>}</>:
 <><h2>{score(0)===score(1)?'Égalité !':names[Number(score(1)>score(0))]+' remporte le défi !'}</h2>
 {questions.map((item,i)=>item.answer.includes(answers[i])?null:<details key={i}><summary>{item.prompt}</summary>{item.options[item.answer[0]].t} · {item.explain}</details>)}
 <button className="primary" onClick={start}>Rejouer</button></>}
 <button className="secondary" onClick={()=>setQuestions([])}>Retour aux réglages</button></section>}</div>
}
