# Logo fourni — checklist avant intégration

- [x] Récupérer et examiner le logo du lien partagé.
- [x] Conserver le dessin et le lettrage fournis dans les formats du site.
- [x] Remplacer le symbole de navigation, de l’accueil et des pages de compte.
- [x] Préparer favicon, icône iPhone et formats PWA.
- [x] Vérifier les dimensions, les fonds clair/sombre et l’installation.
- [x] Compiler et préparer les nouvelles archives.

## Vérifications

- Image du lien fournie par l’utilisateur récupérée et examinée ; fichier source conservé à l’identique.
- Formats carrés préparés par mise en page et export navigateur, sans redessiner le symbole ou le nom.
- Logo de la navigation, de l’accueil, des comptes et de l’aperçu mis à jour.
- Icônes PNG 192/512, icône adaptable 512, icône iPhone 180 et favicon autonome préparées.
- Compilation TypeScript/Vite et génération du service worker réussies.
- 4/4 contrôles navigateur du logo réussis : accueil/compte, clair/sombre/menu compact, mobile et fichiers du manifeste réellement accessibles avec les dimensions déclarées.
- 6/6 contrôles PWA et hors connexion réussis.
- Aucune erreur JavaScript relevée dans ces deux parcours.

## Limites

L’image disponible via le lien partagé est un aperçu JPEG. Le fichier source est conservé dans public/branding ; le dessin et le lettrage n’ont pas été recréés. Le favicon SVG contient une image matricielle, ce n’est pas une vectorisation. Les contrôles mobiles sont simulés sur ordinateur. L’installation système et la mise à jour de l’icône d’une app déjà installée sur téléphone n’ont pas été testées.
