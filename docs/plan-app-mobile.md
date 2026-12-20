# Plan : app mobile Tatamap

Démarré le 2026-12-15. Guide de démarrage : `docs/retex-pige-app-mobile.md` (à relire au début de chaque phase). Business plan : `content/marketing/business-plan-app-mobile.md`.

## Fiche produit (5 lignes)

- **Pour qui** : les pratiquants de JJB / grappling francophones, au club ou juste avant.
- **Problème** : revoir une technique sur le tatami, souvent sans réseau, sur un téléphone.
- **Pourquoi une app** : hors ligne (contenu et modèle 3D embarqués), lecture 3D fluide en plein écran, reprise de la dernière technique vue. C'est aussi ce qui la distingue du site (règle Apple 4.2).
- **Métrique principale** : rétention à J7 (regardée chaque lundi).
- **Hors MVP** : comptes, éditeur de poses, favoris, notifications, journal d'entraînement.

## Décisions

- 2026-12-15 : **prototype comparatif** Expo + React Three Fiber natif contre Expo + WebView du viewer web, FPS mesurés sur un Android d'entrée de gamme, puis ADR 0008 (stack mobile).
- 2026-12-15 : **pub et achat unique « Sans pub » dès la v1** (business plan : 4,99 €, RevenueCat, aucun abonnement). Pub = bannière ou encart seulement : la règle « pas de pop-ups » du site s'applique à l'app tant qu'un ADR ne la remplace pas.
- 2026-12-15 : **mêmes fonctions que tatamap.fr pour l'instant** : accueil, bibliothèque, page technique, carte des positions, À propos. Les favoris sont reportés, la carte entre dans le MVP. Seul ajout : le hors ligne.
- 2026-12-15 : **SDK RevenueCat 11, pas 12** : la version 12 n'est plus publiée sur CocoaPods (dépôt en lecture seule depuis le 2026-12-02), qu'Expo utilise encore. À revoir quand Expo passera à Swift Package Manager.
- 2026-12-16 : **statistiques sans consentement, avec refus possible**, sur la base de l'exemption de la CNIL pour la [mesure d'audience](https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience) (notre lecture, pas une validation de la CNIL). D'où l'API de PostHog plutôt que son SDK, qui donne un identifiant à chaque téléphone. L'app calcule elle-même le nombre de jours depuis la première ouverture et n'envoie que `day = 0` et `day = 7` ; la date n'est jamais envoyée, et elle est effacée à la première ouverture après le 7e jour. Rétention à J7 = `app_opened` avec `day = 7` ÷ `app_opened` avec `day = 0` sept jours plus tôt, en excluant `dev = true`.
- 2026-12-19 : **compte d'organisation** (numéro D-U-N-S demandé) : la règle des 12 testeurs ne vise que les comptes personnels, mais aucune page de Google ne dit qu'un compte converti en est dispensé pour une app déjà créée ; recommandé : continuer le test fermé en attendant la réponse de l'assistance. Conversion sans transfert d'app (détails dans `docs/test-ferme-android.md`).
- 2026-12-16 : **portfolio d'abord, petit revenu passif ensuite** (business plan révisé) : pas de prospection de sponsors ni de contenu payant pour l'instant.
- Code dans le monorepo : `apps/mobile` (réutilise `@tatamap/shared`, `rig.ts`, `fighter.v3.glb`). Données lues depuis `/data/v1/*.json` (ADR 0006), comme le site.

## Tâches

| # | Tâche | Statut | Dépend de | Publication |
| --- | --- | --- | --- | --- |
| 1 | Fiche produit et plan | fait | | |
| 2 | Réserver l'identifiant `com.tatamap.app` dans App Store Connect et la Play Console (aucune app publiée ne l'utilise au 2026-12-15). Play Console : app créée le 2026-12-18 ; reste App Store Connect | en cours (Fares) | | indispensable |
| 3 | Prototype A : Expo + R3F natif, le ciseau qui s'anime (vu sur un iPhone 12 le 2026-12-15 ; l'image reste vide sur le simulateur iOS) | fait | | |
| 4 | Prototype B : Expo + WebView du viewer, une page HTML hors ligne (`build:viewer`), bascule A/B dans l'app (vu sur un iPhone 12 le 2026-12-15) | fait | | |
| 5 | Mesure des FPS sur un Android d'entrée de gamme et sur iPhone, ADR 0008 (iPhone fait ; les deux moteurs fonctionnent sur l'émulateur Android le 2026-12-17, mais ses FPS ne comptent pas ; ADR 0008 **proposé** : garder la WebView) ; reste la mesure sur un vrai téléphone d'entrée de gamme | en cours | 3, 4 | |
| 5b | Nouveau style du site dans l'app : bleu tatami, police des titres, logo ceinture et icônes, accueil, cartes, page technique, carte (validé sur iPhone le 2026-12-15, ombres correctes ; le carré sombre autour des combattants n'existe que dans le simulateur iOS) | fait | PR #56 mergée | |
| 5c | Aperçus 3D dans la bibliothèque et la technique du jour, à la place des silhouettes : une image fixe par technique, dessinée une fois sur le téléphone par la page 3D intégrée, puis gardée dans le cache (hors ligne ; validé sur iPhone le 2026-12-15 : tous présents, accueil fluide). Si le moteur natif gagne, seule la prise d'image est à revoir | fait | | |
| 6 | MVP : bibliothèque (faite), hors ligne (fait, vérifié sur simulateur), page technique, accueil, carte des positions, À propos (faits) ; essayés sur l'émulateur Android 14 le 2026-12-17 (hors ligne : 15 techniques sur 15) ; reste un vrai téléphone Android. L'aperçu 3D coupé au premier lancement vient de l'ancien WebView 113 de l'émulateur (version signée : 4 fois sur 4) ; il disparaît avec la version 159 (2 essais sur 2) : rien à corriger | en cours | 5 | indispensable |
| 7a | Version de développement (`expo-dev-client`, installée en Wi-Fi sur l'iPhone 12) et pub AdMob : une bannière 300 × 250 dans la page technique, consentement UMP puis ATT, encart sponsor sans annonce (validé avec les annonces de test sur iPhone 12 le 2026-12-15 et sur l'émulateur Android le 2026-12-17) | fait | 6 | indispensable |
| 7b | AdMob, côté console (Fares) : apps iOS et Android, une bannière chacune, messages RGPD et IDFA en français. Au build de release : `ADMOB_IOS_APP_ID`, `ADMOB_ANDROID_APP_ID`, `EXPO_PUBLIC_ADMOB_BANNER_IOS`, `EXPO_PUBLIC_ADMOB_BANNER_ANDROID` (dans `apps/mobile/.env.local`, jamais commités). `build-android.sh` refuse un seul des deux identifiants Android, des identifiants inversés ou ceux d'exemple de Google. **Android fait le 2026-12-18** : app AdMob « Tatamap » (pas encore reliée au store), bannière « Page technique 300x250 » (actualisation et eCPM minimal optimisés par Google, tous les prix), message RGPD publié avec « Ne pas consentir » ; même identifiant d'éditeur qu'AdSense, donc `app-ads.txt` = `ads.txt`, en ligne (PR #73). Build `versionCode` 2 (PR #74) essayé sur l'émulateur : formulaire de consentement à la première page technique, refus en un clic, bannière servie (y compris après refus, en annonce non personnalisée), « Choix publicitaires » revenu, aucun plantage. Reste : relier l'app AdMob à la fiche Play une fois publiée (vérification d'`app-ads.txt`), et le côté iOS (app, bannière, message IDFA) | Android fait, iOS à faire | | indispensable |
| 7c | Achat unique « Sans pub » (RevenueCat, 4,99 € confirmé le 2026-12-15) : bouton en bas de l'accueil avec le prix du store, « Restaurer mes achats » ; un acheteur n'a ni bannière, ni encart sponsor, ni « Choix publicitaires », ni demande de consentement. Essayé sur iPhone 12 le 2026-12-16 avec le Test Store : achat enregistré, et reconnu au redémarrage avec RevenueCat injoignable ; affichage avant et après l'achat validé. Même résultat sur l'émulateur Android le 2026-12-17 (achat, annulation, échec, hors ligne). La restauration reste à essayer en sandbox (7d) | fait | 7a | indispensable |
| 7d | Achat « Sans pub », côté stores (Fares) : produit non consommable à 4,99 € dans App Store Connect et la Play Console, apps iOS et Android ajoutées au projet RevenueCat « Tatamap » et reliées au droit `no_ads` et au paquet `$rc_lifetime` de l'offre `default`, puis essai en sandbox (achat et restauration). Au build de release : `EXPO_PUBLIC_REVENUECAT_IOS`, `EXPO_PUBLIC_REVENUECAT_ANDROID`. En développement : `EXPO_PUBLIC_REVENUECAT_TEST` (clé du Test Store) dans `apps/mobile/.env.local`. Android : marche à suivre écrite le 2026-12-19 dans `docs/test-ferme-android.md` (produit `remove_ads`, testeur de licence, compte de service, app Play dans RevenueCat, version 3 sur la piste interne). Étapes 1, 3 et 4 faites le 2026-12-20 ; validation des achats par RevenueCat en attente (délai de Google) ; version 3 construite (`~/.tatamap/tatamap-1.0-vc3.aab`) | Android en cours (Fares), iOS à faire | 2, 7c | indispensable |
| 8 | Test fermé Google Play (14 jours, 12 testeurs) : guide, message aux testeurs dans `docs/test-ferme-android.md` ; script de build signé écrit (`pnpm build:android`), allé au bout le 2026-12-17 avec la vraie clé. La version signée plantait au lancement (R8 et WorkManager) : corrigé, refait et essayé sur l'émulateur le même jour. Dernière version signée (sans « Choix publicitaires », PR #67) essayée le 2026-12-17 au soir : lancement, 3D, rotation et `animation_completed` bons. Politique de confidentialité en ligne (PR #65). Play Console remplie le 2026-12-18 (réponses dans le guide) et version `1.0 (1)` envoyée à l'examen sur la piste de test fermé ; remplacée le 2026-12-18 par `1.0 (2)` (`versionCode` 2, avec AdMob, `~/.tatamap/tatamap-1.0-vc2.aab`). **Acceptée par Google le 2026-12-19.** Messages aux testeurs (invitation et lien) dans le guide. Reste : inviter 15 à 20 testeurs (les 14 jours partent à 12 inscrits), et un essai sur un vrai téléphone | en cours | 6 | indispensable |
| 9 | Statistiques d'usage anonymes (PostHog UE) : ouvertures, techniques vues, animations terminées ; aucun identifiant envoyé, file d'attente hors ligne, bouton pour refuser dans À propos. Essayé sur iPhone 12 le 2026-12-16 : les trois événements reçus dans PostHog, envoi après une coupure de réseau, rien d'envoyé après un refus. Même résultat sur l'émulateur Android le 2026-12-17 (`platform = android`). Les essais de la version signée comptent comme de vrais utilisateurs (`dev = false`, 6 ouvertures `day = 0` le 2026-12-17) : commencer les mesures à la date d'ouverture du test fermé. Sentry reporté : les rapports de plantage d'Apple et de Google suffisent pour commencer. Au build de release : `EXPO_PUBLIC_POSTHOG_KEY` | fait | 6 | |
| 10 | Fiches stores, confidentialité (y déclarer AdMob, RevenueCat et les statistiques PostHog ; la politique de confidentialité partagée, `packages/shared/src/legal.ts`, couvre l'app et est en ligne depuis le 2026-12-17 ; fiche Play Store validée par Fares le 2026-12-17 dans `content/marketing/play-store/` : textes, icône, bannière, 5 captures ; DPA de PostHog à demander par son formulaire, celui de RevenueCat déjà accepté avec ses conditions (rien à signer) ; conservation PostHog d'un an, offre gratuite), soumission | à faire | 7a, 7b, 7c, 7d, 8 | indispensable |

## Mesures des prototypes (pour l'ADR 0008)

Ciseau garde fermée, Expo Go en mode développement (la page web de B est déjà optimisée, le code de A non). Mesuré avant la tâche 5b : depuis, B affiche le décor du site (grain du tatami, ombres), A garde un tatami bleu uni. À remesurer.

| Appareil | A natif (×3) | B web ×3 | B web ×2 (résolution du site) |
| --- | --- | --- | --- |
| iPhone 12, 2026-12-15 | 60 FPS | 43 FPS | 60 FPS, pire image 21 ms |
| Émulateur Android 14 sur Mac M2, 2026-12-17 (ne compte pas pour la décision) | 59 FPS, pire image 37 ms | 60 FPS, pire image 21 ms | 60 FPS, pire image 22 ms |
| Android d'entrée de gamme | à mesurer | à mesurer | à mesurer |

## On ne fait pas

- Interstitiels ou pop-ups : contraires à la règle du site, le business plan les déconseille.
- Abonnement : décision du 2026-11-24.
- Comptes utilisateurs en v1 : pas nécessaires au hors ligne ni aux favoris (stockage local), et ils imposeraient la suppression de compte et Sign in with Apple.
