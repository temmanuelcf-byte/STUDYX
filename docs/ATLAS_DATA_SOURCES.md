# Sources d’Atlas

- **Frontières**. Le fichier existant `public/geo/world-110m.geojson` dérive de Natural Earth Admin 0 à 1:110 M. Il est utilisé aussi par l’Atlas 2D. Certaines géométries côtières et petites îles sont omises. Le statut diplomatique n’est pas évalué par STUDYX. [Natural Earth](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/)
- **Imagerie**. Blue Marble: Next Generation, mosaïque mondiale de janvier 2004, JPEG 2048 × 1024 px récupéré le 17 décembre 2026. Crédit NASA Earth Observatory et Reto Stöckli. [Fiche et crédit](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/)
- **Capitales et repères**. Les 17 repères sont ceux du catalogue STUDYX existant. Les recherches initiales utilisent les noms de ce catalogue et les noms de territoires Natural Earth. Le code et le continent d’une fiche proviennent du fichier Natural Earth.

Pour récupérer de nouveau la mosaïque, exécuter `bash scripts/fetch-exploration-earth.sh`. Le script vérifie l’empreinte SHA‑256 avant de remplacer le fichier.
