const DAY=86400000;
export function lessonEvidence(state,id){
 const p=state.progress?.[id]||{};
 const seen=new Set();
 const records=(state.learning?.answers||[]).filter(x=>x.lessonId===id).slice().reverse().filter((x,i)=>{const key=x.qid||'observation-'+i;if(seen.has(key))return false;seen.add(key);return true;}).slice(0,20);
 const sessions=(state.quizSessions||[]).filter(x=>x.lessonId===id).slice(0,3);
 let tested=records.length,correct=records.filter(x=>x.ok).length;
 for(const s of sessions){tested+=s.total||0;correct+=s.good||0;}
 if(!tested&&p.quizAttempts){tested=p.quizAttempts;correct=p.quizCorrect||0;}
 return {tested,correct,score:tested?Math.round(correct/tested*100):null,read:!!p.read,last:Math.max(p.seenAt||0,...records.map(x=>x.at||0),...sessions.map(x=>x.at||0))};
}
export function rankLessons(state,lessons,now=Date.now()){
 return lessons.map(l=>{const e=lessonEvidence(state,l.id),reasons=[];let priority=0;
  const mistakes=(state.errors||[]).filter(x=>!x.reviewedAt&&x.lessonId===l.id).length;
  if(mistakes){priority+=Math.min(45,mistakes*9);reasons.push(`${mistakes} erreur${mistakes>1?'s':''} à retravailler`)}
  if(e.score!==null&&e.score<70){priority+=(70-e.score)*.5;reasons.push(`${e.score} % sur ${e.tested} réponse${e.tested>1?'s':''} observée${e.tested>1?'s':''}`)}
  if(e.last&&now-e.last>=7*DAY){priority+=Math.min(20,Math.floor((now-e.last)/DAY));reasons.push('Pas revu depuis au moins une semaine')}
  if(!e.read){priority+=8;reasons.push('Cours pas encore marqué comme lu')}
  if(!e.tested){priority+=4;reasons.push('Compréhension encore non évaluée')}
  const upcoming=(state.events||[]).some(x=>!x.done&&x.lessonId===l.id&&Date.parse(x.date)>=now-DAY&&Date.parse(x.date)<=now+7*DAY);
  if(upcoming){priority+=35;reasons.unshift('Échéance liée à ce chapitre dans les 7 jours')}
  return {lesson:l,evidence:e,priority,reasons};
 }).sort((a,b)=>b.priority-a.priority||a.lesson.id.localeCompare(b.lesson.id));
}
export function buildDailyPlan(state,lessons,cards,budget=20,now=Date.now()){
 const tasks=[],minutes=Math.max(5,Math.min(90,Number(budget)||20));let left=minutes;
 const due=cards.filter(c=>state.srs?.[c.id]&&state.srs[c.id].due<=now);
 if(due.length&&left>=5){const selected=due.slice(0,8);tasks.push({id:'cards',title:`Revoir ${selected.length} flashcards arrivées à échéance`,minutes:5,path:'/flashcards',reason:'Échéances enregistrées par la répétition espacée'});left-=5;}
 const ranked=rankLessons(state,lessons,now);
 for(const {lesson,evidence,reasons} of ranked){if(left<5||tasks.length>=4)break;const duration=Math.min(left,evidence.read?5:10);tasks.push({id:lesson.id,title:(evidence.read?'Vérifier : ':'Comprendre : ')+lesson.title,minutes:duration,path:evidence.read?`/qcm/${lesson.id}`:`/lecon/${lesson.id}`,reason:reasons.slice(0,2).join(' · ')});left-=duration;}
 return {minutes,tasks,due:due.length};
}
