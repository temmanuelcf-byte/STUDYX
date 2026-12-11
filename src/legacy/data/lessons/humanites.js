/* Français · Histoire-Géographie · SES */
import { buildLessons } from '../curriculum.js';

export const FR_LESSONS = buildLessons('fr', 'Lecture et langue', [
  {
    title: 'Le roman réaliste et naturaliste au XIXe siècle', theme: 'Le roman et le récit', map: ['mm-105'],
    body: `
~Le roman du XIXe siècle cherche à donner l'illusion du vrai : il observe la société, les milieux et les individus avec une précision quasi documentaire.
n Réalisme :: Mouvement littéraire qui vise la reproduction fidèle du réel, refusant l'idéalisation romantique.
n Naturalisme :: Prolongement scientifique du réalisme (Zola) : l'écrivain applique aux personnages les lois de l'hérédité et du milieu.
n Roman d'apprentissage :: Récit qui suit la formation d'un jeune héros, de l'illusion à la désillusion.
n Personnage réaliste :: Personnage ancré dans un milieu social daté, avec un métier, un corps, un langage propre.
n Point de vue du narrateur :: Le choix de la focalisation commande l'information donnée au lecteur.
e Croire que réalisme signifie vérité :: Le roman réaliste reste une construction : sélection, cadrage et effets de réel produisent l'illusion du vrai.
k réalisme, naturalisme, illusion du vrai, milieu, héros, Zola, Maupassant
` },
  {
    title: 'Narrateur, focalisations et temps du récit', theme: 'Le roman et le récit', map: ['mm-106', 'mm-107', 'mm-108'],
    body: `
~Un récit se définit par la voix qui raconte et par le point de vue adopté ; ces deux choix construisent le sens.
n Narrateur :: Instance qui raconte. Il n'est pas l'auteur ; il peut être interne (personnage) ou externe au récit.
n Focalisation interne :: Le lecteur sait ce que sait un personnage ; le récit passe par sa conscience.
n Focalisation externe :: Le lecteur voit les personnages de l'extérieur, sans accès à leurs pensées.
n Focalisation zéro :: Narrateur omniscient : il sait tout, y compris les pensées de tous les personnages.
n Schéma narratif :: Situation initiale, élément perturbateur, péripéties, résolution, situation finale.
n Temps du récit :: Imparfait (arrière-plan, description, habitude), passé simple (premier plan, actions de premier rang).
e Confondre auteur et narrateur :: Le narrateur est une construction textuelle ; son « je » n'est pas celui de l'écrivain.
k narrateur, focalisation, omniscient, schéma narratif, imparfait, passé simple, valeurs des temps
` },
  {
    title: 'Théâtre : comédie et tragédie classiques', theme: 'Le théâtre', map: ['mm-101', 'mm-102', 'mm-103'],
    body: `
~La comédie et la tragédie du XVIIe siècle obéissent à des codes précis : registres, personnages, dénouement et rapport au spectateur.
n Comédie :: Pièce qui provoque le rire et critique les mœurs ; elle se termine généralement heureusement (mariage).
n Tragédie classique :: Pièce où des héros de rang élevé, écrasés par la fatalité, affrontent un conflit sans issue.
n Catharsis :: Épuration des passions provoquée chez le spectateur par la pitié et la terreur tragiques.
n Fatalité :: Puissance (destin, dieux, passion) qui rend la catastrophe inévitable.
n Quiproquo :: Malentendu comique fondé sur la confusion des personnes ou des situations.
n Bienséance et vraisemblance :: Règles classiques : ne pas choquer le public, ne montrer que ce qui est crédible.
e Croire que la comédie est toujours légère :: Elle porte une critique sociale sérieuse (Molière).
k comédie, tragédie, catharsis, fatalité, quiproquo, bienséance, dénouement
` },
  {
    title: 'La parole théâtrale', theme: 'Le théâtre', map: ['mm-104'],
    body: `
~Au théâtre, tout passe par la parole et sa mise en scène : le texte est double, écrit pour être lu et pour être joué.
n Réplique :: Prise de parole d'un personnage, de longueur variable (mot, phrase, tirade).
n Tirade :: Longue réplique continue d'un personnage, souvent argumentative ou lyrique.
n Monologue :: Un personnage seul en scène se parle à lui-même ; il révèle sa conscience au spectateur.
n Aparté :: Réplique prononcée à part, entendue du public mais pas des autres personnages.
n Double énonciation :: La parole s'adresse à la fois aux personnages présents et aux spectateurs.
n Didascalie :: Indication scénique de l'auteur (décor, gestes, tons), non prononcée sur scène.
e Négliger les didascalies :: Elles portent la mise en scène et souvent le sens du jeu.
k réplique, tirade, monologue, aparté, double énonciation, didascalie
` },
  {
    title: 'Les registres littéraires', theme: 'Les genres et les registres', map: ['mm-097', 'mm-098', 'mm-099', 'mm-100'],
    body: `
~Un registre est l'effet produit sur le lecteur : rire, terreur, émotion, adhésion. Le repérer permet d'interpréter un texte.
n Registre comique :: Vise le rire : comique de mots, de gestes, de situation, de caractère, de mœurs.
n Registre tragique :: Implique la fatalité et l'impuissance d'un être écrasé par un destin qui le dépasse.
n Registre fantastique :: Un événement surnaturel surgit dans un cadre réaliste, et le lecteur hésite entre explication rationnelle et surnaturelle.
n Registre lyrique :: Exprime l'émotion personnelle et subjective, souvent à la première personne.
n Registre pathétique :: Suscite la compassion pour un personnage souffrant et innocent.
n Registre épique :: Amplifie les actions et les êtres, célèbre des exploits collectifs ou héroïques.
n Registre polémique :: Attaque avec violence un adversaire, une idée ou une institution.
k comique, tragique, fantastique, lyrique, pathétique, épique, polémique, satire
` },
  {
    title: 'Les figures de style', theme: 'Langue et style', map: ['mm-092', 'mm-093', 'mm-094', 'mm-095', 'mm-096'],
    body: `
~Une figure de style est un écart par rapport à l'usage ordinaire du langage ; elle produit un effet qu'il faut nommer puis interpréter.
n Comparaison :: Rapprochement de deux réalités à l'aide d'un outil de comparaison (comme, tel que).
n Métaphore :: Rapprochement de deux réalités sans outil de comparaison, par analogie implicite.
n Personnification :: Attribution de traits humains à une réalité non humaine.
n Antithèse :: Opposition de deux termes ou idées contraires dans un même énoncé.
n Oxymore :: Alliance de deux mots contradictoires dans le même groupe (obscure clarté).
n Hyperbole :: Exagération qui amplifie une idée.
n Litote :: Dire moins pour suggérer plus, souvent par une négation (va, je ne te hais point).
n Métonymie :: Remplacer un mot par un autre qui lui est lié logiquement (le contenu pour le contenant).
e Confondre métaphore et comparaison :: La comparaison a un outil (comme, tel que), la métaphore n'en a pas.
k figure de style, comparaison, métaphore, antithèse, oxymore, hyperbole, litote, métonymie
` },
  {
    title: 'Poésie et versification', theme: 'Poésie', map: ['mm-109', 'mm-110', 'mm-111'],
    body: `
~Le poème organise le langage par le rythme et les sonorités : compter les syllabes et repérer les rejets permet de lire la musique du vers.
n Vers :: Ligne de texte poétique, mesurée en syllabes ; l'alexandrin en compte 12, le décasyllabe 10, l'octosyllabe 8.
n Diérèse et synérèse :: Prononciation en deux syllabes d'une même voyelle (diérèse) ou en une seule (synérèse) selon le besoin du mètre.
n Strophe :: Groupe de vers séparé typographiquement : quatrain (4), tercet (3), distique (2).
n Rimes :: Échos sonores en fin de vers : plates (AABB), croisées (ABAB), embrassées (ABBA).
n Césure et hémistiche :: Coupe à la moitié d'un vers de douze syllabes, qui le partage en deux hémistiches.
n Enjambement :: Phrase qui continue sur le vers suivant, créant un effet de débordement.
n Allitération et assonance :: Répétition de consonnes (allitération) ou de voyelles (assonance).
e Compter le « e » muet en fin de vers :: On le compte devant une consonne, jamais devant une voyelle ni en fin de vers.
k vers, alexandrin, strophe, rime, enjambement, allitération, assonance, rythme
` },
  {
    title: 'La littérature d\u2019idées : convaincre et persuader', theme: 'Argumentation', map: ['mm-112', 'mm-113'],
    body: `
~Argumenter, c'est justifier une opinion par un raisonnement ; convaincre s'adresse à la raison, persuader s'adresse aux émotions.
n Thème et thèse :: Le thème est le sujet traité, la thèse la position défendue sur ce thème.
n Argument :: Idée générale censée justifier la thèse.
n Exemple :: Cas particulier qui illustre et renforce un argument.
n Convaincre :: Obtenir l'adhésion par un raisonnement logique, des faits et des démonstrations.
n Persuader :: Obtenir l'adhésion par l'émotion, l'image et l'implication du destinataire.
n Connecteur logique :: Mot ou groupe qui marque la cause, la conséquence, l'opposition ou l'addition entre les idées.
n Essai, fable et conte philosophique :: Formes de l'argumentation indirecte, qui avancent une critique sous le masque d'un récit.
e Confondre argument et exemple :: L'argument est une idée générale, l'exemple un cas concrets qui l'illustre.
k thèse, argument, exemple, convaincre, persuader, connecteur, argumentation indirecte
` },
  {
    title: 'Grammaire : classes et fonctions', theme: 'Langue', map: ['mm-116', 'mm-117', 'mm-118'],
    body: `
~La classe est la nature du mot (invariable ou variable) ; la fonction est son rôle dans la phrase. Une même classe peut remplir plusieurs fonctions.
n Classes grammaticales :: Nom, déterminant, adjectif, verbe, pronom, adverbe, préposition, conjonction.
n Sujet :: Fonction du mot qui commande l'accord du verbe ; on le trouve en posant « qui ? » devant le verbe.
n COD :: Complément d'objet direct, relié au verbe sans préposition.
n COI :: Complément d'objet indirect, relié au verbe par une préposition (à, de).
n Attribut du sujet :: Adjectif ou nom relié au sujet par un verbe d'état (être, sembler, paraître).
n Complément circonstanciel :: Indique les circonstances (temps, lieu, cause, manière) ; il est déplaçable et supprimable.
n Propositions :: Indépendante, principale, subordonnée (relative, conjonctive, interrogative indirecte).
e Confondre nature et fonction :: « Un nom sujet » : nom est la classe, sujet la fonction.
k classe grammaticale, fonction, sujet, COD, COI, attribut, circonstanciel, proposition
` },
  {
    title: 'Méthodologie du commentaire et de la dissertation', theme: 'Méthodes', map: ['mm-114', 'mm-115'],
    body: `
~Les deux exercices du bac exigent de construire une interprétation : un commentaire analyse un texte, une dissertation discute une question.
n Problématique :: Question centrale qui oriente l'analyse ; elle doit découler du texte ou du sujet.
n Plan du commentaire :: Deux ou trois axes, chacun appuyé sur des citations et des procédés nommés puis interprétés.
n Citation :: Extrait court entre guillemets, toujours expliqué : elle sert de preuve.
n Procédé littéraire :: Fait de style identifié (figure, temps verbal, ponctuation) et mis en relation avec un effet.
n Dissertation :: Introduction (accroche, définition, problématique, plan), développement argumenté avec exemples littéraires, conclusion.
n Relecture :: Vérification de l'orthographe, de la cohérence et du respect du temps imparti.
e Paraphraser au lieu d'analyser :: Décrire ce que dit le texte ne suffit pas : il faut expliquer comment il le dit et pourquoi.
k problématique, plan, axe, citation, procédé, commentaire, dissertation, méthode
` },
  {
    title: 'Méthodologie de l\u2019oral', theme: 'Méthodes', map: ['mm-120'],
    body: `
~L'oral évalue une lecture, une analyse et une prise de parole : la préparation du support compte autant que l'élocution.
n Lecture expressive :: Lecture préparée, avec respect de la ponctuation, du rythme et des intentions du texte.
n Présentation du texte :: Auteur, date, œuvre, contexte et place de l'extrait — présentés brièvement.
n Argumentation orale :: Annonce d'une idée, preuve textuelle, interprétation, enchaînement clair.
n Gestion du temps :: Temps de préparation et temps de passage répartis entre lecture, analyse et entretien.
n Élocution :: Débit posé, articulation, regard vers le jury, gestion des silences.
e Réciter par cœur :: Un oral réussi explique et justifie, il ne déclame pas un texte appris.
k oral, lecture expressive, contexte, élocution, entretien, gestion du temps
` },
]);

export const HG_LESSONS = buildLessons('hg', 'Histoire', [
  {
    title: 'La Méditerranée antique : cités et empires', theme: 'Histoire', map: ['mm-121'],
    body: `
~Entre le VIIIe siècle av. J.-C. et le Ve siècle apr. J.-C., la Méditerranée est un espace d'échanges structuré par des cités et des empires.
n Cité-État :: Ville et territoire alentour disposant de ses propres institutions et de sa propre armée (Athènes).
n Empire :: Ensemble de populations soumises à un pouvoir central qui impose son administration et son droit (Rome).
n Colonisation grecque :: Installation de colonies grecques sur tout le pourtour méditerranéen, du VIIIe au VIe siècle av. J.-C.
n Échanges méditerranéens :: Circulation de biens (blé, vin, huile), de personnes (merceneurs, esclaves) et de savoirs.
n Héritages :: Institutions, arts, sciences et langues transmis par les Grecs et les Romains à l'Europe.
e Croire que la Méditerranée antique est un monde unifié :: Elle est au contraire morcelée en centaines de cités concurrentes.
k cité, empire, colonisation, échanges, héritage, Méditerranée
` },
  {
    title: 'Athènes : une démocratie limitée', theme: 'Histoire', map: ['mm-122'],
    body: `
~Athènes invente au Ve siècle av. J.-C. un régime où les citoyens votent eux-mêmes les lois — mais la citoyenneté y est très restreinte.
n Démocratie directe :: Les citoyens participent directement aux décisions à l'Ecclésia (assemblée du peuple).
n Citoyen athénien :: Homme libre, majeur, né de parents athéniens, inscrit dans un dème.
n Boulè :: Conseil des 500 qui prépare les lois soumises à l'assemblée.
n Exclusions :: Femmes, métèques (étrangers résidents) et esclaves sont exclus de la cité politique.
n Misthos :: Indemnité versée pour permettre aux plus pauvres de participer à la vie politique.
n Thalassocratie :: Puissance fondée sur la maîtrise de la mer, avec la flotte et la ligue de Délos.
e Croire que tous les habitants votent :: Moins d'un habitant sur dix est citoyen à part entière.
k démocratie, Ecclésia, Boulè, citoyen, métèque, esclave, ligue de Délos
` },
  {
    title: 'Rome : de la République à l\u2019Empire', theme: 'Histoire', map: ['mm-123'],
    body: `
~Rome construit une citoyenneté progressive et une administration capable d'intégrer les peuples conquis : c'est la clé de la romanisation.
n République romaine :: Régime où le pouvoir est partagé entre consuls, Sénat et magistrats (509 – 27 av. J.-C.).
n Citoyenneté romaine :: D'abord réservée, elle est étendue par étapes jusqu'à l'édit de Caracalla (212 apr. J.-C.).
n Romanisation :: Diffusion du droit, de la langue latine, de l'urbanisme et des modes de vie romains dans les provinces.
n Empire :: Régime impérial instauré par Auguste en 27 av. J.-C., fondé sur l'armée et le culte impérial.
n Pax Romana :: Longue période de stabilité intérieure dans l'Empire, des années 27 av. J.-C. au IIe siècle.
e Croire que romanisation = latinisation totale :: Les cultures locales subsistent ; les identités sont mixtes.
k République, Empire, citoyenneté, romanisation, Auguste, édit de Caracalla
` },
  {
    title: 'La Méditerranée médiévale : trois mondes en contact', theme: 'Histoire', map: ['mm-124', 'mm-125', 'mm-126'],
    body: `
~Du XIe au XIIIe siècle, la Méditerranée est partagée entre Occident chrétien, monde byzantin et mondes musulmans, reliés par le commerce et les conflits.
n Occident chrétien :: Ensemble des royaumes d'Europe de l'Ouest placés sous l'autorité de la papauté.
n Empire byzantin :: Héritier de l'Empire romain d'Orient, de capitale Constantinople, de religion chrétienne orthodoxe.
n Mondes musulmans :: Espaces dirigés par des califats et sultanats, unis par l'arabe et l'islam, mais politiquement divisés.
n Constantinople :: Carrefour commercial et politique majeur entre Europe et Asie.
n Circulation des savoirs :: Traductions de textes grecs et arabes, diffusion de la numération, de la médecine et de l'astronomie.
e Parler d'un islam unique :: Les mondes musulmans sont pluriels et souvent rivaux.
k byzantin, orthodoxe, califat, Constantinople, commerce, savoirs, Méditerranée médiévale
` },
  {
    title: 'Renaissance et humanisme', theme: 'Histoire', map: ['mm-130', 'mm-131'],
    body: `
~Aux XVe et XVIe siècles, l'Europe redécouvre l'Antiquité et place l'humain au centre de la connaissance.
n Renaissance :: Mouvement artistique et intellectuel de renouveau fondé sur la relecture de l'Antiquité.
n Humanisme :: Courant qui étudie les textes anciens pour former un esprit critique et éduquer l'homme.
n Imprimerie :: Invention de Gutenberg (vers 1450) qui accélère considérablement la diffusion des idées.
n Mécénat :: Soutien financier des artistes par des princes ou des familles (Médicis).
n Perspective :: Technique de représentation de l'espace en trois dimensions sur une surface plane.
e Croire que la Renaissance rompt totalement avec le Moyen Âge :: Elle le prolonge et le réinterprète.
k Renaissance, humanisme, imprimerie, Antiquité, mécénat, perspective
` },
  {
    title: 'Réformes religieuses et conflits', theme: 'Histoire', map: ['mm-132'],
    body: `
~La remise en cause de l'Église catholique au XVIe siècle brise l'unité religieuse de l'Europe et déclenche des guerres.
n Protestantisme :: Courant chrétien issu de la Réforme, refusant l'autorité du pape et certaines pratiques catholiques.
n 95 thèses :: Texte de Luther (1517) critiquant le commerce des indulgences.
n Réforme catholique :: Réaction de l'Église romaine (concile de Trente) qui réaffirme les dogmes et réforme les pratiques.
n Édit de Nantes :: Texte de Henri IV (1598) accordant une liberté de culte partielle aux protestants.
n Guerres de religion :: Affrontements civils et internationaux entre catholiques et protestants (1562-1598 en France).
e Confondre Réforme et Réforme catholique :: La première conteste le pape, la seconde le restaure.
k protestantisme, Luther, Calvin, indulgences, concile de Trente, édit de Nantes
` },
  {
    title: 'L\u2019État moderne et le modèle britannique', theme: 'Histoire', map: ['mm-133', 'mm-134', 'mm-135'],
    body: `
~Entre le XVe et le XVIIIe siècle, les monarchies européennes modernisent leur administration ; l'Angleterre invente en parallèle une monarchie limitée par le Parlement.
n État moderne :: Pouvoir centralisé disposant d'une administration, d'impôts permanents et d'une armée.
n Monarchie absolue :: Régime où le roi tient son pouvoir de Dieu et n'est pas soumis aux lois humaines (France, Louis XIV).
n Centralisation :: Concentration des décisions dans la capitale, avec intendants et fonctionnaires royaux.
n Monarchie parlementaire :: Régime où le pouvoir du roi est limité par un Parlement qui vote les lois et les impôts.
n Habeas corpus :: Loi anglaise (1679) protégeant la liberté individuelle contre l'arbitraire.
n Déclaration des droits (1689) :: Texte qui fonde la monarchie constitutionnelle anglaise après la Glorieuse Révolution.
e Croire que la monarchie absolue est une tyrannie :: Elle s'appuie sur un droit et des institutions, même si le roi détient la décision finale.
k État moderne, absolutisme, centralisation, Parlement, habeas corpus, Glorieuse Révolution
` },
  {
    title: 'Les Lumières', title2: '', theme: 'Histoire', map: ['mm-136'],
    body: `
~Au XVIIIe siècle, les philosophes des Lumières soumettent les croyances et les pouvoirs à la critique de la raison.
n Lumières :: Mouvement intellectuel européen du XVIIIe siècle fondé sur la raison, la tolérance et la liberté.
n Encyclopédie :: Œuvre collective (Diderot et d'Alembert, 1751-1772) qui diffuse les savoirs et l'esprit critique.
n Séparation des pouvoirs :: Proposition de Montesquieu : séparer les pouvoirs exécutif, législatif et judiciaire.
n Contrat social :: Idée rousseauiste selon laquelle la souveraineté appartient au peuple.
n Despotisme éclairé :: Réformes menées par certains monarques européens en s'appuyant sur les idées des Lumières.
e Croire que les Lumières sont une révolution :: Elles préparent les révolutions par la diffusion d'idées nouvelles.
k Lumières, raison, tolérance, Encyclopédie, séparation des pouvoirs, Montesquieu, Rousseau
` },
  {
    title: 'Sociétés et risques', theme: 'Géographie', map: ['mm-137'],
    body: `
~Un risque naît de la rencontre entre un aléa naturel ou technologique et une population vulnérable.
n Aléa :: Phénomène d'origine naturelle ou humaine susceptible de causer des dommages.
n Vulnérabilité :: Fragilité d'une société ou d'un territoire face à l'aléa (exposition, préparation, richesse).
n Risque :: Combinaison d'un aléa et d'une vulnérabilité : risque = aléa × vulnérabilité.
n Risque naturel :: Cyclone, séisme, tsunami, inondation, volcanisme, mouvement de terrain.
n Prévention :: Mesures de réduction du risque : cartographie, normes de construction, information, exercices.
e Croire que le risque est seulement naturel :: Le risque dépend autant des choix d'aménagement humains.
k aléa, vulnérabilité, risque, prévention, cyclone, Polynésie française
` },
  {
    title: 'Ressources naturelles et développement durable', theme: 'Géographie', map: ['mm-138'],
    body: `
~Les ressources naturelles sont inégalement réparties et leur exploitation transforme les territoires.
n Ressource naturelle :: Élément du milieu utilisé par les sociétés : eau, énergie, sols, minerais, biomasse.
n Ressource renouvelable :: Ressource reconstituée dans un délai court à l'échelle humaine (soleil, eau, vent, biomasse).
n Ressource non renouvelable :: Ressource dont le stock est limité (pétrole, charbon, certains minerais).
n Transition énergétique :: Passage progressif des énergies fossiles aux énergies bas carbone et renouvelables.
n Empreinte écologique :: Surface nécessaire pour produire les ressources consommées et absorber les déchets.
e Croire que renouvelable = sans impact :: Une ressource renouvelable peut être surexploitée et son aménagement transforme les milieux.
k ressource, renouvelable, transition énergétique, empreinte écologique, gestion durable
` },
  {
    title: 'Croissance démographique, développement et mobilités', theme: 'Géographie', map: ['mm-139', 'mm-140', 'mm-141', 'mm-142', 'mm-143'],
    body: `
~La population mondiale a été multipliée par sept en deux siècles ; les mobilités accompagnent ces inégalités de développement.
n Transition démographique :: Passage d'une natalité et d'une mortalité élevées à des niveaux faibles, en quatre étapes.
n Accroissement naturel :: Différence entre natalité et mortalité, éventuellement négative (vieillissement).
n IDH :: Indice de développement humain combinant espérance de vie, scolarisation et revenu par habitant.
n Migration internationale :: Déplacement durable d'un individu d'un pays vers un autre pour des motifs économiques, politiques ou familiaux.
n Migration forcée :: Déplacement contraint par une guerre, une persécution ou une catastrophe.
n Tourisme :: Mobilité de loisirs qui pèse sur les territoires (littoraux, îles, hauts lieux patrimoniaux).
e Confondre croissance économique et développement :: Le PIB ne mesure ni la santé ni l'éducation ni les inégalités.
k transition démographique, IDH, migration, tourisme, développement, inégalités
` },
  {
    title: 'Les territoires français et ultra-marins', theme: 'Géographie', map: ['mm-144', 'mm-145'],
    body: `
~La France est un territoire multipolaire : métropole densément maillée et territoires ultramarins dispersés sur trois océans.
n Territoire ultramarin :: territoire français situé hors d'Europe : DROM et collectivités d'outre-mer, dont la Polynésie française.
n ZEE :: Zone économique exclusive : eaux où l'État exerce des droits économiques (200 milles marins).
n Littoralisation :: Concentration des populations et des activités sur les côtes.
n Métropolisation :: Concentration des activités et des pouvoirs dans les grandes villes.
n Enclavement :: Situation d'un territoire mal desservi par les transports.
e Croire que l'outre-mer est uniforme :: Statuts, tailles, climats et économies sont très différents.
k outre-mer, Polynésie française, ZEE, littoralisation, métropolisation, enclavement
` },
]);

export const SES_LESSONS = buildLessons('ses', 'Économie', [
  {
    title: 'La production et les organisations productives', theme: 'Économie', map: ['mm-146', 'mm-147', 'mm-148'],
    body: `
~Produire, c'est créer des biens et des services destinés à satisfaire des besoins ; cette activité est assurée par des organisations aux logiques différentes.
n Science économique :: Science sociale qui étudie la production, la répartition et la consommation de richesses rares.
n Sociologie :: Science sociale qui étudie les comportements sociaux, les groupes et les institutions.
n Production marchande :: Bien ou service vendu à un prix couvrant au moins une partie des coûts, destiné à être vendu sur un marché.
n Production non marchande :: Service fourni gratuitement ou quasi gratuitement, financé par les prélèvements obligatoires.
n Entreprise :: Organisation qui produit des biens ou services marchands dans le but de réaliser un profit.
n Administration publique :: Organisation qui fournit des services non marchands et redistribue des revenus.
n Association :: Organisation sans but lucratif au service de ses membres ou de la collectivité.
e Croire que seule l'entreprise produit :: Les administrations et les associations produisent aussi des services.
k production, bien, service, marchand, non marchand, entreprise, association, administration
` },
  {
    title: 'Facteurs de production et valeur ajoutée', theme: 'Économie', map: ['mm-149', 'mm-150', 'mm-151'],
    body: `
~La combinaison des facteurs travail et capital produit une valeur ajoutée, mesure de la richesse effectivement créée.
n Facteur travail :: Main-d'œuvre utilisée, en quantité (heures travaillées) et en qualité (qualification).
n Facteur capital :: Moyens de production durables (machines, bâtiments) et consommations intermédiaires.
n Consommations intermédiaires :: Biens et services détruits ou transformés lors de la production.
n Valeur ajoutée :: Production − consommations intermédiaires ; elle mesure la richesse créée par l'organisation.
n PIB :: Somme des valeurs ajoutées produites sur un territoire pendant une période.
n Productivité :: Rapport entre la production et les moyens employés (heures travaillées, capital).
e Croire que le chiffre d'affaires est la richesse créée :: Le chiffre d'affaires inclut les consommations intermédiaires ; seule la valeur ajoutée mesure la création.
k travail, capital, consommations intermédiaires, valeur ajoutée, PIB, productivité
` },
  {
    title: 'Le marché : offre, demande et prix', theme: 'Économie', map: ['mm-153', 'mm-154'],
    body: `
~Le marché coordonne des offreurs et des demandeurs par le prix ; l'équilibre s'y établit par ajustement des quantités.
n Marché :: Lieu réel ou abstrait de rencontre entre offre et demande d'un bien ou d'un service.
n Offre :: Quantité que les vendeurs sont prêts à vendre à chaque prix ; elle croît avec le prix.
n Demande :: Quantité que les acheteurs sont prêts à acheter à chaque prix ; elle décroît quand le prix augmente.
n Prix d'équilibre :: Prix pour lequel la quantité offerte égale la quantité demandée.
n Excédent et pénurie :: Excès d'offre quand le prix est trop élevé, excès de demande quand il est trop bas.
e Croire que le prix est fixé arbitrairement :: Il résulte d'une confrontation, sauf monopole ou réglementation.
k marché, offre, demande, prix d'équilibre, pénurie, excédent
` },
  {
    title: 'Croissance, revenus et inégalités', theme: 'Économie', map: ['mm-152', 'mm-155'],
    body: `
~La croissance mesure l'augmentation de la production ; sa répartition entre revenus du travail et du capital détermine les inégalités.
n Croissance économique :: Augmentation durable du PIB en volume sur une période.
n Taux de croissance :: Variation relative du PIB entre deux dates, en pourcentage.
n Revenu primaire :: Revenu issu de la participation directe à la production (salaires, profits).
n Redistribution :: Ensemble des prélèvements et prestations qui modifient la répartition primaire des revenus.
n Niveau de vie :: Quantité de biens et services qu'un ménage peut consommer, mesurée par le revenu disponible par unité de consommation.
e Comparer des PIB sans tenir compte de la population :: On utilise le PIB par habitant et en parité de pouvoir d'achat.
k croissance, PIB, revenus, redistribution, inégalités, niveau de vie
` },
  {
    title: 'Socialisation et instances de socialisation', theme: 'Sociologie', map: ['mm-156', 'mm-157', 'mm-158'],
    body: `
~La socialisation est le processus par lequel un individu intériorise les normes et valeurs de sa société.
n Normes :: Règles de conduite, formelles ou informelles, qui orientent les comportements.
n Valeurs :: Idéaux et principes partagés qui fondent les normes d'une société.
n Socialisation primaire :: Socialisation de l'enfance, assurée d'abord par la famille.
n Socialisation secondaire :: Socialisation qui se poursuit à l'âge adulte (école, travail, groupes).
n Instance de socialisation :: Groupe ou institution qui transmet normes et valeurs (famille, école, pairs, médias).
n Socialisation différenciée :: Socialisation distincte selon le milieu social ou le genre.
e Croire que la socialisation s'arrête à l'enfance :: Elle se poursuit toute la vie et se reconfigure.
k normes, valeurs, socialisation, instances, genre, milieu social
` },
  {
    title: 'Pouvoir politique et démocratie', theme: 'Science politique', map: ['mm-159', 'mm-160'],
    body: `
~Le pouvoir politique organise la société ; la démocratie se définit par la participation des citoyens et la limitation des pouvoirs.
n État :: Institution qui détient le pouvoir souverain sur un territoire et une population.
n Légitimité :: Reconnaissance du droit à exercer le pouvoir par ceux qui y sont soumis.
n Démocratie :: Régime où le pouvoir appartient au peuple, exercé par élection et par le respect des droits.
n État de droit :: État dans lequel les gouvernants sont soumis aux règles juridiques.
n Séparation des pouvoirs :: Distinction des pouvoirs exécutif, législatif et judiciaire, garantie contre l'arbitraire.
n Participation politique :: Vote, engagement associatif ou militant, action collective.
e Croire que voter suffit à définir la démocratie :: L'État de droit, les contre-pouvoirs et les libertés sont aussi nécessaires.
k État, légitimité, démocratie, État de droit, séparation des pouvoirs, participation
` },
]);
