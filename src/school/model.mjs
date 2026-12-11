const DAY=86400000;
export function dateValue(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return NaN;const n=Date.parse(value+'T12:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n:NaN;}
export function makeRevisionPlan({event,lessons,start,weekdays=[1,2,3,4,5],minutes=15,budget=30}){
 const first=dateValue(start),end=dateValue(event?.date);if(!Number.isFinite(first)||!Number.isFinite(end)||end<=first)throw Error('Choisis un début situé avant le contrôle.');if(end-first>366*DAY)throw Error('Prépare une période de moins d’un an.');
 if(!Number.isInteger(minutes)||minutes<5||minutes>60||!Number.isInteger(budget)||budget<minutes||budget>120)throw Error('Choisis une durée de 5 à 60 minutes et un budget suffisant, jusqu’à 120 minutes par jour.');
 const selected=[...new Map((lessons||[]).filter(l=>l&&typeof l.id==='string').map(l=>[l.id,l])).values()];if(selected.length>50)throw Error('Choisis au maximum 50 chapitres pour cette proposition.');if(!selected.length)throw Error('Choisis au moins un chapitre.');
 const days=[];for(let n=first;n<end;n+=DAY){const d=new Date(n);if(weekdays.includes(d.getUTCDay()))days.push(d.toISOString().slice(0,10));}if(!days.length)throw Error('Aucun jour disponible avant le contrôle.');
 const phases=[['cours','Relire et comprendre'],['exercices','S’entraîner'],['rappel','Se tester sans le cours']];const pool=phases.flatMap(([phase,label])=>selected.map(l=>({id:`revision:${encodeURIComponent(event.id)}:${encodeURIComponent(l.id)}:${phase}`,sourceEventId:event.id,lessonId:l.id,subject:l.sub,type:'revision',phase,title:`${label} · ${l.title}`,minutes,done:false})));
 const daily=Math.floor(budget/minutes),capacity=days.length*daily,count=Math.min(capacity,pool.length);const tasks=pool.slice(0,count).map((task,i)=>{const slot=count===1?0:Math.round(i*(capacity-1)/(count-1));return {...task,date:days[Math.floor(slot/daily)]}});
 return {tasks,unplaced:pool.length-count,days:days.length};
}
export function mergePlannedEvents(existing,proposals){const ids=new Set(existing.map(e=>e.id));return [...existing,...proposals.filter(e=>{if(ids.has(e.id))return false;ids.add(e.id);return true})];}
export function practiceAnswer(q,answer){if(!Array.isArray(answer))return String(answer??'');if(q.type==='match')return q.left.map((s,i)=>`${s} → ${q.right[Number(answer[i])]??'—'}`).join('\n');if(q.type==='order')return answer.map(i=>q.items[i]??'—').join(' → ');return answer.map((v,i)=>`${q.steps?.[i]?.label||i+1} : ${v}`).join('\n');}
