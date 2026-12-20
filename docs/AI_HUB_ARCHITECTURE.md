# Architecture AI Hub

`src/ai-suite/contracts.ts` décrit les tâches, sources, citations et résultats versionnés. Le hub applique le routage, exécute les adaptateurs existants et retourne des références vérifiées. `storage.ts` conserve une vue utilisateur bornée à 25 résultats dans le profil STUDYX et transmet les cartes au store Learn. Les assistants historiques continuent de partager le gestionnaire WebLLM de STUDYX.

L’interface n’envoie aucune pièce jointe à un service d’inférence. Les résultats structurés de cette version sont construits par le moteur déterministe. Une future sortie structurée générative devra être validée avant écriture.
