// Text of the "Mentions légales", "Politique de confidentialité" and "Conditions d'utilisation" pages, shared by the app
// (pages/legal-notice.tsx, pages/privacy.tsx) and the static prerender
// (apps/api/src/site/prerender.ts) so both always say the same thing.
// The publisher's identity is a parameter: it comes from build-time variables (VITE_LEGAL_*), never
// from this public repo.

export type LegalField = 'name' | 'status' | 'siret' | 'address' | 'email' | 'director';
/** `null` = not configured: the pages show a visible "À COMPLÉTER" mark. */
export type LegalIdentity = Readonly<Record<LegalField, string | null>>;

export type LegalInline =
  | string
  | { kind: 'strong'; text: string }
  /** Internal when it starts with "/". */
  | { kind: 'link'; text: string; href: string }
  | { kind: 'value'; value: string | null; label: string };
export type LegalText = ReadonlyArray<LegalInline>;
export type LegalBlock =
  | { kind: 'paragraph'; text: LegalText }
  | { kind: 'list'; items: ReadonlyArray<LegalText> };
export type LegalSection = {
  title: string;
  /** Anchor for links from outside, such as the Play Store's data deletion link. Never change it. */
  id?: string;
  blocks: ReadonlyArray<LegalBlock>;
};

/** The host is fixed by ADR 0006 (Cloudflare); its identity is public information (cloudflare.com/privacypolicy). */
export const HOST = {
  name: 'Cloudflare, Inc.',
  address: '101 Townsend St., San Francisco, CA 94107, États-Unis',
  website: 'https://www.cloudflare.com',
} as const;

const FIELD_LABELS: Record<LegalField, string> = {
  name: "nom de l'éditeur",
  status: 'statut, ex. micro-entrepreneur',
  siret: 'SIRET',
  address: "adresse de l'éditeur",
  email: 'adresse e-mail de contact',
  director: 'directeur de la publication',
};

/** A build variable as a legal value: unset or blank = `null`. */
export function legalValue(value: string | undefined): string | null {
  return value?.trim() || null;
}

/** What to show for a field left to fill. */
export const legalTodo = (label: string) => `[À COMPLÉTER : ${label}]`;

const p = (...text: LegalInline[]): LegalBlock => ({ kind: 'paragraph', text });
const strong = (text: string): LegalInline => ({ kind: 'strong', text });
const link = (text: string, href: string): LegalInline => ({ kind: 'link', text, href });
const field = (legal: LegalIdentity, name: LegalField): LegalInline => ({
  kind: 'value',
  value: legal[name],
  label: FIELD_LABELS[name],
});

export const LEGAL_NOTICE_TITLE = 'Mentions légales';
export const LEGAL_NOTICE_DESCRIPTION =
  'Éditeur, hébergeur, propriété intellectuelle et responsabilité du site Tatamap.';

export function legalNoticeSections(legal: LegalIdentity): ReadonlyArray<LegalSection> {
  return [
    {
      title: 'Éditeur du site',
      blocks: [
        p(
          'Le site Tatamap (tatamap.fr) est édité par ',
          field(legal, 'name'),
          ', ',
          field(legal, 'status'),
          ', immatriculé sous le numéro SIRET ',
          field(legal, 'siret'),
          '.',
        ),
        p('Adresse : ', field(legal, 'address')),
        p('Contact : ', field(legal, 'email')),
        p('Directeur de la publication : ', field(legal, 'director')),
      ],
    },
    {
      title: 'Hébergeur',
      blocks: [
        p(
          `Le site est hébergé par ${HOST.name}, ${HOST.address} (`,
          link('cloudflare.com', HOST.website),
          "). Il est servi depuis le réseau mondial de l'hébergeur, au plus près du visiteur.",
        ),
      ],
    },
    {
      title: 'Propriété intellectuelle',
      blocks: [
        p(
          "Les textes, les animations 3D, les poses et l'identité visuelle de Tatamap sont la propriété de l'éditeur. Toute reproduction sans autorisation écrite est interdite, sauf courte citation avec mention de la source.",
        ),
      ],
    },
    {
      title: 'Responsabilité',
      blocks: [
        p(
          "Les techniques présentées sont pédagogiques. Le jiu-jitsu est un sport de contact : travaille-les avec un professeur qualifié, dans un cadre encadré, et arrête-toi au moindre signal de ton partenaire. L'éditeur ne peut être tenu responsable d'une blessure liée à leur pratique.",
        ),
      ],
    },
    {
      title: 'Données personnelles',
      blocks: [p('Voir la ', link('politique de confidentialité', '/confidentialite'), '.')],
    },
  ];
}

export const PRIVACY_TITLE = 'Politique de confidentialité';
export const PRIVACY_LEAD =
  "Tatamap collecte le strict minimum, sur le site comme dans l'application : pas de compte, pas de nom ni d'adresse e-mail demandés. Le site n'a pas de statistiques ; l'application compte quelques actions de façon anonyme, et tu peux le refuser.";
export const PRIVACY_DESCRIPTION =
  "Les données traitées par le site et l'application Tatamap : statistiques, publicité, achats, consentement et tes droits.";

/** `adsense`: the build carries an AdSense client, so ads do show (they only may otherwise). */
export function privacySections(
  legal: LegalIdentity,
  adsense: boolean,
): ReadonlyArray<LegalSection> {
  return [
    {
      title: 'Responsable du traitement',
      blocks: [
        p(
          field(legal, 'name'),
          ' (voir les ',
          link('mentions légales', '/mentions-legales'),
          '). Contact : ',
          field(legal, 'email'),
          '.',
        ),
      ],
    },
    {
      title: 'Ce que le site enregistre',
      blocks: [
        {
          kind: 'list',
          items: [
            [
              strong('Journaux techniques du réseau de diffusion.'),
              ` Pour servir le site et le protéger (sécurité, lutte contre les abus), ${HOST.name} traite l'adresse IP, la date, la page demandée et des informations techniques sur le navigateur, pendant une durée limitée fixée par l'hébergeur. Base légale : intérêt légitime (sécurité du service).`,
            ],
            [
              strong('Aucun autre traceur sur le site.'),
              " Pas d'outil de statistiques, pas de pixel publicitaire de notre part, pas de réseau social intégré.",
            ],
          ],
        },
        p(
          'Les techniques, positions et animations consultées sont des contenus publics : les lire ne crée aucune donnée à ton sujet.',
        ),
      ],
    },
    {
      title: 'Publicité sur le site (Google AdSense)',
      blocks: [
        p(
          `Une colonne de publicité ${adsense ? "s'affiche" : "peut s'afficher"} à droite des pages sur ordinateur, et un encart dans les pages techniques sur mobile et tablette. Ils sont fournis par Google AdSense. Google est alors destinataire de données de ta navigation (adresse IP, identifiants publicitaires, informations sur ton navigateur) et peut déposer ou lire des cookies pour choisir et mesurer les annonces. Ces traitements ne se font qu'avec ton accord : à ta première visite, le gestionnaire de consentement de Google (conforme au cadre TCF) te demande de les accepter ou de les refuser. Tu peux modifier ton choix à tout moment depuis ce même gestionnaire, et en savoir plus sur `,
          link("l'usage des données par Google", 'https://policies.google.com/technologies/ads'),
          ". Ces données peuvent être transférées hors de l'Union européenne, sous les garanties prévues par Google (clauses contractuelles types, cadre de protection des données UE-États-Unis).",
        ),
        p(
          "Sans ton accord, les annonces ne sont pas personnalisées ; tu peux aussi les bloquer avec l'outil de ton choix sans que le site cesse de fonctionner.",
        ),
      ],
    },
    // The mobile app (apps/mobile). Keep in step with its code: src/stats, src/ads, src/purchases.
    {
      title: "L'application mobile : ce qui reste sur ton téléphone",
      blocks: [
        p(
          "L'application garde sur ton téléphone les techniques, leurs aperçus et tes réglages, pour fonctionner hors ligne. La désinstaller les efface du téléphone. Elle télécharge les techniques depuis tatamap.fr : les journaux techniques décrits plus haut s'appliquent donc aussi à elle.",
        ),
      ],
    },
    {
      title: "L'application mobile : statistiques anonymes",
      blocks: [
        p(
          "Pour savoir ce qui sert et améliorer l'application, nous comptons les ouvertures (une fois par jour au plus), le retour sept jours après la première ouverture, les techniques vues et les animations regardées jusqu'au bout. Chaque envoi contient aussi l'heure arrondie, la version de l'application et le système (iOS ou Android).",
        ),
        p(
          "Nous n'envoyons ni nom, ni adresse e-mail, ni identifiant de ton téléphone, et l'adresse IP n'est pas enregistrée avec ces statistiques. La date de ta première ouverture reste sur ton téléphone.",
        ),
        // One year: the retention of PostHog's free plan. A paid plan keeps events longer.
        p(
          "Ces statistiques sont hébergées dans l'Union européenne par PostHog, notre sous-traitant, et conservées un an avant d'être supprimées. Base légale : intérêt légitime (mesurer l'usage et améliorer l'application).",
        ),
        p(
          strong('Pour refuser :'),
          " ouvre « À propos », puis désactive « Statistiques anonymes ». Plus rien n'est envoyé, et ce qui attendait de l'être est effacé. Comme rien ne relie ces statistiques à toi, nous ne pouvons pas retrouver celles déjà envoyées.",
        ),
      ],
    },
    {
      title: "L'application mobile : publicité (Google AdMob)",
      blocks: [
        p(
          "La page d'une technique peut afficher une publicité fournie par Google AdMob. Google peut alors traiter ton adresse IP, l'identifiant publicitaire de ton téléphone et des informations sur l'appareil, pour choisir les annonces, les mesurer et lutter contre la fraude.",
        ),
        p(
          "Avant la première annonce, le formulaire de Google te demande ton accord. Sur iPhone, Apple peut aussi te demander si tu autorises le suivi. Si tu refuses, les annonces éventuelles ne sont pas personnalisées. Tu peux changer d'avis avec « Choix publicitaires » dans l'application. Si tu as acheté « Sans pub », aucune annonce n'est demandée.",
        ),
      ],
    },
    {
      title: "L'application mobile : achat « Sans pub »",
      blocks: [
        p(
          "Le paiement est géré par l'App Store ou Google Play : nous ne voyons jamais tes données bancaires. Pour vérifier et restaurer l'achat, notre sous-traitant RevenueCat, établi aux États-Unis, crée un identifiant aléatoire pour ton installation, même sans achat. Il traite aussi l'historique de cet achat et des informations techniques, dont l'adresse IP lors de la connexion.",
        ),
        p(
          "Ces données sont gardées tant qu'elles sont nécessaires pour reconnaître ton achat. Base légale : exécution du contrat pour l'achat, intérêt légitime pour le reste. Pour demander leur effacement, écris-nous avec le numéro de commande de ton reçu ; l'achat pourrait alors devoir être restauré depuis le store.",
        ),
      ],
    },
    {
      title: 'Hébergement, transferts hors Union européenne et conservation',
      blocks: [
        p(
          `Le site est hébergé par ${HOST.name}, société établie aux États-Unis, qui le diffuse depuis des serveurs situés dans de nombreux pays. Les transferts de données qui en résultent (adresse IP et journaux techniques) reposent sur le cadre de protection des données UE-États-Unis (Data Privacy Framework) lorsque le destinataire y adhère, ou à défaut sur les clauses contractuelles types de la Commission européenne ; il en va de même pour Google et, pour l'application, RevenueCat (voir ci-dessus). Les durées de conservation des journaux sont celles fixées par ces prestataires. Le site ne dépose lui-même aucun cookie.`,
        ),
      ],
    },
    {
      title: 'Tes droits',
      id: 'tes-droits',
      blocks: [
        p(
          "Tu peux demander l'accès, la rectification ou l'effacement de tes données, t'opposer à leur traitement ou en demander la limitation en écrivant à ",
          field(legal, 'email'),
          '. Si tu estimes que tes droits ne sont pas respectés, tu peux saisir la CNIL (',
          link('cnil.fr', 'https://www.cnil.fr'),
          ').',
        ),
      ],
    },
  ];
}

export const TERMS_TITLE = "Conditions d'utilisation";
/** Change it with any change to the text below: users are told to look at it. */
export const TERMS_LEAD = 'Dernière mise à jour : 18 décembre 2026.';
export const TERMS_DESCRIPTION =
  "Les règles d'utilisation du site et de l'application Tatamap : accès, pratique des techniques, contenus, publicité et achat « Sans pub ».";

export function termsSections(legal: LegalIdentity): ReadonlyArray<LegalSection> {
  return [
    {
      title: 'Objet',
      blocks: [
        p(
          "Ces conditions encadrent l'utilisation du site tatamap.fr et de l'application Tatamap, édités par ",
          field(legal, 'name'),
          ' (voir les ',
          link('mentions légales', '/mentions-legales'),
          "). Utiliser l'un ou l'autre vaut acceptation de ces conditions.",
        ),
      ],
    },
    {
      title: 'Accès',
      blocks: [
        p(
          "Tatamap est gratuit et sans compte. Le contenu peut évoluer : techniques ajoutées, corrigées ou retirées. Nous faisons de notre mieux pour que le service reste disponible, sans pouvoir le garantir. L'application fonctionne hors ligne une fois les techniques chargées.",
        ),
      ],
    },
    {
      title: 'Pratique des techniques',
      blocks: [
        p(
          "Le contenu est pédagogique et ne remplace pas un professeur. Le jiu-jitsu est un sport de contact : pratique dans un club, avec un partenaire consentant, et relâche dès qu'il tape. Dans les limites permises par la loi, l'éditeur n'est pas responsable d'une blessure liée à la pratique.",
        ),
      ],
    },
    {
      title: 'Propriété intellectuelle',
      blocks: [
        p(
          "Les textes, animations, poses et visuels appartiennent à l'éditeur. Tu peux les consulter pour ton usage personnel. Si tu enseignes, tu peux les montrer en cours et partager les liens de Tatamap avec tes élèves. Il est interdit de les copier, de les extraire ou de les rediffuser ailleurs, y compris pour entraîner un modèle d'IA, sans autorisation écrite.",
        ),
      ],
    },
    {
      title: 'Publicité',
      blocks: [p('Tatamap est financé par la publicité et des sponsors, jamais en pop-up.')],
    },
    {
      title: 'Achat « Sans pub » (application)',
      blocks: [
        p(
          "Achat unique, au prix affiché par l'App Store ou Google Play, sans abonnement. Il retire la publicité de l'application, pas du site. Le paiement et les remboursements suivent les règles du store. « Restaurer mes achats » le récupère sur un nouvel appareil. Un problème ? Écris à ",
          field(legal, 'email'),
          '.',
        ),
      ],
    },
    {
      title: 'Données personnelles',
      blocks: [p('Voir la ', link('politique de confidentialité', '/confidentialite'), '.')],
    },
    {
      title: 'Modifications',
      blocks: [
        p(
          'Ces conditions peuvent évoluer : la date de mise à jour est indiquée en haut de la page.',
        ),
      ],
    },
    {
      title: 'Droit applicable',
      blocks: [
        p("Droit français. En cas de litige, écris-nous d'abord à ", field(legal, 'email'), '.'),
      ],
    },
  ];
}
