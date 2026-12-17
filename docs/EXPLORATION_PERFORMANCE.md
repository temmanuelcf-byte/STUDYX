# Performances de la première livraison

- Texture Blue Marble : 198 176 octets, 2048 × 1024 px. Contours réutilisés : 258 019 octets. Les deux fichiers sont hors du bundle JavaScript.
- Scènes et panneaux à chargement différé. Rendu sur demande, rapport de pixels borné à 1,5, et scène WebGL démontée hors du viewport. Le temps simulé se met en pause durant le masquage de l’onglet.
- Les modules 3D réutilisent Three.js, React Three Fiber et Drei déjà installés. Les couches retouchent une texture de 2048 × 1024 px uniquement lors d’un changement des options ou des données.
- Le build conserve des avertissements existants sur les gros modules et un parseur tiers. Les tests raycasting et contexte WebGL ont été réalisés avec Chromium et SwiftShader. Aucun débit d’images Safari ou mobile physique n’a été mesuré.
- Mesures Vite des chunks propres aux vues : Atlas Terre 3D, 4,99 kB gzip pour le panneau et 1,60 kB pour la scène. Space, 4,06 kB et 1,31 kB. Ces tailles excluent le code commun et les bibliothèques WebGL partagées.
