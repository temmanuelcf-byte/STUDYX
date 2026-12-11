# Validation et retour à une version précédente

Avant une mise à jour, exporter les données depuis Paramètres → Exporter tout et conserver le ZIP Netlify actuellement en service. Garder la même adresse de site pour conserver l’origine du stockage local et les retours de connexion configurés.

## Validation locale

Installer les dépendances avec `npm ci`, puis lancer `npm run verify:local`. Ce parcours lance les tests unitaires, la compilation, les contrôles PWA, le refus des imports invalides, six pages d’accessibilité et les contrats de comptes avec réponses HTTP interceptées. Sur Linux, installer le navigateur de test et définir CHROME_PATH vers son exécutable. Les ports 4180 et 5175 doivent être libres. Aucun e-mail réel n’est envoyé et aucun compte réel n’est créé par ces contrats.

Les contrôles axe-core sont automatiques et limités aux pages et états rendus. Ils ne certifient pas la conformité complète. Les résultats incomplets et les essais sur appareil physique nécessitent une vérification manuelle.

## Workflow préparé

Le fichier .github/workflows/validation.yml est déclenchable manuellement. Il ne déploie rien et ne s’exécute pas automatiquement à chaque modification. Il n’a pas été exécuté sur GitHub dans cette passe. Les quotas ou coûts éventuels de GitHub Actions dépendent du compte ; aucune exécution distante n’est déclenchée ici. La validation locale utilise des outils libres sans API payante.

## Revenir à une livraison précédente

1. Exporter les données actuelles avant toute opération.
2. Redéployer le ZIP Netlify précédent sur le même site, ou restaurer son déploiement conservé dans Netlify.
3. Recharger l’application et accepter la mise à jour proposée. Vérifier la version avant de reprendre le travail.
4. Si une restauration de données est nécessaire, utiliser une sauvegarde compatible avec cette version. Une restauration remplace les données locales : ne jamais supprimer le stockage du navigateur avant d’avoir un export vérifié.

Le retour arrière des fichiers de l’app a été documenté et les archives sont conservées. Aucun retour arrière réel du site distant ou de sa base de données n’est effectué par ce document. Les protections SQL/RLS doivent être examinées séparément avant toute modification serveur.
