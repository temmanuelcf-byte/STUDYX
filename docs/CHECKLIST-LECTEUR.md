# Lecteur de cours — checklist avant travaux

- [x] Examiner le lecteur sur ordinateur et mobile.
- [x] Améliorer le confort du texte, des formules et des encadrés.
- [x] Sauvegarder les préférences de taille, police et papier clair/sombre.
- [x] Faciliter la recherche et la navigation entre ses résultats.
- [x] Améliorer l’accès au sommaire et au cahier sur petit écran.
- [x] Vérifier clavier, mode sombre, animations réduites et conservation des notes.
- [x] Compiler, tester et préparer les archives vérifiées.

## Vérifications du 6 décembre

- Compilation TypeScript/Vite et génération du service worker réussies.
- 36/36 tests unitaires réussis.
- 7/7 contrôles du confort de lecture sur la compilation de production : réglages conservés et réellement appliqués, recherche, résultats absents, réinitialisation, notes mobiles conservées, fermeture au clavier, sommaire/formules et largeurs 390/820/1440.
- 9/9 contrôles existants du lecteur réussis.
- 6/6 contrôles PWA et hors connexion réussis.
- Aucune erreur JavaScript relevée dans ces trois parcours.
- Archives Netlify et sources préparées, à utiliser sur le site existant.

## Limites

Tests sur Chrome ordinateur, avec formats téléphone/tablette simulés et animations réduites. Aucun téléphone physique ni clavier virtuel réel n’a été testé. Les réglages sont sauvegardés sur cet appareil dans les préférences du profil ; la sauvegarde distante reste volontaire. La recherche porte sur le texte affiché et ne recherche pas dans les formules rendues par KaTeX. L’audio dépend du navigateur et n’a pas été validé par une écoute réelle dans cette passe.
