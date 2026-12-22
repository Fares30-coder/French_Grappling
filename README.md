# Tatamap

**Des techniques de jiu-jitsu brésilien en 3D orientable, en français : [tatamap.fr](https://tatamap.fr)**

| Le site : tourner autour de chaque étape | L'éditeur : créer les mouvements |
| --- | --- |
| ![La souris fait tourner une clé de bras en 3D](docs/images/viewer.gif) | ![Une cheville est déplacée dans l'éditeur de poses](docs/images/editeur.gif) |

## Le problème

En jiu-jitsu, une vidéo ne montre qu'un seul angle, et c'est souvent l'autre qu'il faut voir. Tatamap montre chaque technique étape par étape, avec deux combattants en 3D autour desquels on tourne librement.

Le plus difficile n'est pas d'afficher la 3D, mais de créer les mouvements sans studio de capture. Une technique est donc une suite de poses (21 points par combattant), placées dans un éditeur maison puis interpolées par le viewer.

## Les choix techniques

- **Des poses indépendantes du moteur 3D.** Une pose ne contient que des points en centimètres, validés par Zod. On peut changer de personnages ou de moteur sans ressaisir le contenu. ([ADR 0002](docs/adr/0002-modele-de-donnees-et-format-de-pose.md), [ADR 0004](docs/adr/0004-evolution-du-rendu-3d.md))
- **Une technique est une arête entre deux positions.** La carte des positions sort directement du modèle de données, sans table supplémentaire.
- **Un site public 100 % statique.** La CI génère des fichiers JSON servis par Cloudflare ; l'API, la base et l'éditeur ne tournent qu'en local. ([ADR 0006](docs/adr/0006-site-statique.md))
- **Un contrôle automatique des mouvements.** Un outil vérifie les longueurs d'os, les articulations retournées et les corps qui se traversent, aux étapes comme pendant les transitions. ([Outils d'animation](#outils-danimation))

| Brique | Choix |
| --- | --- |
| Front | React, Vite, TypeScript, Tailwind CSS |
| 3D | Three.js, React Three Fiber |
| Back (local) | Node, Fastify, Prisma, PostgreSQL |
| Mobile (en cours) | Expo, React Native |
| Partagé | schémas Zod communs au front et au back |
| Qualité | Vitest, Biome, GitHub Actions |

## Le dépôt

```
apps/web          le site, le viewer 3D et l'éditeur de poses
apps/api          l'API locale et la génération du site statique
apps/mobile       l'app iPhone et Android
packages/shared   schémas, format de pose, interpolation
tools/pose-kit    contrôle et rendu des poses en ligne de commande
docs/adr          les décisions d'architecture
```

Le contenu des techniques est dans un dépôt privé ; un exemple (le ciseau) est fourni par le seed.
Contexte complet : `CLAUDE.md`. Plans : `docs/plan-phase-1.md`, `docs/plan-phase-2.md`, `docs/plan-phase-3.md`, `docs/plan-app-mobile.md`.

## Démarrage rapide

Prérequis : Node 24 (`.nvmrc`), pnpm 12.15.0, Docker.

```sh
pnpm install
pnpm db:up        # PostgreSQL local (Docker)
cp apps/api/.env.example apps/api/.env   # puis remplir JWT_SECRET (voir ci-dessous)
pnpm db:migrate   # migrations
pnpm db:seed      # le ciseau depuis la garde fermée
pnpm dev          # web sur http://localhost:5173, API sur http://127.0.0.1:3000
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Ouvre le site sur `http://localhost:5173` (pas `127.0.0.1`) : l'API vérifie l'en-tête `Origin` et le cookie de session est `SameSite=Strict`.

## Variables d'environnement (`apps/api/.env`)

Le modèle est `apps/api/.env.example`. Les principales :

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | base locale (le vrai contenu y vit) |
| `TEST_DATABASE_URL` | base des tests, **distincte** (`tatamap_test`) : `pnpm test` n'écrit jamais dans la base locale |
| `JWT_SECRET` | obligatoire, 32 octets minimum ; l'API refuse de démarrer sans. `openssl rand -base64 48` |
| `WEB_ORIGINS` | origines autorisées pour les requêtes d'écriture (`http://localhost:5173`) |
| `COOKIE_SECURE` | laisser `true` ; `false` seulement si Safari refuse un cookie `Secure` sur `http://localhost` (interdit en production) |
| `TRUST_PROXY` | nombre de proxys devant l'API (0 en local) |
| `CONTENT_DIR` | dossier du contenu exporté (défaut : `content/` à la racine) |

Si le port 5432 est pris, mets `DB_PORT=5433` dans un `.env` à la racine (lu par docker compose) et adapte les URL.

## Base de test

```sh
docker compose exec db createdb -U tatamap tatamap_test   # une seule fois
pnpm db:test:reset                                        # migre et seede la base de test
pnpm test
```

Sans `TEST_DATABASE_URL`, les tests de l'API refusent de démarrer (message explicite).

## Compte admin

```sh
pnpm admin:create <email>   # demande le mot de passe deux fois, sans l'afficher
```

Relancer la commande sur le même email change le mot de passe et déconnecte les sessions ouvertes. Ne jamais écrire le mot de passe dans la ligne de commande (historique du shell, liste des processus). Si le script n'a pas de terminal et que `ADMIN_PASSWORD` est nécessaire :

```sh
read -s ADMIN_PASSWORD; export ADMIN_PASSWORD
pnpm admin:create <email>
unset ADMIN_PASSWORD
```

## Saisir du contenu (admin web)

1. `pnpm admin:create <email>` (une fois), puis `pnpm dev`.
2. Ouvre `http://localhost:5173/admin` : connexion, liste des techniques, « Nouvelle technique », éditeur de poses (vues 3D / Face / Profil / Dessus, aperçu, publication). Cmd/Ctrl+S enregistre, Cmd/Ctrl+Z annule.
   Sous la vue 3D, « Vidéo de référence » ouvre une vidéo de démonstration locale (elle reste dans le navigateur, rien n'est envoyé) : à côté de la vue ou superposée et transparente, image par image. « Lier ce moment à l'étape » retient le moment de chaque étape (dans le navigateur, par numéro d'étape). Range les vidéos dans `content/references/` (repo privé), jamais dans ce repo : `.gitignore` refuse les vidéos.
3. Une technique publiée est visible sur `/techniques/<slug>`.

La méthode de saisie recommandée (dupliquer la technique la plus proche, soigner l'étape 1, etc.) est dans `docs/plan-phase-2.md`, section « Ce dont Fares a besoin pour saisir ses 15 techniques ».

## Sauvegarde du contenu

Le contenu (positions, tags, techniques) vit dans la base locale et n'est **pas** dans ce dépôt public. Il s'exporte en JSON triés (un fichier par technique) dans `content/`, un clone du dépôt **privé** `Fares30-coder/tatamap-content`, ignoré par git ici :

```sh
git clone git@github.com:Fares30-coder/tatamap-content.git content   # une seule fois
pnpm content:export     # base -> content/
git -C content add -A && git -C content commit -m "..." && git -C content push
pnpm content:import     # content/ -> base (upsert par slug, sans doublon, tout ou rien)
```

À faire **après chaque séance de saisie**. `pnpm content:export` supprime aussi les fichiers des techniques qui n'existent plus en base. `pnpm content:import` valide tous les fichiers avant d'écrire : un seul fichier invalide et rien n'est importé. Les scripts lisent `DATABASE_URL` et `CONTENT_DIR`.

> **Attention** : `pnpm db:reset` (et `prisma migrate reset`) **efface la base locale**, donc ton contenu. Fais `pnpm content:export` avant ; `pnpm content:import` le restaure (après `pnpm db:seed` si besoin).

## Outils d'animation

Pour écrire et vérifier des poses sans passer par l'éditeur web (package `tools/pose-kit`, privé) :

```sh
pnpm pose:check <slug|chemin.json> [--strict]   # contrôle une technique de CONTENT_DIR (défaut content/)
pnpm pose:separate <slug|chemin.json> [--write] [--steps-only]   # écarte les corps qui s'enfoncent
pnpm pose:render <slug|chemin.json> [--out dossier] [--steps 1,3] [--views 3d,face]
pnpm --filter @tatamap/pose-kit exec playwright install chromium   # une seule fois
```

- `pose:check` : validation du schéma (bloquante, code de sortie 1), puis, par étape, longueurs d'os hors tolérance (12 %) par rapport au **corps standard** `STANDARD_BODY_V2_21` de `@tatamap/shared` (même règle que l'éditeur ; l'ancienne comparaison avec l'étape 1 a disparu), articulations qui s'enfoncent dans le tatami, **articulations hors de l'amplitude humaine** (`anatomy.ts`, `anatomy` aux étapes, `anatomy next` pendant les transitions : dos plié ou cambré à l'excès, buste vrillé par rapport au bassin, bassin ou épaules de travers, genou retourné (cuisse vrillée, mesurée comme le rig du viewer la tourne), cuisse derrière le dos, genou ou coude refermé, pied tourné à l'envers ou orteils dans le tibia, poignet cassé, tête tournée vers l'arrière ou cassée sur le côté ; seuils dans `ANATOMY_LIMITS`, volontairement au-delà de l'amplitude normale ; `--steps-only` ignore les transitions, pour `poses-de-reference`), et alertes d'interpénétration. Cette dernière est une **heuristique grossière** sur le squelette nu (segments à moins de 6 cm, ou qui traversent le buste ou la tête de l'autre) : une prise au col peut la déclencher.
  S'y ajoute le **volume du mannequin** (`volume.ts`, mêmes rayons que le mannequin Blender) : capsules pour le buste (deux côte à côte, plus large que profond), la tête, les bras, les mains, les cuisses, les tibias et les pieds. `sinks in` signale deux parties enfoncées de plus de 3 cm l'une dans l'autre (entre les deux combattants, ou chez un même combattant : bras dans sa propre cuisse, avant-bras dans son ventre ou sa tête…), `to next` la même chose au pire moment de la transition vers l'étape suivante (les os tournent comme sur le site).
- `pose:separate` : écarte ces parties (relaxation : chaque paire est repoussée, puis les longueurs d'os sont rétablies, le tatami respecté et la pose rappelée vers l'originale), sur toutes les étapes à la fois et au milieu des transitions. Aucune articulation ne bouge de plus de 15 cm. Sans `--write`, affiche seulement ce qui changerait ; `--steps-only` ignore les transitions (étapes qui ne se suivent pas, comme `poses-de-reference`). Un membre qui passe d'un côté à l'autre d'un autre entre deux étapes ne peut pas être corrigé ainsi : il faut une étape intermédiaire. Vérifier ensuite dans l'éditeur.
- `pose:render` : lance Vite sur un port libre (arrêté ensuite), ouvre la route **dev uniquement** `/dev/pose-preview` (absente du build de production) avec le vrai viewer, et écrit dans `.pose-renders/<slug>/` (ignoré par git, ou `--out`) un PNG par étape et par vue (`3d` = caméra conseillée, `face` = plan x/y, `profil` = plan z/y, `dessus`) plus `contact-sheet.png`, qui regroupe tout en une image. `--server http://127.0.0.1:5173` réutilise un serveur déjà lancé.
- La bibliothèque (`@tatamap/pose-kit`) fournit `twoBoneIk`, `buildFighter`, `STANDARD_LENGTHS` (le corps standard, longueurs recommandées par défaut pour `buildFighter`), `rotateFighterX/Y/Z`, `translateFighter`, `boneLengthsOf`, `makePose` ; voir `tools/pose-kit/src/`.

## Brouillons TikTok

Envoie les vidéos rendues par `pnpm video:render` dans la boîte de réception TikTok du compte @tatamap6 (Content Posting API, mode brouillon). Dans l'app TikTok, on ouvre la notification, on ajoute le son et la légende, puis on publie. L'outil ne publie jamais : l'API ne permet ni son ni légende en brouillon (package `tools/tiktok`).

```sh
pnpm tiktok:draft --connect                      # une fois, puis tous les 180 jours
pnpm tiktok:draft chemin/video.mp4 [...]         # chemins depuis la racine du dépôt, ou absolus
pnpm tiktok:draft --status <publish_id>
```

Limites TikTok : 5 brouillons non publiés au plus sur 24 h (l'outil refuse plus de 5 vidéos par lancement), 6 envois par minute.

Mise en place (une fois) : [developers.tiktok.com](https://developers.tiktok.com) → Manage apps → nouvelle app « Tatamap » (connecté avec le compte TikTok @tatamap6) → produits **Login Kit** (plateforme Desktop, Redirect URI `http://127.0.0.1:3456/callback/`) et **Content Posting API** (portée `video.upload` seulement, **sans** Direct Post) → soumettre l'app à la vérification de TikTok. Puis ranger le Client key et le Client secret hors dépôt, sans les afficher :

```sh
# zsh (terminal par défaut sur Mac) ; sous bash : read -rsp 'Client key : ' CK
(
  umask 077; mkdir -p ~/.config/tatamap
  read -rs "CK?Client key : "; echo; read -rs "CS?Client secret : "; echo
  CK=$CK CS=$CS node -e 'console.log(JSON.stringify({client_key:process.env.CK,client_secret:process.env.CS}))' > ~/.config/tatamap/tiktok-app.json
  chmod 600 ~/.config/tatamap/tiktok-app.json
)
```

Jetons dans `~/.config/tatamap/tiktok-token.json` (600, réécrit de façon atomique à chaque rafraîchissement : TikTok remplace le `refresh_token` à chaque fois). Fichiers refusés s'ils sont dans `~/projet`, pas en 600 ou à un autre utilisateur (dossier en 700) ; JSON abîmé signalé sans afficher son contenu ; jetons jamais affichés ; connexion PKCE, serveur de retour sur `127.0.0.1` seulement, requêtes au `state` invalide ignorées ; jeton refusé s'il porte `video.publish` (publication directe) ; envoi seulement vers `*.tiktokapis.com`, sans suivre de redirection ; signature des vidéos vérifiée. Si un secret fuit : régénérer le Client secret dans le portail TikTok, retirer l'accès de l'app dans TikTok (Paramètres → Sécurité → Apps autorisées), puis `--connect`.

## Commandes utiles

| Commande | Effet |
| --- | --- |
| `pnpm dev` | web + API |
| `pnpm db:up` / `pnpm db:down` | démarre / arrête PostgreSQL |
| `pnpm db:migrate` / `pnpm db:seed` | migrations / seed du ciseau |
| `pnpm db:reset` | **efface** la base locale (exporter avant) |
| `pnpm db:test:reset` | recrée la base de test |
| `pnpm admin:create <email>` | crée l'admin ou change son mot de passe |
| `pnpm content:export` / `pnpm content:import` | sauvegarde / restauration du contenu |
| `pnpm pose:check` / `pnpm pose:separate` / `pnpm pose:render` | contrôle / écartement des corps / captures d'une technique (voir « Outils d'animation ») |
