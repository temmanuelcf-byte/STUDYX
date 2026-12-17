import exactExercises from './arena-lot/lot-01.json' with {type:'json'};
import {grade} from './arena-lot/grade.mjs';
import {INTERACTIVE} from './interactive-data.mjs';
// Exercices originaux à réponses courtes : correction déterministe, aucune note de rédaction automatique.
export const PRACTICE = {
 'math-01':[
  {id:'sets-1',prompt:'Quel est le plus petit ensemble parmi ℕ, ℤ, 𝔻, ℚ et ℝ contenant −3/4 ?',answers:['D','𝔻','décimaux','decimal'],explain:'−3/4 = −0,75 : c’est un décimal non entier. Le plus petit ensemble proposé est donc 𝔻.'},
  {id:'sets-2',prompt:'Combien de nombres entiers appartiennent à l’intervalle ]−2 ; 3] ?',numeric:5,explain:'La borne −2 est exclue et 3 est inclus. Les entiers sont −1, 0, 1, 2 et 3 : cinq nombres.'},
  {id:'sets-3',prompt:'L’intersection de [−1 ; 4] et de ]2 ; 6] vaut-elle ]2 ; 4] ? Réponds oui ou non.',answers:['oui'],explain:'Il faut appartenir aux deux intervalles. Les nombres sont strictement supérieurs à 2 et inférieurs ou égaux à 4.'}
 ],
 'math-06':[
  {id:'eq-1',prompt:'Résous 3x + 5 = 20. Donne uniquement la valeur de x.',numeric:5,explain:'On soustrait 5 aux deux membres : 3x = 15. Puis on divise par 3 : x = 5. Vérification : 3 × 5 + 5 = 20.'},
  {id:'eq-2',prompt:'Résous 4 − 2x = 10. Donne uniquement la valeur de x.',numeric:-3,explain:'On soustrait 4 : −2x = 6. On divise par −2 : x = −3. Vérification : 4 − 2 × (−3) = 10.'},
  {id:'eq-3',prompt:'Le produit (x − 2)(x + 3) est nul. Quelle est sa solution négative ?',numeric:-3,explain:'Un produit est nul si et seulement si au moins un facteur est nul. x − 2 = 0 donne 2 ; x + 3 = 0 donne −3.'},
  {id:'eq-4',prompt:'Une place coûte 8 € et les frais fixes sont de 4 €. On paie 44 € au total. Combien de places a-t-on achetées ?',numeric:5,explain:'Avec n places, le total vaut 8n + 4. Résoudre 8n + 4 = 44 donne 8n = 40 puis n = 5. Le résultat est bien un entier positif.'}
 ],
 'math-14':[
  {id:'fun-1',prompt:'On définit f(x) = 2x − 3. Quelle est l’image de 4 ?',numeric:5,explain:'L’image de 4 est f(4) = 2 × 4 − 3 = 5.'},
  {id:'fun-2',prompt:'Avec f(x) = 2x − 3, quel est l’antécédent de 7 ?',numeric:5,explain:'On cherche x tel que f(x) = 7. 2x − 3 = 7 équivaut à 2x = 10, donc x = 5.'},
  {id:'fun-3',prompt:'Avec g(x) = x², combien d’antécédents réels possède le nombre 9 ?',numeric:2,explain:'x² = 9 possède deux solutions : −3 et 3. Un même nombre peut donc avoir plusieurs antécédents.'},
  {id:'fun-4',prompt:'Avec g(x) = x², combien d’antécédents réels possède −1 ?',numeric:0,explain:'Le carré d’un réel est positif ou nul. Aucun réel n’a pour carré −1.'}
 ]
};
for(const [lessonId,questions] of Object.entries(INTERACTIVE))PRACTICE[lessonId]=[...(PRACTICE[lessonId]||[]),...questions];
for (const exercise of exactExercises) {
 const questions=PRACTICE[exercise.lessonId]||=[];
 questions.push({...exercise,type:'short',answers:[exercise.answer],explain:exercise.solution.join(' ')});
}
export function normalizeAnswer(text){return String(text).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ')}
export function numericValue(text){
 const raw=String(text).trim().replace(/−/g,'-').replace(/,/g,'.').replace(/\s+/g,'');
 if(raw.length>80)return null;
 const parts=raw.split('/');if(parts.length>2||parts.some(x=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(x)))return null;
 const value=parts.length===2?Number(parts[0])/Number(parts[1]):Number(parts[0]);return Number.isFinite(value)?value:null;
}
export function correctAnswer(question,answer){
 if(question.grading)return grade(question.grading,String(answer))==='correct';
 if(question.type==='match')return Array.isArray(answer)&&answer.length===question.solution.length&&answer.every((v,i)=>(typeof v==='number'&&Number.isInteger(v)||typeof v==='string'&&/^\d+$/.test(v))&&Number(v)===question.solution[i]);
 if(question.type==='order')return Array.isArray(answer)&&answer.length===question.items.length&&answer.every((v,i)=>v===i);
 if(question.type==='steps')return Array.isArray(answer)&&answer.length===question.steps.length&&answer.every((v,i)=>correctAnswer(question.steps[i],v));
 if(question.numeric!==undefined){const value=numericValue(answer);return value!==null&&Math.abs(value-question.numeric)<=1e-9*Math.max(1,Math.abs(question.numeric));}
 return (question.answers||[]).some(a=>normalizeAnswer(a)===normalizeAnswer(answer));
}
export function answerComplete(q,answer){
 if(q.grading)return typeof answer==='string'&&grade(q.grading,answer)!=='invalid';
 if(q.type==='match'||q.type==='steps')return Array.isArray(answer)&&answer.length===(q.left||q.steps).length&&answer.every(x=>x!=null&&String(x).trim()!=='');
 if(q.type==='order')return Array.isArray(answer)&&answer.length===q.items.length;
 return typeof answer==='string'&&answer.trim()!=='';
}
