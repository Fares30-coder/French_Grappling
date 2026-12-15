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
- Code dans le monorepo : `apps/mobile` (réutilise `@tatamap/shared`, `rig.ts`, `fighter.v3.glb`). Données lues depuis `/data/v1/*.json` (ADR 0006), comme le site.

## Tâches

| # | Tâche | Statut | Dépend de | Publication |
| --- | --- | --- | --- | --- |
| 1 | Fiche produit et plan | fait | | |
| 2 | Réserver l'identifiant `com.tatamap.app` dans App Store Connect et la Play Console (aucune app publiée ne l'utilise au 2026-12-15) | à faire (Fares) | | indispensable |
| 3 | Prototype A : Expo + R3F natif, le ciseau qui s'anime (vu sur un iPhone 12 le 2026-12-15 ; l'image reste vide sur le simulateur iOS) | fait | | |
| 4 | Prototype B : Expo + WebView du viewer, une page HTML hors ligne (`build:viewer`), bascule A/B dans l'app (vu sur un iPhone 12 le 2026-12-15) | fait | | |
| 5 | Mesure des FPS sur un Android d'entrée de gamme et sur iPhone, ADR 0008 (iPhone fait, Android à faire) | en cours | 3, 4 | |
| 5b | Nouveau style du site dans l'app : bleu tatami, police des titres, logo ceinture et icônes, accueil, cartes, page technique, carte (validé sur iPhone le 2026-12-15, ombres correctes ; le carré sombre autour des combattants n'existe que dans le simulateur iOS) | fait | PR #56 mergée | |
| 5c | Aperçus 3D dans la bibliothèque et la technique du jour, à la place des silhouettes : une image fixe par technique, dessinée une fois sur le téléphone par la page 3D intégrée, puis gardée dans le cache (hors ligne ; validé sur iPhone le 2026-12-15 : tous présents, accueil fluide). Si le moteur natif gagne, seule la prise d'image est à revoir | fait | | |
| 6 | MVP : bibliothèque (faite), hors ligne (fait, vérifié sur simulateur), page technique, accueil, carte des positions, À propos (faits) ; reste à les essayer sur téléphone | en cours | 5 | indispensable |
| 7a | Version de développement (`expo-dev-client`, installée en Wi-Fi sur l'iPhone 12) et pub AdMob : une bannière 300 × 250 dans la page technique, consentement UMP puis ATT, encart sponsor sans annonce (validé sur iPhone 12 le 2026-12-15 avec les annonces de test ; reste à essayer sur Android) | fait | 6 | indispensable |
| 7b | AdMob, côté console (Fares) : apps iOS et Android, une bannière chacune, messages RGPD et IDFA en français. Au build de release : `ADMOB_IOS_APP_ID`, `ADMOB_ANDROID_APP_ID`, `EXPO_PUBLIC_ADMOB_BANNER_IOS`, `EXPO_PUBLIC_ADMOB_BANNER_ANDROID` | à faire (Fares) | | indispensable |
| 7c | Achat unique « Sans pub » (RevenueCat) : masque la bannière et le lien « Choix publicitaires », aucun consentement demandé ; restauration des achats | à faire | 7a | indispensable |
| 8 | Test fermé Google Play (14 jours, 12 testeurs) | à faire | 6 | indispensable |
| 9 | Analytics et plantages (PostHog UE, Sentry UE) | à faire | 6 | |
| 10 | Fiches stores, confidentialité, soumission | à faire | 7a, 7b, 7c, 8 | indispensable |

## Mesures des prototypes (pour l'ADR 0008)

Ciseau garde fermée, Expo Go en mode développement (la page web de B est déjà optimisée, le code de A non). Mesuré avant la tâche 5b : depuis, B affiche le décor du site (grain du tatami, ombres), A garde un tatami bleu uni. À remesurer.

| Appareil | A natif (×3) | B web ×3 | B web ×2 (résolution du site) |
| --- | --- | --- | --- |
| iPhone 12, 2026-12-15 | 60 FPS | 43 FPS | 60 FPS, pire image 21 ms |
| Android d'entrée de gamme | à mesurer | à mesurer | à mesurer |

## On ne fait pas

- Interstitiels ou pop-ups : contraires à la règle du site, le business plan les déconseille.
- Abonnement : décision du 2026-11-24.
- Comptes utilisateurs en v1 : pas nécessaires au hors ligne ni aux favoris (stockage local), et ils imposeraient la suppression de compte et Sign in with Apple.
