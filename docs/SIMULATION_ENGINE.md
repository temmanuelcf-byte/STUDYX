# Contrat de simulation

`Experiment<State>` définit l’unité de temps et une fonction pure `evaluate`. `measures` échantillonne une durée bornée pour l’affichage ou l’export CSV. Les contrôles de lecture, pause, remise à zéro et déplacement temporel sont partagés.

- Genesis évalue la solution logistique avec une capacité constante. Le modèle d’une seule population n’identifie aucune espèce réelle. Le cas d’une population nulle est traité explicitement.
- Sandbox évalue un ressort linéaire idéal sans frottements. La position et la vitesse dérivent d’une même équation. Les tests comparent la somme des énergies à kA²/2.
- Flow utilise un interprète de données distinct. Quatre opérations numériques, 32 blocs et une amplitude de résultat bornée. Aucun code saisi n’est évalué.

Les solutions analytiques de ce lot sont déterministes. Les modèles et solveurs futurs conserveront leurs propres paramètres et contraintes.
