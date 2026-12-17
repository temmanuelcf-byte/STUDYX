# Mesures Brain Universe

Médianes de sept mesures après échauffement, Node 24 sur la machine Cloud, graphes synthétiques avec environ une arête par nœud. Les temps portent sur le calcul en mémoire.

| Nœuds | Index | Disposition | Recherche |
| ---: | ---: | ---: | ---: |
| 300 | 0,26 ms | 0,35 ms | 1,57 ms |
| 1 000 | 0,20 ms | 0,16 ms | 6,72 ms |
| 5 000 | 7,77 ms | 6,10 ms | 28,54 ms |
| 10 000 | 13,97 ms | 2,05 ms | 70,17 ms |

Le build Vite mesure 8,41 kB gzip pour la page et 1,42 kB gzip pour la scène propre à Universe, hors dépendances partagées. Le rendu 3D utilise des sphères instanciées, moins de matériaux, le rendu à la demande et une densité de pixels plafonnée à 1,5. Les chiffres ci-dessus ne mesurent ni le débit GPU, ni le multitouch sur iPad, ni de graphes denses.
