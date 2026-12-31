# ADR 0007 — Serveur MCP en lecture sur les techniques publiées

- Statut : proposé
- Date : 2026-12-14
- Auteur : agent architecte (pour Fares Haouari)
- Dépend de : ADR 0002 (contrats Zod), ADR 0006 (JSON publics `/data/v1/*.json`, inchangé)

## Contexte

Fares veut un serveur MCP (Model Context Protocol) qui expose les techniques publiées de Tatamap à des agents (Claude Desktop, Claude Code…). C'est un projet vitrine pour le portfolio, petit (un ou deux week-ends), pas une priorité produit. Il ne doit rien changer au site en ligne : pas de base, pas de nouvelle API, pas d'accès à `content/` (repo privé).

Ce qui existe déjà : `pnpm site:export` (ADR 0006 D2) écrit `/data/v1/techniques.json`, `techniques/<slug>.json`, `positions.json`, `graph.json`, `tags.json`, validés par `techniqueListSchema`, `techniqueDetailSchema`, `positionListSchema`, `graphSchema`, `tagListSchema`. Les filtres de la bibliothèque (`techniqueMatchesQuery`, `matchesSearch`, `matchesGi`) et les libellés français (`CATEGORY_LABELS_FR`, `LEVEL_LABELS_FR`…) vivent dans `@tatamap/shared`. `@tatamap/shared` est privé et consommé en source (`exports: ./src/index.ts`).

## Décision

**Un serveur MCP `apps/mcp` (`@tatamap/mcp`), TypeScript, SDK officiel `@modelcontextprotocol/sdk`, transport stdio, qui lit les JSON publics `/data/v1` par HTTP (ou un dossier local) et ne fait que de la lecture.**

### D1. Emplacement : `apps/mcp`

C'est un exécutable avec son point d'entrée, son build (tsdown) et sa distribution, comme `apps/api`. Écartés : `packages/mcp` (`packages/` = bibliothèques importées par les apps) ; `tools/mcp` (`tools/` = outillage interne de création de contenu, pose-kit, Blender, pas un livrable public).

### D2. Outils

| Outil | Entrée | Sortie |
| --- | --- | --- |
| `search_techniques` | `category?`, `position?` (slug), `level?`, `gi?`, `q?` | liste sans `preview` (pose) |
| `get_technique` | `slug`, `includePoses?` (défaut `false`) | détail : étapes (titre, texte), points clés, erreurs, enchaînements |
| `list_positions` | aucune | positions avec `techniqueCount` |
| `get_graph` | aucune | nœuds et arêtes (sans pose) |
| `next_techniques` | `position` (slug) | arêtes sortantes : technique + position d'arrivée (`null` = soumission) |

- Noms de paramètres et valeurs d'enum **en anglais** (`submission`, `beginner`, `nogi`…), réutilisant `categorySchema`, `levelSchema`, `giModeSchema`, `slugSchema`. Une seule fonction convertit l'entrée en `TechniqueListQuery` (paramètres français de l'API) puis appelle `techniqueMatchesQuery` : aucun filtre réécrit.
- Chaque objet de sortie ajoute les **libellés français** à côté de la valeur (`category: "sweep", categoryLabel: "Renversement"`), tirés des `*_LABELS_FR`. Le contenu (noms, textes) est en français tel quel.
- **Poses exclues par défaut**, option `includePoses: true`. Une pose `v2-21`, c'est 126 nombres par étape ; une technique de 20 étapes fait plusieurs dizaines de Ko de coordonnées, inutiles pour répondre à « comment je passe la garde fermée ? » et coûteuses en contexte. L'option reste pour montrer le format (un agent peut analyser une pose) ; les poses servies sont celles du JSON, déjà au squelette courant.
- Les schémas de sortie sont **dérivés** des schémas partagés (`.omit()`, `.extend()` pour les libellés) dans `apps/mcp`, jamais redéfinis. Erreurs (slug ou position inconnus, JSON invalide) : résultat `isError` avec un message en français, pas d'exception.

### D3. Source des données : fetch des JSON publics, URL configurable

Par défaut `https://tatamap.fr/data/v1` ; variable `TATAMAP_DATA_URL` pour pointer ailleurs, y compris un dossier local (`apps/web/dist/data/v1` après `pnpm site:export`, ou `file://`). Chaque réponse est validée par le schéma partagé à la lecture. Cache en mémoire le temps du processus (quelques minutes), les fichiers étant petits.

Écarté : embarquer les JSON dans le paquet. Le paquet est public, le contenu deviendrait un instantané figé à republier à chaque technique, et le repo de code ne doit pas contenir de contenu. Le fetch garde le serveur à jour sans republier et prouve que le contrat `/data/v1` sert bien à d'autres clients (comme prévu pour l'app mobile).

Sécurité : le slug est validé par `slugSchema` avant de construire l'URL (pas de traversée de chemin), taille de réponse bornée, HTTPS exigé hors `localhost` / `file://`.

### D4. Transport : stdio d'abord

stdio suffit pour Claude Desktop / Claude Code, n'expose aucun port et ne touche pas à l'infrastructure. **HTTP streamable plus tard seulement si une démo publique le justifie**, alors comme un **Worker Cloudflare séparé** (`mcp.tatamap.fr`), sans état, sans secret, sans authentification (données publiques), qui lit les mêmes `/data/v1`. Ce que ça implique vis-à-vis de l'ADR 0006 : le site reste statique et son Worker CSP n'est pas touché, mais c'est un premier point d'entrée dynamique public (limitation de débit, CORS, journaux), et il consomme le même quota gratuit de 100 000 requêtes/jour du compte que les pages HTML. Écarté : une route `/mcp` dans le Worker CSP (mélange les rôles, chaque requête MCP ferait sortir les pages du quota plus vite).

### D5. Distribution

1. D'abord depuis le repo : `pnpm --filter @tatamap/mcp build`, puis `node apps/mcp/dist/index.js` dans la configuration du client MCP ; extrait de configuration dans le README.
2. Ensuite, si le serveur tient la route, **publication npm `@tatamap/mcp`** (organisation npm gratuite, réserve aussi le nom avec la marque) pour `npx -y @tatamap/mcp`, depuis GitHub Actions avec provenance. tsdown **embarque** `@tatamap/shared` (privé, en source) et ne garde que `zod` et le SDK en dépendances. Pas de publication de `@tatamap/shared`.

### D6. Tests et outillage

Vitest sur les handlers avec une **source de données factice** (fixtures inventées, deux ou trois techniques fictives, jamais copiées de `content/`) : filtres, libellés, `includePoses`, slug inconnu, JSON invalide rejeté. Un test d'intégration avec le client en mémoire du SDK liste les outils et en appelle un. Pas de `three` / `@react-three/*` (la règle Biome `noRestrictedImports` le garantit). Le paquet entre dans le job `check` de la CI (typecheck, Biome, tests).

## Conséquences

- Aucun changement au site, à l'API ni à l'ADR 0006 ; le contrat `/data/v1` gagne un second client : toute rupture de forme devra passer par `/data/v2`.
- Peu de code : une couche de lecture, cinq handlers, des mappers vers les libellés.
- À vérifier au démarrage : la compatibilité Zod 4 de la version du SDK retenue (catalogue pnpm). Si elle manque, convertir les schémas par `z.toJSONSchema` plutôt que d'ajouter Zod 3.
- Rien ne ferme de porte : une app mobile ou un backend futur (ADR 0006 D7) lisent les mêmes formes.

## Modifications proposées

`CLAUDE.md`, « Structure prévue » : ajouter `apps/mcp` (serveur MCP en lecture, ADR 0007). Liste des ADR : ajouter « 0007 serveur MCP ».
