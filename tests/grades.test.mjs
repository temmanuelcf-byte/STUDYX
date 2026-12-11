import{test}from'node:test';import assert from'node:assert/strict';import{noteTerm,termFromName,notesForTerm,gradeAverage}from'../src/school/grades.mjs';
test('Trimestres officiels reconnus, semestres et année non convertis arbitrairement',()=>{for(const[label,term]of[['Trimestre 1','T1'],['2ème trimestre','T2'],['3e TRIMESTRE','T3'],['T2','T2'],['premier trimestre','T1']])assert.equal(termFromName(label),term);for(const label of['Année','Semestre 1','Q2',''])assert.equal(termFromName(label),null)});
test('Notes sans période conservées et attribution manuelle prioritaire',()=>{const s={notes:[{id:1,trimester:'T1'},{id:2,periodId:'p2',sourceNamespace:'school'},{id:3,date:'2026-12-01'}],pronote:{sources:{school:{periods:[{id:'p2',name:'Trimestre 2'}]}}}};assert.equal(noteTerm(s.notes[1],s),'T2');assert.equal(notesForTerm(s,'T1').length,1);assert.equal(notesForTerm(s,'unassigned')[0].id,3);assert.equal(notesForTerm(s,'all').length,3);assert.equal(noteTerm({...s.notes[1],trimester:'T3'},s),'T3')});
test('Moyenne de chaque trimestre pondérée par coefficient et barème, sans NaN',()=>{const s={notes:[{trimester:'T1',value:10,bareme:20,coef:1},{trimester:'T1',value:9,bareme:10,coef:3},{trimester:'T2',value:20,bareme:20,coef:1}]};assert.equal(gradeAverage(notesForTerm(s,'T1')),16);assert.equal(gradeAverage(notesForTerm(s,'T2')),20);assert.equal(gradeAverage(notesForTerm(s,'T3')),null);assert.equal(gradeAverage([{value:10,bareme:0,coef:1}]),null)});

// List filters keep the original data untouched and compare normalized scores.
test('grade search, subject filters and normalized sorting', async()=>{
 const{filterGradeRows}=await import('../src/school/grades.mjs');
 const rows=[{id:'a',title:'Équations',subject:'math',value:8,bareme:10,date:'2026-10-01'},{id:'b',title:'Calcul',subject:'math',value:12,bareme:20,date:'2026-11-01'},{id:'c',title:'Équations françaises',subject:'fr',value:19,bareme:20}];
 assert.deepEqual(filterGradeRows(rows,{query:'equations mathematiques'},id=>id==='math'?'Mathématiques':'Français').map(n=>n.id),['a']);
 assert.deepEqual(filterGradeRows(rows,{subject:'math',sort:'highest'}).map(n=>n.id),['a','b']);
 assert.deepEqual(rows.map(n=>n.id),['a','b','c']);
});
test('manual notes validate numeric data and calendar dates', async()=>{
 const{validateGradeInput}=await import('../src/school/grades.mjs');
 const valid={value:'12,5',bareme:'20',coef:'1,5',date:'2026-12-07'};
 assert.equal(validateGradeInput(valid).value,12.5);
 for(const input of [{value:''},{bareme:'0'},{coef:'0'},{value:'NaN'},{date:'2026-02-30'}])assert.throws(()=>validateGradeInput({...valid,...input}));
});
