# Sources

- `src/legacy/data/index.js` expose les matières, les chapitres, les définitions et les références aux cartes mentales STUDYX. Chaque fiche peut ouvrir son chapitre source.
- Les données du profil proviennent d’Arena, dans IndexedDB. Les identifiants de concepts de démonstration de la graine Arena sont exclus de la vue Universe.
- Le catalogue relie les vecteurs au mouvement, le mouvement aux forces, les statistiques à la démographie et la cartographie aux territoires français. Le texte justificatif est dans `catalog.ts`.
- Les références Atlas et Space pointent vers les routes existantes, dont les sources Natural Earth, NASA et JPL sont documentées séparément.
