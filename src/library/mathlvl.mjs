export const MATHLVL={url:'https://mathlvl.fr/seconde',pdf:'https://mathlvl.fr/seconde/fiches-de-revision.pdf?v=97a3f26aa3',rights:'https://mathlvl.fr/mentions-legales',checked:'2026-12-03'};
// Links observed in the publisher's Seconde catalogue; no lesson text is copied.
export const MATHLVL_CHAPTERS=[
 ['nombres-et-calculs','Calcul numérique',['math-01','math-02','math-03','math-04']],
 ['calcul-litteral-et-equations','Manipuler les expressions et résoudre',['math-05','math-06','math-07']],
 ['equations-inequations-second-degre','Résolution au second degré',[]],
 ['fonctions-generalites','Comprendre les fonctions',['math-14']],
 ['fonctions-affines','Étudier une fonction affine',['math-15']],
 ['fonction-carre-et-inverse','Étudier carré et inverse',['math-16']],
 ['fonction-racine-carree','Étudier la racine carrée',['math-04','math-16']],
 ['statistiques-descriptives','Décrire des données',['math-17']],
 ['probabilites-introduction','Calculer des probabilités',['math-17']],
 ['echantillonnage-fluctuation','Simuler et échantillonner',['math-17']],
 ['vecteurs-du-plan','Travailler avec des vecteurs',['math-09','math-10']],
 ['geometrie-reperee','Utiliser les coordonnées',['math-08']],
 ['droites-du-plan','Décrire les droites',['math-11']],
 ['geometrie-dans-lespace','Explorer les solides',[],false],
 ['trigonometrie-triangle-rectangle','Calculer avec la trigonométrie',['math-13']],
 ['algorithmique-python','Programmer en Python',['math-18']],
 ['information-chiffree','Comprendre proportions et évolutions',['math-18']],
 ['tableaux-croises','Croiser deux variables',['math-17']],
 ['probabilites-conditionnelles','Tenir compte d’une condition',['math-17']],
].map(row=>{const slug=String(row[0]),title=String(row[1]),lessonIds=Array.isArray(row[2])?row[2]:[],available=row[3]!==false;return {id:slug,title,url:`https://mathlvl.fr/seconde/${slug}`,lessonIds,lessonId:lessonIds[0]||'',available,source:'mathlvl'};});
export function mathlvlForLesson(id){return MATHLVL_CHAPTERS.filter(c=>c.lessonIds.includes(id));}
