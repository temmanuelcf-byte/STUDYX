# Modèle de données

Le contrat Node contient l’identifiant, le type, le titre, la description, la matière, les chapitres et l’origine. Edge contient ses extrémités, son type, sa provenance, son statut de validation et sa justification. L’export JSON contient `schemaVersion: 1` et les nœuds et arêtes affichés.

Les créations sont enregistrées au format `Concept` et `ConceptLink` déjà compris par Arena. `ConceptLink.reason` est optionnel pour que les anciennes sauvegardes restent lisibles. Un prérequis persiste également dans `Concept.prerequisiteIds`. Lorsqu’une relation vise une définition issue du catalogue, un enregistrement local avec le même identifiant rend la cible accessible aux services existants. La projection fusionne cet enregistrement avec sa source catalogue.

Les modèles d’évidence et de maîtrise restent ceux d’Arena. Les migrations, versions et imports avancés devront être définis avec leurs opérations réelles.
