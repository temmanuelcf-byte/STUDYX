import React from 'react'
import {useSchoolState} from '../reference/useSchoolState'
import {store,blobStore} from '../legacy/core/store.js'
import {invalidateIndex} from '../legacy/ai/knowledge.js'
import {deleteDocument} from '../legacy/ai/documents.js'
import {libraryData} from './storage'

export default function Trash(){
 const s=useSchoolState(),lib=libraryData(),settings=s.settings as any
 const bin:any[]=settings.documentBin||[]
 const docs=s.ai.documents.filter(d=>!d.drive)
 const books=lib.books.filter(b=>b.kind==='pdf'&&!b.drive&&!b.sourceDocId)
 function removeBook(book){
  store.update(()=>{
    settings.documentBin=[{book,name:book.title,at:Date.now()},...bin]
    lib.books=lib.books.filter(b=>b.id!==book.id)
  })
 }
 async function change(item,restore:boolean){
  const {book,doc,studio}=item
  if(restore&&(studio&&s.studioDocs?.some(d=>d.id===studio.id)||book&&lib.books.some(b=>b.id===book.id)||doc&&s.ai.documents.some(d=>d.id===doc.id))){
    alert('Un exemplaire existe déjà dans ton espace.');return
  }
  if(!restore&&!confirm('Effacer définitivement « '+item.name+' » et son fichier ?'))return
  store.update(()=>{
    if(restore){
      if(studio){s.studioDocs||=[];s.studioDocs.unshift(studio)}
      if(book)lib.books.push(book)
      if(doc){s.ai.documents.unshift(doc);invalidateIndex()}
      if(item.cards){settings.noteCardDrafts||={};settings.noteCardDrafts[doc.id]=item.cards}
      if(item.draft&&!settings.scanDraft)settings.scanDraft=item.draft
    }
    settings.documentBin=bin.filter(x=>x!==item)
  })
  if(!restore){
    const key=doc?.blobKey||book?.blobKey||(book&&'library-pdf:'+book.id)
    if(!key||await store.flush()===false||store.state!==s)return
    if(!s.ai.documents.some(d=>d.blobKey===key)&&!lib.books.some(b=>(b.blobKey||'library-pdf:'+b.id)===key)&&!settings.documentBin.some(x=>x.doc?.blobKey===key||x.book?.blobKey===key))await blobStore.del(key)
  }
 }
 return <div className="sx-page"><h1>Corbeille</h1><p>Les documents restent sur cet appareil jusqu’à leur suppression définitive.</p>
 {!bin.length&&<section className="panel">La corbeille est vide.</section>}
 {bin.map((item,i)=><section className="panel sx-line" key={i}><div><b>{item.name}</b><p>{new Date(item.at).toLocaleDateString('fr-FR')}</p></div><button className="primary" onClick={()=>change(item,true)}>Restaurer</button><button className="secondary" onClick={()=>change(item,false)}>Effacer définitivement</button></section>)}
 <details className="panel"><summary>Gérer mes documents et PDF ({docs.length+books.length})</summary>
 {docs.concat(books).map(item=><div className="sx-line" key={item.id}><b>{item.name||item.title}</b><button className="secondary" onClick={()=>docs.includes(item)?deleteDocument(item.id):removeBook(item)}>Mettre à la corbeille</button></div>)}</details></div>
}
