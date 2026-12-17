# Vérification Atlas et Space

| Test | Périmètre |
| --- | --- |
| `npm test` | Suite STUDYX, dont conversions aller-retour, antiméridien, intégrité des fichiers du registre, équation de Kepler et distances aux apsides. |
| `npm run build` | Compilation TypeScript du projet, build Vite et inventaire PWA. |
| `tsc --strict` sur les trois moteurs sans interface | Orbites, coordonnées et registre de données. Le projet historique garde sa configuration TypeScript. |
| `CHROME_PATH=/usr/bin/chromium node tests/exploration-browser.mjs` | Chromium avec SwiftShader et viewport tactile 390 px. Raycasting de la France, recherche avec accents, réouverture des couches, scène Space, changement de date et d’échelle, perte et relance du contexte, deux routes rouvertes hors réseau. |

Les tests d’appareils Apple, les gestes au stylet, les mesures FPS sur appareil et les tests HTML des contenus des futurs parcours ne font pas partie de cette vérification.
