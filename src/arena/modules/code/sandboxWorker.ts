/** An opaque-origin iframe owns the Python worker. User code cannot open STUDYX's IndexedDB. */
import workerUrl from './pyodide.worker.ts?worker&url';
export class SandboxWorker {
 private frame:HTMLIFrameElement;
 private channel=crypto.randomUUID();
 private queue:any[]=[];
 private started=false;
 private disposed=false;
 onmessage:((event:{data:any})=>void)|null=null;
 onerror:((event:{message:string})=>void)|null=null;
 constructor(){
  this.frame=document.createElement('iframe');this.frame.sandbox.add('allow-scripts');this.frame.hidden=true;this.frame.title='Exécution Python isolée';
  const channel=JSON.stringify(this.channel);
  this.frame.srcdoc=`<!doctype html><script>const channel=${channel};let worker;addEventListener('message',event=>{if(event.source!==parent||event.data?.channel!==channel)return;const data=event.data;if(data.boot){try{const url=URL.createObjectURL(new Blob([data.source],{type:'text/javascript'}));worker=new Worker(url);worker.onmessage=e=>{URL.revokeObjectURL(url);parent.postMessage({channel,payload:e.data},'*');};worker.onerror=e=>parent.postMessage({channel,error:e.message||'Python ne peut pas démarrer.'},'*');parent.postMessage({channel,started:true},'*');}catch(error){parent.postMessage({channel,error:String(error)},'*');}}else if(data.terminate){worker?.terminate();}else worker?.postMessage(data.payload);});parent.postMessage({channel,ready:true},'*');</script>`;
  window.addEventListener('message',this.receive);document.body.append(this.frame);
 }
 private receive=(event:MessageEvent)=>{
  if(this.disposed||event.source!==this.frame.contentWindow||event.data?.channel!==this.channel)return;
  const data=event.data;
  if(data.ready){fetch(workerUrl).then(r=>{if(!r.ok)throw new Error('Le moteur Python local est indisponible.');return r.text()}).then(source=>{source=source.replace(/^import\s+["'][^"']*vite\/dist\/client\/env\.mjs["'];?/m,'').replace(/\bexport\s*\{\s*\}\s*;?/g,'');if(!this.disposed)this.frame.contentWindow?.postMessage({channel:this.channel,boot:true,source},'*')}).catch(error=>this.onerror?.({message:String(error)}));}
  else if(data.started){this.started=true;for(const payload of this.queue)this.send(payload);this.queue=[];}
  else if(data.error)this.onerror?.({message:data.error});
  else if(data.payload)this.onmessage?.({data:data.payload});
 };
 private send(payload:any){this.frame.contentWindow?.postMessage({channel:this.channel,payload},'*');}
 postMessage(payload:any){if(this.started)this.send(payload);else this.queue.push(payload);}
 terminate(){this.disposed=true;this.frame.contentWindow?.postMessage({channel:this.channel,terminate:true},'*');window.removeEventListener('message',this.receive);this.queue=[];this.frame.remove();}
}
