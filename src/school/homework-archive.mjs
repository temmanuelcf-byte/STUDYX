import{validDate,tahitiDate}from'../pronote/model.mjs';
// Archiving is date-based: nothing is deleted, so repeated imports cannot restore an old task to the active list.
export function homeworkArchived(event,today=tahitiDate()){return event?.type==='devoir'&&validDate(event.date)&&validDate(today)&&event.date<today}
export function homeworkScope(events,{scope='active',today=tahitiDate()}={}){return(events||[]).filter(e=>e.type==='devoir'&&(scope==='all'||(scope==='archived'?homeworkArchived(e,today):!homeworkArchived(e,today))))}
