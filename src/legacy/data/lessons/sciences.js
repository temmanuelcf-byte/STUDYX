/* Physique-Chimie · SVT — Seconde */
import { buildLessons } from '../curriculum.js';

export const PC_LESSONS = buildLessons('pc', 'Constitution et transformations de la matière', [
  {
    title: 'Corps purs, mélanges et solutions', theme: 'Chimie', map: ['mm-043', 'mm-044', 'mm-045', 'mm-046'],
    body: `
~Une espèce chimique se reconnaît à ses propriétés physiques ; un mélange contient plusieurs espèces, séparables par des techniques choisies selon leurs propriétés.
n Corps pur :: Espèce chimique unique, constituée d'une seule sorte de molécules ou d'atomes.
n Corps pur simple :: Corps pur constitué d'un seul élément chimique (dioxygène O₂, fer Fe).
n Corps pur composé :: Corps pur constitué de plusieurs éléments chimiques (eau H₂O, glucose).
n Mélange homogène :: Mélange dont on ne distingue pas les constituants à l'œil nu (eau salée).
n Mélange hétérogène :: Mélange dont on distingue au moins deux phases (eau + huile).
n Soluté et solvant :: Le soluté est l'espèce dissoute, le solvant le liquide qui la dissout ; leur ensemble est une solution.
n Filtration, décantation, distillation :: Séparations fondées respectivement sur la taille des particules, la densité et les températures d'ébullition.
n Chromatographie :: Technique de séparation fondée sur la migration différentielle des espèces sur un support.
e Croire que l'eau du robinet est un corps pur :: C'est un mélange homogène contenant des sels minéraux dissous.
k corps pur, mélange, solution, soluté, solvant, filtration, distillation, chromatographie
` },
  {
    title: 'Masse volumique et concentration en masse', theme: 'Chimie', map: ['mm-047', 'mm-048'],
    body: `
~Deux grandeurs caractérisent un échantillon : la masse volumique (espèce) et la concentration en masse (solution).
n Masse volumique :: Masse par unité de volume d'une espèce : ρ = m/V, en g·mL⁻¹ ou kg·m⁻³.
n Densité :: Rapport de la masse volumique d'un corps à celle de l'eau (sans unité).
n Concentration en masse :: Masse de soluté dissous par litre de solution : Cm = m/V, en g·L⁻¹.
n Solution saturée :: Solution qui ne peut plus dissoudre de soluté à une température donnée.
n Protocole de dissolution :: Peser le soluté, le placer dans une fiole, ajouter de l'eau, agiter, compléter au trait de jauge.
f \\rho=\\frac{m}{V}\\qquad C_m=\\frac{m_{solut\\acute{e}}}{V_{solution}}
m Pour diluer, prélever un volume précis de solution mère à la pipette jaugée puis compléter dans une fiole jaugée.
x 5,0 g de sel dans 250 mL d'eau : Cm = 5,0/0,250 = 20 g·L⁻¹.
e Diviser par le volume de solvant au lieu du volume de solution :: La concentration se rapporte au volume total de solution.
k masse volumique, densité, concentration en masse, solution saturée, dissolution
` },
  {
    title: 'Dilution et quantité de matière', theme: 'Chimie', map: ['mm-049', 'mm-050'],
    body: `
~Diluer conserve la quantité de soluté : seule la concentration change. La mole relie le monde macroscopique au dénombrement des entités.
n Dilution :: Ajout de solvant à une solution mère pour obtenir une solution fille moins concentrée.
n Facteur de dilution :: F = Cmère/Cfille = Vfille/Vprélevé.
n Conservation de la quantité de soluté :: m = Cmère × Vprélevé = Cfille × Vfille.
n Mole :: Quantité de matière contenant 6,022 × 10²³ entités (constante d'Avogadro NA).
n Quantité de matière :: n = N/NA, en mol ; on la relie à la masse par n = m/M.
n Masse molaire atomique :: Masse d'une mole d'atomes, en g·mol⁻¹ ; celle d'une molécule est la somme de celles de ses atomes.
f C_{m\\,m\\grave{e}re}\\times V_{pr\\acute{e}lev\\acute{e}}=C_{m\\,fille}\\times V_{fille}
f n=\\frac{N}{N_A}=\\frac{m}{M}
m Pour diluer 10 fois, prélever 10,0 mL de solution mère et compléter à 100,0 mL.
x n = 5,0/58,5 ≈ 8,5 × 10⁻² mol pour 5,0 g de NaCl (M = 58,5 g·mol⁻¹).
e Croire que la masse de soluté diminue à la dilution :: Elle est conservée ; c'est la concentration qui baisse.
k dilution, facteur de dilution, mole, Avogadro, masse molaire, quantité de matière
` },
  {
    title: 'Atomes, ions et isotopes', theme: 'Chimie', map: ['mm-036', 'mm-037', 'mm-038', 'mm-039'],
    body: `
~Un atome est un noyau chargé positivement entouré d'électrons ; sa configuration électronique explique ses propriétés chimiques.
n Noyau atomique :: Partie centrale contenant les protons (charge +) et les neutrons (neutres).
n Électron :: Particule de charge négative qui se déplace autour du noyau ; un atome est électriquement neutre.
n Numéro atomique Z :: Nombre de protons du noyau ; il identifie l'élément chimique.
n Nombre de masse A :: Nombre de nucléons (protons + neutrons) ; écriture ᴬZX.
n Ion monoatomique :: Atome ayant perdu (cation) ou gagné (anion) des électrons : Na⁺, Cl⁻.
n Isotopes :: Atomes de même Z mais de nombre de neutrons différent (¹²C et ¹⁴C).
n Couche de valence :: Dernière couche occupée ; les électrons de valence déterminent les propriétés chimiques.
f \\text{nombre de neutrons}=A-Z
m Configuration électronique : remplir dans l'ordre K (2 e⁻), L (8 e⁻), M (18 e⁻) sans dépasser 8 sur la couche externe.
x L'atome ²³Na (Z = 11) possède 11 protons, 12 neutrons, 11 électrons : (K)²(L)⁸(M)¹, donc 1 électron de valence.
e Confondre Z et A :: Z compte les protons, A compte protons + neutrons.
e Croire qu'un ion a gagné des protons :: Un ion ne diffère d'un atome que par son nombre d'électrons.
k atome, noyau, proton, neutron, électron, numéro atomique, isotope, ion, valence
` },
  {
    title: 'Tableau périodique et molécules', theme: 'Chimie', map: ['mm-040', 'mm-041', 'mm-042'],
    body: `
~Le tableau périodique classe les éléments par Z croissant ; les molécules se forment par mise en commun d'électrons de valence.
n Tableau périodique :: Classement des éléments par numéro atomique croissant, en lignes (périodes) et colonnes (familles).
n Famille chimique :: Colonne du tableau : les éléments d'une même colonne ont la même couche de valence, donc des propriétés voisines.
n Période :: Ligne du tableau : le numéro de période indique la dernière couche occupée.
n Molécule :: Assemblage d'atomes liés par des liaisons covalentes, décrit par sa formule brute.
n Doublet liant :: Paire d'électrons de valence partagée par deux atomes.
n Doublet non liant :: Paire d'électrons de valence non partagée, représentée en trait dans le schéma de Lewis.
n Règle du duet et de l'octet :: Un atome tend à s'entourer de 2 électrons (H, He) ou 8 électrons sur sa couche externe.
f \\text{H}_2\\text{O}\\quad \\text{CO}_2\\quad \\text{NH}_3\\quad \\text{CH}_4
m Pour écrire un schéma de Lewis, compter les électrons de valence, placer les doublets liants puis les doublets non liants.
x La molécule d'eau H₂O : 2 liaisons O–H et 2 doublets non liants sur l'atome d'oxygène.
e Oublier les doublets non liants :: Ils conditionnent la géométrie et les propriétés de la molécule.
k tableau périodique, période, famille, molécule, liaison covalente, Lewis, octet, duet
` },
  {
    title: 'Transformations physiques et chimiques', theme: 'Chimie', map: ['mm-051', 'mm-052', 'mm-053', 'mm-054'],
    body: `
~Une transformation physique change d'état ou de forme sans changer les espèces ; une transformation chimique crée de nouvelles espèces.
n Changement d'état :: Fusion, solidification, vaporisation, liquéfaction, sublimation : les espèces chimiques restent les mêmes.
n Transformations chimiques :: Réactifs consommés et produits formés, avec conservation des éléments et des charges.
n Équation de réaction :: Écriture symbolique de la transformation, équilibrée en ajustant les coefficients stœchiométriques.
n Réactif limitant :: Réactif entièrement consommé en premier ; il fixe la quantité de produit formée.
n Réactif en excès :: Réactif restant à la fin de la transformation.
n Conservation de la masse :: La masse totale se conserve lors d'une transformation chimique en système fermé.
f \\text{CH}_4+2\\text{O}_2\\rightarrow\\text{CO}_2+2\\text{H}_2\\text{O}
m Pour équilibrer, ajuster d'abord les éléments présents en plus petit nombre, puis vérifier chaque élément et chaque charge.
x 2 H₂ + O₂ → 2 H₂O : 4 atomes H et 2 atomes O de chaque côté.
e Équilibrer en modifiant les indices :: On ne change jamais les formules (H₂O ≠ H₂O₂), seulement les coefficients devant.
k transformation physique, changement d'état, équation de réaction, réactif limitant, stœchiométrie
` },
  {
    title: 'Transformations nucléaires et radioactivité', theme: 'Chimie', map: ['mm-055'],
    body: `
~Les transformations nucléaires modifient les noyaux : elles ne dépendent pas des conditions chimiques.
n Réaction nucléaire :: Transformation qui modifie le noyau des atomes, avec conservation du nombre de masse et du nombre de charge.
n Fission :: Coupure d'un noyau lourd en noyaux plus légers, avec libération d'énergie (uranium 235).
n Fusion :: Réunion de noyaux légers en un noyau plus lourd, source d'énergie des étoiles.
n Radioactivité :: Désintégration spontanée d'un noyau instable, avec émission de particules ou de rayonnement.
n Demi-vie :: Durée au bout de laquelle la moitié des noyaux d'un échantillon radioactif s'est désintégrée.
n Décroissance radioactive :: Le nombre de noyaux restants diminue de moitié à chaque demi-vie (exponentielle).
e Croire qu'une réaction chimique peut changer l'élément :: Seules les transformations nucléaires modifient le noyau.
k fission, fusion, radioactivité, demi-vie, conservation, énergie nucléaire
` },
  {
    title: 'Décrire un mouvement et calculer une vitesse', theme: 'Physique', map: ['mm-056', 'mm-057', 'mm-058'],
    body: `
~Décrire un mouvement impose de choisir un référentiel, puis de caractériser la trajectoire et l'évolution de la vitesse.
n Référentiel :: Objet de référence par rapport auquel on étudie le mouvement (terrestre, géocentrique, héliocentrique).
n Relativité du mouvement :: Un même objet peut être immobile dans un référentiel et en mouvement dans un autre.
n Trajectoire :: Ensemble des positions successives du point étudié : rectiligne, circulaire ou curviligne.
n Vitesse moyenne :: v = d/Δt, avec d en m et Δt en s pour obtenir des m·s⁻¹.
n Vecteur vitesse :: Vecteur tangent à la trajectoire, orienté dans le sens du mouvement, de norme égale à la vitesse instantanée.
n Chronophotographie :: Superposition d'images prises à intervalles de temps égaux, qui révèle la trajectoire et les variations de vitesse.
f v=\\frac{d}{\\Delta t}\\qquad 1\\ \\text{m·s}^{-1}=3{,}6\\ \\text{km·h}^{-1}
m Convertir les km·h⁻¹ en m·s⁻¹ en divisant par 3,6, avant tout calcul.
x 150 km en 2 h ⇔ 75 km·h⁻¹ ⇔ ≈ 20,8 m·s⁻¹.
e Oublier de préciser le référentiel :: « La voiture roule à 90 km·h⁻¹ » n'a de sens que par rapport au sol.
e Confondre vitesse moyenne et instantanée :: La première est un bilan sur un trajet, la seconde une valeur à un instant.
k référentiel, relativité, trajectoire, vitesse moyenne, vecteur vitesse, chronophotographie
` },
  {
    title: 'Forces, poids et gravitation', theme: 'Physique', map: ['mm-059', 'mm-060'],
    body: `
~Une force modélise l'action d'un corps sur un autre ; elle se représente par un vecteur défini par un point d'application, une direction, un sens et une valeur.
n Force :: Action mécanique modélisable par un vecteur ; elle s'exprime en newtons (N).
n Caractéristiques d'une force :: Point d'application, direction, sens et valeur (intensité).
n Force de contact et à distance :: Une force de contact s'exerce par toucher, une force à distance agit sans contact (gravitation, magnétisme).
n Poids :: Force d'attraction exercée par un astre sur un corps : P = m × g, avec g ≈ 9,8 N·kg⁻¹ sur Terre.
n Masse :: Quantité de matière, en kilogrammes, invariante quel que soit le lieu.
n Gravitation universelle :: Deux masses s'attirent avec une force proportionnelle à leurs masses et inversement proportionnelle au carré de leur distance.
f P=m\\,g\\qquad F_{A/B}=G\\frac{m_A m_B}{d^2}
m Représenter une force par une flèche d'origine le point d'application, de longueur proportionnelle à la valeur.
x Une masse de 60 kg a un poids de 60 × 9,8 = 588 N sur Terre, et environ 98 N sur la Lune (g ≈ 1,6 N·kg⁻¹).
e Confondre masse et poids :: La masse ne change pas, le poids dépend du lieu ; l'unité est le kg pour l'une, le N pour l'autre.
k force, poids, masse, gravitation, newton, g, vecteur
` },
  {
    title: 'Principe d\u2019inertie', theme: 'Physique', map: ['mm-061'],
    body: `
~Le principe d'inertie relie l'état de mouvement d'un système aux forces qu'il subit dans un référentiel galiléen.
n Principe d'inertie :: Dans un référentiel galiléen, si les forces se compensent, le système est immobile ou en mouvement rectiligne uniforme (et réciproquement).
n Forces qui se compensent :: Somme vectorielle nulle : même direction, sens opposés, même valeur.
n Référentiel galiléen :: Référentiel dans lequel le principe d'inertie s'applique ; le référentiel terrestre l'est approximativement.
n État de repos :: Vitesse nulle à chaque instant dans le référentiel choisi.
n Mouvement rectiligne uniforme :: Trajectoire droite et vitesse constante.
e Croire que le mouvement impose une force :: Un mouvement rectiligne uniforme n'exige aucune force résultante, c'est l'inverse qui est vrai.
e Oublier le référentiel galiléen :: Le principe ne s'applique tel quel que dans un tel référentiel.
k inertie, forces compensées, référentiel galiléen, mouvement rectiligne uniforme, équilibre
` },
  {
    title: 'Son, fréquence et lumière', theme: 'Physique', map: ['mm-062', 'mm-063', 'mm-064', 'mm-065'],
    body: `
~Le son est une onde mécanique qui a besoin d'un milieu matériel ; la lumière est une onde électromagnétique qui se propage aussi dans le vide.
n Onde sonore :: Vibration transmise de proche en proche dans un milieu matériel (air, eau, solide).
n Vitesse du son :: Environ 340 m·s⁻¹ dans l'air, plus élevée dans l'eau et les solides ; elle dépend du milieu.
n Fréquence :: Nombre de vibrations par seconde, en hertz ; f = 1/T où T est la période en secondes.
n Période :: Durée d'un motif élémentaire du signal, en secondes.
n Hauteur d'un son :: Caractéristique liée à la fréquence : aigu si f élevée, grave si f faible.
n Spectre lumineux :: Spectre continu (source chaude) ou spectre de raies (gaz excité).
n Longueur d'onde :: Distance parcourue par l'onde pendant une période ; dans le vide, λ = c/f.
n Réfraction :: Changement de direction d'un rayon lumineux lorsqu'il change de milieu, dû à un indice optique différent.
f f=\\frac{1}{T}\\qquad \\lambda=\\frac{c}{f}\\qquad c\\approx 3{,}00\\times10^{8}\\ \\text{m·s}^{-1}
m Sur un oscillogramme, mesurer la durée de plusieurs périodes puis diviser pour réduire l'incertitude.
x f = 440 Hz donne T = 1/440 ≈ 2,27 ms et λ ≈ 3,00×10⁸/440 ≈ 682 km pour une onde électromagnétique.
e Croire que le son se propage dans le vide :: Il a besoin d'un milieu matériel : pas de son dans le vide.
e Confondre fréquence et période :: Elles sont inverses l'une de l'autre : f = 1/T.
k son, fréquence, période, hertz, hauteur, spectre, longueur d'onde, réfraction
` },
]);

export const SVT_LESSONS = buildLessons('svt', 'Le vivant', [
  {
    title: 'De la cellule à l\u2019organisme', theme: 'Organisation du vivant', map: ['mm-066', 'mm-067', 'mm-068', 'mm-069'],
    body: `
~Tout être vivant est constitué de cellules, organisées en niveaux emboîtés : cellule, tissu, organe, appareil, organisme.
n Cellule :: Plus petite unité vivante capable d'assurer les fonctions de la vie.
n Niveaux d'organisation :: Cellule → tissu → organe → appareil → organisme, chaque niveau étant intégré au précédent.
n Cellule eucaryote :: Cellule à noyau délimité par une enveloppe, avec des organites (animales et végétales).
n Cellule animale :: Membrane, cytoplasme, noyau, mitochondries ; pas de paroi ni de chloroplastes.
n Cellule végétale :: Paroi de cellulose, membrane, cytoplasme, noyau, vacuole et chloroplastes.
n Différenciation cellulaire :: Processus par lequel une cellule acquiert une structure et une fonction spécifiques.
m Compléter un schéma de cellule : légender membrane, cytoplasme, noyau (et paroi, vacuole, chloroplastes si végétale).
e Croire que toutes les cellules sont identiques :: Un organisme pluricellulaire compte des centaines de types cellulaires différenciés.
k cellule, tissu, organe, organite, noyau, chloroplaste, différenciation
` },
  {
    title: 'ADN, gènes et allèles', theme: 'Information génétique', map: ['mm-070', 'mm-071', 'mm-072', 'mm-073'],
    body: `
~L'information génétique est portée par l'ADN, séquence de nucléotides organisée en gènes dont les versions sont les allèles.
n ADN :: Molécule en double hélice formée de deux brins complémentaires de nucléotides (A, T, G, C).
n Nucléotide :: Unité de l'ADN : un phosphate, un sucre (désoxyribose) et une base azotée.
n Complémentarité des bases :: A s'apparie avec T, G avec C : l'information est répliquée à l'identique.
n Gène :: Séquence d'ADN portant l'information nécessaire à la fabrication d'une protéine.
n Allèle :: Version d'un gène, issue d'une mutation, présente sur un chromosome.
n Génotype et phénotype :: Le génotype est l'ensemble des allèles, le phénotype est l'ensemble des caractères observables.
n Mutation :: Modification de la séquence de l'ADN (substitution, insertion, délétion), source de diversité.
e Confondre gène et allèle :: Le gène est le « champ » d'information, l'allèle une version donnée de ce champ.
k ADN, nucléotide, double hélice, gène, allèle, génotype, phénotype, mutation
` },
  {
    title: 'Expression génétique et métabolisme', theme: 'Métabolisme', map: ['mm-074', 'mm-075', 'mm-076', 'mm-077'],
    body: `
~L'expression d'un gène conduit à une protéine qui catalyse les réactions du métabolisme, dont l'intensité dépend du milieu.
n Expression génétique :: Processus de lecture d'un gène aboutissant à une protéine (transcription puis traduction).
n Protéine :: Macromolécule formée d'acides aminés, aux fonctions variées (enzymes, structure, transport).
n Enzyme :: Protéine qui accélère une réaction chimique en abaissant son énergie d'activation, sans être consommée.
n Métabolisme :: Ensemble des réactions chimiques d'une cellule ; il dépend des conditions du milieu.
n Photosynthèse :: Production de matière organique à partir de CO₂, d'eau et de lumière dans les chloroplastes, avec rejet de dioxygène.
n Respiration cellulaire :: Dégradation de matière organique en présence de dioxygène, libérant de l'énergie et du CO₂.
n Autotrophie :: Capacité à produire sa propre matière organique (végétaux chlorophylliens).
n Hétérotrophie :: Nécessité de consommer de la matière organique déjà formée (animaux, champignons).
f 6\\text{CO}_2+6\\text{H}_2\\text{O}\\xrightarrow{lumi\\grave{e}re}\\text{C}_6\\text{H}_{12}\\text{O}_6+6\\text{O}_2
e Croire que la plante ne respire pas :: Elle photosynthétise et respire en permanence ; le bilan apparent dépend de l'éclairement.
k expression génétique, protéine, enzyme, métabolisme, photosynthèse, respiration, autotrophie
` },
  {
    title: 'Biodiversité et écosystèmes', theme: 'Biodiversité', map: ['mm-078', 'mm-079'],
    body: `
~La biodiversité se mesure à trois niveaux et s'organise dans des écosystèmes où les êtres vivants interagissent avec leur milieu.
n Biodiversité :: Diversité génétique au sein des espèces, diversité des espèces et diversité des écosystèmes.
n Écosystème :: Ensemble formé par le biotope (milieu) et la biocénose (êtres vivants) en interaction.
n Biotope :: Composantes physiques et chimiques du milieu (sol, eau, climat).
n Biocénose :: Ensemble des populations vivant dans le biotope.
n Interaction biotique :: Relations entre êtres vivants : prédation, compétition, symbiose, parasitisme.
n Service écosystémique :: Bénéfice que les sociétés tirent des écosystèmes (nourriture, eau, régulation du climat).
e Croire que la biodiversité se limite au nombre d'espèces :: La diversité génétique et celle des milieux comptent autant.
k biodiversité, écosystème, biotope, biocénose, interactions, services écosystémiques
` },
  {
    title: 'Sélection naturelle, dérive génétique et spéciation', theme: 'Évolution', map: ['mm-080', 'mm-081', 'mm-082'],
    body: `
~L'évolution combine trois mécanismes : les mutations créent la diversité, la sélection naturelle et la dérive génétique modifient sa fréquence.
n Sélection naturelle :: Les individus les mieux adaptés à leur milieu survivent et se reproduisent davantage, diffusant leurs allèles.
n Pression de sélection :: Facteur de l'environnement qui favorise ou défavorise certains caractères (prédateurs, climat, antibiotiques).
n Dérive génétique :: Modification aléatoire des fréquences alléliques, d'autant plus forte que la population est petite.
n Spéciation :: Formation d'une nouvelle espèce, souvent après un isolement géographique puis une divergence génétique.
n Espèce :: Ensemble d'individus capables de se reproduire entre eux et d'engendrer une descendance féconde.
e Croire que la sélection naturelle est volontaire :: Les organismes ne s'adaptent pas « exprès » : la variabilité préexiste et l'environnement trie.
k sélection naturelle, dérive génétique, spéciation, isolement, adaptation, allèle
` },
  {
    title: 'Crises biologiques et histoire du vivant', theme: 'Évolution', map: ['mm-083'],
    body: `
~L'histoire de la vie alternent des crises biologiques brutales et des périodes de radiation évolutive.
n Crise biologique :: Extinction massive d'espèces en un temps géologique court.
n Crises majeures :: Cinq grandes crises, dont celle de la fin du Permien (≈ 90 % des espèces marines) et celle du Crétacé (–66 Ma, dinosaures non aviens).
n Causes :: Volcanisme massif, impact d'astéroïde, changement climatique, modification des océans.
n Radiation évolutive :: Diversification rapide de nouveaux groupes après une extinction.
n Fossilisation :: Conservation exceptionnelle de restes d'organismes dans les sédiments, qui documente l'évolution.
e Croire que les crises sont seulement destructrices :: Elles libèrent des niches écologiques et permettent des radiations.
k crise biologique, extinction, radiation évolutive, fossile, Permien, Crétacé
` },
  {
    title: 'Corps humain : microbiote, agents pathogènes et prévention', theme: 'Corps humain et santé', map: ['mm-084', 'mm-085'],
    body: `
~L'organisme humain vit avec des milliards de micro-organismes, utiles ou pathogènes ; la prévention repose sur des gestes et des barrières.
n Microbiote :: Ensemble des micro-organismes hébergés par un organisme, notamment dans l'intestin.
n Rôle du microbiote intestinal :: Aide à la digestion, produit certaines vitamines, participe à la maturation du système immunitaire.
n Agent pathogène :: Micro-organisme ou virus capable de provoquer une maladie (bactérie, virus, parasite, champignon).
n Virus :: Entité infectieuse non cellulaire, qui ne se multiplie qu'à l'intérieur d'une cellule hôte.
n Contamination et infection :: La contamination est l'entrée de l'agent pathogène, l'infection sa multiplication dans l'organisme.
n Barrières naturelles :: Peau et muqueuses : premières défenses de l'organisme.
n Prévention :: Vaccination, hygiène des mains, préservatifs, moustiquaires, eau potable, traitement des aliments.
e Confondre virus et bactérie :: Les antibiotiques n'agissent que sur les bactéries, jamais sur les virus.
e Confondre contamination et infection :: On peut être contaminé sans être malade.
k microbiote, pathogène, virus, bactérie, contamination, infection, vaccination, prévention
` },
  {
    title: 'Reproduction humaine, puberté et prévention', theme: 'Corps humain et santé', map: ['mm-086', 'mm-087', 'mm-088'],
    body: `
~La puberté, sous contrôle hormonal, rend l'individu capable de se reproduire ; la maîtrise de la procréation et la prévention protègent la santé.
n Puberté :: Ensemble des transformations physiques et psychologiques rendant possible la reproduction.
n Hormone :: Substance chimique produite par une glande, transportée par le sang, qui agit sur des organes cibles.
n Gonadotrophines :: Hormones hypophysaires (LH, FSH) qui stimulent les gonades.
n Gamètes :: Cellules reproductrices : spermatozoïdes chez l'homme, ovules chez la femme.
n Fécondation :: Rencontre d'un spermatozoïde et d'un ovule, donnant une cellule-œuf.
n Contraception :: Ensemble des méthodes visant à éviter une grossesse (pilule, préservatif, stérilet…).
n IST :: Infection sexuellement transmissible (VIH, syphilis, papillomavirus…).
e Croire que le préservatif est seulement contraceptif :: Il protège aussi des IST, ce que la pilule ne fait pas.
e Croire que la contraception est uniquement une affaire de femme :: Le préservatif masculin est une méthode partagée et responsable.
k puberté, hormone, gamète, fécondation, contraception, IST, consentement, prévention
` },
  {
    title: 'Agrosystèmes et sols', theme: 'Enjeux planétaires', map: ['mm-089', 'mm-090'],
    body: `
~Un agrosystème est un écosystème transformé par l'humain pour produire de la biomasse ; sa durabilité dépend de la gestion des sols et des intrants.
n Agrosystème :: Écosystème cultivé ou élevé, entretenu par l'humain pour produire des aliments ou de la biomasse.
n Biomasse :: Masse de matière vivante produite, exprimée souvent en matière sèche.
n Intrants :: Apports extérieurs : engrais, produits phytosanitaires, eau, aliment du bétail.
n Rendement :: Production obtenue par unité de surface ou par unité d'intrant.
n Sol :: Mélange de minéraux, d'humus, d'eau, d'air et d'organismes vivants ; support de la production.
n Érosion des sols :: Perte de la couche fertile par le ruissellement, le vent ou les pratiques culturales.
n Agriculture durable :: Pratiques préservant les sols, l'eau et la biodiversité (rotation, couverts, moindre labour).
e Croire qu'un agrosystème est naturel :: Il fonctionne grâce à des apports humains permanents.
k agrosystème, biomasse, intrant, rendement, sol, humus, érosion, agriculture durable
` },
]);
