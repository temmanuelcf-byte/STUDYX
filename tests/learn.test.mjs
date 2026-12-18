import test from 'node:test'
import assert from 'node:assert/strict'
import {getFlashcards} from '../src/legacy/data/index.js'
import {day,schedule,recall,plan,extract,questions} from '../src/learn/engine.mjs'
test('FSRS accepte une sauvegarde JSON et diminue le rappel avec le temps',()=>{
 const t=Date.now(),a=schedule(null,4,t),b=JSON.parse(JSON.stringify(a))
 assert.ok(a.due>t);assert.ok(recall(b,t+30*day)<recall(b,t))
 assert.equal(schedule(b,1,t+day).fsrs.reps,2)
})
test('Notions et phrases gardent la source',()=>{
 const a=extract('Ion : espèce chargée.\nLe chat mange des sardines.\nIon : espèce chargée.')
 assert.equal(a.length,2);assert.equal(a[0].front,'Ion');assert.ok(a[1].front.includes('_____'));assert.ok(a[1].source.includes(a[1].back))
})
test('Pas de conflit de cours, judo ou fin de journée',()=>{
 const list=plan(960,1200,[[960,980],[1020,1170]],60,[{},{},{},{}])
 assert.deepEqual(list.map(i=>i.t),[980,1000,1170]);assert.deepEqual(plan(1300,1200,[],30,[{}]),[])
})
test('Défi reproductible, options uniques et bonnes réponses',()=>{
 const a=getFlashcards(),f=()=>questions(a,30,{},'Daily',20261218)
 assert.deepEqual(f(),f())
 for(const q of f()){assert.ok(q.choices.includes(q.answer));assert.equal(q.choices.length,new Set(q.choices).size)}
 assert.equal(questions(a,1,{[a[7].id]:{due:1}},'Cartes')[0].c.id,a[7].id)
})
