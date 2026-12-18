# Registre de modules

`src/nexus/registry.ts` reprend les entrées de `src/app/navigation.ts` et ajoute les sous-modules Infinity et les pages Nexus. Chaque entrée expose sa route stable, un libellé, une icône Lucide, un espace, une version et son statut disponible. L’indication de compatibilité côte à côte est réservée à l’éditeur de formules et au simulateur de moyenne. Le répartiteur de l’application assure toujours le chargement effectif.

Déclarer un nouveau module seulement après avoir ajouté sa route et vérifié son fonctionnement. Tester le lanceur, le Dock et la recherche avec la même entrée. Finance Terminal est absent du dépôt audité.
