---
name: adsense-check
description: Contrôle tatamap.fr avant de demander (ou redemander) l'examen Google AdSense, et conclut « prêt » ou « pas encore » avec ce qui manque. À utiliser quand Fares tape /adsense-check, demande si le site est prêt pour AdSense, ou transmet un refus AdSense.
---

# Contrôle avant l'examen AdSense

Lecture seule : ne modifie rien, ne demande jamais l'examen à la place de Fares (il se fait à la main dans la console AdSense).

1. Demande à Fares les deux chiffres de la Search Console s'il ne les a pas donnés : pages indexées (Indexation > Pages) et clics sur 28 jours (Performances). Ne les devine pas et ne reprends pas d'anciens chiffres.
2. Lance, depuis la racine du projet :

   ```sh
   node .claude/skills/adsense-check/check.mjs --indexed <n> --clicks <n>
   ```

   Sans ces chiffres, le script contrôle quand même le site, mais ne conclut jamais « prêt ». `--site http://localhost:8787` contrôle un aperçu local.
3. Lis toi-même deux ou trois pages, dont les plus courtes : le script compte les mots, il ne juge ni l'utilité, ni les répétitions, ni l'exactitude.
4. Réponds en français, court : verdict, puis ce qui bloque, du plus important au moins important, avec qui s'en charge (`prof` pour les textes, `dev` pour le site, `marketing` pour le trafic). Ne lance aucun agent sans accord.

Les seuils (en tête de `check.mjs`) sont les nôtres : Google n'en publie pas. « Prêt » veut dire qu'aucun problème connu ne reste, pas que Google acceptera. Dis-le.

Après un refus, note la date et le motif dans la mémoire `ads-sponsors`, puis relance le contrôle avant toute nouvelle demande.
