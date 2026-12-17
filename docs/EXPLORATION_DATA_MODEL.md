# Modèle de données

| Contrat en service | Champs principaux |
| --- | --- |
| `GeoCoordinate` | Latitude, longitude, en degrés |
| `Dataset` | Identifiant stable, version, fournisseur, source, droits, résolution, couverture, limites, ressource optionnelle et taille |
| `World` | GeoJSON FeatureCollection de polygones et multipolygones issus du fichier du projet |
| `Body` et `Orbit` | Identifiant, nom, rayon, couleur de rendu, six paramètres et six taux séculaires |
| Couches Atlas V1 | Version, frontières, repères, grille |

Les couches sont stockées dans `prefs.explorationLayers` de l’espace local STUDYX. Un profil ancien ou une version inconnue reçoit les valeurs par défaut. Les champs non valides sont remplacés individuellement. Les modèles d’éphémérides, indicateurs, événements historiques, annotations 3D et parcours seront introduits avec les fonctionnalités qui les lisent et les écrivent.
