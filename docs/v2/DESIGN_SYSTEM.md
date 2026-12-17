# Design system

Les variables publiques de marque viennent de `src/branding/tokens.css`. Le lot initial garde les couleurs sémantiques de l’application. Les modules Arena possèdent déjà des primitives dans `src/arena/shared/components/ui.tsx` et des composants de graphe, cartes, exercices et mathématiques. Les nouvelles primitives transversales sont destinées à la coque et aux nouveaux écrans. La migration des modules se fait par écran quand leurs comportements peuvent être vérifiés.

La galerie interne doit permettre de manipuler actions, formulaires, navigation et états applicatifs avec les mêmes composants que le produit.

## Première livraison

Galerie dans Paramètres → Composants de l’interface, ou via Cmd/Ctrl+K avec « Design system ». `src/design/ui.tsx` fournit Button, IconButton, Surface, Badge, ProgressBar, FormField, Input, Select, Textarea, Dialog, Feedback et Skeleton. L’élément HTML dialog gère la modalité et le focus. FormField relie le nom, l’aide et l’erreur au champ. Les vues de chargement et d’échec utilisent ces primitives dans la coque.

`src/design/system.css` centralise les espacements, la taille tactile, le rayon, les bordures, les ombres et la transition courte du premier lot. Les couleurs de marque restent dans les tokens 01B. Le fichier Inter variable Latin est distribué sous SIL OFL, via Fontsource 5.3.2, avec repli vers les polices système pour les autres écritures. Le logo monochrome dérive du tracé 01B.

Les groupes de menu et leurs libellés existants gardent les préférences de repli. Le catalogue typé fournit une liste unique de routes à la recherche. Les breakpoints de la coque et les couches CSS historiques restent en place avant leur convergence. Les composants complexes, le thème React partagé, les jetons de superposition et le catalogue pédagogique restent à harmoniser dans les lots qui les utilisent.
