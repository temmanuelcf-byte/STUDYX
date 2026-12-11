/* Anglais · Chinois · SNT · EPS — Seconde */
import { buildLessons } from '../curriculum.js';

export const EN_LESSONS = buildLessons('en', 'Grammar & skills', [
  {
    title: 'Present simple & present continuous', theme: 'Grammaire', map: ['mm-161', 'mm-162'],
    body: `
~Le present simple exprime l'habitude et les vérités générales ; le present continuous décrit ce qui se passe en ce moment.
n Present simple :: Base verbale (+ s à la 3e personne du singulier) pour les habitudes, goûts et vérités générales.
n Present continuous :: be + verbe-ing pour une action en cours, temporaire ou une situation évolutive.
n Marqueurs du present simple :: every day, usually, often, never, on Mondays.
n Marqueurs du continuous :: now, right now, at the moment, today, these days.
n Négation :: do/does not + base verbale (simple) ; be + not + verbe-ing (continuous).
n Verbes d'état :: like, know, believe, want se conjuguent rarement au continuous.
x She works in Papeete every day. / She is working from home today.
e Oublier le -s à la 3e personne :: He play ≠ He plays : au present simple, la 3e personne du singulier prend un -s.
e Utiliser le continuous avec un verbe d'état :: « I am knowing » est incorrect : on dit « I know ».
k present simple, continuous, habitude, -ing, 3e personne, marqueurs
` },
  {
    title: 'Past simple & past continuous', theme: 'Grammaire', map: ['mm-163', 'mm-164'],
    body: `
~Le past simple raconte des actions terminées ; le past continuous installe un décor ou une action en cours interrompue dans le passé.
n Past simple :: Verbe + -ed (réguliers) ou forme irrégulière, pour une action achevée à une date passée.
n Past continuous :: was/were + verbe-ing, pour une action en cours dans le passé.
n Interruption :: when + past simple interrompt une action au past continuous (while + past continuous).
n Did :: Auxiliaire du past simple pour les questions et la négation ; le verbe reprend alors sa forme de base.
n Marqueurs temporels :: yesterday, last week, in 2019, two days ago, then, at that moment.
x I was watching the sunset when the phone rang.
e Utiliser did avec une forme passée :: « Did you went? » est incorrect : on dit « Did you go? ».
e Confondre les deux temps :: Le past continuous ne raconte pas une succession d'actions terminées, il pose un contexte.
k past simple, past continuous, irrégulier, did, when, while
` },
  {
    title: 'Present perfect', theme: 'Grammaire', map: ['mm-165'],
    body: `
~Le present perfect relie le passé au présent : expérience vécue, action dont le résultat compte maintenant.
n Present perfect :: have/has + participe passé, sans date précise ; le moment de l'action importe peu.
n Since et for :: since + point de départ (since 2020), for + durée (for three years).
n Ever et never :: ever dans les questions (Have you ever…?), never pour une expérience nulle.
n Yet et already :: yet dans les négations et questions, already pour une action déjà accomplie.
n Différence avec le past simple :: past simple = date passée et terminée ; present perfect = lien avec le présent.
f \\text{I have lived in Tahiti for five years.}
x I have lost my keys. (résultat présent : je ne les ai pas) / I lost my keys yesterday. (date passée)
e Traduire le passé composé systématiquement par le present perfect :: « J'ai vu ce film hier » ⇒ I saw this film yesterday.
e Utiliser le present perfect avec une date passée :: « I have seen him yesterday » est incorrect.
k present perfect, participe passé, since, for, yet, already, expérience
` },
  {
    title: 'Exprimer le futur et les modaux', theme: 'Grammaire', map: ['mm-166', 'mm-167'],
    body: `
~Le futur se dit de trois façons principales, et les modaux nuancent la capacité, l'obligation et la probabilité.
n Will :: Décision spontanée, promesse ou prédiction sans preuve.
n Be going to :: Intention planifiée ou prédiction appuyée sur des indices visibles.
n Present continuous futur :: Rendez-vous déjà fixé (I'm meeting her tomorrow).
n Can / could :: Capacité au présent / au passé ; could sert aussi à la politesse.
n Must / have to :: Obligation ; mustn't = interdiction, don't have to = absence d'obligation.
n Should :: Conseil ; may / might : probabilité (might = moins sûr).
x Look at those clouds — it is going to rain. / I'll help you with that bag.
e Confondre mustn't et don't have to :: mustn't = interdit, don't have to = pas nécessaire.
e Ajouter to après un modal :: « I must to go » est incorrect : must go.
k will, going to, modal, must, should, might, obligation, interdiction
` },
  {
    title: 'Comparatifs, superlatifs et questions', theme: 'Grammaire', map: ['mm-168', 'mm-169', 'mm-170', 'mm-171'],
    body: `
~Les comparatifs comparent deux éléments, les superlatifs situent un élément par rapport à tout un groupe.
n Comparatif court :: adjectif + -er + than (bigger than).
n Comparatif long :: more + adjectif + than (more interesting than).
n Égalité et infériorité :: as … as (égalité), less … than (infériorité).
n Superlatif :: the + adjectif + -est ou the most + adjectif (the biggest, the most beautiful).
n Formes irrégulières :: good → better → the best ; bad → worse → the worst ; far → further → the furthest.
n Questions en WH- :: who, what, where, when, why, how + auxiliaire + sujet + verbe.
x This exercise is easier than the last one. It is the easiest of all.
e Doubler le comparatif :: « more better » est incorrect : either better or more + adjectif.
e Oublier l'auxiliaire dans les questions :: Where did you go? et non Where you went?
k comparatif, superlatif, than, the most, WH-questions, irréguliers
` },
  {
    title: 'Vocabulary, writing & speaking', theme: 'Compétences', map: ['mm-172', 'mm-173', 'mm-174', 'mm-175'],
    body: `
~Les épreuves évaluent la capacité à organiser un propos et à mobiliser un lexique précis sur des thèmes du quotidien.
n Linking words :: Mots de liaison : moreover, however, therefore, for example, finally.
n Structure d'un paragraphe :: Idée directrice, argument, exemple, conclusion partielle.
n Vocabulaire thématique :: School, family, travel, society, technology, environment.
n Élocution :: Prononciation claire, accent tonique, débit régulier, hésitations limitées.
n Donner son opinion :: In my opinion…, I reckon…, I'm convinced that…, on the one hand / on the other hand.
e Traduire mot à mot :: Le français et l'anglais n'ont pas la même syntaxe : penser la structure anglaise (sujet + verbe + complément).
k linking words, paragraph, opinion, vocabulary, pronunciation, essay
` },
]);

export const ZH_LESSONS = buildLessons('zh', '汉语 · 中文', [
  {
    title: 'Pinyin, tons et salutations', theme: 'Bases', map: ['mm-176', 'mm-177'],
    body: `
~Le chinois mandarin est une langue à tons : la hauteur de la voix change le sens du mot. Le pinyin note la prononciation.
n Quatre tons :: 1er ton haut et plat (mā), 2e montant (má), 3e descendant puis montant (mǎ), 4e descendant net (mà).
n Ton neutre :: Syllabe courte et légère, sans contour marqué (ma dans 吗).
n Pinyin :: Système de transcription phonétique du chinois en lettres latines, avec les tons notés par des accents.
n 你好 (nǐ hǎo) :: Bonjour — littéralement « toi bien ».
n 谢谢 (xièxie) :: Merci.
n 再见 (zàijiàn) :: Au revoir.
n 对不起 (duìbuqǐ) :: Pardon / excuse-moi.
e Oublier les tons :: « mā » (maman) et « mǎ » (cheval) sont deux mots différents ; un ton erroné change le sens.
k pinyin, ton, mandarin, salutation, nǐ hǎo, xièxie
` },
  {
    title: 'Se présenter, famille et nombres', theme: 'Vocabulaire', map: ['mm-178', 'mm-179', 'mm-180'],
    body: `
~Se présenter repose sur des structures simples : 我叫 (je m'appelle), 我是 (je suis), 我住在 (j'habite).
n 我叫 (wǒ jiào) :: Je m'appelle…
n 我是 (wǒ shì) :: Je suis… (identité, nationalité, profession)
n 我住在 (wǒ zhù zài) :: J'habite à…
n 我今年…岁 (wǒ jīnnián…suì) :: J'ai … ans cette année.
n 爸爸 / 妈妈 (bàba / māma) :: Papa / maman.
n 哥哥 / 弟弟 (gēge / dìdi) :: Grand frère / petit frère.
n 姐姐 / 妹妹 (jiějie / mèimei) :: Grande sœur / petite sœur.
n Nombres :: 一 yī (1), 二 èr (2), 三 sān (3), 十 shí (10), 百 bǎi (100), 千 qiān (1000), 万 wàn (10 000).
x 我叫安娜，我是法国人，我住在塔希提。(Je m'appelle Anna, je suis française, j'habite à Tahiti.)
e Confondre 二 et 两 :: Devant un classificateur ou pour « deux personnes », on emploie 两 (liǎng).
k présentation, famille, nombres, wǒ jiào, liǎng
` },
  {
    title: 'Dates, heure et école', theme: 'Vocabulaire', map: ['mm-181', 'mm-182', 'mm-183'],
    body: `
~Le chinois exprime la date du plus grand au plus petit : année, mois, jour, puis heure.
n 年 / 月 / 日 (nián / yuè / rì) :: Année / mois / jour.
n 星期 (xīngqī) :: Semaine : 星期一 = lundi … 星期日/天 = dimanche.
n 今天 / 明天 / 昨天 :: Aujourd'hui / demain / hier.
n 点 / 分 (diǎn / fēn) :: Heure / minute : 三点十分 = 3 h 10.
n 上午 / 下午 / 晚上 :: Matin / après-midi / soir.
n 学校 / 老师 / 学生 :: École / professeur / élève.
n 学习 / 课 (xuéxí / kè) :: Étudier / cours.
x 今天是2026年11月26日，星期四。(Aujourd'hui, c'est le jeudi 26 novembre 2026.)
e Placer l'heure après le sujet et avant le verbe :: 我下午三点上课 (j'ai cours à 15 h), jamais après le verbe.
k date, heure, école, xīngqī, diǎn, fēn
` },
  {
    title: 'Nourriture, activités et loisirs', theme: 'Vocabulaire', map: ['mm-184', 'mm-185', 'mm-186'],
    body: `
~Le lexique du quotidien permet de raconter sa journée, de commander et de parler de ses loisirs.
n 米饭 / 面条 :: Riz cuit / nouilles.
n 水 / 茶 / 水果 :: Eau / thé / fruits.
n 吃 / 喝 (chī / hē) :: Manger / boire.
n 起床 / 睡觉 :: Se lever / dormir.
n 吃饭 / 看书 :: Manger (un repas) / lire.
n 运动 / 足球 / 跑步 / 游泳 :: Sport / football / course / natation.
n 音乐 (yīnyuè) :: Musique.
x 我每天七点起床，八点吃饭。(Je me lève à 7 h chaque jour et je mange à 8 h.)
e Confondre 吃 et 喝 :: 吃 pour ce qui se mange (solide), 喝 pour ce qui se boit.
k nourriture, activités, sports, chī, hē, yùndòng
` },
  {
    title: 'Grammaire, négation et questions', theme: 'Grammaire', map: ['mm-187', 'mm-188', 'mm-189', 'mm-190'],
    body: `
~Le chinois suit l'ordre sujet-verbe-objet et marque la négation et l'interrogation par des particules.
n Ordre des mots :: Sujet + verbe + objet : 我喝水 (je bois de l'eau).
n 是 (shì) :: Verbe « être » (identification) ; il se nie par 不是.
n 有 (yǒu) :: « avoir » ; sa négation est 没有 et non 不有.
n 的 (de) :: Particule de possession ou de détermination (我的书 = mon livre).
n 了 (le) :: Marque l'accompli ou un changement d'état.
n 不 (bù) :: Négation du présent et de l'habitude ; 没(有) nie l'accompli et 有.
n Question en 吗 (ma) :: On ajoute 吗 en fin de phrase pour transformer une affirmation en question fermée.
n Mots interrogatifs :: 什么 (quoi), 谁 (qui), 哪儿 (où), 为什么 (pourquoi), 怎么 (comment).
n Classificateurs :: 个 (général), 本 (livres), 张 (feuilles, tables), 只 (animaux) : obligatoires entre nombre et nom.
x 你叫什么名字？我叫李明。 (Comment t'appelles-tu ? Je m'appelle Li Ming.)
e Utiliser 不是 pour 有 :: La négation de 有 est toujours 没有.
e Oublier le classificateur :: On dit 三个人 (trois personnes) et non 三人 dans la langue courante.
k ordre des mots, 是, 有, 的, 了, 吗, négation, classificateur
` },
]);

export const SNT_LESSONS = buildLessons('snt', 'Sciences numériques', [
  {
    title: 'Internet et le Web', theme: 'Internet', map: ['mm-191', 'mm-192'],
    body: `
~Internet est un réseau de réseaux ; le Web est un service qui utilise ce réseau pour publier et consulter des pages.
n Internet :: Réseau mondial de réseaux interconnectés échangeant des paquets grâce au protocole IP.
n Adresse IP :: Identifiant numérique attribué à une machine sur un réseau.
n DNS :: Service qui traduit un nom de domaine en adresse IP.
n Paquet :: Fragment de données transmis indépendamment, réassemblé à l'arrivée.
n Routeur :: Équipement qui achemine les paquets entre réseaux.
n URL :: Adresse d'une ressource : protocole, nom de domaine, chemin.
n HTTP / HTTPS :: Protocole de transfert des pages Web ; HTTPS ajoute le chiffrement (TLS).
e Confondre Internet et Web :: Internet existe sans le Web (courriel, jeux en réseau) ; le Web est l'un de ses services.
k internet, IP, DNS, paquet, routeur, URL, HTTP, HTTPS
` },
  {
    title: 'HTML, CSS et données structurées', theme: 'Web et données', map: ['mm-193', 'mm-195'],
    body: `
~Une page Web est un document structuré par HTML et mis en forme par CSS ; les données peuvent être décrites par des formats structurés.
n Balise HTML :: Élément délimitant une partie du document (h1, p, a, img, ul).
n Structure d'une page :: html, head (métadonnées), body (contenu visible).
n CSS :: Langage de mise en forme : sélecteurs, propriétés, valeurs.
n Sélecteur CSS :: Cible un élément par sa balise, sa classe (.nom) ou son identifiant (#nom).
n Accessibilité :: Attributs alt, contrastes suffisants, structure de titres cohérente, navigation au clavier.
n Données structurées :: Description d'un ensemble d'enregistrements avec des descripteurs et des valeurs.
n CSV et JSON :: Formats d'échange : CSV (tableau séparé par des virgules), JSON (objets clé-valeur).
e Confondre HTML et CSS :: HTML donne la structure, CSS l'apparence ; aucun ne remplace l'autre.
k HTML, CSS, balise, sélecteur, accessibilité, CSV, JSON, métadonnées
` },
  {
    title: 'Réseaux sociaux et graphes', theme: 'Réseaux sociaux', map: ['mm-194'],
    body: `
~Un réseau social se modélise par un graphe : des sommets (comptes) reliés par des arêtes (relations).
n Graphe :: Ensemble de sommets reliés par des arêtes, orientées ou non.
n Degré d'un sommet :: Nombre de relations qui le relient aux autres.
n Graphe orienté :: Relations asymétriques : suivre quelqu'un ne signifie pas qu'il vous suit.
n Recommandation :: Algorithme proposant des contenus ou des contacts à partir des liens et des comportements.
n Bulle de filtrage :: Enfermement progressif dans des contenus convergents, dus à la personnalisation.
n Données personnelles :: Toute information permettant d'identifier une personne, protégée par le RGPD.
e Croire que tout est gratuit :: Les services se rémunèrent par la publicité ciblée, donc par nos données.
k graphe, sommet, arête, degré, recommandation, données personnelles, RGPD
` },
  {
    title: 'Localisation, cartographie et photographie numérique', theme: 'Données', map: ['mm-196', 'mm-197'],
    body: `
~Les coordonnées géographiques et les images numériques sont des données : les comprendre permet d'en maîtriser les usages.
n Latitude et longitude :: Angles en degrés qui repèrent un point sur le globe (latitude : nord/sud, longitude : est/ouest).
n GPS :: Système de positionnement par mesure du temps de trajet des signaux de satellites.
n Géolocalisation :: Détermination d'une position, souvent par GPS ou par les réseaux (Wi-Fi, antennes).
n Pixel :: Plus petit élément d'une image numérique, porteur d'une couleur.
n Résolution :: Nombre de pixels d'une image (largeur × hauteur) ou densité en points par pouce.
n Codage RVB :: Couleur codée par trois canaux rouge, vert, bleu, chacun de 0 à 255.
n Métadonnées d'une image :: Données associées (date, appareil, coordonnées GPS) parfois sensibles.
e Croire qu'une photo est anonyme :: Les métadonnées EXIF peuvent révéler le lieu et l'heure de la prise de vue.
k latitude, longitude, GPS, pixel, résolution, RVB, EXIF, métadonnées
` },
  {
    title: 'Informatique embarquée et Python', theme: 'Programmation', map: ['mm-198', 'mm-199'],
    body: `
~Un système embarqué associe capteurs, actionneurs et programme ; Python permet d'écrire et de tester des algorithmes.
n Système embarqué :: Système informatique intégré à un objet pour assurer une fonction précise.
n Capteur :: Dispositif qui convertit une grandeur physique en signal exploitable (température, lumière, distance).
n Actionneur :: Dispositif qui convertit un signal en action physique (moteur, LED, relais).
n Microcontrôleur :: Puce programmable qui exécute un programme et pilote les entrées-sorties.
n Variable et affectation :: En Python, x = 5 affecte la valeur 5 ; == teste l'égalité.
n Boucle bornée :: for i in range(n) répète n fois un bloc d'instructions.
n Condition :: if / elif / else : exécution conditionnelle selon un test booléen.
n Fonction :: Bloc d'instructions nommé et réutilisable, souvent avec paramètres et valeur de retour.
e Confondre = et == :: = affecte, == compare.
e Oublier l'indentation :: En Python, l'indentation (4 espaces) définit les blocs : c'est une syntaxe, pas une décoration.
k embarqué, capteur, actionneur, microcontrôleur, Python, boucle, condition, fonction
` },
  {
    title: 'Cybersécurité et bonnes pratiques', theme: 'Cybersécurité', map: ['mm-200'],
    body: `
~La sécurité numérique repose sur quelques principes simples appliqués avec rigueur : authentification forte, mises à jour, sauvegardes.
n Mot de passe robuste :: Long, unique par service, non devinable ; jamais réutilisé.
n Authentification multifacteur :: Association de plusieurs preuves d'identité (mot de passe + code temporaire).
n Hameçonnage :: Technique d'escroquerie qui pousse à livrer des informations confidentielles par un message trompeur.
n Rançongiciel :: Logiciel malveillant qui chiffre les données et exige un paiement.
n Chiffrement :: Transformation des données pour les rendre illisibles sans la clé.
n Sauvegarde :: Copie régulière des données, stockée séparément (règle 3-2-1).
e Croire qu'un antivirus suffit :: L'hygiène numérique (mises à jour, prudence, sauvegardes) est tout aussi déterminante.
k mot de passe, MFA, hameçonnage, rançongiciel, chiffrement, sauvegarde
` },
]);

export const EPS_LESSONS = buildLessons('eps', 'Activité physique', [
  {
    title: 'Préparation physique et progression', theme: 'Entraînement', map: [],
    body: `
~Progresser physiquement suppose une charge de travail régulière, progressive et adaptée, avec une récupération organisée.
n Endurance :: Capacité à maintenir un effort longtemps ; développée par des efforts continus à intensité modérée.
n VMA :: Vitesse maximale aérobie : vitesse atteinte quand la consommation d'oxygène est maximale.
n Gainage :: Renforcement profond de la sangle abdominale, qui protège le dos et stabilise le corps.
n Surcharge progressive :: Augmentation lente et régulière de la charge pour progresser sans se blesser.
n Récupération :: Temps de repos nécessaire pour reconstituer les réserves et réparer les tissus.
n Échauffement :: Préparation articulaire et cardio-musculaire avant l'effort (10 à 15 minutes).
x Un test de VMA (demi-Cooper ou navette) permet de fixer des allures d'entraînement personnalisées.
e Faire trop, trop vite :: La surcharge brutale est la première cause de blessure ; la progression doit rester faible par semaine.
k endurance, VMA, gainage, surcharge, récupération, échauffement
` },
  {
    title: 'Course à pied : allures et récupération', theme: 'Entraînement', map: [],
    body: `
~Courir vite n'est pas courir bien : l'allure, la respiration et la régularité déterminent la performance.
n Allure :: Temps par kilomètre (min/km) ; 5 min/km correspond à 12 km/h.
n Conversion allure / vitesse :: v (km/h) = 60 ÷ allure (min/km).
n Fractionné :: Alternance de phases rapides et de récupération pour développer la vitesse et la VO₂max.
n Foulée :: Attaque du sol, fréquence et amplitude ; une fréquence élevée réduit l'impact.
n Récupération active :: Effort très léger qui favorise l'élimination des déchets métaboliques.
f v=\\frac{60}{\\text{allure en min/km}}
m Convertir une allure en vitesse en divisant 60 par l'allure ; convertir l'inverse en divisant 60 par la vitesse.
x Allure de 6 min/km ⇒ 60/6 = 10 km/h ; 13 km/h ⇒ 60/13 ≈ 4 min 37 s par km.
e Confondre allure et vitesse :: L'une s'exprime en min/km, l'autre en km/h : ce sont des inverses.
k allure, vitesse, fractionné, foulée, récupération, VO2max
` },
]);
