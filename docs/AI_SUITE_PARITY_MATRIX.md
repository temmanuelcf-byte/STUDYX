# Matrice de parité

Les sources publiques décrivent les capacités mises en avant par StudyX.ai. L’audit n’a utilisé ni compte ni abonnement. Les résultats d’exécution concernent le code STUDYX et figurent dans `AI_TEST_REPORT.md`.

| Référence publique | Équivalent STUDYX et état | Dépendance ou limite | Vérification STUDYX |
| --- | --- | --- | --- |
| [Tutorat, questions en texte et photo](https://studyx.ai/ai-tutor) | Ask partiel, Scanner opérationnel | WebLLM pour la génération, Tesseract pour les images | Refus explicite sans modèle et chemin vers Scanner |
| [Aide mathématique](https://studyx.ai/math-solver) | Calcul numérique déterministe, lien Math | Math.js, solution symbolique détaillée selon le module existant | Fraction composée comparée à 0,875 |
| [Notes et résumés à partir de sources](https://studyx.ai/tools) | Extraits et Studio existant, partiel | Extraits verbatim, rédaction générative facultative | PDF à deux pages et sauvegarde |
| [Flashcards de PDF et de texte](https://studyx.ai/tools) | Cartes déterministes et Learn, opérationnel sur passages exploitables | Réutilise l’extracteur Learn et son système actuel de révision | Création du paquet et ouverture Learn |
| [Quiz de texte et de documents](https://studyx.ai/tools) | Quiz à trous, partiel | Les autres formats suivent les parcours existants ou restent à étendre | Correction et passage source |
| [Organisation de l’espace d’étude](https://studyx.ai/ai-tutor) | Nexus, Library et Brain opérationnels selon les écrans | Liaisons Suite limitées à la source, aux cartes et à Brain | Navigation et persistance |
| [Question et formats bureautiques/multimédia](https://studyx.ai/link/) | Recherche locale PDF/TXT/MD/CSV et extraction DOCX, partiel | Vidéo, transcription et analyse des figures à développer | PDF textuel, DOCX, diapositives dans l’ordre de présentation et rejet du format non supporté |
| [Correction et réécriture](https://studyx.ai/ai-tutor) | Style et Studio présents, parité non vérifiée | Analyse linguistique générative dépendante d’un modèle | Audit des routes |
| [Contrôle de similitude et détection IA](https://studyx.ai/plan) | À développer pour comparaisons locales | Une similitude ne permet pas de déduire le plagiat ni l’auteur | Aucun verdict généré |
| [Plans et quotas payants](https://studyx.ai/plan) | Essentiel déterministe et WebLLM facultatif | Aucun abonnement ni fournisseur réseau branché à la Suite | Contrats de routage et test sans réseau externe |
