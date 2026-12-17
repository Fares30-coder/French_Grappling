# ADR 0008 — Moteur 3D de l'app mobile

- Statut : **proposé**. Il manque la mesure sur un vrai Android d'entrée de gamme (voir « Pour accepter »)
- Date : 2026-12-17
- Portée : `apps/mobile`, tâche 5 de `docs/plan-app-mobile.md`
- Dépend de : ADR 0004 (frontière 3D), ADR 0006 (données statiques)

## Contexte

L'app réutilise la scène 3D du site. Deux prototypes tournent dans la même page technique :

- **A, natif** : la scène React Three Fiber dessinée par `expo-gl` (`NativeViewer.tsx`) ;
- **B, WebView** : le viewer du site dans une page HTML hors ligne embarquée dans l'app (`WebViewer.tsx`, `pnpm build:viewer`).

## Mesures

Ciseau depuis la garde fermée, version de développement.

| Appareil | A natif | B web ×3 | B web ×2 |
| --- | --- | --- | --- |
| iPhone 12, 2026-12-15 | 60 FPS | 43 FPS | 60 FPS, pire image 21 ms |
| Émulateur Android 14 (Mac M2, WebView 113), 2026-12-17 | 59 FPS, pire image 37 ms | 60 FPS, pire image 21 ms | 60 FPS, pire image 22 ms |
| Android d'entrée de gamme | **à mesurer** | **à mesurer** | **à mesurer** |

L'émulateur dessine avec la puce du Mac : il montre que les deux moteurs fonctionnent sur Android, pas qu'ils sont fluides sur un petit téléphone.

## Décision proposée

**Garder B, à la résolution ×2 du site, et supprimer A.**

- **Même image que le site** : tatami, ombres et couleurs viennent du même code. A affiche un tatami uni, sans ombre, dont on voit le bord.
- **Une seule scène à maintenir** : une amélioration du viewer arrive dans l'app sans travail de plus.
- **Les aperçus de la bibliothèque en dépendent déjà** (`PreviewRenderer.tsx`).
- **A n'apporte rien de mesurable** sur iPhone 12 à cette résolution.

Compromis acceptés : le moteur WebView d'Android dépend du téléphone (mis à jour par le Play Store), et le système peut l'arrêter pour libérer de la mémoire. L'app le recrée alors toute seule (vérifié le 2026-12-17 en provoquant un plantage).

## Pour accepter

Sur un Android vendu autour de 100 à 200 € : ouvrir une technique, toucher « Afficher les mesures 3D », lire B ×2 pendant une animation complète.

- **30 FPS ou plus** : ADR accepté, A et `use-measured-viewer.tsx` sont supprimés, ainsi que `expo-gl`.
- **Moins de 30 FPS** : mesurer B à ×1,5 puis ×1, et A. On ne passe à A que s'il est nettement plus fluide que B ×1.
