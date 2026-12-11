/* Mathématiques — Seconde générale (programme de France, applicable en Polynésie française) */
import { buildLessons } from '../curriculum.js';

export const MATH_LESSONS = buildLessons('math', 'Nombres et calculs', [
  {
    title: 'Ensembles de nombres et intervalles', theme: 'Nombres et calculs', map: ['mm-001', 'mm-002'],
    body: `
~Les nombres utilisés en Seconde se rangent dans des ensembles emboîtés. Reconnaître l'ensemble auquel appartient un nombre permet de choisir la bonne écriture et la bonne précision.
n Ensemble ℕ :: Entiers naturels : 0, 1, 2, 3… (nombres servant à compter, sans signe ni virgule).
n Ensemble ℤ :: Entiers relatifs : tous les entiers positifs et négatifs, donc ℕ complété par les opposés.
n Ensemble 𝔻 :: Nombres décimaux : quotients d'un entier par une puissance de 10, écriture décimale finie (ex. 0,25 ; −3,7).
n Ensemble ℚ :: Nombres rationnels : quotients de deux entiers (ex. 1/3), y compris ceux dont l'écriture décimale est infinie.
n Ensemble ℝ :: Nombres réels : tous les nombres d'une droite graduée, y compris irrationnels comme √2 ou π.
n Intervalle :: Ensemble continu de réels entre deux bornes ; [a;b] est fermé, ]a;b[ est ouvert, une borne infinie est toujours ouverte.
f \\mathbb{N}\\subset\\mathbb{Z}\\subset\\mathbb{D}\\subset\\mathbb{Q}\\subset\\mathbb{R}
f x\\in[a;b]\\iff a\\le x\\le b
m Pour montrer qu'un nombre n'est pas rationnel, on raisonne par l'absurde en supposant qu'il s'écrit comme quotient de deux entiers.
x √2 n'est pas décimal : son écriture décimale est infinie et non périodique ; il appartient à ℝ mais pas à ℚ.
e Croire que tout nombre est décimal :: Faux : 1/3 = 0,333… n'a pas d'écriture décimale finie, il est seulement rationnel.
e Confondre ∈ et ⊂ :: ∈ relie un élément à un ensemble (3 ∈ ℕ), ⊂ relie deux ensembles (ℕ ⊂ ℤ).
k ensemble, appartenance, inclusion, intervalle, borne, rationnel, irrationnel
` },
  {
    title: 'Valeur absolue et distance', theme: 'Nombres et calculs', map: ['mm-003'],
    body: `
~La valeur absolue transforme un écart en distance positive. C'est l'outil de référence pour mesurer « à quelle distance » deux nombres se trouvent.
n Valeur absolue :: |x| est la distance entre x et 0 sur la droite graduée ; |x| ≥ 0 toujours.
n Propriété de symétrie :: |−x| = |x| : deux nombres opposés ont la même distance à zéro.
n Distance entre deux réels :: |a − b| = |b − a| est la distance entre les points d'abscisses a et b.
n Équation |x| = k :: Si k > 0, deux solutions : x = k ou x = −k ; si k = 0, une solution ; si k < 0, aucune.
n Inéquation |x| ≤ k :: Équivaut à −k ≤ x ≤ k, soit l'intervalle [−k ; k].
f |a-b|=\\text{distance entre }a\\text{ et }b
f |x|\\le k\\iff -k\\le x\\le k
m Pour résoudre |x − a| = r, on traduit : les points situés à la distance r du point d'abscisse a.
x |x − 3| = 2 ⇔ x = 5 ou x = 1 : les points à 2 unités de 3 sont 1 et 5.
e Oublier la seconde solution :: |x| = 4 donne x = 4 ET x = −4 : une valeur absolue cache toujours deux cas.
e Écrire |a + b| = |a| + |b| :: Faux en général : |−3 + 5| = 2 mais |−3| + |5| = 8.
k valeur absolue, distance, droite graduée, équation, intervalle
` },
  {
    title: 'Fractions et puissances', theme: 'Nombres et calculs', map: ['mm-004', 'mm-005'],
    body: `
~Les fractions et les puissances permettent d'écrire exactement des nombres que les décimaux arrondissent. Les règles de calcul sont des propriétés, pas des recettes.
n Fraction irréductible :: Fraction dont le numérateur et le dénominateur n'ont plus de diviseur commun autre que 1.
n Simplification :: On divise numérateur et dénominateur par un même entier non nul : a·k / b·k = a / b.
n Somme de fractions :: On réduit au même dénominateur puis on additionne les numérateurs seulement.
n Produit de fractions :: On multiplie les numérateurs entre eux et les dénominateurs entre eux.
n Quotient de fractions :: Diviser par b/a revient à multiplier par son inverse a/b (a ≠ 0).
n Puissance d'exposant négatif :: a^(−n) = 1 / a^n pour a ≠ 0 ; l'exposant −1 désigne l'inverse.
n Puissance de dix :: 10^n s'écrit 1 suivi de n zéros (n > 0) ou d'un 1 en n-ième position après la virgule (n < 0).
f \\frac{a}{b}+\\frac{c}{d}=\\frac{ad+bc}{bd}
f a^m\\times a^n=a^{m+n}\\ ;\\ \\frac{a^m}{a^n}=a^{m-n}\\ ;\\ (a^m)^n=a^{mn}
m Avant tout calcul, simplifier : cela réduit les erreurs et donne directement la forme irréductible.
x 2/3 + 3/4 = 8/12 + 9/12 = 17/12.
e Additionner les dénominateurs :: 1/2 + 1/3 ≠ 2/5 ; on réduit au dénominateur commun 6 et on obtient 5/6.
e Croire que a^m × a^n = a^(m×n) :: Les exposants s'ADDITIONNENT dans un produit, se MULTIPLIENT dans une puissance de puissance.
k fraction, simplification, dénominateur commun, exposant, inverse, puissance de dix
` },
  {
    title: 'Racines carrées et notation scientifique', theme: 'Nombres et calculs', map: ['mm-006', 'mm-007'],
    body: `
~La racine carrée est l'outil inverse du carré ; la notation scientifique rend lisibles les très grands et très petits nombres.
n Racine carrée :: Pour a ≥ 0, √a est le nombre positif dont le carré vaut a.
n Produit de racines :: √a × √b = √(ab) pour a, b ≥ 0.
n Quotient de racines :: √a / √b = √(a/b) pour a ≥ 0 et b > 0.
n Simplification de racine :: On extrait les carrés parfaits : √72 = √(36 × 2) = 6√2.
n Notation scientifique :: Écriture a × 10^n avec 1 ≤ |a| < 10 et n entier relatif.
n Ordre de grandeur :: Puissance de dix la plus proche du nombre, utilisée pour estimer rapidement un résultat.
f \\sqrt{a^2}=|a|
f \\sqrt{ab}=\\sqrt{a}\\times\\sqrt{b}
m Pour comparer √a et b (b ≥ 0), comparer a et b² : le sens est conservé car la fonction carré est croissante sur [0 ; +∞[.
x √12 = √(4 × 3) = 2√3 ≈ 3,46 ; 4,7 × 10⁻³ = 0,0047.
e Écrire √(a+b) = √a + √b :: Faux : √(9+16) = 5 alors que 3 + 4 = 7.
e Oublier que √(a²) = |a| :: √((−5)²) = 5 et non −5 : une racine est toujours positive.
k racine carrée, carré parfait, notation scientifique, ordre de grandeur, mantisse
` },
  {
    title: 'Calcul littéral et identités remarquables', theme: 'Nombres et calculs', map: ['mm-008', 'mm-009'],
    body: `
~Développer, factoriser et réduire sont les trois gestes de base du calcul littéral : ils transforment une expression sans changer sa valeur.
n Développer :: Transformer un produit en somme en distribuant : k(a + b) = ka + kb.
n Factoriser :: Transformer une somme en produit en mettant en évidence un facteur commun.
n Réduire :: Regrouper les termes de même nature (mêmes puissances de la même variable).
n Identité (a+b)² :: (a + b)² = a² + 2ab + b² : le double produit est indispensable.
n Identité (a−b)² :: (a − b)² = a² − 2ab + b².
n Différence de deux carrés :: (a + b)(a − b) = a² − b², seule identité qui factorise directement.
f (a+b)^2=a^2+2ab+b^2
f a^2-b^2=(a-b)(a+b)
m Pour factoriser x² − 6x + 9, reconnaître le carré d'une différence : (x − 3)².
x Développer (2x + 5)² : 4x² + 20x + 25.
e Oublier le double produit :: (a + b)² ≠ a² + b² ; il manque 2ab.
e Confondre (−a)² et −a² :: (−3)² = 9 alors que −3² = −9.
k développement, factorisation, identité remarquable, double produit, facteur commun
` },
  {
    title: 'Équations du premier degré et produit nul', theme: 'Nombres et calculs', map: ['mm-010'],
    body: `
~Résoudre une équation, c'est trouver toutes les valeurs de l'inconnue qui rendent l'égalité vraie, en conservant l'équivalence à chaque étape.
n Équation :: Égalité contenant une inconnue, qui n'est vraie que pour certaines valeurs.
n Équation du premier degré :: Équation de la forme ax + b = 0 avec a ≠ 0, dont l'unique solution est x = −b/a.
n Équivalence :: Deux équations sont équivalentes si elles ont exactement les mêmes solutions ; on y arrive par opérations réversibles.
n Produit nul :: Un produit de facteurs est nul si et seulement si l'un au moins des facteurs est nul.
n Équation produit :: (ax + b)(cx + d) = 0 se résout en résolvant séparément ax + b = 0 et cx + d = 0.
n Équation quotient :: Un quotient est nul si son numérateur est nul ET son dénominateur non nul (valeur interdite).
f A\\times B=0\\iff A=0\\ \\text{ou}\\ B=0
m Toujours vérifier la solution en la remplaçant dans l'équation de départ.
x (x − 2)(3x + 9) = 0 ⇔ x = 2 ou x = −3.
e Diviser par l'inconnue :: Diviser par x fait perdre la solution x = 0 ; on factorise au lieu de diviser.
e Oublier la valeur interdite :: 5/(x−1) = 0 n'a aucune solution, et x = 1 est exclu du domaine.
k équation, inconnue, équivalence, produit nul, vérification, valeur interdite
` },
  {
    title: 'Inéquations et signes', theme: 'Nombres et calculs', map: ['mm-011'],
    body: `
~Une inéquation se résout comme une équation, avec une règle supplémentaire : multiplier ou diviser par un nombre négatif change le sens de l'inégalité.
n Inéquation :: Inégalité contenant une inconnue ; les solutions forment un intervalle ou une réunion d'intervalles.
n Règle d'addition :: Ajouter ou retrancher un même réel aux deux membres conserve le sens de l'inégalité.
n Règle de multiplication :: Multiplier ou diviser par un réel strictement négatif inverse le sens de l'inégalité.
n Tableau de signes :: Tableau indiquant le signe d'une expression selon les valeurs de x, à partir de ses racines et du signe du coefficient.
n Signe de ax + b :: Si a > 0, ax + b est négatif avant −b/a et positif après ; c'est l'inverse si a < 0.
m Pour −2x + 6 > 0 : on isole x, on divise par −2 et on retourne le symbole, x < 3.
x 3x − 5 ≤ 7 ⇔ 3x ≤ 12 ⇔ x ≤ 4, soit S = ]−∞ ; 4].
e Oublier d'inverser le symbole :: Quand on divise par un négatif, < devient > : c'est l'erreur la plus fréquente du chapitre.
e Écrire S = [4 ; +∞[ pour x ≤ 4 :: L'intervalle doit contenir les petites valeurs, donc ]−∞ ; 4].
k inéquation, inégalité, intervalle solution, tableau de signes, retournement
` },
  {
    title: 'Repérage et géométrie repérée', theme: 'Géométrie', map: ['mm-024'],
    body: `
~Le repère transforme un problème de géométrie en calcul : chaque point devient un couple de nombres.
n Repère orthonormé :: Repère dont les axes sont perpendiculaires et les unités égales ; il autorise les calculs de distances usuels.
n Coordonnées d'un point :: Couple (x ; y) : x est l'abscisse, y l'ordonnée.
n Distance AB :: Dans un repère orthonormé, AB = √((xB − xA)² + (yB − yA)²).
n Milieu d'un segment :: Le milieu I de [AB] a pour coordonnées ((xA + xB)/2 ; (yA + yB)/2).
n Appartenance à une courbe :: Un point appartient à une courbe si ses coordonnées vérifient l'équation de la courbe.
f AB=\\sqrt{(x_B-x_A)^2+(y_B-y_A)^2}
f I\\left(\\frac{x_A+x_B}{2};\\frac{y_A+y_B}{2}\\right)
m Pour placer un point, on avance de x sur l'axe horizontal puis de y sur l'axe vertical.
x A(1;2) et B(4;6) : AB = √(9 + 16) = √25 = 5 ; le milieu est I(2,5 ; 4).
e Inverser abscisse et ordonnée :: (x ; y) se lit toujours horizontal puis vertical.
e Utiliser la formule de distance hors repère orthonormé :: Elle n'est valable que si les axes sont perpendiculaires et les unités identiques.
k repère, coordonnées, distance, milieu, orthonormé
` },
  {
    title: 'Vecteurs et relation de Chasles', theme: 'Géométrie', map: ['mm-021', 'mm-022'],
    body: `
~Un vecteur décrit un déplacement : il possède une direction, un sens et une longueur, mais pas de point d'attache.
n Vecteur :: Objet défini par une direction, un sens et une norme ; le vecteur AB va de A vers B.
n Égalité de vecteurs :: AB = CD signifie même direction, même sens, même norme : ABCD est alors un parallélogramme.
n Coordonnées d'un vecteur :: AB a pour coordonnées (xB − xA ; yB − yA).
n Somme de vecteurs :: On additionne les coordonnées ; géométriquement, on met les vecteurs bout à bout.
n Relation de Chasles :: AB + BC = AC, pour trois points quelconques.
n Vecteur opposé :: −AB = BA : même direction, même norme, sens contraire.
f \\vec{AB}+\\vec{BC}=\\vec{AC}
f \\vec{AB}\\,(x_B-x_A\\,;\\,y_B-y_A)
m Pour simplifier une somme, chercher la lettre qui se répète au milieu : AB + BC + CD = AD.
x AB(2;3) et BC(−1;4) donnent AC(1;7).
e Additionner les points au lieu des vecteurs :: AB + BC = AC, jamais A…C sans passer par B correctement ordonné.
e Oublier que BA = −AB :: Le sens change quand on inverse les lettres.
k vecteur, direction, sens, norme, Chasles, coordonnées, parallélogramme
` },
  {
    title: 'Colinéarité et déterminant', theme: 'Géométrie', map: ['mm-023'],
    body: `
~Deux vecteurs sont colinéaires lorsqu'ils indiquent la même direction : c'est l'outil algébrique pour démontrer un parallélisme ou un alignement.
n Vecteurs colinéaires :: u et v sont colinéaires s'il existe un réel k tel que v = k·u (ou u = 0).
n Déterminant :: Pour u(x ; y) et v(x′ ; y′), det(u, v) = x·y′ − y·x′.
n Critère de colinéarité :: Deux vecteurs sont colinéaires si et seulement si leur déterminant est nul.
n Alignement :: A, B et C sont alignés si et seulement si AB et AC sont colinéaires.
n Parallélisme :: (AB) ∥ (CD) si et seulement si AB et CD sont colinéaires.
f \\det(\\vec{u},\\vec{v})=xy'-yx'
f \\vec{u}\\parallel\\vec{v}\\iff \\det(\\vec{u},\\vec{v})=0
m Pour prouver un alignement, calculer deux vecteurs de même origine puis leur déterminant.
x u(2;3) et v(4;6) : det = 2×6 − 3×4 = 0, donc u et v sont colinéaires.
e Confondre colinéaire et égal :: Colinéaire signifie « même direction », pas « même longueur ni même sens ».
e Se tromper dans l'ordre du déterminant :: xy′ − yx′ : l'ordre des coordonnées change le signe mais pas le test d'annulation.
k colinéarité, déterminant, alignement, parallélisme, vecteur directeur
` },
  {
    title: 'Équations de droites', theme: 'Géométrie', map: ['mm-025'],
    body: `
~Toute droite non verticale possède une équation réduite y = ax + b ; le coefficient a mesure la pente.
n Équation réduite :: y = ax + b où a est le coefficient directeur et b l'ordonnée à l'origine.
n Coefficient directeur :: a = (yB − yA)/(xB − xA) pour deux points distincts de la droite (xA ≠ xB).
n Équation cartésienne :: Écriture ax + by + c = 0, valable aussi pour les droites verticales.
n Vecteur directeur :: Vecteur qui suit la droite ; pour y = ax + b, le vecteur (1 ; a) en est un.
n Droites parallèles :: Deux droites sont parallèles si et seulement si elles ont le même coefficient directeur.
n Point d'intersection :: On résout le système formé par les deux équations de droites.
f a=\\frac{y_B-y_A}{x_B-x_A}
m Pour trouver b, remplacer x et y par les coordonnées d'un point connu de la droite.
x Droite passant par A(0;3) et B(2;7) : a = 4/2 = 2, b = 3, donc y = 2x + 3.
e Inverser a et b :: b est l'ordonnée à l'origine (valeur en x = 0), a la pente.
e Diviser par xB − xA = 0 :: Une droite verticale n'a pas d'équation réduite ; on utilise une équation cartésienne x = c.
k équation réduite, pente, ordonnée à l'origine, vecteur directeur, intersection
` },
  {
    title: 'Pythagore et Thalès', theme: 'Géométrie', map: ['mm-028', 'mm-029', 'mm-026'],
    body: `
~Deux théorèmes structurent la géométrie du triangle : Pythagore pour les longueurs dans un triangle rectangle, Thalès pour la proportionnalité des triangles.
n Théorème de Pythagore :: Dans un triangle rectangle, le carré de l'hypoténuse est égal à la somme des carrés des deux autres côtés.
n Réciproque de Pythagore :: Si BC² = AB² + AC², alors le triangle ABC est rectangle en A.
n Hypoténuse :: Côté opposé à l'angle droit, toujours le plus long ; il ne peut pas être un côté de l'angle droit.
n Théorème de Thalès :: Si (MN) ∥ (BC) avec M sur (AB) et N sur (AC), alors AM/AB = AN/AC = MN/BC.
n Réciproque de Thalès :: Si les rapports sont égaux et les points alignés dans le même ordre, alors les droites sont parallèles.
n Configuration de Thalès :: Deux droites sécantes en A coupées par deux parallèles : on parle de triangles emboîtés ou papillon.
f BC^2=AB^2+AC^2
f \\frac{AM}{AB}=\\frac{AN}{AC}=\\frac{MN}{BC}
m Identifier d'abord la configuration : hypoténuse pour Pythagore, parallèles pour Thalès.
x AB = 3, AC = 4, rectangle en A : BC² = 9 + 16 = 25, donc BC = 5.
e Utiliser Pythagore sans angle droit :: Le théorème exige un triangle rectangle, sinon la relation est fausse.
e Mal placer les rapports de Thalès :: On écrit les rapports en partant du sommet commun, dans le même ordre sur chaque droite.
k Pythagore, hypoténuse, Thalès, proportionnalité, réciproque, triangle rectangle
` },
  {
    title: 'Trigonométrie dans le triangle rectangle', theme: 'Géométrie', map: ['mm-027'],
    body: `
~Dans un triangle rectangle, les rapports de longueurs ne dépendent que de l'angle : ce sont le cosinus, le sinus et la tangente.
n Cosinus :: cos(Â) = côté adjacent / hypoténuse.
n Sinus :: sin(Â) = côté opposé / hypoténuse.
n Tangente :: tan(Â) = côté opposé / côté adjacent = sin(Â)/cos(Â).
n Côté adjacent :: Côté qui touche l'angle choisi, sans être l'hypoténuse.
n Côté opposé :: Côté qui fait face à l'angle choisi.
n Angle complémentaire :: sin(90° − x) = cos(x) : le sinus d'un angle est le cosinus de son complémentaire.
f \\cos\\hat{A}=\\frac{\\text{adjacent}}{\\text{hypoténuse}}\\quad ;\\quad \\sin\\hat{A}=\\frac{\\text{opposé}}{\\text{hypoténuse}}
f \\tan\\hat{A}=\\frac{\\text{opposé}}{\\text{adjacent}}
m Utiliser CAH-SOH-TOA pour choisir la bonne formule selon les deux longueurs connues.
x Triangle rectangle en C, AB = 10 (hypoténuse), Â = 30° : BC = AB × sin 30° = 5.
e Confondre adjacent et opposé :: Ils dépendent de l'angle choisi ; changer d'angle échange les deux rôles.
e Oublier de mettre la calculatrice en degrés :: Un résultat aberrant en trigonométrie vient presque toujours du mode radians.
k trigonométrie, cosinus, sinus, tangente, hypoténuse, angle, degrés
` },
  {
    title: 'Généralités sur les fonctions : image et antécédent', theme: 'Fonctions', map: ['mm-012', 'mm-013'],
    body: `
~Une fonction associe à chaque nombre d'un ensemble de départ un unique nombre image. Savoir lire images et antécédents est le socle de tout le chapitre.
n Fonction :: Procédé qui associe à chaque réel x d'un ensemble de définition un unique réel f(x).
n Image :: f(a) est l'image de a ; c'est un nombre, l'ordonnée du point de la courbe d'abscisse a.
n Antécédent :: b est un antécédent de a par f si f(b) = a ; un nombre a de 0 à 2 antécédents.
n Ensemble de définition :: Ensemble des réels x pour lesquels f(x) existe (dénominateur non nul, expression sous la racine positive).
n Courbe représentative :: Ensemble des points de coordonnées (x ; f(x)).
n Tableau de valeurs :: Liste de valeurs de f(x) pour des x choisis, préalable au tracé de la courbe.
f f:x\\mapsto f(x)
m Pour déterminer un antécédent, résoudre l'équation f(x) = a.
x f(x) = x² − 1 : l'image de 3 est 8 ; les antécédents de 8 sont 3 et −3.
e Confondre image et antécédent :: L'image se calcule, l'antécédent se cherche en résolvant une équation.
e Croire que tout réel a un unique antécédent :: Un nombre peut avoir 0, 1 ou 2 antécédents (ou plus).
k fonction, image, antécédent, ensemble de définition, courbe, tableau de valeurs
` },
  {
    title: 'Fonctions affines et linéaires', theme: 'Fonctions', map: ['mm-015', 'mm-016'],
    body: `
~Les fonctions affines modélisent toutes les évolutions à taux constant : leur courbe est une droite.
n Fonction affine :: Fonction de la forme f(x) = ax + b avec a ≠ 0 ; la courbe est une droite.
n Fonction linéaire :: Cas particulier f(x) = ax, où b = 0 : la droite passe par l'origine et la situation est proportionnelle.
n Coefficient directeur :: Nombre a qui mesure la pente de la droite.
n Ordonnée à l'origine :: Nombre b, égal à f(0) : ordonnée du point d'intersection avec l'axe des ordonnées.
n Variations :: Si a > 0, f est croissante ; si a < 0, f est décroissante.
n Racine :: Solution de ax + b = 0, soit x = −b/a : abscisse du point d'intersection avec l'axe des abscisses.
f f(x)=ax+b\\quad ;\\quad a>0\\Rightarrow f\\text{ croissante}
m Pour tracer la droite, choisir deux points distincts et calculer leurs images, puis les relier.
x f(x) = 2x + 3 : f(0) = 3 (point (0;3)) et f(1) = 5 (point (1;5)) ; l'image de 4 est 11, la racine est −1,5.
e Confondre a et b :: a gouverne la pente, b le point de départ sur l'axe des ordonnées.
e Croire que toute fonction affine est linéaire :: La réciproque est vraie : linéaire ⇒ affine, mais 2x + 3 n'est pas linéaire.
k fonction affine, linéaire, coefficient directeur, ordonnée à l'origine, racine, proportionalité
` },
  {
    title: 'Fonctions de référence et variations', theme: 'Fonctions', map: ['mm-017', 'mm-018', 'mm-019', 'mm-020', 'mm-014'],
    body: `
~Cinq fonctions de référence servent de briques : carré, cube, inverse, racine carrée, et affine. Connaître leur allure et leurs variations permet de lire n'importe quel graphique.
n Fonction carré :: f(x) = x², définie sur ℝ, paire, décroissante sur ]−∞;0] puis croissante ; sa courbe est une parabole.
n Fonction cube :: f(x) = x³, définie sur ℝ, impaire, croissante sur ℝ ; sa courbe traverse l'origine.
n Fonction inverse :: f(x) = 1/x, définie sur ℝ privé de 0, décroissante sur chaque intervalle ; sa courbe est une hyperbole.
n Fonction racine carrée :: f(x) = √x, définie sur [0;+∞[, croissante ; sa courbe est une demi-parabole couchée.
n Croissance :: f est croissante sur I si pour a < b dans I, f(a) ≤ f(b).
n Extremum :: Maximum (ou minimum) atteint en a lorsque f(a) est la plus grande (ou plus petite) valeur prise par f.
f x\\mapsto x^2\\quad ;\\quad x\\mapsto x^3\\quad ;\\quad x\\mapsto \\frac{1}{x}\\quad ;\\quad x\\mapsto\\sqrt{x}
m Comparer les variations d'une fonction et les signes de son expression pour résoudre des inéquations.
x x² = 9 a deux solutions (3 et −3) car la fonction carré n'est pas monotone sur ℝ.
e Dire que carré est croissant partout :: Il est décroissant sur les négatifs : le sommet de la parabole sépare deux comportements.
e Inverser la courbe de racine :: √x ne prend que des valeurs positives et ne commence qu'en 0.
k fonction carré, cube, inverse, racine carrée, parité, variations, extremum, parabole
` },
  {
    title: 'Statistiques et probabilités', theme: 'Statistiques et probabilités', map: ['mm-030', 'mm-031', 'mm-032'],
    body: `
~Les statistiques résument une série de données ; les probabilités modélisent le hasard sur une expérience aléatoire.
n Population et individus :: La population est l'ensemble étudié, chaque élément en est un individu.
n Effectif et fréquence :: L'effectif est le nombre d'individus d'une catégorie ; la fréquence est effectif / effectif total.
n Moyenne :: Somme des valeurs pondérées divisée par l'effectif total.
n Médiane :: Valeur qui partage la série ordonnée en deux moitiés d'effectifs égaux.
n Étendue :: Différence entre la plus grande et la plus petite valeur.
n Probabilité :: Nombre compris entre 0 et 1 qui mesure la chance qu'un événement se réalise.
n Équiprobabilité :: Situation où les issues ont la même probabilité : P(A) = nombre d'issues favorables / nombre d'issues totales.
n Événement contraire :: Â est réalisé exactement quand A ne l'est pas, et P(Â) = 1 − P(A).
f \\bar{x}=\\frac{n_1x_1+\\cdots+n_kx_k}{N}
f P(\\bar{A})=1-P(A)
m Ordonner la série avant de déterminer la médiane : c'est obligatoire.
x Série 3, 7, 8, 12 : médiane = (7 + 8)/2 = 7,5 ; étendue = 9.
e Comparer des moyennes sans regarder l'effectif :: Une moyenne globale est pondérée par les effectifs.
e Croire que la médiane est toujours la moyenne :: Ce sont deux indicateurs différents, sensibles différemment aux valeurs extrêmes.
k statistiques, effectif, fréquence, moyenne, médiane, étendue, probabilité, événement contraire
` },
  {
    title: 'Pourcentages, évolutions et algorithmique', theme: 'Calculs et algorithmique', map: ['mm-033', 'mm-034', 'mm-035'],
    body: `
~Un pourcentage est une fraction de dénominateur 100 ; les évolutions successives se composent en multipliant, jamais en additionnant les taux.
n Pourcentage d'un nombre :: t % de N = (t/100) × N.
n Coefficient multiplicateur :: Augmenter de t % revient à multiplier par 1 + t/100 ; diminuer, par 1 − t/100.
n Évolutions successives :: Le coefficient global est le produit des coefficients : les taux ne s'additionnent pas.
n Évolution réciproque :: Après une hausse de t %, le coefficient pour revenir au départ est l'inverse du coefficient multiplicateur.
n Proportion :: Quotient d'une partie par le tout, souvent exprimé en pourcentage.
n Algorithmique :: Suite finie d'instructions permettant de résoudre un problème, structurée en entrées, traitements et sortie.
n Boucle bornée :: Répétition un nombre de fois connu (for) ; boucle non bornée : répétition tant qu'une condition est vraie (while).
f N\\times\\left(1+\\frac{t}{100}\\right)
m Pour deux hausses de 10 % puis 20 %, multiplier 1,10 × 1,20 = 1,32, soit +32 % (et non +30 %).
x Une baisse de 20 % puis une hausse de 25 % : 0,80 × 1,25 = 1 : la valeur initiale est retrouvée.
e Additionner les pourcentages successifs :: +10 % puis +10 % donne +21 %, pas +20 %.
e Se tromper dans l'affectation en Python :: = affecte une valeur, == teste une égalité.
k pourcentage, coefficient multiplicateur, évolution, algorithme, boucle, affectation, Python
` },
]);
