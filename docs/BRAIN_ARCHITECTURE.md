# Architecture Brain Universe

## Audit de départ

Base `c2c2a35` sur la branche Atlas & Space déjà livrée. Arena possède un Brain React Flow avec édition et parcours, un calcul Mastery, un carnet Mistakes, une chronologie et les révisions FSRS. Le catalogue contient 140 chapitres, 14 matières et 306 cartes mentales. Les tables Arena reposent sur le stockage local partagé de STUDYX. Les contenus de démonstration sont identifiés par leurs identifiants de graine. Three.js, React Three Fiber, Drei et Lucide sont déjà installés. Les tokens proviennent de l’application et de son thème 01B.

## Livraison

`src/arena/modules/brain/universe` sépare catalogue, moteur pur, dépôt local et interface. Le moteur produit un graphe utilisable hors interface. L’adaptateur lit les données d’Arena et prolonge son stockage. Le graphe historique et son édition restent accessibles sur `/#/brain`. L’exploration s’ouvre sur `/#/brain/universe`. Un paramètre `concept` contient l’identifiant sélectionné.
