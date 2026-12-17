# Avancement Brain Universe

| Phase | État |
| --- | --- |
| 0 · Audit | Inventaire du catalogue, du stockage, des outils Brain, Mastery, Mistakes, Timeline et des dépendances WebGL. |
| 1 · Noyau | Graphes de cours et personnels, validation des créations, recherche, export JSON, lecture de la maîtrise et des erreurs. |
| 2 · Universe | Vues 3D et 2D, zoom, rotation, sélection, filtres, fiche et focus à plusieurs degrés. |
| 3 · Intelligence | Préparée via les données existantes. Parcours et recommandations avancés à développer. |
| 4–8 | Imports, édition avancée, mémoire, intégration complète, IA locale et optimisation sur appareils réels à développer. |

Le catalogue de départ contient **1 105 nœuds** dont **951 notions**, **140 chapitres** et **14 matières**, pour **1 095 relations**. Les données de démonstration sont exclues de ce décompte. Un profil vierge initialise en plus deux entrées complémentaires d’Arena, pour un total observé de 1 107 nœuds et 1 097 relations à l’écran.

Les nouveaux fichiers applicatifs se trouvent dans `src/arena/modules/brain/universe/`. L’intégration adapte le routage Arena, la navigation, le lien dans Brain, le type de relation et l’index des recherches. Les tests de données et de parcours sont dans `tests/brain-universe*`.
