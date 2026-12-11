import React from 'react';
import {Link} from 'react-router-dom';
import {ExternalLink,BookOpen,FileDown} from 'lucide-react';
import {MATHLVL,MATHLVL_CHAPTERS,mathlvlForLesson} from './mathlvl.mjs';
export function MathLvlCourseLinks({lessonId}:{lessonId:string}){
 const chapters=mathlvlForLesson(lessonId);
 return <section className="mathlvl-course-resources" aria-label="Ressources MathLVL pour ce cours"><div><BookOpen size={20}/><strong>Pour travailler avec MathLVL</strong></div><p>Retrouve les cours, fiches et exercices gratuits du site que tu as choisi.</p><div className="toolbar">{chapters.map(c=><a key={c.id} className="secondary" href={c.url} target="_blank" rel="noopener noreferrer">{c.title}<ExternalLink size={14}/></a>)}<a className="secondary" href={MATHLVL.url} target="_blank" rel="noopener noreferrer">Tous les chapitres de seconde<ExternalLink size={14}/></a><Link className="secondary" to="/bibliotheque/mathlvl-seconde">Ma collection MathLVL</Link></div></section>
}
export function MathLvlContents({book,onChange,compact=false}:{book:any;onChange:()=>void;compact?:boolean}){
 const resources=book.resources||MATHLVL_CHAPTERS,last=resources.find(c=>c.id===book.lastChapter);
 function opened(c:any){book.lastChapter=c.id;book.lessonId=c.lessonId;book.lastOpened=Date.now();onChange()}
 return <section className={compact?'mathlvl-compact':'mathlvl-contents'} aria-label={compact?'Navigation MathLVL':'Chapitres MathLVL'}>
 {!compact&&<><h3>Mes ressources de maths · Seconde</h3><p>MathLVL, par Raphaël Lallemand. Les pages s’ouvrent sur le site d’origine ; ton suivi reste dans STUDYX.</p><a className="secondary" href={MATHLVL.pdf} target="_blank" rel="noopener noreferrer"><FileDown size={16}/>Ouvrir les fiches de seconde en PDF</a><p className="engine-disclosure">Pour les lire hors connexion ici : télécharge le PDF pour ton usage personnel, puis utilise « Importer un PDF » dans la bibliothèque.</p>{last&&<p>Dernier chapitre consulté : <strong>{last.title}</strong></p>}</>}
 <ol>{resources.map(c=><li key={c.id}><a href={c.url} target="_blank" rel="noopener noreferrer" onClick={()=>opened(c)}>{c.title}<ExternalLink size={14}/></a>{!c.available&&<small>Ressources annoncées à venir sur MathLVL</small>}{!compact&&c.available&&<div className="mathlvl-chapter-actions"><label><input type="checkbox" checked={(book.completedResources||[]).includes(c.id)} onChange={e=>{book.completedResources=e.target.checked?[...new Set([...(book.completedResources||[]),c.id])]:book.completedResources.filter(id=>id!==c.id);onChange()}}/>Étudié</label>{c.lessonId&&<Link to={`/lecon/${c.lessonId}`}>Cours STUDYX correspondant</Link>}</div>}</li>)}</ol>{!compact&&<p className="engine-disclosure">Progression renseignée par toi. STUDYX ne suit pas ton activité sur le site externe.</p>}
 </section>
}
