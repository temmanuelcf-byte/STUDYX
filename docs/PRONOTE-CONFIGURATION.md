# PRONOTE et ton compte STUDYX

Après la mise à jour, relie PRONOTE une fois depuis **ton compte STUDYX**
sur ton Mac. L’ancien connecteur gardait sa session uniquement en mémoire
et la perdait en changeant de compte ou en redémarrant. La nouvelle liaison
utilise le Trousseau macOS. Elle est gratuite pour l’usage local.

## À faire sur ton Mac

- [ ] Ouvrir [STUDYX](http://127.0.0.1:5177/#/pronote) avec ton compte et
  te reconnecter à PRONOTE.
- [ ] Autoriser l’accès au Trousseau si macOS le demande. Si la connexion
  par mot de passe reste temporaire, générer un QR dans PRONOTE et le
  saisir dans STUDYX avec son code de confirmation.
- [ ] Vérifier que la page PRONOTE affiche une liaison enregistrée. Fermer
  STUDYX, le rouvrir et confirmer que tes cours, devoirs et notes
  des trimestres disponibles s’actualisent avec le même compte.
- [ ] Contrôler le retour après déconnexion de STUDYX, après redémarrage du
  connecteur et après une perte de connexion. Utiliser « Déconnecter »
  dans la rubrique PRONOTE pour retirer volontairement la liaison.

Le mot de passe et le PIN servent lors de la connexion. La reprise utilise
le jeton d’appareil du Trousseau. Si PRONOTE révoque le jeton ou demande une
nouvelle vérification, relie à nouveau ton compte.

## À vérifier selon ton usage

- [ ] Tester sur Safari et un iPhone ou iPad réel. L’adresse locale du Mac
  est accessible sur le Mac. Pour la synchronisation depuis un autre
  appareil, il faut configurer un accès adapté à cet appareil et relier
  PRONOTE. L’import ICS peut servir pour ton planning.
- [ ] Si tu héberges STUDYX, renseigner l’adresse de retour du site dans
  Supabase et retester la connexion. Pour la récupération de mot de passe,
  vérifier que l’envoi des e-mails fonctionne avec la configuration choisie.
- [ ] Si tu veux la synchronisation PRONOTE sur un site public, faire
  confirmer les autorisations par l’établissement et l’éditeur, puis
  configurer le serveur PRONOTE, son coffre et le proxy HTTPS. Le ZIP
  Netlify sert le site et la PWA. [Détails pour la publication](../backend/README.md#netlify-et-publication)

Le connecteur mis à jour tourne déjà sur ce Mac. La reprise et l’isolation
ont été vérifiées avec des comptes simulés. La création, la mise à jour et
le retrait d’une entrée de test ont été vérifiés dans le Trousseau macOS.
La démonstration officielle accepte la connexion directe, mais ne fournit
pas de reprise mobile à ce compte de démonstration. Le test de reprise avec
ton compte scolaire reste à faire dans ton espace.
