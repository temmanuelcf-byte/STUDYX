export const WIDGETS=['resume','agenda','activity','subjects','recent'];
export const WIDGET_LABELS={resume:'Prochain cours',agenda:'Agenda',activity:'Activité',subjects:'Matières',recent:'Récents'};
export function widgetOrder(value){return [...new Set([...(Array.isArray(value)?value.filter(x=>WIDGETS.includes(x)):[]),...WIDGETS])];}
export function moveWidget(order,id,offset){const clean=widgetOrder(order),index=clean.indexOf(id),next=index+offset;if(index<0||next<0||next>=clean.length)return clean;[clean[index],clean[next]]=[clean[next],clean[index]];return clean;}
export function widgetWidth(widths,id){const value=widths&&typeof widths==='object'?widths[id]:null;return value==='wide'||value==='normal'?value:['activity','subjects','recent'].includes(id)?'wide':'normal';}
