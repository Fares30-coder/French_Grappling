# Test fermé Google Play

Tâche 8 de `docs/plan-app-mobile.md`. Règles de Google vérifiées le 2026-12-17.

## Les règles

- Compte développeur personnel créé après le 13 novembre 2023 : **12 testeurs inscrits pendant 14 jours d'affilée** avant de demander l'accès à la production. Un testeur qui part puis revient repart de zéro. ([Google](https://support.google.com/googleplay/android-developer/answer/14151465?hl=fr))
- Google regarde aussi si les testeurs ont vraiment utilisé l'app, et demande ce qu'ils en ont dit. L'examen prend en général 7 jours au plus. Viser **15 à 20 inscrits** pour garder une marge.
- Le test **interne** ne compte pas dans les 14 jours.
- Pour le test fermé, il faut déjà une politique de confidentialité en ligne et le [formulaire « Sécurité des données »](https://support.google.com/googleplay/android-developer/answer/10787469?hl=fr).
- L'app doit viser [Android 16 (API 36)](https://support.google.com/googleplay/android-developer/answer/11926878?hl=fr) et accepter les [pages mémoire de 16 Ko](https://developer.android.com/guide/practices/page-sizes) : vérifiés tous les deux sur la version de développement arm64.

## À décider avant d'ouvrir la fiche

**Ton adresse sera publique.** Google affiche l'[adresse complète](https://support.google.com/googleplay/android-developer/answer/13628312?hl=fr) d'un développeur qui gagne de l'argent sur Google Play, et un [numéro de téléphone](https://support.google.com/googleplay/android-developer/answer/17594752?hl=fr) pour un compte personnel déclaré comme professionnel. Si tu ne veux pas montrer ton domicile, une domiciliation de la micro-entreprise est à prévoir avant.

## 1. Créer la clé de signature (une seule fois)

À faire toi-même dans un terminal : le mot de passe ne doit passer ni par le dépôt, ni par une conversation.

```bash
mkdir -p ~/.tatamap && chmod 700 ~/.tatamap
"/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/keytool" -genkeypair \
  -keystore ~/.tatamap/upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
security add-generic-password -a "$USER" -s tatamap-upload-key -w
```

`keytool` demande un mot de passe, puis `security` demande de le retaper : mets le même. Garde une copie du fichier et du mot de passe dans ton gestionnaire de mots de passe. Avec Play App Signing, Google garde la clé finale : si tu perds celle-ci, il peut la remplacer.

## 2. Construire l'app

```bash
pnpm --filter @tatamap/mobile build:android
```

Le fichier à envoyer est `apps/mobile/android/app/build/outputs/bundle/release/app-release.aab`. Le build est découpé en étapes pour tenir sur un Mac de 8 Go : prévoir 5 Go libres et de 10 min à 1 h 15, Mac branché et applications fermées. **Allé au bout le 2026-12-17** avec une clé jetable : fichier de 44 Mo, arm64 et ARM 32 bits, signature valide, bibliothèques 64 bits alignées sur 16 Ko, clé de test RevenueCat absente. Refait et vérifié le même jour avec la vraie clé (`versionCode` 1), copie dans `~/.tatamap/`. Si le build s'arrête faute de place, le reprendre avec `pnpm --filter @tatamap/mobile build:android --resume`. Avant chaque nouvel envoi, augmenter `versionCode` dans `apps/mobile/app.json`.

**Toujours lancer la version signée avant de l'envoyer** : l'optimiseur de code (R8) ne tourne pas en développement. Au premier essai, le 2026-12-17, elle plantait au lancement (constructeur de la base de WorkManager supprimé) ; corrigé par une règle dans `app.config.js`, build refait et vérifié, copie dans `~/.tatamap/`. Essayée ensuite sur l'émulateur : 3D, rotation, hors ligne (15 sur 15), lien de confidentialité et statistiques bons. Refaite le soir même sans « Choix publicitaires » (inutile sans annonce) : lancement, 3D, rotation et `animation_completed` bons, hors ligne non réessayé. PostHog peut afficher un événement avec 5 minutes de retard. Pour installer un `.aab` sur l'émulateur : [`bundletool`](https://github.com/google/bundletool/releases) (`build-apks --connected-device`, puis `install-apks`), signé avec la clé de debug : essai local seulement, ne jamais distribuer ce fichier. Cet essai ne valide ni la signature finale ni l'achat : refaire un essai depuis la piste de test du Play Store.

Un premier build sans les identifiants AdMob et RevenueCat est possible : l'app affiche alors l'encart « Devenir sponsor » et pas de bouton d'achat. Cela permet de lancer les 14 jours sans attendre les tâches 7b et 7d.

## 3. Dans la Play Console

1. **Créer l'application** : nom « Tatamap », français (France), application, gratuite. L'identifiant `com.tatamap.app` devient définitif au premier envoi.
2. **Contenu de l'application** :
   - Politique de confidentialité : `https://tatamap.fr/confidentialite` (**à mettre à jour avant**, voir plus bas)
   - Annonces : oui
   - Accès à l'app : tout est accessible sans compte
   - Public cible : 16 ans et plus (aucune tranche « enfants », sinon les règles Familles s'appliquent)
   - Classification du contenu : questionnaire à remplir ; sport de combat, sans sang ni arme
   - Identifiant publicitaire : oui, pour la publicité
   - Sécurité des données : tableau ci-dessous
3. **Fiche du store** : tout est prêt dans `content/marketing/play-store/` (dépôt privé) : `fiche.md`, icône 512 × 512, bannière 1024 × 500, 5 captures 1080 × 1920 (Google refuse plus allongé que 2:1).
4. **Tests > Test fermé** : créer la piste, choisir les pays (France, Belgique, Suisse, Luxembourg, Canada), ajouter la liste d'adresses Gmail ou un groupe Google, envoyer le fichier `.aab`, accepter Play App Signing.
5. Envoyer le lien d'inscription aux testeurs, puis vérifier chaque semaine que 12 au moins sont toujours inscrits.
6. Après le premier envoi : créer le produit « Sans pub » à 4,99 € (tâche 7d), et ajouter ton adresse aux [testeurs de licence](https://support.google.com/googleplay/android-developer/answer/6062777?hl=fr). **Un testeur absent de cette liste paierait pour de vrai.**

### Réponses pour « Sécurité des données »

Préparées d'après le code et les pages de [Google AdMob](https://developers.google.com/admob/android/privacy/play-data-disclosure) et de [RevenueCat](https://www.revenuecat.com/docs/platform-resources/google-platform-resources/google-plays-data-safety). À relire au moment de remplir le formulaire.

| Donnée | Qui | Collectée | Partagée | Pourquoi |
| --- | --- | --- | --- | --- |
| Position approximative (déduite de l'adresse IP) | AdMob, RevenueCat | oui | oui (AdMob) | publicité, statistiques, lutte contre la fraude |
| Interactions avec l'app | AdMob, PostHog | oui | oui (AdMob) | publicité, statistiques |
| Plantages et diagnostics | AdMob | oui | oui | publicité, statistiques |
| Identifiants de l'appareil (identifiant publicitaire) | AdMob | oui | oui | publicité, lutte contre la fraude |
| Historique des achats | RevenueCat | oui | non | fonctionnement de l'app |

Données chiffrées pendant le transfert : oui. Les statistiques PostHog peuvent être refusées dans « À propos ». RevenueCat donne à chaque installation un identifiant anonyme : prévoir comment répondre à une demande d'effacement (suppression du client dans son tableau de bord). Si le premier build part sans AdMob ni RevenueCat, déclarer quand même la version complète évite de refaire le formulaire.

## 4. Trouver les testeurs

Il faut un téléphone Android et un compte Google. Pistes : ton club d'abord, puis les clubs voisins et les groupes de JJB francophones.

> Salut ! Je pratique le jiu-jitsu brésilien et je prépare Tatamap, une app gratuite qui montre les techniques en 3D : tu tournes autour des combattants et tu avances étape par étape, même sans réseau au club.
>
> Avant de la publier, Google me demande 12 testeurs sur Android pendant 14 jours. Tu veux en faire partie ?
>
> 1. Envoie-moi l'adresse Gmail de ton téléphone : elle sert seulement à t'inscrire au test.
> 2. Je t'envoie un lien : tu acceptes le test et tu installes l'app depuis le Play Store.
> 3. Garde-la au moins 14 jours sans quitter le test, ouvre-la de temps en temps, et dis-moi ce qui coince ou ce qui manque.
>
> Pour voir à quoi ça ressemble : https://tatamap.fr. Merci, et à bientôt sur le tatami !

À demander vers le 5e et le 12e jour (Google pose ces questions ensuite) : qu'as-tu regardé ? qu'est-ce qui t'a bloqué ? l'animation est-elle fluide, et sur quel téléphone ? qu'est-ce qui te ferait revenir ?

## 5. Ce qui bloque

**Avant le test fermé**

- Politique de confidentialité : texte de l'app écrit dans `packages/shared/src/legal.ts` le 2026-12-17. **En ligne** depuis le 2026-12-17 (PR #65). L'app y renvoie, en bas de l'accueil.
- Accepter le DPA de PostHog et celui de RevenueCat (durée de conservation et transferts hors UE à vérifier chez RevenueCat). Conservation PostHog : 1 an avec l'offre gratuite, donc sous les 25 mois ; une offre payante passe à 2 ans et demande de corriger le texte.
- Un essai sur au moins un vrai téléphone Android.

**Avant la publication**

- 7b : apps AdMob et messages de consentement en français.
- 7d : produit « Sans pub » dans les deux stores, relié à RevenueCat, puis achat et restauration essayés en sandbox.
- 5 : mesure sur un Android d'entrée de gamme (ADR 0008).
- 10 : fiches des deux stores et soumission.
