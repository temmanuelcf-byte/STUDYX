# Architecture

React 19, TypeScript, Router à fragments et Vite 7. Le point d’entrée est `src/app/main.tsx`. La coque combine les pages React et les adaptateurs de vues DOM dans `src/legacy/views`. Les modules lourds sont chargés à la demande. Arena utilise notamment XYFlow, math.js, JSXGraph, KaTeX et Three.js. Le lecteur repose sur PDF.js et le scanner sur Tesseract.

```mermaid
flowchart TD
  Shell[Coque React et routes] --> Features[Modules React et vues historiques]
  Features --> Services[Services Arena et scolaires]
  Services --> Store[Store par compte]
  Store --> IDB[IndexedDB et blobs]
  Shell --> SW[Service worker et ressources hors ligne]
  Features --> Worker[Worker Sites]
  Worker --> API[Connecteur PRONOTE FastAPI]
  Features --> Auth[Supabase Auth et sauvegardes privées]
```

Le Worker relaie les routes PRONOTE autorisées et sert le client. Le secret Vercel est fourni côté serveur. Les sessions PRONOTE hébergées restent temporaires. Le dernier statut vérifié en production exigeait l’authentification STUDYX. Aucun import réel élève n’a été confirmé.

Arena est une façade du stockage commun. Son bus et le pont `hostBridge` rapprochent les résultats des vues historiques. Les opérations de tentative, maîtrise, erreur et timeline sont actuellement plusieurs écritures. L’atomicité et l’idempotence lors d’un échec partiel restent des critères de la phase 3. Avant d’ajouter une entité parallèle, vérifier `sharedRows`, `writeShared` et les services existants.

Le code hérité de Sync existe encore dans le dépôt. La route `/sync` redirige vers la bibliothèque. Son nettoyage éventuel demande une revue des données archivées et des dépendances de sauvegarde.
