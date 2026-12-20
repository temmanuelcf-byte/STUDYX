# Routage des modèles

Recherche, comparaison, fiche d’extraits, flashcards, quiz et calcul utilisent un moteur déterministe. Dans Ask, Automatique utilise WebLLM lorsqu’un modèle local est chargé et revient à la recherche par extraits lorsqu’il est indisponible. Le mode « Extraits du document uniquement » reste déterministe même si un modèle a été chargé.

Le mode par extraits exige un document indexé et affiche jusqu’à quatre passages avec leurs références. Sans correspondance, Ask le signale. Les questions générales demandent un modèle local chargé.
