import test from 'node:test';import assert from 'node:assert/strict';
import{coursePeriod,timetablePeriod,activeTimetable}from'../src/legacy/core/timetable.mjs';
const rows=[{id:'shared',title:'Français'},{id:'q1',title:'Chinois — Q1'},{id:'q2',title:'EMC — Q2'},{id:'explicit',title:'SES — Q2',period:'Q1'}];
test('Périodes : Q2 par défaut et cours communs préservés',()=>{const state={timetable:rows};assert.equal(timetablePeriod(state),'Q2');assert.deepEqual(activeTimetable(state).map(x=>x.id),['shared','q2']);assert.equal(rows.length,4)});
test('Périodes : Q1 sélectionné, champ explicite prioritaire et aucun doublon',()=>{const state={settings:{timetablePeriod:'Q1'},timetable:rows};assert.deepEqual(activeTimetable(state).map(x=>x.id),['shared','q1','explicit']);assert.equal(coursePeriod({period:'all',title:'SVT Q1'}),'all')});
test('Périodes : ancien format sans champ compatible',()=>{assert.equal(coursePeriod({title:'Mathématiques'}),'all');assert.equal(coursePeriod({title:'ses — q2'}),'Q2');assert.equal(timetablePeriod({settings:{timetablePeriod:'incorrect'}}),'Q2')});
