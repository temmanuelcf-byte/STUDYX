# Socle 3D

Atlas, Space et Brain utilisent déjà `src/modules/exploration-shared/WebGLStage.tsx`. Anatomy et Dimension reprennent ce composant pour le plein écran, la visibilité et la reprise après perte de contexte. Les deux scènes partagent un Canvas R3F, les contrôles orbitaux Drei, le réglage de la caméra, l’éclairage et la densité de pixels plafonnée à 1,5. Les contrôles et les vues SVG restent utilisables au clavier. Les formes sont des géométries natives, sans modèle externe à télécharger.

Les profils graphiques paramétrables, la compression de textures et l’édition de scènes importées restent à développer avec leurs premiers cas d’usage.
