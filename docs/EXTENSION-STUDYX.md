# Extension STUDYX — état réel au 8 décembre 2026

Source active : `/Users/Thibault/Library/Caches/STUDYX/working`. Lancement habituel sur `http://127.0.0.1:5177`. Aucun déploiement public dans cette intervention.

## Checklist de cette livraison

- [x] Inventaire du code existant avant modification.
- [x] Catalogue navigable et filtrable : `/espaces`.
- [x] Tableau blanc libre : `/canvas`, dessin par pointeur/stylet, zoom, déplacement, notes, gomme par élément, annuler/rétablir, export SVG et sauvegarde IndexedDB.
- [x] Entraînement oral : `/voice`, sujets modifiables en français/anglais/espagnol/chinois, enregistrement local de 3 minutes maximum, lecture audio, export, bilan personnel et suppression.
- [x] Contrôle blanc par matière ou chapitre : `/exam`, banque existante, corrections différées et historique existant.
- [x] Profil rédactionnel : `/style`, statistiques descriptives, exemple et préférences injectés dans le contexte de la mémoire active du modèle local. Aucun réentraînement de modèle.
- [x] Simulateur de moyenne : `/simuler-notes`, hypothèses multiples, barèmes/coefficients et filtres par matière/trimestre. Ne modifie aucune vraie note.
- [x] Recherche globale en page : `/recherche`, réutilise l’index existant des cours, notes et titres de documents.
- [x] Rappels volontaires : `/rappels`, heure de Tahiti, au plus une notification par jour lorsque l’application est visible, pour les travaux d’aujourd’hui/demain. Aucun titre privé dans la notification.
- [x] Éditeur de formules : `/formules`, aperçu KaTeX, exemples, enregistrement et export TeX.
- [x] Briefing quotidien accessible depuis le catalogue : `/daily`, réutilise les données réelles de `MyDay`.
- [x] Cahiers : sauvegarde du texte pendant la saisie, pression du stylet si le navigateur la transmet, sauvegarde lors d’un geste interrompu, retrait de l’écouteur de redimensionnement à la fermeture.
- [x] Aucun service payant, aucune publicité ni option Premium ajoutés. Le premier lot n’ajoutait aucune dépendance ; la suite ajoute Transformers.js pour Whisper.

## Inventaire des demandes et modules réutilisés

| Domaine demandé | Code existant / nouvel accès | État et périmètre |
| --- | --- | --- |
| StudyX AI et professeur | `features/Intelligence.tsx`, `legacy/ai/` | Recherche documentaire ; génération WebLLM optionnelle sur matériel compatible. Ne pas assimiler le mode documentaire à un LLM. |
| StudyX Agent et planning | `school/RevisionPlanner.tsx`, `school/day.mjs` | Organisation selon les échéances et plages disponibles, à valider avant ajout. Ce n’est pas un agent autonome qui modifie PRONOTE. |
| StudyX Memory | `legacy/ai/memory.js`, `/ia/memoire` | Mémoire visible, désactivable et effaçable ; exemple de rédaction ajouté dans cette livraison. |
| Lacunes et correction | `/diagnostic`, `/erreurs`, `/entrainement`, `/qcm` | Difficultés dérivées des réponses et explications des questions existantes. Correction universelle d’une copie libre : pas garantie. |
| Fiches et révisions adaptatives | `/ia/studio`, `/mes-revisions`, `/flashcards`, `/qcm` | Supports déterministes depuis les cours et résultats réels ; modèle local optionnel. |
| StudyX Notes et Apple Pencil | `legacy/views/notebooks.js` | Texte et dessin par Pointer Events ; pression ajoutée. Aucune validation physique Apple Pencil dans cette livraison. |
| StudyX Lab | `features/Science.tsx`, `legacy/views/labs.js` | Simulations et scènes Three.js existantes, contenu fini. |
| Analytics et maîtrise | `/statistiques`, `/notes`, `/parcours` | Progression réelle et notes ; le simulateur de moyenne est nouveau. |
| Arcade | `features/Arcade.tsx` | Jeux existants conservés ; pas de promesse de catalogue infini. |
| Library et scanner | `library/`, `features/Documents.tsx`, `legacy/ai/documents.js` | PDF.js, bibliothèque, annotations, import, OCR Tesseract existants. |
| Focus | `/focus` | Chronomètre et suivi existants. |
| Exam | `modules/Exam.tsx`, `legacy/views/quiz.js` | Configuration dédiée, réutilisation du test avec correction finale. |
| Voice | `modules/Voice.tsx` | Enregistrement, écoute, export, autoévaluation. Transcription Whisper locale optionnelle ajoutée dans la suite ; pas de score de prononciation artificiel. |
| Canvas | `modules/Canvas.tsx` | Tableau à vue déplaçable et zoomable, SVG, notes persistantes. Un tableau par espace utilisateur actuellement. |
| Studio | `features/Studio.tsx` | Documents et présentations par blocs, export Markdown/JSON et impression PDF. Pas un équivalent complet de PowerPoint. |
| Search | `modules/SearchPage.tsx`, `search/` | Recherche globale et palette Cmd+K ; contenu intégral des PDF à chercher dans leur lecteur. |
| Daily | `school/MyDay.tsx`, `/daily` | Briefing avec les données scolaires du jour, heure Pacific/Tahiti. |
| Offline | `pwa/`, `scripts/build-sw.mjs`, `/parametres` | Préparation des ressources PWA ; les nouveaux modules sont chargés à la demande puis peuvent être mis en cache. |
| Widgets | `dashboard/`, préférences existantes | Widgets à l’intérieur de STUDYX. Widgets natifs d’écran d’accueil non fournis par cette PWA. |
| Cartes mentales et Knowledge Map | `/cartes`, `/editeur-carte`, `/atlas` | React Flow et atlas existants conservés. |
| Formules et visualisations | `legacy/core/mathx.js`, `/outils`, `/laboratoires` | KaTeX, outils et visualisations existants. Éditeur TeX avec aperçu KaTeX ajouté dans `/formules`. |
| Emploi du temps/Q1/Q2 | `pronote/`, `legacy/core/timetable.mjs` | Données datées importées et planning manuel ; pas de calcul arbitraire de Q1/Q2 d’après la parité des semaines. |
| Devoirs/évaluations/matières | `school/`, `reference/Homework.tsx` | Gestion, priorités, dossiers et archivage existants conservés. |
| Notifications | `modules/Reminders.tsx` | Rappels au premier plan, consentement au clic, limite d’une notification par jour. |
| Synchronisation privée | `account/` | Sauvegarde et restauration manuelles par compte, selon les quotas du service existant. Pas de fusion automatique en temps réel. |
| PRONOTE | `backend/`, `pronote/` | Connecteur existant conservé ; nécessite serveur Python et connexion autorisée. Pas de nouveau test avec un compte scolaire réel. |

## Reste à développer ou à valider

- [x] **Whisper local** : moteur WASM optionnel, téléchargement explicite, annulation, cache séparé effaçable et texte éditable. Test réel sur phrase synthétique et seconde inférence hors réseau réussis. Compatibilité matérielle et qualité multilingue restent à étendre.
- [ ] **Reconnaissance manuscrite fiable** : évaluer une solution locale spécialisée. L’OCR Tesseract existant peut se tromper sur les écritures manuscrites ; la relecture reste nécessaire.
- [ ] **Correction de copies libres** : protocole avec sources, étapes justifiées et revue de la qualité du modèle local. Les corrections des exercices intégrés existent déjà.
- [ ] **Moodle** : autorisation de l’établissement, URL et mécanisme d’accès officiel/API. Ne pas récupérer les cookies du navigateur ou contourner un ENT.
- [ ] **Google Calendar et Drive** : projet OAuth, permissions minimales, flux et stockage des autorisations à concevoir. Les fichiers autorisés et ICS peuvent déjà être importés manuellement.
- [ ] **Padlet et Quizlet** : vérifier les possibilités d’import/export autorisées. Aucune connexion fictive, récupération de compte ni extraction protégée ajoutée.
- [ ] **Widgets système iOS/macOS** : nécessitent une voie native ou les capacités officiellement exposées par la plateforme. Le tableau de bord web reste l’alternative actuelle.
- [ ] **Notifications application fermée** : ne pas promettre des alarmes programmées par une PWA sans infrastructure et capacité de plateforme validées.
- [ ] **Édition mathématique structurée** : le nouvel éditeur TeX rend les formules en direct ; une saisie graphique par blocs reste une amélioration possible.
- [ ] **Tests physiques** : iPad/Apple Pencil, iPhone, voix locales réellement installées, quotas et mémoire WebGPU sur les appareils de l’utilisateur.
- [ ] **Production publique** : revue des accès PRONOTE, autorisations des intégrations, quotas gratuits et validation complète avant publication.

Ces limites sont des travaux ouverts, pas des affirmations qu’une solution gratuite est impossible. Aucune API payante n’a été introduite pour les masquer.

## Architecture et données

- Nouveaux écrans dans `src/modules/`, composants React/TypeScript, chargement différé par le routeur existant.
- Design commun dans `src/modules/modules.css`, réutilise les couleurs, surfaces et contrôles existants. Respect de la réduction des animations.
- Tableau : `state.settings.freeCanvas`. Historique annuler/rétablir limité à 30 changements en mémoire, un maximum de 2 000 traits/3 000 points par trait et 200 notes pour borner les usages courants.
- Audio : métadonnées `state.settings.voiceSessions`, sons `blob:voice:<uuid>` via le stockage IndexedDB existant. 50 essais maximum, 3 min et 25 Mo par essai. Aucun envoi réseau d’audio par ce module.
- Style : `state.ai.memory.writingStyle`, exemple de 12 000 caractères maximum et préférences de 1 000 caractères ; contexte transmis au moteur local réduit. Désactivation générale de la mémoire et effacement du profil pris en compte.
- Moyennes hypothétiques : uniquement en mémoire du composant, jamais fusionnées avec les notes.
- Rappels : `state.settings.schoolReminder`, aucune permission demandée au chargement. Préférences incluses dans les sauvegardes existantes.
- Les données ajoutées restent dans l’espace invité ou le compte actif. Le routeur remonte l’application lors d’un changement d’espace. Les exports complets existants comprennent les pièces jointes audio ; conserver ces exports en lieu privé.
- Le cache PWA ne remplace pas une sauvegarde ; le navigateur peut évincer des ressources locales.

## Vérification reproductible

```sh
npm test
npm run build
node tests/modules-browser.mjs
node tests/modules-reminders-browser.mjs
```

Les tests navigateur utilisent des profils isolés et des données synthétiques. Authentification distante et PRONOTE sont neutralisés ; le test audio utilise un micro simulé, le test de rappels simule l’API de notification. Aucun compte utilisateur réel n’est modifié.

## Résultats de cette livraison

- `npm test` : 132 tests réussis, 0 échec.
- `npm run build` : TypeScript, compilation Vite et génération PWA réussis. Les avertissements de taille de certains modules lourds existants restent présents.
- `tests/modules-browser.mjs` : parcours de bout en bout des nouveaux outils, y compris un contrôle blanc terminé, un enregistrement produit par MediaRecorder avec micro simulé, conservation/effacement des données, et 54 combinaisons de taille et thème.
- `tests/modules-reminders-browser.mjs` : permissions au clic, absence de doublon quotidien, absence de titre privé dans la notification, désactivation, recherche et formules avec erreur TeX.
- `tests/modules-notebook-browser.mjs` : texte effectivement écrit dans IndexedDB avant fermeture, interruption du geste et pression simulées.
- `tests/modules-offline-browser.mjs` : neuf nouveaux espaces ouverts sans réseau dans la version de production après préparation complète, et note Canvas conservée au rechargement hors ligne.
- Captures synthétiques : `docs/modules-desktop.png`, `docs/modules-mobile.png`.

Tests effectués dans Chromium automatisé. Ni iPad physique, ni Apple Pencil réel, ni compte PRONOTE réel testés dans le premier lot. Whisper a ensuite été testé réellement dans la suite décrite ci-dessous. Les nouvelles fonctionnalités n’ont demandé aucun appel à une API payante.

## Suite : transcription Whisper locale

- Accès : `/voice`, panneau « Whisper · tes paroles en texte ».
- Transformers.js 4.3.2, modèle `onnx-community/whisper-tiny`, quantification q8 et WASM monothread dans un Worker séparé. Les fichiers du moteur sont fournis avec la version construite, sans dépendance à un CDN pour le moteur WASM.
- Téléchargement uniquement au clic ; prévoir environ 100 à 200 Mo pour le moteur et le modèle. Aucune clé API, aucun service de transcription, aucun envoi des sons.
- Cache de poids dédié `studyx-whisper-v1`, supprimable indépendamment des données personnelles. Les ressources de code de la PWA doivent également être disponibles pour fonctionner hors réseau. Le navigateur peut évincer les caches.
- Décodage sur l’appareil et conversion mono 16 kHz via AudioContext/OfflineAudioContext, au maximum trois minutes par essai.
- Annulation par arrêt du Worker ; aucune transcription tardive n’est appliquée après annulation ou fermeture de la vue.
- Transcriptions stockées dans les métadonnées existantes des essais, éditables et incluses dans les sauvegardes normales. Les modèles ne sont pas inclus dans les sauvegardes personnelles.
- Qualité : Whisper peut inventer des mots sur du silence, mal reconnaître les noms et les nombres. Ce n’est pas un évaluateur de prononciation.
- `tests/asr-browser.mjs` : test réel dans la version de production sur le port 4175, audio synthétique local « Hello. My name is Alex. I study mathematics at school. », modèle réellement téléchargé, reconnaissance correcte, seconde inférence après coupure du réseau, suppression du cache. Aucun POST externe observé dans ce parcours. Profil de test isolé.
- Audit des dépendances après installation : aucune vulnérabilité signalée.
- Tests physiques iPad/iPhone et précision sur chaque langue encore à effectuer.

Documentation officielle utilisée : https://huggingface.co/docs/transformers.js/en/pipelines et https://huggingface.co/onnx-community/whisper-tiny .

## Suite : scanner de cours et notes relues

- Accès `/scanner`, dans « Tous mes espaces » et la recherche globale.
- Photo JPEG/PNG/WebP de 15 Mo maximum ; contrôle de signature, rotation, contraste optionnel et réduction à 2 200 pixels avant OCR. Pas de conversion HEIC intégrée.
- OCR Tesseract réel sur l’appareil, avec ressources publiques téléchargées si nécessaire. L’indice de confiance n’est pas une garantie, notamment pour l’écriture manuscrite et les formules.
- Relecture obligatoire dans le parcours avant enregistrement : titre, matière et chapitre facultatifs, texte modifiable (50 000 caractères maximum). Saisie manuelle possible sans photo.
- Brouillon textuel dans `settings.scanDraft`. La photo de travail n’est pas conservée lors de la fermeture. Les notes relues sont des sources dans `ai.documents`, avec texte intégral et fichier texte local en IndexedDB.
- Réenregistrer une note existante la met à jour sans doublon, même après rechargement immédiat. Le brouillon et l’identifiant de source sont enregistrés ensemble. La suppression d’une source supprime aussi son brouillon associé.
- « Créer une fiche de révision » ouvre une fiche éditable dans Studio, avec le texte relu et une section de questions à compléter. Ce parcours ne prétend pas générer une reformulation par IA. La même note ouvre sa fiche existante afin d’éviter les doublons.
- La recherche globale parcourt désormais le texte des notes du scanner et ouvre directement la note choisie. Les autres documents conservent leur recherche par titre.
- `tests/scanner-browser.mjs` : photo synthétique avec texte imprimé, véritable OCR reconnu, relecture, sauvegarde/rechargement, modification sans doublon, ouverture de la fiche Studio, recherche du texte et trois tailles. Aucun POST externe de photo observé. L’écriture manuscrite n’a pas été validée par ce test.
- `tests/modules-offline-browser.mjs` : note saisie, enregistrée puis retrouvée après rechargement hors connexion dans la PWA préparée. L’OCR hors réseau n’est pas annoncé comme validé ; ses ressources peuvent demander une connexion.
- Aucun nouveau service payant ni dépendance ajoutée dans cette étape. Modules et comptes existants conservés.

## Suite : révisions à partir des notes

- `/creer-cartes`, accessible depuis le scanner après enregistrement et depuis « Tous mes espaces ».
- Extraction déterministe des lignes « terme : définition », avec support Unicode, limite de 30 propositions par extraction, question structurée et réponse reprise littéralement. Les autres phrases ne sont pas transformées arbitrairement en réponses.
- Questions, réponses et sélection modifiables ; ajout manuel possible. Brouillon conservé par note dans `settings.noteCardDrafts`. Un changement de source depuis le brouillon est signalé pour inviter à relire.
- Enregistrement volontaire dans `customCards`, avec matière, chapitre éventuel, identifiant de note et passage source. Doublons ignorés selon question/réponse/matière normalisées, y compris lors d’un second enregistrement du même brouillon.
- Paquet dédié `/flashcards/source-<id>` et rubrique « Depuis mes notes » dans les flashcards générales. Le mode de révision utilise le suivi SM-2 simplifié existant, sans nouveau service ni modèle payant.
- Une carte personnelle sans chapitre n’ajoute plus de progression à un chapitre `null`. Les paquets ciblant une leçon incluent désormais aussi les cartes personnelles associées.
- Suppression volontaire d’une carte : retire la carte et son suivi SRS ; la note reste intacte. La suppression d’une source retire ses brouillons, mais conserve les flashcards déjà validées et les fiches Studio (confirmation explicite dans la gestion documentaire).
- Les cartes déjà validées ne sont pas réécrites automatiquement lorsqu’une source change. L’utilisateur peut supprimer une ancienne carte avant de la remplacer.
- `tests/note-cards.test.mjs` : extraction littérale, absence d’invention sur texte sans définition, Unicode, limite, sélection, provenance, validation et doublons.
- `tests/note-cards-browser.mjs` : note synthétique → propositions → correction → brouillon retrouvé → enregistrement sans doublon → paquet dédié → révision effective → suivi SRS → suppression ; affichage à 1440, 820 et 390 pixels.
- `tests/note-cards-offline-browser.mjs` : parcours de saisie d’une note, création de carte et répétition espacée dans la PWA préparée, sans réseau, avec conservation au rechargement.
- Aucun téléchargement de modèle ni dépendance supplémentaire pour cette fonctionnalité.

Validation de cette suite : 134 tests unitaires réussis, parcours navigateur dédié réussi, test PWA hors connexion réussi et compilation TypeScript/Vite/PWA réussie. Les tests utilisent des profils isolés et des données synthétiques ; aucun compte scolaire réel n’a été modifié.
