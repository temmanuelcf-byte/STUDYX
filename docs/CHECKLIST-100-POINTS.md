# STUDYX — checklist de référence des 100 points

Cette liste reprend les 100 demandes. Une case vide signifie que le point reste à réaliser ou à valider globalement, même si un composant existe déjà. Les cases cochées sont limitées aux preuves citées. Aucune installation physique, capacité de charge ou conformité complète n’est déduite de tests simulés.

## Identité visuelle

- [ ] Palette OKLCH — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Dégradés OKLCH subtils — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Bordures alpha — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Rayons concentriques — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Ombres à plusieurs niveaux — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Typographie cohérente — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Icônes de même épaisseur — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Grille d’espacement de 4/8 px — À réaliser ou à confirmer par un audit ciblé.
- [ ] Couleurs sémantiques — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Design tokens centralisés — Présent dans le code ; couverture et cohérence globale à vérifier.

## Animations

- [ ] Hover feedback — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Animation de pression — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Transitions de pages — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Stagger animations — À réaliser ou à confirmer par un audit ciblé.
- [ ] Blurred icon swaps — À réaliser ou à confirmer par un audit ciblé.
- [ ] Compteurs animés — À réaliser ou à confirmer par un audit ciblé.
- [ ] Barres de progression animées — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Animation des menus — Transitions partielles ; uniformisation à effectuer.
- [ ] Curseur contextuel — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Respect de prefers-reduced-motion — Présent dans le code ; couverture et cohérence globale à vérifier.

## Navigation

- [ ] Sidebar extensible — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Indicateur actif animé — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Navigation mobile — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Menus déroulants — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Command palette Cmd+K — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Recherche globale — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Fil d’Ariane — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Raccourcis clavier — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Smooth scrolling — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Back to top — À réaliser ou à confirmer par un audit ciblé.

## Interface premium

- [ ] Glassmorphism localisé — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Masked edges — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Multiply blending sélectif — À réaliser ou à confirmer par un audit ciblé.
- [ ] Mode sombre avec profondeur — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Tooltips — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Skeleton loaders — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Toast notifications — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] États vides personnalisés — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Fenêtres contextuelles accessibles — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Panneaux coulissants — Présent dans le code ; couverture et cohérence globale à vérifier.

## Mobile et responsive

- [ ] Dynamic viewport 100dvh — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Safe areas iOS — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Zones tactiles adaptées — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Adaptation aux tablettes — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Adaptation aux petits écrans — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Gestion du clavier virtuel — Panneaux adaptatifs présents ; essais sur clavier virtuel physique non effectués.
- [ ] Import de photos HEIC — Non intégré. Ne pas présenter ce format comme pris en charge avant essais de décodage.
- [ ] Navigation tactile — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Mode paysage — À réaliser ou à confirmer par un audit ciblé.
- [ ] Installation PWA — Présent dans le code ; couverture et cohérence globale à vérifier.

## Expérience scolaire

- [ ] Accueil personnalisé — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Progression par matière — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Recherche dans les cours — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Reprise de la dernière session — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Sauvegarde automatique — Présente, différée de 350 ms ; récupération après actualisation immédiate et conflits entre onglets restent prioritaires et non garantis.
- [ ] Flashcards interactives — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Cartes mentales fluides — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Calendrier Q1/Q2 — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Mode concentration — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Révisions espacées — Présent dans le code ; couverture et cohérence globale à vérifier.

## Fiabilité

- [x] Protection contre les doubles clics — Trois soumissions du formulaire de compte produisent une requête dans le contrat HTTP simulé.
- [x] Normalisation des e-mails — Tests unitaires et soumission HTTP simulée : trim/NFC/minuscules, mot de passe inchangé.
- [x] Gestion des apostrophes — Noms et adresses avec apostrophes vérifiés dans les tests de normalisation.
- [x] Gestion des accents et Unicode — NFC, prénoms Unicode et notes vérifiés dans les tests ciblés.
- [ ] Réinitialisation du mot de passe — À réaliser ou à confirmer par un audit ciblé.
- [ ] Gestion des fuseaux horaires — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Reprise après perte de connexion — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Suppression des données — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Compatibilité Apple Hide My Email — Format des alias accepté par les tests unitaires ; livraison réelle des e-mails et parcours Apple non testés.
- [ ] Tests de montée en charge — Non exécutés. Aucune campagne de requêtes sur Supabase ou le site distant.

## Performances

- [ ] Lazy loading — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Code splitting — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Virtualisation des longues listes — Étagère avec rendu borné présente ; autres longues listes à examiner.
- [ ] Optimisation des images — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Cache intelligent — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Réduction du JavaScript — À réaliser ou à confirmer par un audit ciblé.
- [ ] Animations GPU-friendly — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Debounce de recherche — Recherche locale bornée présente, sans debounce systématique ; mesurer avant d’ajouter une latence.
- [ ] Nettoyage des écouteurs — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Mesure des Core Web Vitals — Non mesurée. Aucun score Lighthouse ni capacité serveur revendiqués.

## Sécurité et données

- [ ] Validation côté serveur — Contraintes/RLS SQL présentes. Les nouvelles validations client ne remplacent pas les contrôles serveur ; état distant non réaudité.
- [ ] Protection XSS — React échappe les nouveaux textes ; restauration et clés dangereuses vérifiées. Audit global des anciens sinks et CSP restant.
- [ ] Contrôle des permissions — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Limitation des requêtes — Protection contre les envois répétés dans le formulaire ; contrôles de débit serveur distincts à vérifier.
- [ ] Secrets hors du frontend — Configuration Supabase publique de type publishable/anon présente ; audit complet des secrets et de l’historique encore à effectuer.
- [ ] Export des données — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Sauvegardes et restauration — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Sessions sécurisées — SDK Supabase/PKCE présent ; pas de migration vers cookies HttpOnly. Audit de sessions et de CSP restant.
- [ ] Minimisation des données personnelles — Présent dans le code ; couverture et cohérence globale à vérifier.
- [ ] Journalisation sans données sensibles — Présent dans le code ; couverture et cohérence globale à vérifier.

## Qualité et publication

- [x] Tests unitaires — Suite locale exécutée ; voir les résultats de cette passe.
- [x] Tests d’intégration — Contrats de comptes interceptés, sauvegarde/restauration et parcours de l’app ; pas de preuve de service distant.
- [x] Tests Playwright — Parcours Chrome automatisés dans des espaces de test isolés.
- [ ] Tests Safari iOS — Appareil physique non testé ; ne pas confondre tailles simulées et Safari iOS réel.
- [ ] Tests Chrome et Firefox — Parcours Chrome exécutés ; Firefox reste à tester.
- [x] Tests hors ligne — PWA, lecteur et données locales vérifiés après préparation des modules.
- [x] Tests d’accessibilité — Six pages analysées avec axe-core ; résultat et limites dans accessibility-tests.json. Ce n’est pas une certification complète.
- [ ] Tests de régression visuelle — Captures examinées manuellement ; comparaison automatisée des pixels non mise en place.
- [ ] Pipeline CI/CD — Workflow CI manuel préparé, sans déploiement ni exécution GitHub dans cette passe.
- [ ] Documentation et procédure de rollback — Procédure écrite et archives conservées ; retour arrière réel du site et de la base non exécuté.

## Priorités restantes

1. Reprise des modifications après actualisation immédiate et protection contre les conflits entre onglets, sans copie persistante de secrets.
2. Validation exhaustive des imports, notamment les archives DOCX, SVG et images volumineuses.
3. Isolation de l’atelier de code puis CSP vérifiée avec les vrais en-têtes de production.
4. Firefox, appareils iPhone/iPad physiques, clavier virtuel, HEIC et performances mesurées.
5. Harmonisation visuelle et animations une fois les points de fiabilité prioritaires corrigés.
