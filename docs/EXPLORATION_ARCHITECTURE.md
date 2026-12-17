# Architecture Atlas et Space

## Audit de départ

Le commit `3283351` contient déjà un Atlas Arena avec carte Leaflet, frises, stockage des annotations et un globe D3 orthographique. Les Laboratoires et l’Arcade partagent un système solaire schématique. Math utilise déjà Three.js, React Three Fiber et Drei. Les routes sont chargées à la demande dans Arena. React, TypeScript, les tokens 01B, Lucide, la navigation et IndexedDB restent ceux du projet principal. La configuration TypeScript générale utilise `strict: false`.

## Intégration du noyau

- `src/arena/modules/atlas` conserve les vues existantes et ajoute la scène Terre 3D. D3 traite les contours, les couches et la sélection sphérique. Les centres des fiches et les sélections à l’écran passent par les mêmes conversions.
- `src/modules/space` contient le moteur orbital séparé du rendu, la scène et l’interface de contrôle du temps.
- `src/modules/exploration-shared` fournit les coordonnées, le registre, le conteneur WebGL, le style et le stockage des couches versionné.
- `public/exploration` contient l’image terrestre locale. Le service worker existant la propose dans la préparation des ressources hors ligne.

Les sélections et consultations ne créent aucune preuve dans Mastery. Les quiz Atlas déjà intégrés conservent leurs services existants.
