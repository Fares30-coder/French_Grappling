# Test fermé Google Play

Tâche 8 de `docs/plan-app-mobile.md`. Règles de Google vérifiées le 2026-12-17.

## Les règles

- Compte développeur personnel créé après le 13 novembre 2023 : **12 testeurs inscrits pendant 14 jours d'affilée** avant de demander l'accès à la production. Un testeur qui part puis revient repart de zéro. ([Google](https://support.google.com/googleplay/android-developer/answer/14151465?hl=fr))
- Google regarde aussi si les testeurs ont vraiment utilisé l'app, et demande ce qu'ils en ont dit. L'examen prend en général 7 jours au plus. Viser **15 à 20 inscrits** pour garder une marge.
- Le test **interne** ne compte pas dans les 14 jours.
- Pour le test fermé, il faut déjà une politique de confidentialité en ligne et le [formulaire « Sécurité des données »](https://support.google.com/googleplay/android-developer/answer/10787469?hl=fr).
- **Compte d'organisation** (vérifié le 2026-12-19) : la règle ne vise, d'après la page de Google, que les comptes *personnels* créés après le 13 novembre 2023 ; aucune page officielle ne dit en toutes lettres qu'un compte d'organisation en est dispensé, ni qu'un compte personnel *converti* l'est pour une app déjà créée. À faire confirmer par l'assistance de la Play Console avant de compter dessus. Un compte personnel peut être [converti en compte d'organisation](https://support.google.com/googleplay/android-developer/answer/16260648?hl=fr) sans transfert d'app (« Détails du compte > À propos de vous ») : compte entièrement validé, site web officiel validé, nouveau profil de paiement d'organisation avec le numéro D-U-N-S (gratuit chez Dun & Bradstreet), téléphone et e-mail affichés sur Google Play, puis 72 h d'attente avant d'envoyer une nouvelle app. Retour impossible. Le [transfert d'app](https://support.google.com/googleplay/android-developer/answer/6230247?hl=fr) vers un autre compte existe aussi, mais les groupes de test n'y passent pas (testeurs à réinscrire) et les commandes passées restent dans l'ancien compte : la conversion est plus simple.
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

**Fait le 2026-12-18** : app créée (« Tatamap : JJB en 3D », `com.tatamap.app`, gratuite), toutes les déclarations remplies, fiche du store remplie avec `content/marketing/play-store/`, version `1.0 (1)` (`versionCode` 1) envoyée à l'examen sur la piste de test fermé, sans erreur ni avertissement, avec la seule adresse de Fares dans la liste « Testeurs Tatamap ». Remplacée le même jour par `1.0 (2)` (`versionCode` 2), avec les vrais identifiants AdMob et le message de consentement. Les réponses ci-dessous servent à refaire ou corriger une déclaration (Play Console, « Contenu de l'application »).

| Déclaration | Réponse |
| --- | --- |
| Règles de confidentialité | `https://tatamap.fr/confidentialite` |
| Informations de connexion (ex-« Accès à l'appli ») | Non : rien n'est limité. À revoir si des comptes arrivent, et à l'ajout de l'achat « Sans pub » (il ne bloque aucun contenu, donc « Non » devrait rester juste) |
| Annonces | Oui (déclaré dès le build sans AdMob) |
| Âge cible | 16-17 et 18 ans et plus seulement (en dessous, le programme Familles s'applique) |
| Classification | « Autres applications ». Oui : contenu dans l'app, contenu en ligne (techniques téléchargées depuis tatamap.fr), violence (objet principal, visuelle, dans le texte), achats numériques, produit d'éducation. **Non** : violence sanglante ou dégoûtante (un « Oui » par erreur donnait PEGI 18), violence burlesque ou caricaturale (les corps sont réalistes), tout le reste. Résultat : PEGI « Accord parental », USK 12, ESRB 10+, IARC 12+ |
| Fonctionnalités financières | Aucune |
| Santé | Aucune fonctionnalité de santé |
| Statut de professionnel | Oui. Conditions d'utilisation : `https://tatamap.fr/conditions` (en ligne et saisie le 2026-12-18) |
| Éléments d'IA | Ne pas signaler (images tirées de l'app, aucune image générée) |
| Identifiant publicitaire | Oui (AdMob ajoute `AD_ID`) : publicité, prévention des fraudes |
| Catégorie et tags | Sports ; Arts martiaux, Enseignement, Sports |
| Coordonnées | `contact@tatamap.fr`, `https://tatamap.fr`, pas de téléphone |

### Sécurité des données

Réponses d'après le code et les pages de [Google AdMob](https://developers.google.com/admob/android/privacy/play-data-disclosure) et de [RevenueCat](https://www.revenuecat.com/docs/platform-resources/google-platform-resources/google-plays-data-safety). Déclarées pour la version complète (AdMob, RevenueCat, PostHog), même si le premier build n'a ni pub ni achat. Vérifiées le 2026-12-18 sur l'export CSV de la Play Console.

Collecte : oui ; chiffrement pendant le transfert : oui ; pas de compte ; suppression des données : oui, `https://tatamap.fr/confidentialite#tes-droits` (ancre ajoutée par la PR #68, ne jamais la renommer).

| Donnée | Qui | Collectée / partagée | Requise | Pourquoi (collecte) | Pourquoi (partage) |
| --- | --- | --- | --- | --- | --- |
| Position approximative (déduite de l'adresse IP) | AdMob, RevenueCat | les deux | oui | analyse, publicité, fraude | les mêmes |
| Historique des achats | RevenueCat | collectée | oui | fonctionnement de l'appli | — |
| Interactions avec l'appli | AdMob, PostHog | les deux | oui | analyse, publicité | les mêmes |
| Journaux de plantage, diagnostics | AdMob | les deux | oui | analyse | analyse |
| ID de l'appareil ou autres ID | AdMob (identifiant publicitaire), RevenueCat (identifiant anonyme) | les deux | oui | fonctionnement, publicité, fraude | publicité, fraude |

« Requise » partout : PostHog peut être refusé dans « À propos », mais pas la collecte d'AdMob. PostHog et RevenueCat sont des sous-traitants : ce qu'ils reçoivent est « collecté », pas « partagé ». Pour effacer un acheteur : retrouver son client RevenueCat grâce au numéro de commande de son reçu.

### Après l'examen

Version `1.0 (2)` acceptée par Google le 2026-12-19.

1. Copier le lien d'inscription de la piste de test fermé et l'envoyer aux testeurs ; ajouter leurs adresses à la liste « Testeurs Tatamap ».
2. Les 14 jours ne comptent qu'à partir de 12 inscrits : vérifier chaque semaine qu'ils sont toujours 12 au moins.
3. Créer le produit « Sans pub » à 4,99 € (tâche 7d, section suivante), et ajouter ton adresse aux [testeurs de licence](https://support.google.com/googleplay/android-developer/answer/6062777?hl=fr). **Un testeur absent de cette liste paierait pour de vrai.**

### Achat « Sans pub » sur Android (tâche 7d)

**Fait le 2026-12-21** : achat et restauration essayés avec la version 3 (résultat à l'étape 6). Produit `remove_ads` actif dans la Play Console, projet Google Cloud `tatamap-play`, compte de service invité (app Tatamap, 4 autorisations), app « Tatamap Android » dans RevenueCat, identifiants Google validés.

État de RevenueCat le 2026-12-19 : projet « Tatamap » avec la seule app Test Store, droit `no_ads`, offre `default` (actuelle), paquet `$rc_lifetime`, produit `remove_ads`. La version `1.0 (2)` n'a pas de clé RevenueCat Android : pas de bouton d'achat, il faut une version 3.

1. **Produit dans la Play Console** (Monétiser avec Play > Produits > Produits ponctuels) : ID `remove_ads` (définitif, jamais réutilisable), nom « Sans pub », description « Retire la publicité de l'app, pour toujours. », option d'achat « Acheter » (achat, non consommable), prix 4,99 € en France, les autres pays convertis par Google. Activer.
2. **Testeur de licence** : réglage du compte développeur, pas de l'app. Play Console > Gérer le compte > Paramètres des applis Play > Paramètres de monétisation > Test de licence. Cocher une liste de diffusion qui contient l'adresse Gmail du téléphone ou de l'émulateur, réponse « RESPOND_NORMALLY » si elle est proposée, enregistrer. Être inscrit au test interne ne suffit pas.
3. **Compte de service pour RevenueCat** ([guide RevenueCat](https://www.revenuecat.com/docs/service-credentials/creating-play-service-credentials)) : un projet Google Cloud « tatamap-play », propre à Tatamap, où le script de RevenueCat (Cloud Shell) active les API Android Publisher, Play Developer Reporting et Pub/Sub, et crée `revenuecat-service-account` avec les rôles Pub/Sub Editor et Monitoring Viewer, plus sa clé JSON. Dans la Play Console (Utilisateurs et autorisations), inviter le `client_email` de la clé, app Tatamap, avec : voir les infos de l'app et télécharger les rapports groupés, voir les données financières, gérer les commandes et abonnements, gérer la présence sur le Play Store (RevenueCat la demande pour créer des produits ; facultative ici puisque le produit est créé à la main). Une fois la clé envoyée à RevenueCat, la supprimer du Mac (ou la ranger dans le gestionnaire de mots de passe), jamais dans le dépôt. Google peut mettre jusqu'à 36 h à accepter la clé.
4. **App Play Store dans RevenueCat** (projet « Tatamap ») : nom de package `com.tatamap.app`, clé JSON envoyée, puis produit `remove_ads` (type non consommable) relié au droit `no_ads` et au paquet `$rc_lifetime`. Copier la clé publique (`goog_…`) dans `apps/mobile/.env.local` : `EXPO_PUBLIC_REVENUECAT_ANDROID=…`.
5. **Version 3** : `versionCode` 3 dans `apps/mobile/app.json`, `pnpm --filter @tatamap/mobile build:android` (5 Go libres : émulateur fermé), lancer la version signée, puis l'envoyer sur la piste de test **interne** (pas d'examen, quelques minutes) et la promouvoir ensuite sur la piste de test fermé.

**Deux pièges rencontrés** (essais du 2026-12-20 et du 2026-12-21, achats annulés, rien de payé) :
- **Prix à 5,99 €** : le 4,99 € saisi est celui des nouvelles régions ; Google convertit les pays existants. Corrigé le 2026-12-20 : 4,99 € dans les 23 pays facturés en euros (plan de prix RevenueCat ; le compte de service a reçu « Gérer la présence sur le Play Store » pour pouvoir écrire les prix). L'app l'affichait encore à 5,99 € le soir même, et à 4,99 € le lendemain.
- **Vraie carte proposée au lieu de la carte de test** : ne pas acheter. Vérifier la liste des testeurs de licence (étape 2), attendre quelques minutes, effacer les données du Play Store (`adb shell pm clear com.android.vending`) et relancer l'app.

Astuce : si le Play Store propose une ancienne version de l'app, effacer ses données sur l'émulateur de la même façon (`pm clear com.android.vending`).

Le journal affiche `Product not found: remove_ads - Product Type: subs` au lancement : sans gravité, RevenueCat cherche d'abord un abonnement puis trouve le produit ponctuel.

6. **Essai** sur l'émulateur Pixel_PlayStore (toujours en `-read-only` : l'app installée et les réglages sont perdus à sa fermeture), connecté au compte testeur de licence, app installée depuis le test interne. **Réussi le 2026-12-21** :
   - Avant l'achat : bouton à 4,99 €, annonce de test sur la page technique, « Choix publicitaires » sur l'accueil.
   - Google Play demande d'abord d'accepter l'exécution immédiate du contrat et la perte du droit de rétractation (« Review and agree »), puis affiche 4,99 €, « Test card, always approves » et « This is a test order, you will not be charged ».
   - Après l'achat : « Version sans pub. Merci ! », plus d'annonce ni de « Choix publicitaires ».
   - Après `adb shell pm clear com.tatamap.app` : l'achat est reconnu tout seul au lancement, donc pas de bouton « Restaurer mes achats ». Pour essayer le bouton : effacer les données, lancer l'app hors ligne, rétablir le réseau, puis appuyer ; la version sans pub revient.
   - L'achat de test se rembourse dans Gestion des commandes.

## 4. Trouver les testeurs

Il faut un téléphone Android et un compte Google. Pistes : ton club d'abord, puis les clubs voisins et les groupes de JJB francophones.

Premier message :

> Salut ! Je pratique le jiu-jitsu brésilien et je prépare Tatamap, une app gratuite qui montre les techniques en 3D : tu tournes autour des combattants et tu avances étape par étape, même sans réseau au club.
>
> Avant de la publier, Google me demande 12 testeurs sur Android pendant 14 jours. Tu veux en faire partie ?
>
> 1. Envoie-moi l'adresse Gmail de ton téléphone : elle sert seulement à t'inscrire au test.
> 2. Je t'envoie un lien : tu acceptes le test et tu installes l'app depuis le Play Store.
> 3. Garde-la au moins 14 jours sans quitter le test, ouvre-la de temps en temps, et dis-moi ce qui coince ou ce qui manque.
>
> Pour voir à quoi ça ressemble : https://tatamap.fr. Merci, et à bientôt sur le tatami !

Une fois l'adresse ajoutée à la liste « Testeurs Tatamap » (le lien ne marche qu'après) :

> Merci ! Tu es inscrit. Depuis ton téléphone Android, ouvre ce lien avec le compte Gmail que tu m'as donné : [lien d'inscription de la piste de test fermé]
>
> 1. Touche « Devenir testeur ».
> 2. Touche « Télécharger sur Google Play » et installe Tatamap (ça peut prendre quelques minutes avant d'apparaître).
> 3. Ouvre l'app, regarde une ou deux techniques, essaie une fois sans réseau.
>
> Important : reste inscrit au moins 14 jours, sinon le compteur de Google repart de zéro. Tu peux me dire ce qui coince ici, ou laisser un commentaire privé depuis la page de l'app sur le Play Store.

À demander vers le 5e et le 12e jour (Google pose ces questions ensuite) : qu'as-tu regardé ? qu'est-ce qui t'a bloqué ? l'animation est-elle fluide, et sur quel téléphone ? qu'est-ce qui te ferait revenir ?

## 5. Ce qui bloque

**Avant d'inviter les testeurs**

- DPA de PostHog : à demander par le [formulaire](https://posthog.com/dpa) (au nom de la micro-entreprise) ; PostHog le signe et l'envoie par PandaDoc pour contre-signature. Conservation : 1 an avec l'offre gratuite, donc sous les 25 mois ; une offre payante passe à 2 ans et demande de corriger le texte.
- DPA de RevenueCat : [rien à signer](https://www.revenuecat.com/docs/welcome/set-up-revenuecat/data-and-compliance), il fait partie des conditions acceptées à la création du compte ([texte en vigueur](https://www.revenuecat.com/dpa)). Le lire pour noter la durée de conservation et les transferts hors UE dans la politique de confidentialité si besoin.
- Un essai sur au moins un vrai téléphone Android : le premier testeur inscrit peut le faire, depuis la piste de test fermé.

**Avant la publication**

- 7b : Android fait (AdMob, consentement, `app-ads.txt`) ; relier l'app AdMob à la fiche une fois publiée. iOS : app, bannière et message IDFA.
- 7d : fait le 2026-12-21 (Android et iOS). Reste la capture de vérification de l'achat dans App Store Connect, provisoire, à remplacer avant la soumission.
- 5 : mesure sur un Android d'entrée de gamme (ADR 0008).
- 10 : fiches des deux stores et soumission.
- Adresse publique : le statut de professionnel affiche aux utilisateurs de l'UE les coordonnées du compte développeur. Domiciliation à prévoir si Fares ne veut pas montrer son domicile.
- Conditions d'utilisation : page `/conditions` écrite le 2026-12-18 (texte validé par Fares, pas relu par un juriste). Avant de vendre « Sans pub » : vérifier l'obligation d'un médiateur de la consommation, et le droit de rétractation (l'app ne demande pas l'accord exprès de l'acheteur ; Google Play le demande lui-même, vu à l'essai du 2026-12-21 en France ; à vérifier sur l'App Store).
