# Moteur de graphe

- Construire le graphe à partir des définitions et du rattachement existant, puis fusionner les concepts et relations du profil.
- Dédupliquer les arêtes par type et extrémités. Les relations « est lié à » sont dédupliquées dans les deux sens.
- Utiliser un index d’adjacence pour le focus de 1 à 3 degrés et parcourir les prérequis orientés lors de la validation des cycles.
- Rechercher par mots, sans distinction d’accents. Les titres correspondent avant le texte des définitions.
- Disposer les matières sur une grille, les chapitres autour de leur matière et les notions en profondeur autour de leur chapitre. La disposition est déterministe et commune aux vues.
- Dans la 3D, un ensemble de sphères instanciées et deux buffers de segments affichent les objets et les liens. Les ressources et définitions restent consultables dans la fiche.
