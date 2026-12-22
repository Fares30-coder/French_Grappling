# Retour d'expérience Pigé → app mobile Tatamap

Bilan de Pigé (app quiz Flutter + Supabase, du 25 novembre au 14 décembre 2026 : acceptée par Apple dès la première soumission, environ 2 semaines après le premier commit).
Ce document sert de guide de démarrage pour l'app mobile Tatamap : les bonnes habitudes à garder, ce qu'il faut corriger, et les pièges des stores.
À relire au début de chaque phase.

État au 2026-12-12 : le site web est en ligne ; l'examen AdSense est en attente de validation par Google.

---

## 1. Règle n° 1 : produit avant code

Sur Pigé, l'exécution technique était bonne, mais la distribution et les retours de joueurs sont passés après le code : aucune vidéo TikTok ni aucun testeur réel avant la soumission.
Pour Tatamap, il faut faire l'inverse : **construire une audience et valider avant de construire**.

- [ ] **Avant toute ligne de code mobile**, écrire en 5 lignes : pour qui, quel problème, pourquoi une app plutôt que le site, la métrique principale, et ce qui est exclu du MVP.
- [ ] **Métrique principale** choisie dès le départ (exemple : rétention à J7, ou techniques consultées par session). Elle est regardée chaque lundi avant d'ouvrir l'éditeur de code.
- [ ] **Une heure de produit ou de marketing par jour, avant le code** : contenu Instagram/TikTok, échanges avec des pratiquants, lecture des retours.
- [ ] **Publier du contenu dès la première semaine.** Les animations 3D de Tatamap sont du contenu vidéo tout trouvé (`pnpm video:render`). Viser 1 vidéo par jour, imparfaite plutôt qu'absente.
- [ ] **5 tests joueurs en face à face** à chaque jalon (maquette, première version jouable, avant la soumission). Tendre le téléphone, regarder, ne rien expliquer. Une source facile : ton club.
- [ ] **Une hypothèse écrite avant chaque feature** : « Je pense que X va faire bouger Y. » Si tu ne peux pas l'écrire, tu ne codes pas. Vérifier d'abord avec la plus petite version possible (sondage, story, maquette).
- [ ] **Tenir une liste « On ne fait pas »** dans le plan, avec la raison de chaque refus.

## 2. Démarrage : à vérifier le jour 1

Ces deux erreurs de Pigé ont laissé de la dette définitive : le nom a changé après le scaffold (paquet `quizzeo` gardé pour toujours), et `com.pige.app` était déjà pris sur Google Play, ce qu'on n'a découvert qu'à la fin.

- [ ] Vérifier le **nom** : TMview (marques FR/EM/WO), App Store, Google Play, sociétés, domaine. Surveiller Tatamy (tatamy.app).
- [ ] Réserver **tatamap.fr / .com**.
- [x] Instagram : compte **@tatamap.app** (2026-12-22).
- [x] TikTok : compte **@tatamap6** (2026-12-22, @tatamap pris).
- [ ] Vérifier que l'**identifiant de l'app est libre sur les DEUX stores** avant de créer le projet : bundle ID iOS et applicationId Android (exemple `com.tatamap.app`). Créer tout de suite l'app dans App Store Connect et dans la Play Console pour le réserver.
- [ ] Ne nommer paquets, produits in-app et URL qu'**après** la validation du nom.
- [ ] Comptes développeur : Apple (99 €/an ; W-8BEN, banque, accord des apps payantes) et Google Play (25 €).

## 3. Stores : les contraintes qui dictent le calendrier

- **Google Play, compte personnel récent : test fermé obligatoire de 14 jours avec au moins 12 testeurs actifs**, puis la demande d'accès à la production. Prévoir **au moins 3 semaines**. Lancer le test fermé **le plus tôt possible**, avec un build minimal ; recruter les testeurs au club ou auprès de la communauté.
- **Apple** : revue en 1 à 3 jours en général. Choisir « Publier manuellement » pour maîtriser la date de sortie.
- Ce qui a fait passer Pigé du premier coup (modèle : `App_quiz/docs/audits/2026-12-08-t27-soumission-ios.md`) :
  - fiche App Privacy remplie à partir de ce que le code collecte réellement ;
  - **suppression de compte dans l'app** (obligatoire dès qu'il y a des comptes) ;
  - Sign in with Apple si une autre connexion sociale est proposée ;
  - politique de confidentialité et mentions en ligne (le site Tatamap peut les héberger) ;
  - notes au relecteur, avec la marche à suivre pour tester chaque feature.
- **Pubs** : consentement UMP (RGPD) avant toute pub personnalisée, ATT sur iOS, ID de test AdMob en dev, vrais ID seulement au build release.
  ⚠️ **Décision ouverte : pop-ups / interstitiels.** La règle actuelle du site est « pas de pop-ups ». Elle sera réévaluée pour l'app selon le business plan, à trancher dans un ADR qui remplacera la règle dans `CLAUDE.md`. Si les interstitiels sont retenus, appliquer les règles de Pigé :
  - seulement à une pause naturelle (par exemple en quittant une technique), **jamais pendant une animation 3D** ni pendant l'utilisation de l'éditeur ;
  - fréquence plafonnée (exemple : 1 toutes les 3 techniques et au plus 1 toutes les 3 minutes), jamais au lancement de l'app ;
  - option payante « sans pub » pour l'acheter, et pub récompensée facultative pour débloquer un bonus ;
  - mesurer l'effet sur la rétention à J7 : si elle chute, revenir en arrière.
  Les règles AdMob interdisent les interstitiels placés à un moment inattendu ou qui gênent la navigation.

## 4. Habitudes techniques à garder (elles ont marché)

- **ADR pour chaque décision structurante** (`docs/adr/`), et une section « Décisions prises » datée dans `CLAUDE.md`, qui indique quelle décision en remplace une autre.
- **Plan unique** (`docs/plan-*.md`) avec des tâches numérotées, un statut, des dépendances, des tâches marquées « indispensable à la publication » ; mis à jour dans chaque PR.
- **Une feature = une branche + une PR**, et une revue sécurité avant chaque PR sensible.
- **Conformité traitée tôt** (consentement, légal, suppression de compte) plutôt que la veille de la soumission.
- **Ne jamais faire confiance au client** : les droits et achats sont vérifiés côté serveur, et le contenu sensible n'est pas dans le dépôt public.
- **Tests sur de vrais appareils**, y compris un réseau lent, les achats en sandbox de bout en bout, iOS et Android.
- **Aucun secret dans le dépôt**, ni dans la conversation.
- **Contenu sourcé et relu** : sur Tatamap, chaque technique est validée par un pratiquant gradé.

## 5. Corrections techniques

- [ ] **Premier ADR mobile : le choix de la stack.** Sur Tatamap, le critère n° 1 est la **réutilisation du viewer 3D** (R3F, `rig.ts`, `fighter.v3.glb`) et des schémas Zod. Options à comparer, avec un prototype d'une demi-journée sur un vrai téléphone : Expo + R3F native, Expo + WebView du viewer existant, Flutter + rendu 3D. Mesurer les FPS sur un Android d'entrée de gamme avant de trancher.
- [ ] **Hors ligne prévu dès le départ** (c'est la raison pour laquelle la PWA a été retirée) : les JSON statiques du site plus les assets glTF en cache, avec une stratégie de mise à jour versionnée.
- [ ] **Deux environnements dès qu'il y a de vrais utilisateurs** (dev/staging et prod). Sur Pigé, un seul projet Supabase : une migration ratée touchait directement les joueurs.
- [ ] **Vérifier, ne pas supposer** : lire les réglages dans la console plutôt que de les déduire. La région Supabase de Pigé a été documentée « Paris » à tort pendant 2 semaines alors qu'elle était à Francfort.
- [ ] **Vérifier la branche de base de chaque PR** avant de merger : plusieurs PR de Pigé ont été mergées dans une autre branche de feature, puis rattrapées vers main.
- [ ] **Commandes CLI ciblant le distant** : vérifier qu'elles visent bien la bonne cible (sur Pigé, `supabase db push` visait le local par défaut).
- [ ] **Analytics et plantages dès la première bêta** (PostHog UE, Sentry UE), sinon la métrique principale ne peut pas être mesurée.

## 6. Organisation et pilotage

- [ ] **2 tâches en cours au maximum.** Sur Pigé, 7 tâches clés étaient « en cours » en même temps, et leurs statuts sont devenus illisibles.
- [ ] **Statuts courts** dans le plan : une ligne = un état ; les détails vont dans la PR.
- [ ] **MVP minimal et défendu.** L'engagement de Pigé (XP, niveaux, combos, gels, sons…) a gonflé le périmètre. Pour Tatamap : bibliothèque, viewer 3D, hors ligne et favoris. Tout le reste attend des données.
- [ ] **Rythme tenable** : Pigé, c'est 293 commits en 17 jours. Mieux vaut un rythme régulier qu'un sprint épuisant suivi d'un trou.
- [ ] **Revue chaque semaine** (30 min, le lundi) : métrique, retours utilisateurs, ce qui sort du plan, prochaines 2 tâches.

## 7. Calendrier type (à adapter)

| Semaine | Produit / marketing | Technique |
| --- | --- | --- |
| 0 | Nom et identifiants vérifiés, comptes réservés, fiche « pour qui / pourquoi » | ADR stack après prototype 3D sur téléphone |
| 1 | 1 vidéo par jour, 5 entretiens pratiquants | Scaffold, viewer 3D, lecture du contenu statique |
| 2 | Recruter les 12 testeurs Google, liste d'attente | Hors ligne, analytics ; **test fermé Google lancé** et TestFlight |
| 3-4 | 5 tests en face à face, itérer | Corrections, conformité, pubs ; fiches des stores |
| 5 | Préparer le lancement (contenu prêt à l'avance) | Soumission Apple, demande de production Google |
| Sortie | Lancement sur les deux stores le même jour avec la campagne | Suivi des plantages et de la métrique principale |

## 8. Test à un mois

Si tu ne sais pas répondre à ces questions, la casquette produit a encore été mise de côté :
1. Pourquoi les utilisateurs reviennent, ou ne reviennent pas ?
2. Quel contenu a amené le plus d'installations, et pourquoi ?
3. Quelle feature as-tu décidé de **ne pas** faire, et sur la base de quelle donnée ?
