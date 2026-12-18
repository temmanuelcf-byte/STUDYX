export function mix(list){
 const a=[...list]
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
export function prepare(pool, history, size, mode, now=Date.now()){
 const priority=c=>!history[c.id]?1:history[c.id].due<=now?0:2
 const order=mix(pool).sort((a,b)=>priority(a)-priority(b))
 const round=[]
 for(const card of order){
  const options=mode==='QCM'?mix([card.back,...[...new Set(mix(pool).filter(c=>c.sub===card.sub&&c.front!==card.front&&c.back!==card.back).map(c=>c.back))].slice(0,3)]):[]
  if(mode==='QCM'&&options.length===1)continue
  round.push({card,options})
  if(round.length===size)break
 }
 return round
}
