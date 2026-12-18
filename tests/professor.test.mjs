import test from 'node:test'
import assert from 'node:assert/strict'
import {LESSONS} from '../src/legacy/data/index.js'
import {content,question,check,diff,V} from '../src/professor/lesson.mjs'
const pts=[2,3,6,5]
test('Chaque cours contient des étapes et une question vérifiable',()=>{
 for(const l of LESSONS){
  const c=content(l,pts)
  assert.equal(c.names.length,4)
  assert.ok(c.title&&c.body.every(x=>typeof x==='string'&&x.length>0),l.title)
  for(let n=0;n<8;n++){
   const q=question(l,n,pts,n%2===0)
   assert.ok(q.prompt&&q.answer&&check(q,q.answer)[0],l.title)
   if(q.choices?.length)assert.ok(q.choices.includes(q.answer))
  }
 }
})
test('Le sens du vecteur et les signes comptent',()=>{
 assert.deepEqual(diff(pts),[4,2])
 const q=question({id:V},0,pts)
 assert.ok(check(q,'4 ; 3')[0])
 assert.match(check(q,'(-4 ; -3)')[1],/inverse/i)
 assert.equal(check(q,'(4;2)')[0],false)
 assert.ok(check(question({id:V},1,pts),'(−4 ; 2)')[0])
})
