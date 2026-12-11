/* STUDYX — données de référence vérifiées : tableau périodique, lexiques, dictionnaire, conjugaison */

/* Tableau périodique — [Z, symbole, nom, masse atomique, famille, période, groupe] */
const CAT = {
  al: 'Métal alcalin', ae: 'Métal alcalino-terreux', tr: 'Métal de transition', pt: 'Métal pauvre',
  ml: 'Métalloïde', nm: 'Non-métal', hg: 'Halogène', gn: 'Gaz noble', ln: 'Lanthanide', an: 'Actinide',
};
export const ELEMENTS = [
  [1, 'H', 'Hydrogène', 1.008, 'nm', 1, 1], [2, 'He', 'Hélium', 4.003, 'gn', 1, 18],
  [3, 'Li', 'Lithium', 6.94, 'al', 2, 1], [4, 'Be', 'Béryllium', 9.012, 'ae', 2, 2], [5, 'B', 'Bore', 10.81, 'ml', 2, 13],
  [6, 'C', 'Carbone', 12.011, 'nm', 2, 14], [7, 'N', 'Azote', 14.007, 'nm', 2, 15], [8, 'O', 'Oxygène', 15.999, 'nm', 2, 16],
  [9, 'F', 'Fluor', 18.998, 'hg', 2, 17], [10, 'Ne', 'Néon', 20.180, 'gn', 2, 18],
  [11, 'Na', 'Sodium', 22.990, 'al', 3, 1], [12, 'Mg', 'Magnésium', 24.305, 'ae', 3, 2], [13, 'Al', 'Aluminium', 26.982, 'pt', 3, 13],
  [14, 'Si', 'Silicium', 28.085, 'ml', 3, 14], [15, 'P', 'Phosphore', 30.974, 'nm', 3, 15], [16, 'S', 'Soufre', 32.06, 'nm', 3, 16],
  [17, 'Cl', 'Chlore', 35.45, 'hg', 3, 17], [18, 'Ar', 'Argon', 39.948, 'gn', 3, 18],
  [19, 'K', 'Potassium', 39.098, 'al', 4, 1], [20, 'Ca', 'Calcium', 40.078, 'ae', 4, 2], [21, 'Sc', 'Scandium', 44.956, 'tr', 4, 3],
  [22, 'Ti', 'Titane', 47.867, 'tr', 4, 4], [23, 'V', 'Vanadium', 50.942, 'tr', 4, 5], [24, 'Cr', 'Chrome', 51.996, 'tr', 4, 6],
  [25, 'Mn', 'Manganèse', 54.938, 'tr', 4, 7], [26, 'Fe', 'Fer', 55.845, 'tr', 4, 8], [27, 'Co', 'Cobalt', 58.933, 'tr', 4, 9],
  [28, 'Ni', 'Nickel', 58.693, 'tr', 4, 10], [29, 'Cu', 'Cuivre', 63.546, 'tr', 4, 11], [30, 'Zn', 'Zinc', 65.38, 'tr', 4, 12],
  [31, 'Ga', 'Gallium', 69.723, 'pt', 4, 13], [32, 'Ge', 'Germanium', 72.630, 'ml', 4, 14], [33, 'As', 'Arsenic', 74.922, 'ml', 4, 15],
  [34, 'Se', 'Sélénium', 78.971, 'nm', 4, 16], [35, 'Br', 'Brome', 79.904, 'hg', 4, 17], [36, 'Kr', 'Krypton', 83.798, 'gn', 4, 18],
  [37, 'Rb', 'Rubidium', 85.468, 'al', 5, 1], [38, 'Sr', 'Strontium', 87.62, 'ae', 5, 2], [39, 'Y', 'Yttrium', 88.906, 'tr', 5, 3],
  [40, 'Zr', 'Zirconium', 91.224, 'tr', 5, 4], [41, 'Nb', 'Niobium', 92.906, 'tr', 5, 5], [42, 'Mo', 'Molybdène', 95.95, 'tr', 5, 6],
  [43, 'Tc', 'Technétium', 98, 'tr', 5, 7], [44, 'Ru', 'Ruthénium', 101.07, 'tr', 5, 8], [45, 'Rh', 'Rhodium', 102.91, 'tr', 5, 9],
  [46, 'Pd', 'Palladium', 106.42, 'tr', 5, 10], [47, 'Ag', 'Argent', 107.87, 'tr', 5, 11], [48, 'Cd', 'Cadmium', 112.41, 'tr', 5, 12],
  [49, 'In', 'Indium', 114.82, 'pt', 5, 13], [50, 'Sn', 'Étain', 118.71, 'pt', 5, 14], [51, 'Sb', 'Antimoine', 121.76, 'ml', 5, 15],
  [52, 'Te', 'Tellure', 127.60, 'ml', 5, 16], [53, 'I', 'Iode', 126.90, 'hg', 5, 17], [54, 'Xe', 'Xénon', 131.29, 'gn', 5, 18],
  [55, 'Cs', 'Césium', 132.91, 'al', 6, 1], [56, 'Ba', 'Baryum', 137.33, 'ae', 6, 2],
  [57, 'La', 'Lanthane', 138.91, 'ln', 6, 3], [58, 'Ce', 'Cérium', 140.12, 'ln', 6, 3], [59, 'Pr', 'Praséodyme', 140.91, 'ln', 6, 3],
  [60, 'Nd', 'Néodyme', 144.24, 'ln', 6, 3], [61, 'Pm', 'Prométhium', 145, 'ln', 6, 3], [62, 'Sm', 'Samarium', 150.36, 'ln', 6, 3],
  [63, 'Eu', 'Europium', 151.96, 'ln', 6, 3], [64, 'Gd', 'Gadolinium', 157.25, 'ln', 6, 3], [65, 'Tb', 'Terbium', 158.93, 'ln', 6, 3],
  [66, 'Dy', 'Dysprosium', 162.50, 'ln', 6, 3], [67, 'Ho', 'Holmium', 164.93, 'ln', 6, 3], [68, 'Er', 'Erbium', 167.26, 'ln', 6, 3],
  [69, 'Tm', 'Thulium', 168.93, 'ln', 6, 3], [70, 'Yb', 'Ytterbium', 173.05, 'ln', 6, 3], [71, 'Lu', 'Lutécium', 174.97, 'ln', 6, 3],
  [72, 'Hf', 'Hafnium', 178.49, 'tr', 6, 4], [73, 'Ta', 'Tantale', 180.95, 'tr', 6, 5], [74, 'W', 'Tungstène', 183.84, 'tr', 6, 6],
  [75, 'Re', 'Rhénium', 186.21, 'tr', 6, 7], [76, 'Os', 'Osmium', 190.23, 'tr', 6, 8], [77, 'Ir', 'Iridium', 192.22, 'tr', 6, 9],
  [78, 'Pt', 'Platine', 195.08, 'tr', 6, 10], [79, 'Au', 'Or', 196.97, 'tr', 6, 11], [80, 'Hg', 'Mercure', 200.59, 'tr', 6, 12],
  [81, 'Tl', 'Thallium', 204.38, 'pt', 6, 13], [82, 'Pb', 'Plomb', 207.2, 'pt', 6, 14], [83, 'Bi', 'Bismuth', 208.98, 'pt', 6, 15],
  [84, 'Po', 'Polonium', 209, 'ml', 6, 16], [85, 'At', 'Astate', 210, 'hg', 6, 17], [86, 'Rn', 'Radon', 222, 'gn', 6, 18],
  [87, 'Fr', 'Francium', 223, 'al', 7, 1], [88, 'Ra', 'Radium', 226, 'ae', 7, 2],
  [89, 'Ac', 'Actinium', 227, 'an', 7, 3], [90, 'Th', 'Thorium', 232.04, 'an', 7, 3], [91, 'Pa', 'Protactinium', 231.04, 'an', 7, 3],
  [92, 'U', 'Uranium', 238.03, 'an', 7, 3], [93, 'Np', 'Neptunium', 237, 'an', 7, 3], [94, 'Pu', 'Plutonium', 244, 'an', 7, 3],
  [95, 'Am', 'Américium', 243, 'an', 7, 3], [96, 'Cm', 'Curium', 247, 'an', 7, 3], [97, 'Bk', 'Berkélium', 247, 'an', 7, 3],
  [98, 'Cf', 'Californium', 251, 'an', 7, 3], [99, 'Es', 'Einsteinium', 252, 'an', 7, 3], [100, 'Fm', 'Fermium', 257, 'an', 7, 3],
  [101, 'Md', 'Mendélévium', 258, 'an', 7, 3], [102, 'No', 'Nobélium', 259, 'an', 7, 3], [103, 'Lr', 'Lawrencium', 266, 'an', 7, 3],
  [104, 'Rf', 'Rutherfordium', 267, 'tr', 7, 4], [105, 'Db', 'Dubnium', 268, 'tr', 7, 5], [106, 'Sg', 'Seaborgium', 269, 'tr', 7, 6],
  [107, 'Bh', 'Bohrium', 270, 'tr', 7, 7], [108, 'Hs', 'Hassium', 269, 'tr', 7, 8], [109, 'Mt', 'Meitnérium', 278, 'tr', 7, 9],
  [110, 'Ds', 'Darmstadtium', 281, 'tr', 7, 10], [111, 'Rg', 'Roentgenium', 282, 'tr', 7, 11], [112, 'Cn', 'Copernicium', 285, 'tr', 7, 12],
  [113, 'Nh', 'Nihonium', 286, 'pt', 7, 13], [114, 'Fl', 'Flérovium', 289, 'pt', 7, 14], [115, 'Mc', 'Moscovium', 290, 'pt', 7, 15],
  [116, 'Lv', 'Livermorium', 293, 'pt', 7, 16], [117, 'Ts', 'Tennesse', 294, 'hg', 7, 17], [118, 'Og', 'Oganesson', 294, 'gn', 7, 18],
];
export const CAT_LABEL = CAT;
export const FAMILY_COLORS = {
  al: '#FF9F0A', ae: '#FFD60A', tr: '#FF6B6B', pt: '#B0B0B8', ml: '#30D158',
  nm: '#0A84FF', hg: '#BF5AF2', gn: '#64D2FF', ln: '#FFB340', an: '#FF453A',
};

/** Configuration électronique (couches K, L, M, N, O, P, Q) */
export function electronConfig(Z) {
  const order = [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6], ['4s', 2], ['3d', 10], ['4p', 6], ['5s', 2], ['4d', 10], ['5p', 6], ['6s', 2], ['4f', 14], ['5d', 10], ['6p', 6], ['7s', 2], ['5f', 14], ['6d', 10], ['7p', 6]];
  let rest = Z;
  const subs = [];
  for (const [name, cap] of order) {
    if (rest <= 0) break;
    const n = Math.min(cap, rest);
    subs.push(`${name}${toSup(n)}`);
    rest -= n;
  }
  const shells = [0, 0, 0, 0, 0, 0, 0];
  /* couches par n */
  let r2 = Z;
  const perShell = { 1: 2, 2: 8, 3: 18, 4: 32, 5: 32, 6: 18, 7: 8 };
  for (const [name, cap] of order) {
    if (r2 <= 0) break;
    const n = +name[0];
    const take = Math.min(cap, r2);
    shells[n - 1] += take;
    r2 -= take;
  }
  const names = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];
  const couches = shells.map((v, i) => v ? `(${names[i]})${toSup(v)}` : '').filter(Boolean).join('');
  return { subs: subs.join(' '), couches };
}
function toSup(n) { return String(n).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]); }

/* ---------- lexique anglais ---------- */
export const LEX_EN = [
  ['school', 'école', 'I go to school every day.'],
  ['timetable', 'emploi du temps', 'Our timetable changes on Monday.'],
  ['homework', 'devoirs', 'I finish my homework before dinner.'],
  ['subject', 'matière scolaire', 'Maths is my favourite subject.'],
  ['classmate', 'camarade de classe', 'She is my classmate.'],
  ['teacher', 'professeur', 'The teacher explains the lesson.'],
  ['exam', 'examen', 'The exam lasts two hours.'],
  ['knowledge', 'connaissance', 'Reading builds knowledge.'],
  ['improve', 'améliorer', 'I want to improve my English.'],
  ['revision', 'révision', 'Revision is essential before a test.'],
  ['family', 'famille', 'My family lives in Tahiti.'],
  ['relatives', 'membres de la famille', 'My relatives live abroad.'],
  ['journey', 'voyage', 'The journey takes six hours.'],
  ['abroad', 'à l’étranger', 'She studies abroad.'],
  ['accommodation', 'hébergement', 'We booked accommodation online.'],
  ['society', 'société', 'Society is changing quickly.'],
  ['inequality', 'inégalité', 'Economic inequality is rising.'],
  ['citizenship', 'citoyenneté', 'Citizenship implies rights and duties.'],
  ['environment', 'environnement', 'We must protect the environment.'],
  ['climate change', 'changement climatique', 'Climate change affects islands.'],
  ['recycling', 'recyclage', 'Recycling reduces waste.'],
  ['pollution', 'pollution', 'Air pollution harms health.'],
  ['energy', 'énergie', 'Renewable energy is growing.'],
  ['technology', 'technologie', 'Technology transforms schools.'],
  ['device', 'appareil', 'This device is easy to use.'],
  ['privacy', 'vie privée', 'Privacy settings protect your data.'],
  ['social media', 'réseaux sociaux', 'Social media shapes opinions.'],
  ['although', 'bien que', 'Although it was raining, we went out.'],
  ['however', 'cependant', 'However, it is not that simple.'],
  ['therefore', 'par conséquent', 'He was late; therefore he missed the bus.'],
  ['moreover', 'de plus', 'Moreover, the results are convincing.'],
  ['whereas', 'alors que', 'She likes maths, whereas he prefers French.'],
  ['in order to', 'afin de', 'I work in order to succeed.'],
  ['despite', 'malgré', 'Despite the rain, we walked.'],
  ['unless', 'à moins que', 'You will fail unless you revise.'],
  ['on the other hand', 'd’autre part', 'On the other hand, the cost is high.'],
  ['to succeed', 'réussir', 'He succeeded in passing the exam.'],
  ['to achieve', 'accomplir', 'She achieved her goals.'],
  ['to belong', 'appartenir', 'This book belongs to me.'],
  ['to avoid', 'éviter', 'Avoid translating word for word.'],
  ['to improve', 's’améliorer', 'My pronunciation is improving.'],
  ['to argue', 'soutenir / se disputer', 'They argued about the results.'],
  ['opinion', 'opinion', 'In my opinion, this is wrong.'],
  ['evidence', 'preuve', 'There is no evidence for that claim.'],
  ['purpose', 'but', 'The purpose of the text is to convince.'],
  ['point of view', 'point de vue', 'From my point of view, he is right.'],
  ['summary', 'résumé', 'Write a short summary.'],
  ['environment-friendly', 'écologique', 'This product is environment-friendly.'],
  ['sustainable', 'durable', 'We need sustainable development.'],
];

/* ---------- lexique chinois ---------- */
export const LEX_ZH = [
  ['你好', 'nǐ hǎo', 'bonjour', 'Nǐ hǎo, wǒ jiào Anna.'],
  ['你好吗', 'nǐ hǎo ma', 'comment vas-tu ?', 'Nǐ hǎo ma? Hěn hǎo.'],
  ['谢谢', 'xièxie', 'merci', 'Xièxie nǐ!'],
  ['不客气', 'bù kèqi', 'de rien', 'Bù kèqi.'],
  ['再见', 'zàijiàn', 'au revoir', 'Míngtiān zàijiàn.'],
  ['对不起', 'duìbuqǐ', 'pardon', 'Duìbuqǐ, wǒ chídào le.'],
  ['我叫', 'wǒ jiào', 'je m’appelle', 'Wǒ jiào Lǐ Míng.'],
  ['我是', 'wǒ shì', 'je suis', 'Wǒ shì xuéshēng.'],
  ['我住在', 'wǒ zhù zài', 'j’habite à', 'Wǒ zhù zài Tǎhítí.'],
  ['我喜欢', 'wǒ xǐhuan', 'j’aime', 'Wǒ xǐhuan yīnyuè.'],
  ['一', 'yī', 'un', 'Yī gè rén.'],
  ['二', 'èr', 'deux', 'Èr bǎi.'],
  ['三', 'sān', 'trois', 'Sān tiān.'],
  ['十', 'shí', 'dix', 'Shí fēn.'],
  ['百', 'bǎi', 'cent', 'Yī bǎi kuài.'],
  ['千', 'qiān', 'mille', 'Liǎng qiān nián.'],
  ['万', 'wàn', 'dix mille', 'Yī wàn.'],
  ['年', 'nián', 'année', '2026 nián.'],
  ['月', 'yuè', 'mois', 'Shíyī yuè.'],
  ['日', 'rì', 'jour', 'Èrshíliù rì.'],
  ['星期', 'xīngqī', 'semaine', 'Xīngqīsì.'],
  ['今天', 'jīntiān', 'aujourd’hui', 'Jīntiān shì xīngqīsì.'],
  ['明天', 'míngtiān', 'demain', 'Míngtiān jiàn.'],
  ['昨天', 'zuótiān', 'hier', 'Zuótiān wǒ hěn máng.'],
  ['点', 'diǎn', 'heure', 'Sān diǎn.'],
  ['分', 'fēn', 'minute', 'Shí fēn.'],
  ['半', 'bàn', 'demi', 'Sān diǎn bàn.'],
  ['上午', 'shàngwǔ', 'matin', 'Shàngwǔ wǒ xuéxí.'],
  ['下午', 'xiàwǔ', 'après-midi', 'Xiàwǔ wǒ yùndòng.'],
  ['晚上', 'wǎnshang', 'soir', 'Wǎnshang wǒ shuìjiào.'],
  ['学校', 'xuéxiào', 'école', 'Wǒ de xuéxiào hěn dà.'],
  ['老师', 'lǎoshī', 'professeur', 'Lǎoshī hěn hǎo.'],
  ['学生', 'xuésheng', 'élève', 'Wǒ shì xuésheng.'],
  ['学习', 'xuéxí', 'étudier', 'Wǒ xuéxí hànyǔ.'],
  ['课', 'kè', 'cours', 'Wǒ yǒu kè.'],
  ['米饭', 'mǐfàn', 'riz cuit', 'Wǒ chī mǐfàn.'],
  ['面条', 'miàntiáo', 'nouilles', 'Miàntiáo hěn hǎochī.'],
  ['水', 'shuǐ', 'eau', 'Wǒ hē shuǐ.'],
  ['茶', 'chá', 'thé', 'Wǒ hē chá.'],
  ['水果', 'shuǐguǒ', 'fruits', 'Shuǐguǒ hěn tián.'],
  ['吃', 'chī', 'manger', 'Wǒ chī fàn.'],
  ['喝', 'hē', 'boire', 'Wǒ hē chá.'],
  ['起床', 'qǐchuáng', 'se lever', 'Wǒ qī diǎn qǐchuáng.'],
  ['睡觉', 'shuìjiào', 'dormir', 'Wǒ shí diǎn shuìjiào.'],
  ['看书', 'kàn shū', 'lire', 'Wǒ kàn shū.'],
  ['运动', 'yùndòng', 'sport', 'Wǒ xǐhuan yùndòng.'],
  ['足球', 'zúqiú', 'football', 'Wǒmen tī zúqiú.'],
  ['跑步', 'pǎobù', 'course à pied', 'Wǒ qù pǎobù.'],
  ['游泳', 'yóuyǒng', 'natation', 'Wǒ huì yóuyǒng.'],
  ['音乐', 'yīnyuè', 'musique', 'Wǒ tīng yīnyuè.'],
  ['爸爸', 'bàba', 'papa', 'Wǒ bàba hěn gāo.'],
  ['妈妈', 'māma', 'maman', 'Māma hěn hǎo.'],
  ['哥哥', 'gēge', 'grand frère', 'Wǒ gēge shì xuésheng.'],
  ['弟弟', 'dìdi', 'petit frère', 'Dìdi hěn xiǎo.'],
  ['姐姐', 'jiějie', 'grande sœur', 'Jiějie xǐhuan chá.'],
  ['妹妹', 'mèimei', 'petite sœur', 'Mèimei qī suì.'],
  ['是', 'shì', 'être', 'Wǒ shì fǎguó rén.'],
  ['有', 'yǒu', 'avoir', 'Wǒ yǒu yī běn shū.'],
  ['不', 'bù', 'ne pas (présent)', 'Wǒ bù qù.'],
  ['没有', 'méiyǒu', 'ne pas avoir', 'Wǒ méiyǒu qián.'],
  ['什么', 'shénme', 'quoi', 'Nǐ jiào shénme?'],
  ['谁', 'shéi', 'qui', 'Tā shì shéi?'],
  ['哪儿', 'nǎr', 'où', 'Nǐ zài nǎr?'],
  ['为什么', 'wèishénme', 'pourquoi', 'Wèishénme nǐ bù lái?'],
  ['怎么', 'zěnme', 'comment', 'Zěnme qù?'],
];

/* ---------- dictionnaire français (définitions rédigées) ---------- */
export const DICO = [
  ['abscisse', 'Coordonnée horizontale d’un point dans un repère.', ['coordonnée', 'x'], ['ordonnée'], 'L’abscisse de A est 3.'],
  ['allèle', 'Version d’un gène, portée par un chromosome.', ['variante génétique'], ['gène (sens général)'], 'Deux allèles pour un même gène.'],
  ['antithèse', 'Figure de style qui oppose deux idées contraires.', ['opposition', 'contraste'], ['synthèse'], 'La lumière et l’ombre : une antithèse.'],
  ['argument', 'Idée générale destinée à justifier une thèse.', ['raison', 'preuve'], ['exemple'], 'Un argument appuyé par deux exemples.'],
  ['biotope', 'Ensemble des composantes physiques et chimiques d’un milieu.', ['milieu'], ['biocénose'], 'Le biotope d’un récif corallien.'],
  ['coefficient directeur', 'Nombre a qui mesure la pente d’une droite d’équation y = ax + b.', ['pente'], ['ordonnée à l’origine'], 'Ici le coefficient directeur vaut 2.'],
  ['colinéaire', 'Se dit de deux vecteurs de même direction.', ['parallèle'], ['orthogonal'], 'u et v sont colinéaires.'],
  ['concentration', 'Quantité de soluté par unité de volume de solution.', ['teneur'], ['dilution'], 'Concentration de 20 g·L⁻¹.'],
  ['conjecture', 'Proposition non démontrée mais plausible.', ['hypothèse'], ['théorème'], 'On conjecture un maximum en 2.'],
  ['déterminant', 'Nombre xy′ − yx′ associé à deux vecteurs, nul si et seulement s’ils sont colinéaires.', ['det'], [], 'Le déterminant est nul.'],
  ['développer', 'Transformer un produit en somme.', ['distribuer'], ['factoriser'], 'Développer (x+1)(x−2).'],
  ['écosystème', 'Ensemble formé par un biotope et la biocénose qui l’habite.', ['milieu de vie'], [], 'Un écosystème fragile.'],
  ['enzyme', 'Protéine qui accélère une réaction chimique sans être consommée.', ['catalyseur biologique'], ['inhibiteur'], 'L’amylase est une enzyme.'],
  ['facteur', 'Dans un produit, chacun des termes multipliés.', ['terme d’un produit'], [], 'Le facteur commun est 3.'],
  ['focalisation', 'Point de vue adopté par le narrateur d’un récit.', ['point de vue'], [], 'Focalisation interne dans ce roman.'],
  ['fréquence', 'Rapport d’un effectif à l’effectif total, ou nombre de répétitions par seconde.', ['taux', 'hertz'], [], 'Fréquence de 440 Hz.'],
  ['gène', 'Séquence d’ADN portant l’information d’une protéine.', ['unité héréditaire'], [], 'Un gène muté.'],
  ['gradation', 'Suite de termes d’intensité croissante ou décroissante.', ['progression'], [], 'Une gradation de trois adjectifs.'],
  ['hypoténuse', 'Côté opposé à l’angle droit d’un triangle rectangle.', [], ['cathète'], 'L’hypoténuse est le plus long côté.'],
  ['image', 'Résultat f(x) obtenu en appliquant une fonction à x.', ['valeur'], ['antécédent'], 'L’image de 3 est 8.'],
  ['isotope', 'Atome de même numéro atomique mais de nombre de masse différent.', ['nucléide'], [], 'Le carbone 14 est un isotope.'],
  ['litote', 'Figure qui atténue une idée pour en suggérer davantage.', ['atténuation'], ['hyperbole'], '« Va, je ne te hais point ».'],
  ['médiane', 'Valeur qui partage une série ordonnée en deux effectifs égaux.', ['valeur centrale'], ['moyenne'], 'Médiane de la série : 7,5.'],
  ['métaphore', 'Rapprochement de deux réalités sans outil de comparaison.', ['image'], ['comparaison'], '« Cet homme est un lion ».'],
  ['molécule', 'Assemblage d’atomes liés par des liaisons covalentes.', [], ['atome'], 'La molécule d’eau H₂O.'],
  ['mutation', 'Modification de la séquence de l’ADN.', ['altération génétique'], [], 'Une mutation ponctuelle.'],
  ['norme', 'Règle de conduite, formelle ou informelle, propre à un groupe.', ['règle'], ['valeur'], 'Une norme sociale implicite.'],
  ['ordonnée', 'Coordonnée verticale d’un point dans un repère.', ['y'], ['abscisse'], 'L’ordonnée vaut −2.'],
  ['oxymore', 'Alliance de deux mots contradictoires.', ['alliance paradoxale'], ['antithèse'], '« Cette obscure clarté ».'],
  ['période', 'Durée d’un motif qui se répète ; inverse de la fréquence.', ['T'], ['fréquence'], 'Période de 2,3 ms.'],
  ['phénotype', 'Ensemble des caractères observables d’un individu.', ['caractères apparents'], ['génotype'], 'Le phénotype dépend du milieu.'],
  ['produit scalaire', 'Opération sur deux vecteurs donnant un nombre.', [], [], 'Le produit scalaire vaut zéro si les vecteurs sont orthogonaux.'],
  ['réfraction', 'Changement de direction d’une onde lors d’un changement de milieu.', ['déviation'], ['réflexion'], 'La réfraction de la lumière dans l’eau.'],
  ['socialisation', 'Processus par lequel un individu intériorise normes et valeurs.', ['apprentissage social'], [], 'La socialisation primaire se joue dans la famille.'],
  ['thèse', 'Position défendue sur un thème dans un texte argumentatif.', ['opinion défendue'], ['antithèse'], 'La thèse de l’auteur est claire.'],
  ['valeur absolue', 'Distance entre un nombre et zéro sur la droite graduée.', ['module'], [], '|−3| = 3.'],
  ['variance', 'Moyenne des carrés des écarts à la moyenne.', [], ['écart type'], 'La variance mesure la dispersion.'],
  ['vecteur', 'Objet défini par une direction, un sens et une norme.', ['déplacement'], ['scalaire'], 'Le vecteur AB.'],
  ['vulnérabilité', 'Fragilité d’une société exposée à un aléa.', ['fragilité'], ['résilience'], 'La vulnérabilité augmente le risque.'],
];

/* ---------- conjugaison ---------- */
const PRON = ['je', 'tu', 'il / elle', 'nous', 'vous', 'ils / elles'];
const PRON_EL = ['je', 'tu', 'il', 'nous', 'vous', 'ils'];
export const TENSES = ['Présent', 'Imparfait', 'Futur simple', 'Passé composé', 'Conditionnel présent', 'Subjonctif présent', 'Impératif'];

const TERMINAISONS = {
  er: {
    'Présent': ['e', 'es', 'e', 'ons', 'ez', 'ent'],
    'Imparfait': ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'],
    'Futur simple': ['erai', 'eras', 'era', 'erons', 'erez', 'eront'],
    'Conditionnel présent': ['erais', 'erais', 'erait', 'erions', 'eriez', 'eraient'],
    'Subjonctif présent': ['e', 'es', 'e', 'ions', 'iez', 'ent'],
  },
  ir: {
    'Présent': ['is', 'is', 'it', 'issons', 'issez', 'issent'],
    'Imparfait': ['issais', 'issais', 'issait', 'issions', 'issiez', 'issaient'],
    'Futur simple': ['irai', 'iras', 'ira', 'irons', 'irez', 'iront'],
    'Conditionnel présent': ['irais', 'irais', 'irait', 'irions', 'iriez', 'iraient'],
    'Subjonctif présent': ['isse', 'isses', 'isse', 'issions', 'issiez', 'issent'],
  },
  re: {
    'Présent': ['s', 's', '', 'ons', 'ez', 'ent'],
    'Imparfait': ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'],
    'Futur simple': ['rai', 'ras', 'ra', 'rons', 'rez', 'ront'],
    'Conditionnel présent': ['rais', 'rais', 'rait', 'rions', 'riez', 'raient'],
    'Subjonctif présent': ['e', 'es', 'e', 'ions', 'iez', 'ent'],
  },
};

const IRREGULIERS = {
  'être': { 'Présent': ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], 'Imparfait': ['étais', 'étais', 'était', 'étions', 'étiez', 'étaient'], 'Futur simple': ['serai', 'seras', 'sera', 'serons', 'serez', 'seront'], 'Conditionnel présent': ['serais', 'serais', 'serait', 'serions', 'seriez', 'seraient'], 'Subjonctif présent': ['sois', 'sois', 'soit', 'soyons', 'soyez', 'soient'], 'Impératif': ['sois', 'soyons', 'soyez'], 'participe': 'été', 'aux': 'avoir' },
  'avoir': { 'Présent': ['ai', 'as', 'a', 'avons', 'avez', 'ont'], 'Imparfait': ['avais', 'avais', 'avait', 'avions', 'aviez', 'avaient'], 'Futur simple': ['aurai', 'auras', 'aura', 'aurons', 'aurez', 'auront'], 'Conditionnel présent': ['aurais', 'aurais', 'aurait', 'aurions', 'auriez', 'auraient'], 'Subjonctif présent': ['aie', 'aies', 'ait', 'ayons', 'ayez', 'aient'], 'Impératif': ['aie', 'ayons', 'ayez'], 'participe': 'eu', 'aux': 'avoir' },
  'aller': { 'Présent': ['vais', 'vas', 'va', 'allons', 'allez', 'vont'], 'Imparfait': ['allais', 'allais', 'allait', 'allions', 'alliez', 'allaient'], 'Futur simple': ['irai', 'iras', 'ira', 'irons', 'irez', 'iront'], 'Conditionnel présent': ['irais', 'irais', 'irait', 'irions', 'iriez', 'iraient'], 'Subjonctif présent': ['aille', 'ailles', 'aille', 'allions', 'alliez', 'aillent'], 'Impératif': ['va', 'allons', 'allez'], 'participe': 'allé', 'aux': 'être' },
  'faire': { 'Présent': ['fais', 'fais', 'fait', 'faisons', 'faites', 'font'], 'Imparfait': ['faisais', 'faisais', 'faisait', 'faisions', 'faisiez', 'faisaient'], 'Futur simple': ['ferai', 'feras', 'fera', 'ferons', 'ferez', 'feront'], 'Conditionnel présent': ['ferais', 'ferais', 'ferait', 'ferions', 'feriez', 'feraient'], 'Subjonctif présent': ['fasse', 'fasses', 'fasse', 'fassions', 'fassiez', 'fassent'], 'Impératif': ['fais', 'faisons', 'faites'], 'participe': 'fait', 'aux': 'avoir' },
  'prendre': { 'Présent': ['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'], 'Imparfait': ['prenais', 'prenais', 'prenait', 'prenions', 'preniez', 'prenaient'], 'Futur simple': ['prendrai', 'prendras', 'prendra', 'prendrons', 'prendrez', 'prendront'], 'Conditionnel présent': ['prendrais', 'prendrais', 'prendrait', 'prendrions', 'prendriez', 'prendraient'], 'Subjonctif présent': ['prenne', 'prennes', 'prenne', 'prenions', 'preniez', 'prennent'], 'Impératif': ['prends', 'prenons', 'prenez'], 'participe': 'pris', 'aux': 'avoir' },
  'venir': { 'Présent': ['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'], 'Imparfait': ['venais', 'venais', 'venait', 'venions', 'veniez', 'venaient'], 'Futur simple': ['viendrai', 'viendras', 'viendra', 'viendrons', 'viendrez', 'viendront'], 'Conditionnel présent': ['viendrais', 'viendrais', 'viendrait', 'viendrions', 'viendriez', 'viendraient'], 'Subjonctif présent': ['vienne', 'viennes', 'vienne', 'venions', 'veniez', 'viennent'], 'Impératif': ['viens', 'venons', 'venez'], 'participe': 'venu', 'aux': 'être' },
  'voir': { 'Présent': ['vois', 'vois', 'voit', 'voyons', 'voyez', 'voient'], 'Imparfait': ['voyais', 'voyais', 'voyait', 'voyions', 'voyiez', 'voyaient'], 'Futur simple': ['verrai', 'verras', 'verra', 'verrons', 'verrez', 'verront'], 'Conditionnel présent': ['verrais', 'verrais', 'verrait', 'verrions', 'verriez', 'verraient'], 'Subjonctif présent': ['voie', 'voies', 'voie', 'voyions', 'voyiez', 'voient'], 'Impératif': ['vois', 'voyons', 'voyez'], 'participe': 'vu', 'aux': 'avoir' },
  'pouvoir': { 'Présent': ['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'], 'Imparfait': ['pouvais', 'pouvais', 'pouvait', 'pouvions', 'pouviez', 'pouvaient'], 'Futur simple': ['pourrai', 'pourras', 'pourra', 'pourrons', 'pourrez', 'pourront'], 'Conditionnel présent': ['pourrais', 'pourrais', 'pourrait', 'pourrions', 'pourriez', 'pourraient'], 'Subjonctif présent': ['puisse', 'puisses', 'puisse', 'puissions', 'puissiez', 'puissent'], 'participe': 'pu', 'aux': 'avoir' },
  'vouloir': { 'Présent': ['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'], 'Imparfait': ['voulais', 'voulais', 'voulait', 'voulions', 'vouliez', 'voulaient'], 'Futur simple': ['voudrai', 'voudras', 'voudra', 'voudrons', 'voudrez', 'voudront'], 'Conditionnel présent': ['voudrais', 'voudrais', 'voudrait', 'voudrions', 'voudriez', 'voudraient'], 'Subjonctif présent': ['veuille', 'veuilles', 'veuille', 'voulions', 'vouliez', 'veuillent'], 'Impératif': ['veuille', 'voulons', 'veuillez'], 'participe': 'voulu', 'aux': 'avoir' },
  'dire': { 'Présent': ['dis', 'dis', 'dit', 'disons', 'dites', 'disent'], 'Imparfait': ['disais', 'disais', 'disait', 'disions', 'disiez', 'disaient'], 'Futur simple': ['dirai', 'diras', 'dira', 'dirons', 'direz', 'diront'], 'Conditionnel présent': ['dirais', 'dirais', 'dirait', 'dirions', 'diriez', 'diraient'], 'Subjonctif présent': ['dise', 'dises', 'dise', 'disions', 'disiez', 'disent'], 'Impératif': ['dis', 'disons', 'dites'], 'participe': 'dit', 'aux': 'avoir' },
  'savoir': { 'Présent': ['sais', 'sais', 'sait', 'savons', 'savez', 'savent'], 'Imparfait': ['savais', 'savais', 'savait', 'savions', 'saviez', 'savaient'], 'Futur simple': ['saurai', 'sauras', 'saura', 'saurons', 'saurez', 'sauront'], 'Conditionnel présent': ['saurais', 'saurais', 'saurait', 'saurions', 'sauriez', 'sauraient'], 'Subjonctif présent': ['sache', 'saches', 'sache', 'sachions', 'sachiez', 'sachent'], 'Impératif': ['sache', 'sachons', 'sachez'], 'participe': 'su', 'aux': 'avoir' },
};

export function conjugate(verb, tense) {
  const inf = verb.trim().toLowerCase();
  const irr = IRREGULIERS[inf];
  if (irr) {
    if (tense === 'Passé composé') {
      const pp = irr.participe;
      const aux = irr.aux === 'être' ? IRREGULIERS['être']['Présent'] : IRREGULIERS['avoir']['Présent'];
      return PRON.map((p, i) => {
        const a = aux[i];
        const agree = irr.aux === 'être' ? (i === 3 ? '(e)' : i === 4 ? '(e)' : i === 5 ? '(e)s' : '') : '';
        return elide(p, `${a} ${pp}${agree}`);
      });
    }
    if (tense === 'Impératif') return (irr['Impératif'] || []).map((f, i) => `${f} (${['tu', 'nous', 'vous'][i]})`);
    const forms = irr[tense];
    return forms ? PRON.map((p, i) => `${elide(p, forms[i])}`) : null;
  }
  /* verbes réguliers */
  let group = null, stem = '';
  if (/er$/.test(inf) && inf !== 'aller') {
    group = 'er'; stem = inf.slice(0, -2);
    if (/ger$/.test(inf)) { /* mangeons */ }
  } else if (/ir$/.test(inf)) { group = 'ir'; stem = inf.slice(0, -2); }
  else if (/re$/.test(inf)) { group = 're'; stem = inf.slice(0, -2); }
  if (!group) return null;
  if (tense === 'Passé composé') {
    const pp = group === 'er' ? stem + 'é' : group === 'ir' ? stem + 'i' : stem + 'u';
    const aux = IRREGULIERS['avoir']['Présent'];
    return PRON.map((p, i) => elide(p, `${aux[i]} ${pp}`));
  }
  if (tense === 'Impératif') {
    const t = TERMINAISONS[group]['Présent'];
    const s2 = group === 'er' ? stem + 'e' : stem + t[1];
    return [`${s2} (tu)`, `${stem}${group === 'er' ? 'ons' : t[3]} (nous)`, `${stem}${t[4]} (vous)`];
  }
  const endings = TERMINAISONS[group][tense];
  if (!endings) return null;
  return PRON.map((p, i) => {
    let f = stem + endings[i];
    if (group === 'er' && /ger$/.test(inf) && ['ons', 'ais', 'ait', 'ions', 'iez', 'aient'].some(e => endings[i].startsWith(e.slice(0, 2)))) f = stem + 'e' + endings[i];
    if (group === 'er' && /cer$/.test(inf) && i === 3) f = stem + 'çons';
    return elide(p, f);
  });
}
function elide(pron, form) {
  if (pron === 'je' && /^[aeiouâêîôûéèêh]/.test(form)) return `j’${form}`;
  return `${pron} ${form}`;
}
export function infinitives() { return [...Object.keys(IRREGULIERS), 'chanter', 'parler', 'aimer', 'étudier', 'manger', 'commencer', 'finir', 'choisir', 'réussir', 'rendre', 'vendre', 'attendre']; }
