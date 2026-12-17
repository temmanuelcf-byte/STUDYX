# Performances mesurées

Sur Node 24, médiane de sept séries de 1 000 appels, après échauffement. Chaque valeur mesure un calcul seul.

| Calcul | Durée médiane |
| --- | ---: |
| Ressort, 121 points | 0,0168 ms |
| Population, 51 points | 0,0047 ms |
| Flow, 32 blocs | 0,0023 ms |

Les modules sont chargés à la demande et les scènes utilisent le rendu sur demande et la visibilité du conteneur. Ces chiffres ne mesurent ni le débit d’images ni le comportement de Safari. Les tests WebGL utilisent Chromium et SwiftShader.

Vite mesure 1,93 kB gzip pour le JavaScript du portail, 1,46 kB pour sa feuille de style et 1,06 kB pour le code des scènes 3D propres à cette livraison. Ces valeurs excluent les moteurs et bibliothèques partagés.
