// Exercices rédigés, reliés aux chapitres. Aucun multiplicateur de variantes.
export const INTERACTIVE = {
 'math-01':[
  {id:'sets-match',type:'match',prompt:'Associe chaque nombre à son plus petit ensemble parmi ceux proposés.',left:['−7','0,125','1/3','√2'],right:['ℝ','ℤ','ℚ','𝔻'],solution:[1,3,2,0],explain:'−7 est un entier relatif non naturel ; 0,125 est décimal ; 1/3 est rationnel non décimal ; √2 est irrationnel et réel.'},
  {id:'interval-fill',type:'fill',prompt:'Complète : x ∈ [−2 ; 5[ signifie −2 … x < 5.',answers:['≤','<=','inferieur ou egal a'],explain:'Le crochet fermé en −2 inclut cette borne : −2 ≤ x. Le crochet ouvert en 5 impose x < 5.'},
  {id:'interval-intersection',prompt:'Combien d’entiers appartiennent à [1 ; 6] ∩ ]3 ; 8] ?',numeric:3,explain:'L’intersection est ]3 ; 6]. Ses entiers sont 4, 5 et 6.'}
 ],
 'math-02':[
  {id:'abs-negative',prompt:'Calcule |−8|.',numeric:8,explain:'La valeur absolue est la distance à zéro, toujours positive ou nulle. La distance entre −8 et 0 vaut 8.'},
  {id:'abs-distance',prompt:'Sur une droite graduée, A a pour abscisse −3 et B a pour abscisse 5. Quelle est la distance AB ?',numeric:8,explain:'AB = |5 − (−3)| = |8| = 8. Une distance ne peut pas être négative.'},
  {id:'abs-midpoint',prompt:'Le milieu des points d’abscisses −4 et 10 a quelle abscisse ?',numeric:3,explain:'L’abscisse du milieu est la moyenne des deux abscisses : (−4 + 10)/2 = 3.'},
  {id:'abs-order',type:'order',prompt:'Remets les étapes de la résolution de |x − 2| ≤ 3 dans l’ordre.',items:['Interpréter : la distance entre x et 2 est au plus 3.','Écrire : −3 ≤ x − 2 ≤ 3.','Ajouter 2 aux trois membres : −1 ≤ x ≤ 5.','Conclure : x ∈ [−1 ; 5].'],explain:'Une distance à un centre bornée par un rayon décrit un intervalle fermé centré en ce point.'}
 ],
 'math-03':[
  {id:'fraction-sum',prompt:'Calcule 1/2 + 1/3. Une fraction ou un décimal exact est accepté.',numeric:5/6,explain:'On prend le dénominateur commun 6 : 1/2 = 3/6 et 1/3 = 2/6. La somme vaut 5/6.'},
  {id:'fraction-product',prompt:'Calcule (3/4) × (2/5).',numeric:3/10,explain:'On multiplie les numérateurs et les dénominateurs : 6/20 = 3/10 = 0,3.'},
  {id:'power-inverse',prompt:'Donne la valeur exacte de 2⁻³.',numeric:1/8,explain:'Un exposant négatif indique un inverse : 2⁻³ = 1/2³ = 1/8 = 0,125.'},
  {id:'powers-match',type:'match',prompt:'Associe chaque expression à son écriture réduite.',left:['2³ × 2⁴','(2³)²','2⁵ / 2²','2⁰'],right:['2⁶','1','2⁷','2³'],solution:[2,0,3,1],explain:'Un produit de puissances de même base additionne les exposants ; une puissance de puissance les multiplie ; un quotient les soustrait. Toute base non nulle à la puissance zéro vaut 1.'}
 ],
 'math-06':[
  {id:'equation-order',type:'order',prompt:'Remets la résolution de 2(x + 3) = 14 dans l’ordre.',items:['Développer : 2x + 6 = 14.','Soustraire 6 aux deux membres : 2x = 8.','Diviser les deux membres par 2 : x = 4.','Vérifier : 2 × (4 + 3) = 14.'],explain:'Chaque transformation conserve les solutions. La dernière égalité vérifie la valeur trouvée dans l’équation initiale.'},
  {id:'equation-guided',type:'steps',prompt:'Un carnet et trois stylos coûtent 11 €. Le carnet coûte 5 €. Trouve le prix d’un stylo.',steps:[{label:'Après avoir retiré le prix du carnet, combien reste-t-il pour les trois stylos, en euros ?',numeric:6},{label:'Quel est le prix d’un seul stylo, en euros ?',numeric:2},{label:'Contrôle : quel total obtient-on avec le carnet et les trois stylos, en euros ?',numeric:11}],explain:'Si p est le prix d’un stylo, 5 + 3p = 11. Donc 3p = 6 et p = 2. Le contrôle donne 5 + 3 × 2 = 11 €.'}
 ],
 'math-14':[
  {id:'function-match',type:'match',prompt:'Avec f(x) = 2x + 1, associe chaque question à sa réponse.',left:['Image de 3','Antécédent de 3','Image de 0'],right:['1','7','0'],solution:[1,0,0],explain:'f(3) = 7 ; f(x) = 3 donne x = 1 ; f(0) = 1. Deux questions différentes peuvent conduire à la même réponse.'},
  {id:'function-graph',type:'graph',prompt:'Lis sur la courbe de f(x) = x² l’image de −2.',graph:{kind:'square',label:'Courbe de la fonction carré sur les abscisses de −3 à 3.'},numeric:4,explain:'À l’abscisse −2, la courbe a pour ordonnée 4. Par le calcul : (−2)² = 4.'}
 ],
 'math-15':[
  {id:'affine-image',prompt:'Avec f(x) = −3x + 4, calcule f(2).',numeric:-2,explain:'f(2) = −3 × 2 + 4 = −6 + 4 = −2.'},
  {id:'affine-slope',prompt:'Une droite passe par A(1 ; 3) et B(4 ; 9). Quel est son coefficient directeur ?',numeric:2,explain:'Le coefficient directeur vaut (9 − 3)/(4 − 1) = 6/3 = 2.'},
  {id:'affine-intercept',prompt:'Avec f(x) = 2x − 1, quelle est l’ordonnée à l’origine ?',numeric:-1,explain:'L’ordonnée à l’origine est f(0), soit −1. C’est le terme constant b dans ax + b.'},
  {id:'affine-graph',type:'graph',prompt:'Sur la droite de f(x) = 2x − 1, quel est l’antécédent de 3 ?',graph:{kind:'affine',label:'Droite représentant f(x) égal à 2x moins 1.'},numeric:2,explain:'L’horizontale d’ordonnée 3 coupe la droite à l’abscisse 2. En calculant : 2x − 1 = 3 donne x = 2.'}
 ],
 'pc-01':[
  {id:'mixtures-match',type:'match',prompt:'Classe les échantillons selon leur description à l’échelle d’observation indiquée.',left:['Eau distillée, sans impuretés','Eau salée limpide','Huile et eau après repos'],right:['Mélange hétérogène','Corps pur','Mélange homogène'],solution:[1,2,0],explain:'Un corps pur comporte une seule espèce chimique. L’eau salée est un mélange dont on ne distingue pas les constituants à l’œil nu. L’huile et l’eau au repos forment deux phases visibles.'},
  {id:'filtration-order',type:'order',prompt:'On veut séparer du sable insoluble mélangé à de l’eau. Remets les étapes de la filtration dans l’ordre.',items:['Installer un entonnoir muni de papier filtre au-dessus d’un récipient.','Verser progressivement le mélange dans le filtre sans le faire déborder.','Recueillir le liquide qui traverse le filtre : le filtrat.','Constater que le sable reste dans le filtre : le résidu.'],explain:'La filtration retient des particules solides insolubles. Elle ne retire pas le sel dissous dans l’eau.'},
  {id:'solution-fill',type:'fill',prompt:'Dans une solution obtenue en dissolvant du sucre dans l’eau, le sucre est le …',answers:['soluté','solute'],explain:'Le sucre est le soluté ; l’eau, présente comme liquide qui dissout, est le solvant.'}
 ],
 'pc-02':[
  {id:'density-value',prompt:'Un objet a une masse de 240 g et un volume de 80 cm³. Donne sa masse volumique en g/cm³, sans l’unité.',numeric:3,explain:'ρ = m/V = 240/80 = 3 g/cm³. Les unités de la réponse suivent celles des données utilisées.'},
  {id:'mass-concentration',prompt:'On dissout 5 g de soluté pour obtenir 0,25 L de solution. Donne la concentration en masse en g/L, sans l’unité.',numeric:20,explain:'cₘ = m/V = 5/0,25 = 20 g/L. Le volume est celui de la solution finale.'},
  {id:'concentration-guided',type:'steps',prompt:'On prépare 250 mL d’une solution à 12 g/L. Quelle masse de soluté faut-il ?',steps:[{label:'Convertis le volume en litres.',numeric:.25},{label:'Calcule la masse nécessaire en grammes.',numeric:3}],explain:'250 mL = 0,250 L. Avec m = cₘ × V, la masse vaut 12 × 0,250 = 3 g.'}
 ],
 'fr-02':[
  {id:'narration-match',type:'match',prompt:'Associe chaque notion à sa définition.',left:['Narrateur','Auteur','Focalisation interne'],right:['La personne réelle qui écrit le texte.','Un point de vue limité à ce que perçoit un personnage.','La voix qui raconte l’histoire.'],solution:[2,0,1],explain:'L’auteur est une personne réelle ; le narrateur est une instance du récit. La focalisation interne limite les informations à celles accessibles à un personnage.'},
  {id:'narration-fill',type:'fill',prompt:'Le narrateur qui connaît les pensées de plusieurs personnages et des informations qu’aucun d’eux ne possède relève d’une focalisation …',answers:['zéro','zero','omnisciente'],explain:'On parle de focalisation zéro, souvent associée à un narrateur omniscient. Le narrateur dispose de davantage d’informations que les personnages.'}
 ],
 'fr-06':[
  {id:'figures-match',type:'match',prompt:'Associe chaque phrase à sa figure dominante.',left:['Il est rapide comme l’éclair.','Cette nouvelle est un coup de tonnerre.','Je te l’ai dit mille fois.'],right:['Hyperbole','Comparaison','Métaphore'],solution:[1,2,0],explain:'« Comme » explicite la comparaison ; le coup de tonnerre assimile directement la nouvelle à un phénomène ; « mille fois » amplifie volontairement.'},
  {id:'anaphora-fill',type:'fill',prompt:'La répétition d’un même mot au début de plusieurs propositions successives s’appelle une …',answers:['anaphore'],explain:'L’anaphore crée un effet d’insistance et de rythme. Il faut la distinguer d’une répétition située à un autre endroit de la phrase.'}
 ],
 'snt-01':[
  {id:'web-match',type:'match',prompt:'Associe chaque terme à sa fonction.',left:['Navigateur','Serveur Web','DNS'],right:['Associer un nom de domaine à des informations telles qu’une adresse IP.','Afficher et permettre de parcourir des pages Web.','Répondre à des requêtes pour fournir des ressources Web.'],solution:[1,2,0],explain:'Le navigateur est le client ; le serveur fournit les ressources ; le DNS participe à la résolution des noms. Un navigateur et un moteur de recherche sont des objets différents.'},
  {id:'web-order',type:'order',prompt:'Pour une page distante dont l’adresse n’est pas encore résolue et qui n’est pas en cache, retrouve cet enchaînement simplifié.',items:['Le navigateur obtient une adresse du serveur à partir du nom de domaine.','Une connexion au serveur est établie et une requête HTTP est envoyée.','Le serveur renvoie une réponse contenant la ressource ou un statut d’erreur.','Le navigateur interprète les ressources reçues pour afficher la page.'],explain:'Le schéma est volontairement simplifié : cache, connexions réutilisées, HTTPS et requêtes supplémentaires peuvent modifier ou enrichir le déroulement réel.'}
 ]
};
