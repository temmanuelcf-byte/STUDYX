import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citedPassage, selectEngine, sourcePath, validResult } from '../src/ai-suite/contracts.ts';
import { assertSuiteFile } from '../src/ai-suite/import-limits.ts';
import { chunkText } from '../src/legacy/ai/chunk-text.mjs';

test('AI Hub ne sélectionne aucun fournisseur génératif pour une tâche déterministe',()=>{
  assert.equal(selectEngine('calculate','webllm',true),'deterministic');
  assert.equal(selectEngine('cards','automatic',false),'deterministic');
  assert.equal(selectEngine('ask','automatic',false),'deterministic');
  assert.throws(()=>selectEngine('ask','webllm',false),/Charge un modèle/);
  assert.equal(selectEngine('ask','deterministic',true),'deterministic');
  assert.equal(selectEngine('ask','automatic',true),'webllm');
});

test('Les citations exigent un extrait identique et ouvrent une page réellement fournie',()=>{
  const doc={id:'doc-01',name:'Cours.pdf',kind:'pdf',chunks:[]};
  const chunk={i:0,text:'Un vecteur a une direction.',page:3,heading:'Définition'};
  assert.equal(sourcePath(citedPassage(doc,chunk,'Un vecteur')),'/bibliotheque/source-doc-01?page=3');
  assert.throws(()=>citedPassage(doc,chunk,'Phrase inventée'),/ne figure pas/);
  assert.equal(sourcePath(citedPassage(doc,{...chunk,page:null})),'/ia-suite?source=doc-01');
});

test('Une phrase courte reste citée sur sa page et ne contamine pas une autre page',()=>{
  const first='Première page : le chapitre décrit les sources.';
  const second='Courte introduction.';
  const tail='La notion de vecteur permet de comparer deux déplacements du plan. '.repeat(5);
  const output=chunkText([{page:1,text:first},{page:2,text:second+'\n\n'+tail}],{size:100,overlap:28});
  assert.ok(output.some(chunk=>chunk.page===1&&chunk.text===first));
  assert.ok(output.some(chunk=>chunk.page===2&&chunk.text.includes(second)));
  assert.ok(output.every(chunk=>chunk.page!==2||!chunk.text.includes('le chapitre')));
});

test('Les imports de la suite vérifient la taille, le format et le conteneur bureautique',async()=>{
  await assert.doesNotReject(assertSuiteFile(new File(['mes notes'],'cours.txt')));
  await assert.rejects(assertSuiteFile(new File(['texte'],'renomme.docx')),/conteneur DOCX/);
  await assert.rejects(assertSuiteFile(new File(['texte'],'cours.png')),/Formats acceptés/);
  await assert.rejects(assertSuiteFile(new File([],'cours.pdf')),/non vide/);
});

test('Les sauvegardes contenant des sorties ou des passages malformés sont refusées',()=>{
  const result={version:1,id:'r',title:'Cours',createdAt:1,task:'search',engine:'deterministic',passages:[]};
  assert.ok(validResult(result));
  assert.equal(validResult({...result,content:{html:'<script>'}}),false);
  assert.equal(validResult({...result,items:[{question:'q',answer:'a',source:{page:-1}}]}),false);
});

test('Une référence PPTX est une diapositive, jamais une page à ouvrir dans le lecteur PDF',()=>{
  const doc={id:'cours-pptx',name:'Vecteurs.pptx',kind:'pptx',chunks:[]};
  const citation=citedPassage(doc,{i:0,text:'Propriété des vecteurs.',page:2});
  assert.equal(citation.location,'slide');
  assert.equal(citation.page,2);
  assert.equal(sourcePath(citation),'/ia-suite?source=cours-pptx');
});
