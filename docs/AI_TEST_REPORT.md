# Rapport de tests AI Suite

| Vérification | Résultat observé |
| --- | --- |
| `npm test` | 246 tests réussis, dont routage, citations, intégrité des sauvegardes, pages PDF distinctes et limites d’import. |
| Build Vite et TypeScript | Réussis. La vérification TypeScript stricte des contrats et du contrôle des fichiers a également réussi. |
| Chromium, suite de bout en bout | PDF à deux pages, citation ouvrant la page 2, import DOCX, calcul, flashcards Learn, création d’une notion Brain, quiz, refus d’un fichier renommé, état Ask sans modèle et reprise hors connexion d’un résultat local. Aucune requête HTTP à une origine externe dans ce scénario. |
| Chromium, Scanner | OCR Tesseract réel sur une image de test, relecture et sauvegarde, puis sélection de la note dans AI Suite. |
| Vérifications visuelles | Captures Chromium avec viewport téléphone et tablette paysage. |

Le scénario a révélé une contrainte du générateur de quiz historique sur les phrases courtes. La Suite produit désormais des textes à trous à partir de l’extracteur Learn, avec l’extrait d’origine vérifié. Le modèle WebLLM n’a pas été chargé pendant les tests. L’utilisation d’une caméra, Safari et les appareils iPad physiques restent à vérifier.

## Suite Fusion et PowerPoint

Le build de production et les 247 tests unitaires ont réussi. Les contrats et le parseur PPTX ont également passé un contrôle TypeScript strict ciblé. Le scénario Chromium importe un PPTX dont l’ordre réel inverse les noms de fichiers internes, compare les résultats à un document texte, vérifie l’exclusion d’une troisième source et le rejet d’un diaporama sans manifeste. Le résultat sauvegardé est rouvert hors connexion. Le scénario AI Suite PDF, DOCX et citations a aussi réussi.

## Ask sans modèle

Le build, les six tests unitaires AI Suite et le parcours Chromium ont réussi. Ask retrouve des extraits de PDF avec leur numéro de page, y compris après un rechargement hors connexion. Sans document ni modèle chargé, l’interface indique comment poursuivre. Le modèle WebLLM n’a pas été chargé pendant ce test.
