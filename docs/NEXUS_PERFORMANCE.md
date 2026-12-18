# Performance

L’accueil montre un aperçu Brain en SVG. L’horizon utilise une image statique d’Atlas et du CSS. Les moteurs WebGL restent dans leurs modules. La page Nexus est un chunk différé. Les vues des modules sont démontées lors d’un changement de page, sauf les deux outils légers sélectionnés dans un même workspace.

Le build Vite indique environ 14 kB minifiés et 4,7 kB gzip pour le chunk NexusPages. Les styles Nexus sont inclus dans la feuille principale. Un chunk partagé préexistant dépasse le seuil d’avertissement de Vite. Aucun débit d’images ni profil mémoire matériel n’a été mesuré.
