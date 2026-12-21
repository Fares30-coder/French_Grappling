// Text of the "À propos" page, shared by the app (pages/about.tsx) and the static prerender
// (apps/api/src/site/prerender.ts) so both always say the same thing.

export type AboutSection = { title: string; paragraphs: ReadonlyArray<string> };

export const ABOUT_TITLE = 'À propos de Tatamap';
export const ABOUT_LEAD = 'Le jiu-jitsu brésilien expliqué en français, et montré en 3D.';
export const ABOUT_DESCRIPTION =
  'Pourquoi Tatamap existe, comment les animations 3D des techniques de jiu-jitsu brésilien sont construites et comment le site est financé.';

export const ABOUT_SECTIONS: ReadonlyArray<AboutSection> = [
  {
    title: 'Pourquoi Tatamap',
    paragraphs: [
      "La plupart des ressources de jiu-jitsu brésilien et de grappling sont en anglais, et une vidéo ne montre une technique que sous un seul angle. Tatamap explique chaque technique en français, étape par étape, et te laisse la regarder sous tous les angles : tu tournes autour des deux pratiquants, tu ralentis, tu rejoues l'étape qui te pose problème.",
      "Le nom vient de « tatami » et de « map » : une carte. Chaque position (garde fermée, montée, dos…) est un lieu, chaque technique un chemin de l'une à l'autre. La carte des positions montre comment tout s'enchaîne, pour que tu saches toujours quoi faire ensuite.",
    ],
  },
  {
    title: 'Comment les animations sont faites',
    paragraphs: [
      "Les animations ne sont pas des vidéos générées par une IA : le rendu serait faux sur des corps emmêlés. Chaque technique est une suite de poses en 3D, préparées à partir de vidéos de référence avec l'aide d'outils d'IA, puis contrôlées et corrigées. Pour chaque étape, on place les articulations des deux pratiquants, puis le site anime le passage d'une pose à la suivante.",
      "Chaque pose est contrôlée automatiquement : longueur des os identique pour les deux corps, genoux et coudes qui plient dans le bon sens, dos, poignets et tête dans des angles possibles. Une technique n'est publiée que lorsque l'animation, le texte des étapes, les points clés et les erreurs fréquentes disent la même chose : quelle main tient quoi, de quel côté on part, où finit chacun.",
    ],
  },
  {
    title: 'Pour qui',
    paragraphs: [
      "Pour les pratiquants qui veulent revoir une technique vue au cours, ou préparer la suivante. Pour les professeurs qui cherchent un support à projeter sur l'écran du dojo ou à envoyer à leurs élèves, avec un lien direct vers chaque étape.",
      'Tatamap ne remplace pas un professeur. Le jiu-jitsu est un sport de contact : travaille ces techniques dans un club, avec un partenaire, et relâche au moindre signal.',
    ],
  },
  {
    title: 'Qui est derrière',
    paragraphs: [
      "Tatamap est un projet indépendant, conçu et développé par Fares, développeur à Lille. Il pratique le MMA depuis trois ans à l'AFC, à Roubaix, et s'entraîne en grappling : Tatamap, c'est l'outil qu'il voulait pour revoir les techniques entre deux séances.",
      "De nouvelles techniques sont ajoutées régulièrement, et la carte des positions s'agrandit avec elles.",
    ],
  },
  {
    title: 'Un site gratuit',
    paragraphs: [
      "Tout le contenu est gratuit et sans inscription. Le site est financé par la publicité, une seule annonce à la fois et jamais en pop-up, et à terme par des sponsors. Les cookies publicitaires ne sont déposés qu'avec ton accord (voir la page Confidentialité).",
    ],
  },
  {
    title: 'Contact',
    paragraphs: [
      "Une erreur dans une technique, une technique à proposer, un club qui veut l'utiliser en cours ? Écris-nous : chaque message est lu.",
    ],
  },
];
